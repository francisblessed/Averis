import { db, users, marketplaceProviders } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword } from "./lib/auth";

async function seedMarketplace() {
  console.log("Seeding marketplace demo providers...");

  const existing = await db.select().from(marketplaceProviders)
    .where(eq(marketplaceProviders.status, "verified"));

  if (existing.length > 0) {
    console.log(`Already have ${existing.length} verified marketplace providers — skipping.`);
    return;
  }

  const passwordHash = await hashPassword("password");

  const demos = [
    {
      email: "amara@demo.provider",
      name: "Dr. Amara Okonkwo",
      profile: {
        displayName: "Dr. Amara Okonkwo",
        legalName: "Dr. Amara Chinyere Okonkwo",
        accountType: "individual",
        availabilityStatus: "accepting",
        providerType: "Licensed Clinical Social Worker (LCSW)",
        bio: "I help Black women and women of color navigate anxiety, burnout, relationship stress, and the emotional toll of systemic racism. My approach is warm, direct, and rooted in cultural affirmation.",
        whyIDoThis: "Growing up as a first-generation Nigerian-American, I watched family members carry their pain in silence. I became a therapist to hold space for those who were never given permission to be seen.",
        culturalApproach: "I center the lived experiences of BIPOC clients — working within, not against, their cultural frameworks. I integrate African proverbs, ancestral wisdom, and somatic awareness into evidence-based treatment.",
        languagesSpoken: ["English", "Igbo", "Yoruba"],
        specializations: ["Anxiety", "Depression", "Trauma / PTSD", "Burnout", "Cultural identity"],
        sessionFormats: ["Telehealth", "In-person"],
        ageGroupsServed: ["Adults (18-64)", "Older Adults (65+)"],
        communitiesServed: ["Black / African American", "African Immigrant", "Nigerian", "Women of Color"],
        feeRange: "$175-$225 / session",
        insuranceAccepted: ["Aetna", "Blue Cross Blue Shield", "Self-pay"],
        practiceLocation: "Atlanta, GA",
        avgSessionLength: "50 min",
        acceptsWellnessRx: true,
        credentialDocUrl: "https://example.com/amara-lcsw-cert.pdf",
        credentialDocType: "LCSW License",
        idDocUrl: "https://example.com/amara-id.pdf",
        idDocType: "Passport",
        agreementConductSigned: true,
        agreementCulturalSigned: true,
        agreementWellnessRxSigned: true,
        agreementTosSigned: true,
        agreementPrivacySigned: true,
        status: "verified" as const,
        verificationTier: "fully_verified",
        autoCheckResults: { npiValid: true, licenseFormatValid: true, duplicateFree: true, headshotPresent: true, allFieldsComplete: true },
        publicProfileLinks: { psychologyToday: "https://psychologytoday.com", linkedin: "https://linkedin.com/in/amara-okonkwo" },
      },
    },
    {
      email: "marcus@demo.provider",
      name: "Marcus DeLeon, LPC",
      profile: {
        displayName: "Marcus DeLeon, LPC",
        legalName: "Marcus Antonio DeLeon",
        accountType: "individual",
        availabilityStatus: "accepting",
        providerType: "Licensed Professional Counselor (LPC)",
        bio: "I specialize in men's mental health — particularly for Latino and Black men who have been told to be strong. I offer a space where emotional honesty is not only safe but celebrated.",
        whyIDoThis: "After losing a friend to suicide who never asked for help, I dedicated my practice to making therapy approachable for men conditioned to suffer in silence.",
        culturalApproach: "Machismo culture shapes how men seek care. I work within that reality — I do not pathologize masculinity, I help men expand what it can look like.",
        languagesSpoken: ["English", "Spanish"],
        specializations: ["Depression", "Anxiety", "Relationship issues", "ADHD / ADD", "Burnout"],
        sessionFormats: ["Telehealth", "Hybrid (both)"],
        ageGroupsServed: ["Teens (13-17)", "Adults (18-64)"],
        communitiesServed: ["Latino / Hispanic", "Black / African American", "LGBTQ+", "Men"],
        feeRange: "$140-$180 / session",
        insuranceAccepted: ["Cigna", "United", "Self-pay"],
        practiceLocation: "Houston, TX",
        avgSessionLength: "55 min",
        acceptsWellnessRx: true,
        credentialDocUrl: "https://example.com/marcus-lpc-cert.pdf",
        credentialDocType: "LPC License",
        agreementConductSigned: true,
        agreementCulturalSigned: true,
        agreementWellnessRxSigned: true,
        agreementTosSigned: true,
        agreementPrivacySigned: true,
        status: "verified" as const,
        verificationTier: "credential_verified",
        autoCheckResults: { npiValid: false, licenseFormatValid: true, duplicateFree: true, headshotPresent: false, allFieldsComplete: true },
        publicProfileLinks: { instagram: "https://instagram.com/marcus.lpc" },
      },
    },
    {
      email: "joy@demo.provider",
      name: "Sister Joy Mensah",
      profile: {
        displayName: "Sister Joy Mensah",
        legalName: "Joy Abena Mensah",
        accountType: "individual",
        availabilityStatus: "waitlist",
        providerType: "Faith-based Counselor",
        bio: "I offer faith-integrated counseling for Christian women navigating grief, infertility, identity crises, and the tension between spiritual expectations and real life.",
        whyIDoThis: "Faith is often the place Black women pour everything into — but never receive care back. I created a space where your faith is honored and you are cared for as a whole person.",
        culturalApproach: "I hold spiritual pain alongside psychological pain without forcing resolution. I believe God is big enough to hold doubt, grief, and complicated feelings.",
        languagesSpoken: ["English", "Twi", "Haitian Creole"],
        specializations: ["Grief & loss", "Anxiety", "Spiritual crisis", "Relationship issues"],
        sessionFormats: ["Telehealth", "Group sessions"],
        ageGroupsServed: ["Adults (18-64)", "Older Adults (65+)"],
        communitiesServed: ["Black / African American", "Afro-Caribbean", "Christian community", "Women"],
        feeRange: "$95-$130 / session",
        insuranceAccepted: ["Self-pay", "Sliding scale"],
        practiceLocation: "Brooklyn, NY",
        avgSessionLength: "60 min",
        acceptsWellnessRx: true,
        agreementConductSigned: true,
        agreementCulturalSigned: true,
        agreementWellnessRxSigned: false,
        agreementTosSigned: true,
        agreementPrivacySigned: true,
        status: "verified" as const,
        verificationTier: "self_reported",
        autoCheckResults: { npiValid: false, licenseFormatValid: false, duplicateFree: true, headshotPresent: false, allFieldsComplete: true },
        publicProfileLinks: { website: "https://joyofwholeness.com" },
      },
    },
    {
      email: "priya@demo.provider",
      name: "Dr. Priya Nair, PhD",
      profile: {
        displayName: "Dr. Priya Nair, PhD",
        legalName: "Priya Kavitha Nair",
        accountType: "individual",
        availabilityStatus: "accepting",
        providerType: "Licensed Clinical Psychologist (PhD / PsyD)",
        bio: "South Asian mental health is often invisible in mainstream spaces. I help South Asian women and families navigate perfectionism, intergenerational trauma, immigration stress, and relationship dynamics shaped by family expectations.",
        whyIDoThis: "As a South Asian woman in psychology, I know firsthand how isolating it can feel when no one in the room looks like you or understands your family system.",
        culturalApproach: "I integrate mindfulness traditions from South Asian culture alongside CBT and psychodynamic approaches. I speak the language of family duty and individual wellbeing.",
        languagesSpoken: ["English", "Hindi", "Tamil"],
        specializations: ["Anxiety", "Trauma / PTSD", "Depression", "Relationship issues", "Burnout"],
        sessionFormats: ["Telehealth"],
        ageGroupsServed: ["Adults (18-64)"],
        communitiesServed: ["South Asian", "Indian / Indian-American", "First-generation immigrants", "Women"],
        feeRange: "$200-$260 / session",
        insuranceAccepted: ["Aetna", "Cigna", "Self-pay"],
        practiceLocation: "San Jose, CA",
        avgSessionLength: "50 min",
        acceptsWellnessRx: true,
        credentialDocUrl: "https://example.com/priya-phd-cert.pdf",
        credentialDocType: "PhD License",
        idDocUrl: "https://example.com/priya-id.pdf",
        idDocType: "Driver License",
        agreementConductSigned: true,
        agreementCulturalSigned: true,
        agreementWellnessRxSigned: true,
        agreementTosSigned: true,
        agreementPrivacySigned: true,
        status: "verified" as const,
        verificationTier: "fully_verified",
        autoCheckResults: { npiValid: true, licenseFormatValid: true, duplicateFree: true, headshotPresent: true, allFieldsComplete: true },
        publicProfileLinks: { psychologyToday: "https://psychologytoday.com/priya", linkedin: "https://linkedin.com" },
      },
    },
    {
      email: "tameika@demo.provider",
      name: "Coach Tameika Broussard",
      profile: {
        displayName: "Coach Tameika Broussard",
        legalName: "Tameika Layla Broussard",
        accountType: "individual",
        availabilityStatus: "not_accepting",
        providerType: "Life Coach (ICF certified)",
        bio: "I help Black professional women in corporate spaces reclaim their ambition, boundaries, and joy — without sacrificing their identity to fit in.",
        whyIDoThis: "I spent 15 years in corporate America code-switching and shrinking myself. Coaching saved me. Now I help other women stop playing small.",
        culturalApproach: "I center the intersection of race, gender, and workplace dynamics in every coaching engagement. Corporate is not neutral — and your strategy should not be either.",
        languagesSpoken: ["English"],
        specializations: ["Burnout", "Depression", "Relationship issues", "Anxiety"],
        sessionFormats: ["Telehealth", "Group sessions"],
        ageGroupsServed: ["Adults (18-64)"],
        communitiesServed: ["Black / African American", "Professional women", "First-generation professionals"],
        feeRange: "$125-$165 / 45 min session",
        insuranceAccepted: ["Self-pay"],
        practiceLocation: "Remote / Nationwide",
        avgSessionLength: "45 min",
        acceptsWellnessRx: false,
        credentialDocUrl: "https://example.com/tameika-icf.pdf",
        credentialDocType: "ICF Coaching Certificate",
        agreementConductSigned: true,
        agreementCulturalSigned: true,
        agreementWellnessRxSigned: false,
        agreementTosSigned: true,
        agreementPrivacySigned: true,
        status: "verified" as const,
        verificationTier: "credential_verified",
        autoCheckResults: { npiValid: false, licenseFormatValid: true, duplicateFree: true, headshotPresent: false, allFieldsComplete: true },
        publicProfileLinks: { instagram: "https://instagram.com/coachtameika", linkedin: "https://linkedin.com" },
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
    console.log(`Seeded: ${demo.name}`);
  }

  console.log(`Done! Seeded ${demos.length} demo marketplace providers.`);
}

seedMarketplace().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
