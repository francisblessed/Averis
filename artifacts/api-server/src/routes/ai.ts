import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { eq, desc, and, gte, count } from "drizzle-orm";
import {
  db, patients, providers, users, wellnessCheckins, domainPlans,
  sessions, carePlans, aiOutputs, wellnessCoachMessages,
  providerNotifications,
} from "@workspace/db";
import { requireAuth } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router = Router();

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const CLAUDE_MODEL = "claude-sonnet-4-20250514";
const GPT_MINI = "gpt-4o-mini";

// ── Rate limiters ──────────────────────────────────────────────────────────────
const providerHourlyBucket = new Map<string, { count: number; resetAt: number }>();
const patientDailyBucket  = new Map<string, { count: number; resetAt: number }>();

function checkProviderLimit(providerId: string): boolean {
  const now = Date.now();
  const bucket = providerHourlyBucket.get(providerId);
  if (!bucket || now > bucket.resetAt) {
    providerHourlyBucket.set(providerId, { count: 1, resetAt: now + 3_600_000 });
    return true;
  }
  if (bucket.count >= 10) return false;
  bucket.count++;
  return true;
}

function checkPatientChatLimit(patientId: string): boolean {
  const now = Date.now();
  const midnight = new Date(); midnight.setHours(24, 0, 0, 0);
  const bucket = patientDailyBucket.get(patientId);
  if (!bucket || now > bucket.resetAt) {
    patientDailyBucket.set(patientId, { count: 1, resetAt: midnight.getTime() });
    return true;
  }
  if (bucket.count >= 20) return false;
  bucket.count++;
  return true;
}

// ── Helpers ────────────────────────────────────────────────────────────────────
async function saveAiOutput(data: {
  patientId?: string | null;
  providerId?: string | null;
  feature: string;
  model: string;
  promptSummary?: string;
  response: string;
  tokensUsed?: number | null;
  flaggedCrisis?: boolean;
}) {
  await db.insert(aiOutputs).values({
    patientId: data.patientId ?? null,
    providerId: data.providerId ?? null,
    feature: data.feature,
    model: data.model,
    promptSummary: data.promptSummary ?? null,
    response: data.response,
    tokensUsed: data.tokensUsed ?? null,
    flaggedCrisis: data.flaggedCrisis ?? false,
  });
}

const CRISIS_PATTERNS = [
  /suicid/i, /kill\s+my\s*self/i, /end\s+my\s+life/i, /want\s+to\s+die/i,
  /self.?harm/i, /hurt\s+my\s*self/i, /no\s+reason\s+to\s+live/i,
  /can.?t\s+go\s+on/i, /better\s+off\s+dead/i, /take\s+my\s+own\s+life/i,
];

function detectCrisis(text: string): boolean {
  return CRISIS_PATTERNS.some((r) => r.test(text));
}

const CRISIS_RESPONSE =
  "I hear that you are going through something really hard right now. " +
  "Please reach out to your provider directly, or call or text **988** right now. " +
  "You do not have to face this alone. 💙";

// ── 1. AI Care Plan Generator ──────────────────────────────────────────────────
router.post("/ai/care-plan", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "provider" && u.role !== "admin") return res.status(403).json({ error: "Providers only" });

  const { patientId } = req.body as { patientId: string };
  if (!patientId) return res.status(400).json({ error: "patientId required" });

  const provider = await db.select().from(providers).where(eq(providers.userId, u.id)).limit(1);
  const providerId = provider[0]?.id ?? null;

  if (providerId && !checkProviderLimit(providerId)) {
    return res.status(429).json({ error: "Rate limit: max 10 AI requests/hour per provider" });
  }

  const [patientRows, checkinRows, planRows] = await Promise.all([
    db.select().from(patients).where(eq(patients.id, patientId)).limit(1),
    db.select().from(wellnessCheckins).where(eq(wellnessCheckins.patientId, patientId)).orderBy(desc(wellnessCheckins.visitDate)).limit(1),
    db.select().from(domainPlans).where(eq(domainPlans.patientId, patientId)),
  ]);

  const patient = patientRows[0];
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const checkin = checkinRows[0];
  const scores = checkin
    ? `Mind:${checkin.mindScore}, Body:${checkin.bodyScore}, Nutrition:${checkin.nutritionScore}, Spirit:${checkin.spiritScore}, Community:${checkin.communityScore}`
    : "No recent wellness check-in";

  const existingPlans = planRows.map((p) => `${p.domain}: goal="${p.goal ?? ""}"`).join("; ");

  const userPrompt = `
Patient Context:
- Cultural identity: ${(patient as any).culturalIdentity ?? "not specified"}
- Spiritual tradition: ${(patient as any).spiritualTradition ?? "not specified"}
- Languages: ${(patient as any).preferredLanguage ?? "English"}
- Presenting concerns: ${(patient as any).presentingConcerns ?? "not specified"}
- Latest domain scores: ${scores}
- Existing plan notes: ${existingPlans || "none"}

Generate a full 5-domain care plan (Mind, Body, Nutrition, Spirit, Community).
Return as JSON with this exact structure:
{
  "Mind": { "goal": "...", "recommendedAction": "...", "frequency": "...", "patientTask": "...", "milestone30Day": "...", "notes": "..." },
  "Body": { ... },
  "Nutrition": { ... },
  "Spirit": { ... },
  "Community": { ... },
  "summary": "One paragraph overview of this patient's care approach"
}`;

  const SYSTEM = `You are a clinical care planning assistant for a holistic mental health practice using a 5-domain wellness framework (Mind, Body, Nutrition, Spirit, Community). Generate a draft Care Plan with specific, actionable goals for each domain. Tailor recommendations to the patient's cultural identity and spiritual tradition. Use person-first, culturally affirming language. Goals must be measurable and time-bound. Label all output: 'Draft — Provider Review Required.'`;

  try {
    const message = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 8192,
      system: SYSTEM,
      messages: [{ role: "user", content: userPrompt }],
    });

    const responseText = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

    void saveAiOutput({
      patientId, providerId,
      feature: "care_plan",
      model: CLAUDE_MODEL,
      promptSummary: `Care plan for patient ${patientId}`,
      response: responseText,
      tokensUsed: message.usage?.input_tokens + message.usage?.output_tokens,
    });

    res.json({
      plan: parsed,
      raw: responseText,
      label: "Draft — Provider Review Required",
      model: CLAUDE_MODEL,
    });
  } catch (err: any) {
    req.log.error({ err }, "AI care-plan error");
    res.status(502).json({ error: "AI generation failed", detail: err.message });
  }
});

// ── 2. AI Session Summarizer (SOAP Note) ──────────────────────────────────────
router.post("/ai/session-summary", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "provider" && u.role !== "admin") return res.status(403).json({ error: "Providers only" });

  const { patientId, sessionNotes, sessionType, duration, domainScores, culturalContext } = req.body as {
    patientId: string;
    sessionNotes: string;
    sessionType?: string;
    duration?: number;
    domainScores?: Record<string, number>;
    culturalContext?: string;
  };

  if (!patientId || !sessionNotes) return res.status(400).json({ error: "patientId + sessionNotes required" });

  const provider = await db.select().from(providers).where(eq(providers.userId, u.id)).limit(1);
  const providerId = provider[0]?.id ?? null;

  if (providerId && !checkProviderLimit(providerId)) {
    return res.status(429).json({ error: "Rate limit: max 10 AI requests/hour per provider" });
  }

  const userPrompt = `
Session Details:
- Session type: ${sessionType ?? "individual therapy"}
- Duration: ${duration ? `${duration} minutes` : "not specified"}
- Cultural context: ${culturalContext ?? "not specified"}
- Domain scores: ${domainScores ? JSON.stringify(domainScores) : "not recorded"}

Provider session notes:
${sessionNotes}

Generate a structured SOAP note. Return as JSON:
{
  "subjective": "...",
  "objective": "...",
  "assessment": "...",
  "plan": "...",
  "sdohNotes": "Social determinants / cultural factors noted",
  "followUp": "Next steps"
}`;

  const SYSTEM = `You are a clinical documentation assistant for a culturally competent mental health practice. Generate a structured SOAP note (Subjective, Objective, Assessment, Plan). Be concise and professional. Include documentation of social determinants of health and cultural factors when present. Label: 'Draft — Provider Review Required.'`;

  try {
    const message = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 8192,
      system: SYSTEM,
      messages: [{ role: "user", content: userPrompt }],
    });

    const responseText = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

    void saveAiOutput({
      patientId, providerId,
      feature: "session_summary",
      model: CLAUDE_MODEL,
      promptSummary: `SOAP note for session — ${sessionType ?? "individual"}`,
      response: responseText,
      tokensUsed: message.usage?.input_tokens + message.usage?.output_tokens,
    });

    res.json({
      soap: parsed,
      raw: responseText,
      label: "Draft — Provider Review Required",
      model: CLAUDE_MODEL,
    });
  } catch (err: any) {
    req.log.error({ err }, "AI session-summary error");
    res.status(502).json({ error: "AI generation failed", detail: err.message });
  }
});

// ── 3. AI Wellness Coach (streaming SSE, patient-facing) ───────────────────────
router.post("/ai/wellness-coach/message", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Patients only" });

  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });

  if (!checkPatientChatLimit(me.id)) {
    return res.status(429).json({ error: "Daily limit reached: max 20 messages/day" });
  }

  const { message: userMessage } = req.body as { message: string };
  if (!userMessage?.trim()) return res.status(400).json({ error: "message required" });

  const isCrisis = detectCrisis(userMessage);

  await db.insert(wellnessCoachMessages).values({
    patientId: me.id,
    role: "user",
    content: userMessage,
    flaggedCrisis: isCrisis,
  });

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  if (isCrisis) {
    if (me.assignedProviderId) {
      await db.insert(providerNotifications).values({
        providerId: me.assignedProviderId,
        type: "crisis_alert",
        message: `⚠️ CRISIS ALERT: A patient expressed possible crisis in the Wellness Coach chat. Please follow up immediately.`,
        patientId: me.id,
        patientFirstName: "",
        isRead: false,
        celebrated: false,
      }).catch(() => {});
    }
    await db.insert(wellnessCoachMessages).values({
      patientId: me.id,
      role: "assistant",
      content: CRISIS_RESPONSE,
      flaggedCrisis: true,
    });

    void saveAiOutput({
      patientId: me.id,
      feature: "wellness_coach",
      model: CLAUDE_MODEL,
      promptSummary: "Crisis keyword detected",
      response: CRISIS_RESPONSE,
      flaggedCrisis: true,
    });

    res.write(`data: ${JSON.stringify({ content: CRISIS_RESPONSE })}\n\n`);
    res.write(`data: ${JSON.stringify({ done: true, crisis: true })}\n\n`);
    res.end();
    return;
  }

  const history = await db.select()
    .from(wellnessCoachMessages)
    .where(eq(wellnessCoachMessages.patientId, me.id))
    .orderBy(desc(wellnessCoachMessages.createdAt))
    .limit(20);

  const chatHistory = history.reverse().map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  const SYSTEM = `You are a warm, culturally aware wellness companion. Support patients between sessions by encouraging wellness activities, providing culturally appropriate coping strategies, and celebrating progress. You are NOT a therapist. Never provide diagnosis, clinical advice, or medication guidance. Keep responses warm, brief, and encouraging. Always end with a gentle question or encouragement.`;

  try {
    let fullResponse = "";
    const stream = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 8192,
      system: SYSTEM,
      messages: chatHistory,
      stream: true,
    });

    for await (const event of stream as any) {
      if (event.type === "content_block_delta" && event.delta?.type === "text_delta") {
        const chunk = event.delta.text;
        fullResponse += chunk;
        res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      }
    }

    await db.insert(wellnessCoachMessages).values({
      patientId: me.id,
      role: "assistant",
      content: fullResponse,
      flaggedCrisis: false,
    });

    void saveAiOutput({
      patientId: me.id,
      feature: "wellness_coach",
      model: CLAUDE_MODEL,
      promptSummary: userMessage.slice(0, 200),
      response: fullResponse,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err: any) {
    req.log.error({ err }, "AI wellness-coach error");
    res.write(`data: ${JSON.stringify({ error: "AI unavailable" })}\n\n`);
    res.end();
  }
});

router.get("/ai/wellness-coach/messages", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "patient") return res.status(403).json({ error: "Patients only" });

  const me = await getPatientForUser(u);
  if (!me) return res.status(404).json({ error: "Patient not found" });

  const messages = await db.select()
    .from(wellnessCoachMessages)
    .where(eq(wellnessCoachMessages.patientId, me.id))
    .orderBy(wellnessCoachMessages.createdAt)
    .limit(100);

  res.json(messages);
});

// ── 4. AI Provider Match ───────────────────────────────────────────────────────
router.post("/ai/provider-match", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "provider" && u.role !== "admin") return res.status(403).json({ error: "Providers/admin only" });

  const { patientId, targetProviderId } = req.body as { patientId: string; targetProviderId: string };
  if (!patientId || !targetProviderId) return res.status(400).json({ error: "patientId + targetProviderId required" });

  const reqProvider = await db.select().from(providers).where(eq(providers.userId, u.id)).limit(1);
  const reqProviderId = reqProvider[0]?.id ?? null;

  if (reqProviderId && !checkProviderLimit(reqProviderId)) {
    return res.status(429).json({ error: "Rate limit: max 10 AI requests/hour per provider" });
  }

  const [patientRows, targetRows] = await Promise.all([
    db.select().from(patients).where(eq(patients.id, patientId)).limit(1),
    db.select().from(providers).where(eq(providers.id, targetProviderId)).limit(1),
  ]);

  const patient = patientRows[0];
  const targetProvider = targetRows[0];
  if (!patient || !targetProvider) return res.status(404).json({ error: "Patient or provider not found" });

  const userPrompt = `
Patient Profile:
- Cultural identity: ${(patient as any).culturalIdentity ?? "not specified"}
- Preferred language: ${(patient as any).preferredLanguage ?? "English"}
- Spiritual tradition: ${(patient as any).spiritualTradition ?? "not specified"}
- Presenting concerns: ${(patient as any).presentingConcerns ?? "not specified"}
- Lived experiences noted: ${(patient as any).livedExperiences ?? "not specified"}

Provider Profile:
- Specializations: ${(targetProvider as any).specializations ?? "General mental health"}
- Languages: ${(targetProvider as any).languagesSpoken ?? "English"}
- Cultural backgrounds: ${(targetProvider as any).culturalBackgrounds ?? "not specified"}
- Faith/spiritual training: ${(targetProvider as any).faithTraining ?? "not specified"}
- Lived experience tags: ${(targetProvider as any).livedExperienceTags ?? "not specified"}

Score their compatibility on 0–100 using these criteria:
- Language match: 0–25 pts
- Cultural background alignment: 0–25 pts
- Specialization fit: 0–25 pts
- Spiritual/faith alignment: 0–15 pts
- Lived experience relevance: 0–10 pts

Return ONLY valid JSON:
{
  "score": <number 0-100>,
  "top_reasons": ["reason 1", "reason 2", "reason 3"],
  "areas_to_explore": ["area 1", "area 2"]
}`;

  const SYSTEM = `Score the compatibility between this patient and provider on a scale of 0–100. Consider: language match (0–25 pts), cultural background alignment (0–25 pts), specialization fit (0–25 pts), spiritual/faith alignment (0–15 pts), lived experience relevance (0–10 pts). Return JSON: {score, top_reasons (array of 3), areas_to_explore (array of 1–2)}. Language: warm and accessible.`;

  try {
    const message = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 8192,
      system: SYSTEM,
      messages: [{ role: "user", content: userPrompt }],
    });

    const responseText = message.content[0].type === "text" ? message.content[0].text : "{}";
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { score: 0, top_reasons: [], areas_to_explore: [] };

    void saveAiOutput({
      patientId, providerId: targetProviderId,
      feature: "provider_match",
      model: CLAUDE_MODEL,
      promptSummary: `Match: patient ${patientId} ↔ provider ${targetProviderId}`,
      response: responseText,
      tokensUsed: message.usage?.input_tokens + message.usage?.output_tokens,
    });

    res.json({ match: parsed, model: CLAUDE_MODEL });
  } catch (err: any) {
    req.log.error({ err }, "AI provider-match error");
    res.status(502).json({ error: "AI generation failed", detail: err.message });
  }
});

// ── 5. AI Revenue Optimizer (admin, GPT-4o-mini) ──────────────────────────────
router.post("/ai/revenue-optimizer", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "admin") return res.status(403).json({ error: "Admin only" });

  const { practiceId, billingData } = req.body as { practiceId?: string; billingData?: string };

  const userPrompt = `
Practice billing context:
${billingData ?? "No billing data provided — provide general recommendations based on common mental health practice patterns."}

Identify specific revenue recovery opportunities. For each: provide the CPT code, estimated recovery amount, which provider types are affected, and a plain-language explanation.

Return as JSON:
{
  "opportunities": [
    {
      "code": "...",
      "description": "...",
      "estimatedRecovery": "...",
      "affectedProviders": "...",
      "explanation": "..."
    }
  ],
  "summary": "...",
  "totalEstimatedRecovery": "..."
}`;

  const SYSTEM = `You are a healthcare revenue cycle analyst. Review this mental health practice's billing data and identify specific revenue recovery opportunities. Focus on: potential undercoding, uncaptured Collaborative Care Management codes, missed care management billing (99484), and add-on code opportunities. For each: provide the specific code, estimated recovery amount, which providers are affected, and a plain-language explanation. Label: 'Billing review needed. Not final coding advice.'`;

  try {
    const completion = await openai.chat.completions.create({
      model: GPT_MINI,
      max_tokens: 8192,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: userPrompt },
      ],
    });

    const responseText = completion.choices[0]?.message?.content ?? "{}";
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { opportunities: [] };

    void saveAiOutput({
      feature: "revenue_optimizer",
      model: GPT_MINI,
      promptSummary: `Revenue optimizer for practice ${practiceId ?? "unknown"}`,
      response: responseText,
      tokensUsed: completion.usage?.total_tokens,
    });

    res.json({
      analysis: parsed,
      label: "Billing review needed. Not final coding advice.",
      model: GPT_MINI,
    });
  } catch (err: any) {
    req.log.error({ err }, "AI revenue-optimizer error");
    res.status(502).json({ error: "AI generation failed", detail: err.message });
  }
});

// ── 6. AI Wellness Package Builder ────────────────────────────────────────────
router.post("/ai/wellness-package", requireAuth, async (req, res) => {
  const u = req.user!;
  if (u.role !== "provider" && u.role !== "admin") return res.status(403).json({ error: "Providers/admin only" });

  const { patientId } = req.body as { patientId: string };
  if (!patientId) return res.status(400).json({ error: "patientId required" });

  const provider = await db.select().from(providers).where(eq(providers.userId, u.id)).limit(1);
  const providerId = provider[0]?.id ?? null;

  if (providerId && !checkProviderLimit(providerId)) {
    return res.status(429).json({ error: "Rate limit: max 10 AI requests/hour per provider" });
  }

  const [patientRows, checkinRows] = await Promise.all([
    db.select().from(patients).where(eq(patients.id, patientId)).limit(1),
    db.select().from(wellnessCheckins).where(eq(wellnessCheckins.patientId, patientId)).orderBy(desc(wellnessCheckins.visitDate)).limit(1),
  ]);

  const patient = patientRows[0];
  if (!patient) return res.status(404).json({ error: "Patient not found" });

  const checkin = checkinRows[0];

  const userPrompt = `
Patient Profile:
- Cultural identity: ${(patient as any).culturalIdentity ?? "not specified"}
- Spiritual tradition: ${(patient as any).spiritualTradition ?? "not specified"}
- Preferred language: ${(patient as any).preferredLanguage ?? "English"}
- Presenting concerns: ${(patient as any).presentingConcerns ?? "general wellness"}
- Domain scores: ${checkin ? `Mind:${checkin.mindScore}, Body:${checkin.bodyScore}, Nutrition:${checkin.nutritionScore}, Spirit:${checkin.spiritScore}, Community:${checkin.communityScore}` : "not available"}

Build a comprehensive 90-day wellness package. Return ONLY valid JSON:
{
  "title": "...",
  "goal": "...",
  "duration_days": 90,
  "services": [
    { "name": "...", "quantity": ..., "providerType": "...", "domain": "..." }
  ],
  "domain_targets": { "Mind": "...", "Body": "...", "Nutrition": "...", "Spirit": "...", "Community": "..." },
  "weekly_themes": [
    { "week": 1, "theme": "...", "focus": "..." }
  ],
  "spiritual_content_theme": "..."
}`;

  const SYSTEM = `You are a holistic care coordinator. Build a comprehensive wellness package for this patient. Include: package title and goal statement, specific services (with quantity), provider types for each service, domain targets, week-by-week activity progression, and daily spiritual content themes aligned to the patient's tradition. Return as structured JSON: {title, goal, duration_days, services, domain_targets, weekly_themes, spiritual_content_theme}.`;

  try {
    const message = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 8192,
      system: SYSTEM,
      messages: [{ role: "user", content: userPrompt }],
    });

    const responseText = message.content[0].type === "text" ? message.content[0].text : "{}";
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

    void saveAiOutput({
      patientId, providerId,
      feature: "wellness_package",
      model: CLAUDE_MODEL,
      promptSummary: `Wellness package for patient ${patientId}`,
      response: responseText,
      tokensUsed: message.usage?.input_tokens + message.usage?.output_tokens,
    });

    res.json({ package: parsed, model: CLAUDE_MODEL });
  } catch (err: any) {
    req.log.error({ err }, "AI wellness-package error");
    res.status(502).json({ error: "AI generation failed", detail: err.message });
  }
});

export default router;
