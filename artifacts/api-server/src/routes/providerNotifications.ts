import { Router, type IRouter } from "express";
import {
  db, providerNotifications, patients, providers, users, messages,
} from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { getProviderForUser } from "../lib/scope";

const router: IRouter = Router();

router.get("/provider-notifications", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const prov = await getProviderForUser(u);
  if (!prov) return res.status(404).json({ error: "Provider not found" });

  const rows = await db
    .select({
      id: providerNotifications.id,
      type: providerNotifications.type,
      message: providerNotifications.message,
      patientFirstName: providerNotifications.patientFirstName,
      patientId: providerNotifications.patientId,
      isRead: providerNotifications.isRead,
      celebrated: providerNotifications.celebrated,
      createdAt: providerNotifications.createdAt,
    })
    .from(providerNotifications)
    .where(eq(providerNotifications.providerId, prov.id))
    .orderBy(desc(providerNotifications.createdAt))
    .limit(30);

  return res.json(rows);
});

router.put("/provider-notifications/:id/read", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const prov = await getProviderForUser(u);
  if (!prov) return res.status(404).json({ error: "Provider not found" });

  await db
    .update(providerNotifications)
    .set({ isRead: true })
    .where(and(eq(providerNotifications.id, req.params.id), eq(providerNotifications.providerId, prov.id)));

  return res.json({ ok: true });
});

router.put("/provider-notifications/read-all", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const prov = await getProviderForUser(u);
  if (!prov) return res.status(404).json({ error: "Provider not found" });

  await db
    .update(providerNotifications)
    .set({ isRead: true })
    .where(eq(providerNotifications.providerId, prov.id));

  return res.json({ ok: true });
});

router.post("/provider-notifications/:id/celebrate", requireAuth, requireRole("provider", "admin"), async (req, res) => {
  const u = req.user!;
  const prov = await getProviderForUser(u);
  if (!prov) return res.status(404).json({ error: "Provider not found" });

  const [notif] = await db
    .select()
    .from(providerNotifications)
    .where(and(eq(providerNotifications.id, req.params.id), eq(providerNotifications.providerId, prov.id)))
    .limit(1);

  if (!notif) return res.status(404).json({ error: "Notification not found" });
  if (notif.celebrated) return res.status(409).json({ error: "Already celebrated" });

  const [provUser] = await db
    .select({ userId: providers.userId, name: users.name })
    .from(providers)
    .innerJoin(users, eq(users.id, providers.userId))
    .where(eq(providers.id, prov.id))
    .limit(1);

  const body =
    `Hi ${notif.patientFirstName}! 🎉 Your care team just saw your latest wellness milestone and we are so proud of you. Keep up the incredible work — every step counts. We look forward to celebrating more with you at your next visit!`;

  await db.insert(messages).values({
    patientId: notif.patientId,
    fromUserId: provUser!.userId,
    body,
  });

  await db
    .update(providerNotifications)
    .set({ celebrated: true, isRead: true })
    .where(eq(providerNotifications.id, notif.id));

  return res.json({ ok: true, message: body });
});

export default router;
