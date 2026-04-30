import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import patientsRouter from "./patients";
import clinicalRouter from "./clinical";
import dashboardRouter from "./dashboard";
import visitsRouter from "./visits";
import wellnessContentRouter from "./wellness-content";
import journalRouter from "./journal";
import activitiesRouter from "./activities";
import providerNotificationsRouter from "./providerNotifications";
import marketplaceRouter from "./marketplace";
import billingRouter from "./billing";
import packagesRouter from "./packages";
import adminBillingRouter from "./adminBilling";
import billingIntelligenceRouter from "./billing-intelligence";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(patientsRouter);
router.use(clinicalRouter);
router.use(dashboardRouter);
router.use(visitsRouter);
router.use(wellnessContentRouter);
router.use(journalRouter);
router.use(activitiesRouter);
router.use(providerNotificationsRouter);
router.use(marketplaceRouter);
router.use(billingRouter);
router.use(packagesRouter);
router.use(adminBillingRouter);
router.use(billingIntelligenceRouter);
router.use(aiRouter);

export default router;
