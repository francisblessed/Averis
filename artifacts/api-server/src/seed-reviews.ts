import { db, patients, marketplaceProviders, marketplaceProviderReviews } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seedReviews() {
  console.log("Seeding demo reviews...");

  const existingReviews = await db.select().from(marketplaceProviderReviews).limit(1);
  if (existingReviews.length > 0) {
    console.log("Reviews already seeded — skipping.");
    return;
  }

  const allPatients = await db.select().from(patients).limit(3);
  const allProviders = await db.select({ id: marketplaceProviders.id, displayName: marketplaceProviders.displayName }).from(marketplaceProviders).where(eq(marketplaceProviders.status, "verified"));

  if (allPatients.length === 0 || allProviders.length === 0) {
    console.log("No patients or providers found — skipping reviews seed.");
    return;
  }

  const reviewTemplates = [
    { overall: 5, cultural: 5, recommend: true, text: "Absolutely life-changing experience. I finally found a therapist who truly sees me — my background, my family, my faith. I don't have to explain myself before every session.", pub: true },
    { overall: 5, cultural: 5, recommend: true, text: "As a first-generation immigrant, I had given up on therapy. This provider understood nuances I had never even vocalized. I felt deeply respected and seen.", pub: false },
    { overall: 4, cultural: 5, recommend: true, text: "The cultural competency here is unmatched. I've seen three other providers who all felt like they were reading from a textbook. This was different — warm, real, and affirming.", pub: true },
    { overall: 4, cultural: 4, recommend: true, text: "Very knowledgeable and easy to talk to. Telehealth sessions were seamless. Would definitely recommend to my community.", pub: false },
    { overall: 5, cultural: 5, recommend: true, text: "This provider validated experiences that I thought only I understood. The sessions were grounding and the Wellness Rx referral they gave me through Kel was perfect.", pub: true },
    { overall: 3, cultural: 4, recommend: true, text: "Good overall experience. Sometimes sessions felt a bit rushed, but the quality of care was excellent. Cultural awareness was definitely a strength.", pub: false },
    { overall: 5, cultural: 5, recommend: true, text: "I came in skeptical that any professional could understand my specific lived experience. I was wrong. This has been transformative.", pub: true },
    { overall: 4, cultural: 5, recommend: true, text: "Finally — a space where I don't have to code-switch. My cultural background was honored, not just acknowledged.", pub: false },
  ];

  let reviewCount = 0;
  for (let i = 0; i < allProviders.length; i++) {
    const provider = allProviders[i];
    const numReviews = Math.floor(Math.random() * 3) + 2;

    for (let j = 0; j < numReviews && j < allPatients.length; j++) {
      const template = reviewTemplates[(i * 2 + j) % reviewTemplates.length];
      const existing = await db.select().from(marketplaceProviderReviews).where(
        eq(marketplaceProviderReviews.marketplaceProviderId, provider.id)
      ).limit(1);

      if (existing.length >= numReviews) continue;

      try {
        await db.insert(marketplaceProviderReviews).values({
          patientId: allPatients[j % allPatients.length].id,
          marketplaceProviderId: provider.id,
          overallRating: template.overall,
          culturalRating: template.cultural,
          wouldRecommend: template.recommend,
          reviewText: template.text,
          isPublic: template.pub,
        });
        reviewCount++;
      } catch (e: any) {
        if (e?.cause?.code !== '23505') throw e;
      }
    }
    console.log(`Seeded reviews for: ${provider.displayName}`);
  }

  console.log(`Done! Seeded ${reviewCount} reviews.`);
}

seedReviews().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
