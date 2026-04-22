import { Router } from "express";
import {
  db, dailyContent, patientSavedContent, patientNotifications,
  patients, wellnessCheckins,
} from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { getPatientForUser } from "../lib/scope";

const router = Router();

const TRADITION_MAP: Record<string, string> = {
  "christian": "christianity", "christianity": "christianity",
  "non-denominational": "christianity", "protestant": "christianity",
  "catholic": "catholic", "roman catholic": "catholic",
  "islam": "islam", "muslim": "islam",
  "judaism": "judaism", "jewish": "judaism",
  "buddhism": "buddhism", "buddhist": "buddhism",
  "hinduism": "hinduism", "hindu": "hinduism",
  "secular": "secular", "none": "secular", "prefer not to say": "secular",
  "atheist": "secular", "agnostic": "secular", "no preference": "secular",
  "meditation": "mindfulness", "mindfulness": "mindfulness",
  "indigenous": "indigenous", "traditional": "indigenous", "native": "indigenous",
};

const DOMAINS = ["Mind", "Body", "Nutrition", "Spirit", "Community"] as const;

function normalizeTradition(raw: string | null | undefined): string {
  if (!raw) return "secular";
  const lower = raw.toLowerCase().trim();
  for (const [key, val] of Object.entries(TRADITION_MAP)) {
    if (lower.includes(key)) return val;
  }
  return "secular";
}

function lowestDomain(checkin: any): string {
  if (!checkin) return "Mind";
  const scores: Record<string, number> = {
    Mind: checkin.mindScore ?? 50,
    Body: checkin.bodyScore ?? 50,
    Nutrition: checkin.nutritionScore ?? 50,
    Spirit: checkin.spiritScore ?? 50,
    Community: checkin.communityScore ?? 50,
  };
  return Object.entries(scores).sort((a, b) => a[1] - b[1])[0][0];
}

function deterministicPick<T>(arr: T[], seed: number): T {
  return arr[((seed % arr.length) + arr.length) % arr.length];
}

const WEEKLY_CHALLENGES: Record<string, string[]> = {
  Mind: [
    "Spend 10 minutes in quiet reflection before checking your phone each morning.",
    "Write down 3 things you are grateful for each night before bed.",
    "When a negative thought arises, pause and ask: Is this kind, true, and necessary?",
    "Take a 15-minute walk without your phone — just observe the world around you.",
    "Before bed, write one thing you did well today.",
    "Practice the 4-7-8 breath: inhale 4 counts, hold 7, exhale 8. Do this 3 times when stressed.",
    "Read 20 minutes of something uplifting — not news, not social media.",
    "When you feel anxious, name 5 things you can see, 4 you can touch, 3 you can hear.",
    "Write a letter to your future self. Seal it and open it in one year.",
    "Each morning, set one intention for how you want to show up for the day.",
    "Limit social media to 30 minutes total today and notice how it affects your mind.",
    "Practice saying 'I don't know' three times this week without needing to fill the silence.",
    "Before making a big decision, sleep on it. Let your unconscious mind work overnight.",
  ],
  Body: [
    "Take a 20-minute walk outside each day this week.",
    "Drink 8 glasses of water every day this week.",
    "Stretch for 10 minutes each morning before getting out of bed.",
    "Go to bed at the same time each night this week.",
    "Try one new physical activity you've been curious about.",
    "Stand and move for 5 minutes every hour during your workday.",
    "Practice one session of deep breathing: 5 minutes, eyes closed, slow and intentional.",
    "Spend 30 minutes outdoors in natural light each day this week.",
    "Track your energy levels morning, afternoon, and evening for 7 days.",
    "Take a 30-minute rest — no devices, no obligations — sometime this week.",
    "Do 10 minutes of yoga or stretching before bed each night.",
    "Walk or bike somewhere you would normally drive, at least once this week.",
  ],
  Nutrition: [
    "Add one more serving of vegetables to your meals each day.",
    "Drink a full glass of water before each meal.",
    "Eat at least one meal this week without any screen or device.",
    "Try cooking one meal from scratch using whole ingredients.",
    "Replace one snack this week with a piece of fruit or a handful of nuts.",
    "Eat breakfast within one hour of waking, every day this week.",
    "Before eating each meal, pause and take 3 deep breaths.",
    "Write down everything you eat for 5 days — no judgment, just awareness.",
    "Try a new fruit or vegetable you haven't eaten before.",
    "Reduce your sugar intake by skipping one sweet item you normally reach for.",
    "Prepare your meals for the week on Sunday — just once, to see how it feels.",
    "Eat slowly enough today to put your fork down between bites.",
  ],
  Spirit: [
    "Spend 5 minutes in prayer, meditation, or quiet reflection each morning.",
    "Write in a gratitude journal for 7 days — 3 specific things each day.",
    "Read or listen to something from your faith or spiritual tradition for 15 minutes.",
    "Create a small moment of beauty in your home — flowers, candles, music, or art.",
    "Forgive someone this week — even if only in your own heart.",
    "Spend time in nature and notice what you feel: awe, peace, belonging.",
    "Call or write to someone who positively influenced your life and thank them.",
    "Practice a random act of kindness each day this week, without telling anyone.",
    "Keep a 'blessing journal' — write down one unexpected gift or grace each day.",
    "Create a simple ritual to start or end your day — tea, a prayer, a moment of silence.",
    "Spend 10 minutes in complete silence — no music, no phone. Just be.",
    "Write about a difficult experience that, in retrospect, taught you something valuable.",
  ],
  Community: [
    "Call one person you haven't spoken to in a while and genuinely ask how they are.",
    "Write a handwritten note to someone who made a difference in your life.",
    "Volunteer for one hour at a local organization that serves others.",
    "Have a meal with someone you care about — no devices, full presence.",
    "Introduce yourself to a neighbor you don't know well.",
    "Reach out to someone who may be lonely or struggling this week.",
    "Join a group — a walking club, faith community, class, or social group.",
    "Ask for help with something you've been trying to handle alone.",
    "Express genuine appreciation to 3 different people this week.",
    "Participate in or organize a community event in your neighborhood.",
    "Send an encouraging text to 5 people in your contacts today.",
    "Do something kind for a stranger with no expectation of thanks.",
  ],
};

router.get("/daily-content", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    let tradition = "secular";
    let latestCheckin: any = null;
    let savedIds: string[] = [];
    let weekChallengeEnabled = true;

    const pat = await getPatientForUser(user);
    if (pat) {
      const [patRow] = await db.select().from(patients).where(eq(patients.id, pat.id)).limit(1);

      if (patRow?.dailyContentEnabled === false) {
        return res.json({ content: null, challenge: null, savedIds: [], disabled: true });
      }

      tradition = normalizeTradition(
        patRow?.contentTraditionOverride || patRow?.faithTradition || ""
      );

      weekChallengeEnabled = patRow?.weeklyChallengeEnabled !== false;

      const checkins = await db
        .select()
        .from(wellnessCheckins)
        .where(eq(wellnessCheckins.patientId, pat.id))
        .orderBy(desc(wellnessCheckins.visitDate))
        .limit(1);
      latestCheckin = checkins[0] ?? null;

      const saved = await db
        .select({ contentId: patientSavedContent.contentId })
        .from(patientSavedContent)
        .where(eq(patientSavedContent.patientId, pat.id));
      savedIds = saved.map(s => s.contentId);
    }

    const lowest = lowestDomain(latestCheckin);
    const dayIndex = Math.floor(Date.now() / 86400000);
    const weekIndex = Math.floor(dayIndex / 7);

    const TRADITIONS: string[] = [tradition];
    const pool = await db
      .select()
      .from(dailyContent)
      .where(
        sql`${dailyContent.tradition} = ANY(${sql.raw(`ARRAY[${TRADITIONS.map(t => `'${t}'`).join(",")}]::text[]`)})`
      );

    if (pool.length === 0) {
      const fallback = await db.select().from(dailyContent).limit(5);
      if (fallback.length === 0) return res.json({ content: null, challenge: null, savedIds });
    }

    const byDomain: Record<string, typeof pool> = {};
    for (const d of DOMAINS) byDomain[d] = pool.filter(e => e.domainTag === d);
    if (byDomain[lowest].length === 0) byDomain[lowest] = pool;

    const useLowest = (dayIndex % 5) < 3;
    const targetDomain = useLowest ? lowest : DOMAINS[dayIndex % DOMAINS.length];
    const candidates = byDomain[targetDomain]?.length ? byDomain[targetDomain] : pool;

    const patSeed = pat ? pat.id.charCodeAt(0) : 0;
    const content = deterministicPick(candidates, dayIndex + patSeed);

    const challenges = WEEKLY_CHALLENGES[lowest] ?? WEEKLY_CHALLENGES.Mind;
    const challenge = deterministicPick(challenges, weekIndex + patSeed);

    const dayOfWeek = new Date().getDay();

    res.json({
      content,
      challenge,
      showChallenge: dayOfWeek === 1 && weekChallengeEnabled,
      lowestDomain: lowest,
      savedIds,
    });
  } catch (e: any) {
    console.error("daily-content error:", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/daily-content/:id/save", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });

    const existing = await db
      .select()
      .from(patientSavedContent)
      .where(
        and(
          eq(patientSavedContent.patientId, pat.id),
          eq(patientSavedContent.contentId, req.params.id)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .delete(patientSavedContent)
        .where(
          and(
            eq(patientSavedContent.patientId, pat.id),
            eq(patientSavedContent.contentId, req.params.id)
          )
        );
      return res.json({ saved: false });
    }

    await db.insert(patientSavedContent).values({
      patientId: pat.id,
      contentId: req.params.id,
    });
    res.json({ saved: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/daily-content/saved", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });

    const saved = await db
      .select({ entry: dailyContent, savedAt: patientSavedContent.savedAt })
      .from(patientSavedContent)
      .innerJoin(dailyContent, eq(patientSavedContent.contentId, dailyContent.id))
      .where(eq(patientSavedContent.patientId, pat.id))
      .orderBy(desc(patientSavedContent.savedAt));

    res.json(saved);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/content-settings", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });
    const [row] = await db.select({
      dailyContentEnabled: patients.dailyContentEnabled,
      weeklyChallengeEnabled: patients.weeklyChallengeEnabled,
      contentTraditionOverride: patients.contentTraditionOverride,
      contentNotificationTime: patients.contentNotificationTime,
      faithTradition: patients.faithTradition,
    }).from(patients).where(eq(patients.id, pat.id)).limit(1);
    res.json(row ?? {});
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.put("/content-settings", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.status(403).json({ error: "Patients only" });

    const {
      dailyContentEnabled,
      weeklyChallengeEnabled,
      contentTraditionOverride,
      contentNotificationTime,
    } = req.body;

    const update: Record<string, any> = {};
    if (typeof dailyContentEnabled === "boolean") update.dailyContentEnabled = dailyContentEnabled;
    if (typeof weeklyChallengeEnabled === "boolean") update.weeklyChallengeEnabled = weeklyChallengeEnabled;
    if (contentTraditionOverride !== undefined) update.contentTraditionOverride = contentTraditionOverride || null;
    if (contentNotificationTime !== undefined) update.contentNotificationTime = contentNotificationTime || null;

    await db.update(patients).set(update).where(eq(patients.id, pat.id));
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/notifications", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const pat = await getPatientForUser(user);
    if (!pat) return res.json([]);

    const notes = await db
      .select()
      .from(patientNotifications)
      .where(eq(patientNotifications.patientId, pat.id))
      .orderBy(desc(patientNotifications.createdAt))
      .limit(20);

    res.json(notes);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/notifications/:id/read", requireAuth, async (req, res) => {
  try {
    await db
      .update(patientNotifications)
      .set({ isRead: true })
      .where(eq(patientNotifications.id, req.params.id));
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
