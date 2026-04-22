import { db, users, marketplaceProviders } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword } from "./lib/auth";

async function seedPending() {
  console.log("Seeding pending marketplace demo applications...");

  const existing = await db.select().from(marketplaceProviders)
    .where(eq(marketplaceProviders.status, "pending"));

  if (existing.length > 0) {
    console.log(`Already have ${existing.length} pending applications — skipping.`);
    return;
  }

  const passwordHash = await hashPassword("password");

  const demos = [
    {
      email: "keyon@demo.applicant",
      name: "Dr. Keyon Baptiste",
      profile: {
        displayName: "Dr. Keyon Baptiste",
        legalName: "Keyon Andre Baptiste",
        accountType: "individual",
        providerType: "Psychiatrist (MD / DO)",
        bio: "I am a board-certified psychiatrist with a focus on culturally competent care for the Black community. I combine medication management with a trauma-informed lens.",
        whyIDoThis: "There are not enough Black psychiatrists. I am one, and I take that responsibility seriously.",
        culturalApproach: "I see the whole person — their history, their community, their spirituality — not just their symptoms.",
        languagesSpoken: ["English"],
        specializations: ["Depression", "Anxiety", "Trauma / PTSD", "ADHD / ADD"],
        sessionFormats: ["Telehealth", "In-person"],
        ageGroupsServed: ["Adults (18-64)", "Older Adults (65+)"],
        communitiesServed: ["Black / African American", "Afro-Caribbean", "Veterans"],
        feeRange: "$250-$350 / session",
        insuranceAccepted: ["Aetna", "BCBS", "Cigna", "Self-pay"],
        practiceLocation: "New Orleans, LA",
        avgSessionLength: "45 min",
        acceptsWellnessRx: true,
        npiNumber: "1234567890",
        licenseNumber: "LA-MD-00123",
        issuingOrganization: "Louisiana State Board of Medical Examiners",
        statesOfPractice: ["LA", "TX"],
        yearsInPractice: 12,
        credentialDocUrl: "https://example.com/keyon-md.pdf",
        credentialDocType: "Medical License",
        idDocUrl: "https://example.com/keyon-id.pdf",
        idDocType: "Passport",
        agreementConductSigned: true,
        agreementCulturalSigned: true,
        agreementWellnessRxSigned: true,
        agreementTosSigned: true,
        agreementPrivacySigned: true,
        status: "pending" as const,
        verificationTier: "pending",
        onboardingStep: 9,
        submittedAt: new Date(),
        autoCheckResults: { npiValid: true, licenseFormatValid: true, duplicateFree: true, headshotPresent: false, allFieldsComplete: true },
        publicProfileLinks: { psychologyToday: "https://psychologytoday.com/keyon" },
        providerReferences: [
          { name: "Dr. Sandra Chu", email: "schu@example.org", relationship: "Colleague / Collaborating physician" },
          { name: "Dr. Marcus Webb", email: "mwebb@example.org", relationship: "Residency supervisor" },
        ],
      },
    },
    {
      email: "leila@demo.applicant",
      name: "Leila Rahmani, RD",
      profile: {
        displayName: "Leila Rahmani, RD",
        legalName: "Leila Yasmin Rahmani",
        accountType: "individual",
        providerType: "Registered Dietitian / Nutritionist (RD / RDN)",
        bio: "I help Middle Eastern and South Asian women break the cycle of diet culture, reconnect with ancestral foods, and build a sustainable, joyful relationship with eating.",
        whyIDoThis: "Growing up Iranian-American, I was told my family's food was fattening. It took years to unlearn that shame. I help others do the same, faster.",
        culturalApproach: "Food is cultural identity. I never ask clients to abandon the flavors and traditions that connect them to their heritage.",
        languagesSpoken: ["English", "Farsi"],
        specializations: ["Eating disorders", "Chronic pain", "Burnout", "Anxiety"],
        sessionFormats: ["Telehealth"],
        ageGroupsServed: ["Teens (13-17)", "Adults (18-64)"],
        communitiesServed: ["Middle Eastern", "Iranian / Persian", "South Asian", "Women"],
        feeRange: "$150-$190 / session",
        insuranceAccepted: ["Aetna", "Self-pay", "Sliding scale"],
        practiceLocation: "Los Angeles, CA",
        avgSessionLength: "55 min",
        acceptsWellnessRx: true,
        licenseNumber: "CA-RD-55234",
        issuingOrganization: "Commission on Dietetic Registration",
        statesOfPractice: ["CA"],
        yearsInPractice: 7,
        credentialDocUrl: "https://example.com/leila-rd.pdf",
        credentialDocType: "Registered Dietitian License",
        agreementConductSigned: true,
        agreementCulturalSigned: true,
        agreementWellnessRxSigned: true,
        agreementTosSigned: true,
        agreementPrivacySigned: true,
        status: "pending" as const,
        verificationTier: "pending",
        onboardingStep: 9,
        submittedAt: new Date(),
        autoCheckResults: { npiValid: false, licenseFormatValid: true, duplicateFree: true, headshotPresent: false, allFieldsComplete: true },
        publicProfileLinks: { instagram: "https://instagram.com/leilaeats", website: "https://leilanutrition.com" },
        providerReferences: [
          { name: "Dr. Amir Nazari", email: "anazari@example.org", relationship: "Supervising physician" },
        ],
      },
    },
  ];

  for (const demo of demos) {
    const [user] = await db.insert(users).values({
      email: demo.email,
      passwordHash,
      name: demo.name,
      role: "marketplace_provider",
    }).returning();

    await db.insert(marketplaceProviders).values({
      userId: user.id,
      email: demo.email,
      ...demo.profile,
    } as any);
    console.log(`Seeded pending: ${demo.name}`);
  }

  console.log(`Done! Seeded ${demos.length} pending applications.`);
}

seedPending().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
