import {
  db,
  practices,
  users,
  providers,
  patients,
  carePlans,
  wellnessCheckins,
  wellnessRx,
  appointments,
} from "@workspace/db";
import { hashPassword } from "./lib/auth";
import { seedContent } from "./seed-content";

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000);
const daysAhead = (n: number) => new Date(Date.now() + n * 86400000);

async function seed() {
  console.log("Seeding…");
  // Idempotent: bail if already seeded
  const existing = await db.select().from(practices).limit(1);
  if (existing.length > 0) {
    console.log("Already seeded — skipping.");
    return;
  }

  const [practice] = await db
    .insert(practices)
    .values({
      name: "Kel Health & Wellness Med Corp",
      address: "Telehealth, California",
      phone: "(626) 768-2649",
      primaryContact: "Dr. Ferdinand Osuagwu",
      licenseNumber: "CA-MD-00000",
      state: "CA",
    })
    .returning();
  const practiceId = practice.id;

  const passwordHash = await hashPassword("password");

  // === Admin ===
  await db.insert(users).values({
    email: "admin@kel.health",
    passwordHash,
    name: "Dr. Ferdinand Osuagwu",
    role: "admin",
    practiceId,
  });

  // === Providers ===
  const providersSeed = [
    {
      email: "ferdinand@kel.health",
      name: "Dr. Ferdinand Osuagwu",
      credentials: "MD, FAPA",
      languages: ["English", "Igbo"],
      culturalBackgrounds: ["Nigerian-American", "Black", "African"],
      specializations: ["Psychiatry", "Anxiety", "Depression", "Holistic Care"],
      bio: "Founder. Culturally-affirming psychiatrist focused on whole-person care.",
    },
    {
      email: "amara.singh@kel.health",
      name: "Amara Singh",
      credentials: "PMHNP-BC",
      languages: ["English", "Punjabi", "Hindi"],
      culturalBackgrounds: ["South Asian", "Sikh"],
      specializations: ["PMHNP", "Medication Management", "Trauma"],
      bio: "Psychiatric nurse practitioner specializing in trauma-informed care.",
    },
    {
      email: "luis.gomez@kel.health",
      name: "Luis Gomez",
      credentials: "LCSW",
      languages: ["English", "Spanish"],
      culturalBackgrounds: ["Mexican-American", "Latino"],
      specializations: ["Therapy", "Couples", "Family Systems"],
      bio: "Bilingual therapist for individuals, couples, and families.",
    },
  ];

  const providerRecords: { id: string; userId: string; name: string }[] = [];
  for (const p of providersSeed) {
    const [u] = await db
      .insert(users)
      .values({ email: p.email, passwordHash, name: p.name, role: "provider", practiceId })
      .returning();
    const [prov] = await db
      .insert(providers)
      .values({
        userId: u.id,
        practiceId,
        credentials: p.credentials,
        languages: p.languages,
        culturalBackgrounds: p.culturalBackgrounds,
        specializations: p.specializations,
        bio: p.bio,
      })
      .returning();
    providerRecords.push({ id: prov.id, userId: u.id, name: p.name });
  }

  // === Patients ===
  const patientsSeed = [
    {
      email: "maya@example.com",
      name: "Maya Reyes",
      pronouns: "she/her",
      dob: "1996-04-12",
      providerIdx: 2,
      culturalIdentity: "Mexican-American",
      languages: ["English", "Spanish"],
      faith: "Catholic",
      family: "multigenerational" as const,
      immigration: "Second generation",
      strengths: "Strong family ties, community-oriented values, faith.",
      reason: "Anxiety, work stress, sleep difficulty",
      insurance: "Aetna",
      memberId: "AET-887112",
      scores: [
        { d: 28, m: 52, b: 64, n: 70, s: 38, c: 80 },
        { d: 14, m: 58, b: 66, n: 72, s: 45, c: 80 },
        { d: 1, m: 64, b: 68, n: 74, s: 52, c: 82 },
      ],
      rx: [{ domain: "Spirit", service: "Mindfulness/Spiritual Care", rationale: "Cultural and faith-aligned grounding to reinforce SSRI titration.", days: 60, ago: 20 }],
      careplan: {
        clinicalGoals: "Manage daily anxiety. Improve sleep onset and consistency.",
        movementPlan: "30-minute walk three times a week, ideally outdoors.",
        nutritionGoals: "Add protein at breakfast. Honor abuela's recipes.",
        spiritGrounding: "10 minutes of morning breathwork. Sunday Mass when meaningful.",
        supportNetwork: "Weekly call with sister Ana. Monthly first-gen women's circle.",
      },
      apptIn: 5,
    },
    {
      email: "james@example.com",
      name: "James Thompson",
      pronouns: "he/him",
      dob: "1990-09-21",
      providerIdx: 0,
      culturalIdentity: "African-American",
      languages: ["English"],
      faith: "Christian (Baptist)",
      family: "individual" as const,
      immigration: "Established",
      strengths: "Tight-knit chosen family, strong work ethic, faith community.",
      reason: "Burnout, grief after parent's passing",
      insurance: "Cigna",
      memberId: "CIG-441903",
      scores: [
        { d: 21, m: 65, b: 42, n: 50, s: 55, c: 35 },
        { d: 35, m: 60, b: 38, n: 48, s: 50, c: 32 },
      ],
      rx: [{ domain: "Body", service: "Yoga/Breathwork", rationale: "Regulate nervous system; address physical holding of grief.", days: 90, ago: 14 }],
      careplan: {
        clinicalGoals: "Address burnout, grief, and physical fatigue. Rebuild routines.",
        movementPlan: "Begin gentle yoga twice weekly. Saturday basketball with friends.",
        nutritionGoals: "Reduce caffeine after 2 PM. Add one whole-food meal daily.",
        spiritGrounding: "Read non-work material before bed. Sunday at his late father's church.",
        supportNetwork: "Black men's grief circle. Weekly call with brother.",
      },
      apptIn: 2,
    },
    {
      email: "elena@example.com",
      name: "Elena Kim",
      pronouns: "they/them",
      dob: "1982-02-08",
      providerIdx: 1,
      culturalIdentity: "Korean-American",
      languages: ["English", "Korean"],
      faith: "Buddhism",
      family: "couple" as const,
      immigration: "Second generation",
      strengths: "Mindfulness practice, supportive partner, sangha community.",
      reason: "Mid-life career transition support",
      insurance: "United Healthcare",
      memberId: "UHC-202210",
      scores: [
        { d: 30, m: 75, b: 80, n: 85, s: 72, c: 70 },
        { d: 60, m: 70, b: 76, n: 82, s: 70, c: 68 },
      ],
      rx: [],
      careplan: {
        clinicalGoals: "Maintain stability while exploring career options.",
        movementPlan: "Continue master's swim team three mornings a week.",
        nutritionGoals: "Maintain balanced Korean home-cooking + Mediterranean lunch.",
        spiritGrounding: "Weekly sangha. Daily 20-minute sit.",
        supportNetwork: "Partner. Swim team. Buddhist sangha.",
      },
      apptIn: 14,
    },
    {
      email: "priya@example.com",
      name: "Priya Patel",
      pronouns: "she/her",
      dob: "1998-07-15",
      providerIdx: 1,
      culturalIdentity: "Indian-American",
      languages: ["English", "Hindi", "Gujarati"],
      faith: "Hindu",
      family: "multigenerational" as const,
      immigration: "First generation",
      strengths: "Tight family, daily yoga practice, vegetarian cooking.",
      reason: "Generalized anxiety, identity navigation",
      insurance: "Aetna",
      memberId: "AET-110293",
      scores: [
        { d: 7, m: 48, b: 70, n: 88, s: 60, c: 55 },
      ],
      rx: [{ domain: "Community", service: "Peer Support Group", rationale: "First-gen peer group for identity and family expectations work.", days: 60, ago: 5 }],
      careplan: {
        clinicalGoals: "Reduce generalized anxiety. Strengthen sense of self.",
        movementPlan: "Daily 20-min yoga; weekend hike.",
        nutritionGoals: "Maintain vegetarian whole-foods diet.",
        spiritGrounding: "Morning puja. Mantra meditation 3x/wk.",
        supportNetwork: "Sister, two close friends from college, first-gen group.",
      },
      apptIn: 7,
    },
    {
      email: "marcus@example.com",
      name: "Marcus Johnson",
      pronouns: "he/him",
      dob: "1975-11-03",
      providerIdx: 0,
      culturalIdentity: "African-American",
      languages: ["English"],
      faith: "Christian (Baptist)",
      family: "couple" as const,
      immigration: "Established",
      strengths: "Marriage of 20 years, mentorship community.",
      reason: "Depression, hypertension follow-up",
      insurance: "Medicare",
      memberId: "MED-998877",
      scores: [
        { d: 40, m: 35, b: 40, n: 55, s: 60, c: 50 },
        { d: 90, m: 30, b: 38, n: 52, s: 58, c: 48 },
      ],
      rx: [{ domain: "Body", service: "Fitness Program", rationale: "Reduce cardiovascular risk; behavioral activation for depression.", days: 90, ago: 35 }],
      careplan: {
        clinicalGoals: "Address moderate depression; coordinate with PCP on hypertension.",
        movementPlan: "Walk-jog 25 minutes 4x/week. Strength 2x/week.",
        nutritionGoals: "Reduce sodium; add leafy greens daily.",
        spiritGrounding: "Wednesday bible study. Daily prayer journal.",
        supportNetwork: "Wife, deacon's group, mentorship circle.",
      },
      apptIn: -1,
    },
    {
      email: "yuki@example.com",
      name: "Yuki Tanaka",
      pronouns: "she/her",
      dob: "1993-05-29",
      providerIdx: 2,
      culturalIdentity: "Japanese-American",
      languages: ["English", "Japanese"],
      faith: "Shinto",
      family: "individual" as const,
      immigration: "First generation",
      strengths: "Discipline, art practice, cultural rituals.",
      reason: "Postpartum mood support",
      insurance: "Oscar",
      memberId: "OSC-554466",
      scores: [
        { d: 12, m: 55, b: 62, n: 68, s: 58, c: 45 },
      ],
      rx: [],
      careplan: {
        clinicalGoals: "Postpartum monitoring and mood stabilization.",
        movementPlan: "Stroller walks 4x/week.",
        nutritionGoals: "Iron-rich foods; postpartum recovery meals.",
        spiritGrounding: "Weekly shrine visit; evening tea ritual.",
        supportNetwork: "Mother visiting from Japan; new-parents group.",
      },
      apptIn: 10,
    },
    {
      email: "carlos@example.com",
      name: "Carlos Mendez",
      pronouns: "he/him",
      dob: "1988-03-17",
      providerIdx: 2,
      culturalIdentity: "Salvadoran-American",
      languages: ["English", "Spanish"],
      faith: "Catholic",
      family: "couple" as const,
      immigration: "First generation",
      strengths: "Resilience, strong work ethic, faith.",
      reason: "PTSD from migration trauma",
      insurance: "First Health",
      memberId: "FH-002245",
      scores: [
        { d: 9, m: 42, b: 58, n: 60, s: 50, c: 65 },
        { d: 40, m: 38, b: 55, n: 58, s: 48, c: 62 },
      ],
      rx: [{ domain: "Spirit", service: "Spiritual Care", rationale: "Faith-based grounding pairs with trauma-focused therapy.", days: 90, ago: 10 }],
      careplan: {
        clinicalGoals: "Trauma-focused therapy. Reduce hyperarousal symptoms.",
        movementPlan: "Soccer with friends Sunday. Walking commute.",
        nutritionGoals: "Reduce alcohol; consistent meals.",
        spiritGrounding: "Sunday Mass; nightly rosary.",
        supportNetwork: "Wife, brother, parish community.",
      },
      apptIn: 4,
    },
    {
      email: "aisha@example.com",
      name: "Aisha Mohammed",
      pronouns: "she/her",
      dob: "2000-12-04",
      providerIdx: 1,
      culturalIdentity: "Somali-American Muslim",
      languages: ["English", "Somali", "Arabic"],
      faith: "Islam",
      family: "multigenerational" as const,
      immigration: "First generation",
      strengths: "Faith, community, academic drive.",
      reason: "College stress, identity",
      insurance: "Beacon Health",
      memberId: "BH-7766",
      scores: [
        { d: 5, m: 58, b: 72, n: 68, s: 80, c: 60 },
      ],
      rx: [],
      careplan: {
        clinicalGoals: "Academic stress management. Identity exploration.",
        movementPlan: "Campus gym 3x/week.",
        nutritionGoals: "Halal meal prep on Sundays.",
        spiritGrounding: "Five daily prayers. Friday Jummah.",
        supportNetwork: "Family, Muslim Students Association.",
      },
      apptIn: 12,
    },
    {
      email: "jordan@example.com",
      name: "Jordan Lee",
      pronouns: "they/them",
      dob: "1995-08-22",
      providerIdx: 2,
      culturalIdentity: "Mixed (Chinese-American & White)",
      languages: ["English", "Mandarin"],
      faith: "Spiritual / not religious",
      family: "individual" as const,
      immigration: "Second generation",
      strengths: "Creative practice, queer chosen family.",
      reason: "Anxiety, identity work",
      insurance: "Cigna",
      memberId: "CIG-882203",
      scores: [
        { d: 18, m: 62, b: 58, n: 65, s: 70, c: 75 },
      ],
      rx: [{ domain: "Mind", service: "Individual Therapy", rationale: "Continue weekly therapy with cultural identity focus.", days: 90, ago: 18 }],
      careplan: {
        clinicalGoals: "Reduce anxiety. Continue identity exploration.",
        movementPlan: "Pilates 2x/week. Climbing gym Saturday.",
        nutritionGoals: "Continue plant-forward diet.",
        spiritGrounding: "Daily journaling; monthly artist's circle.",
        supportNetwork: "Queer chosen family; sibling.",
      },
      apptIn: 6,
    },
    {
      email: "deja@example.com",
      name: "Deja Williams",
      pronouns: "she/her",
      dob: "2003-01-19",
      providerIdx: 0,
      culturalIdentity: "African-American",
      languages: ["English"],
      faith: "Christian",
      family: "individual" as const,
      immigration: "Established",
      strengths: "Strong friendships, music as therapy.",
      reason: "Depression, college transition",
      insurance: "Aetna",
      memberId: "AET-200340",
      scores: [
        { d: 32, m: 38, b: 50, n: 55, s: 42, c: 60 },
      ],
      rx: [],
      careplan: {
        clinicalGoals: "Address depression. Build daily structure.",
        movementPlan: "Dance class 2x/week.",
        nutritionGoals: "Eat at consistent times.",
        spiritGrounding: "Worship Sunday; gospel playlist mornings.",
        supportNetwork: "Best friend, mom, sorority sisters.",
      },
      apptIn: 1,
    },
  ];

  for (const ps of patientsSeed) {
    const [u] = await db
      .insert(users)
      .values({ email: ps.email, passwordHash, name: ps.name, role: "patient", practiceId })
      .returning();
    const prov = providerRecords[ps.providerIdx];
    const [pat] = await db
      .insert(patients)
      .values({
        userId: u.id,
        practiceId,
        assignedProviderId: prov.id,
        pronouns: ps.pronouns,
        dateOfBirth: ps.dob,
        insuranceCarrier: ps.insurance,
        insuranceMemberId: ps.memberId,
        reasonForVisit: ps.reason,
        culturalIdentity: ps.culturalIdentity,
        languages: ps.languages,
        faithTradition: ps.faith,
        familyStructure: ps.family,
        immigrationHistory: ps.immigration,
        culturalStrengths: ps.strengths,
        matchPreference: "yes",
      })
      .returning();

    await db.insert(carePlans).values({
      patientId: pat.id,
      practiceId,
      ...ps.careplan,
    });

    for (const s of ps.scores) {
      await db.insert(wellnessCheckins).values({
        patientId: pat.id,
        providerId: prov.id,
        practiceId,
        visitDate: daysAgo(s.d),
        mindScore: s.m,
        bodyScore: s.b,
        nutritionScore: s.n,
        spiritScore: s.s,
        communityScore: s.c,
      });
    }

    for (const r of ps.rx) {
      await db.insert(wellnessRx).values({
        patientId: pat.id,
        providerId: prov.id,
        practiceId,
        domain: r.domain,
        serviceType: r.service,
        rationale: r.rationale,
        validDays: r.days,
        issuedDate: daysAgo(r.ago),
        status: "active",
      });
    }

    if (ps.apptIn > 0) {
      await db.insert(appointments).values({
        patientId: pat.id,
        providerId: prov.id,
        practiceId,
        scheduledFor: daysAhead(ps.apptIn),
        reason: "Follow-up",
      });
    }
  }

  console.log("Seed complete.");
}

async function main() {
  await seed();
  await seedContent();
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
