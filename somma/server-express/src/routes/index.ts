import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import contentRouter from "./content";
import progressRouter from "./progress";
import adminRouter from "./admin";
import adminUsersRouter from "./admin-users";
import leaderboardRouter from "./leaderboard";
import activityRouter from "./activity";
import tableReadingRouter from "./table-reading";
import integrationsRouter from "./integrations";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(contentRouter);
router.use(progressRouter);
router.use(adminRouter);
router.use(adminUsersRouter);
router.use(leaderboardRouter);
router.use(activityRouter);
router.use(tableReadingRouter);
router.use(integrationsRouter);

export default router;
