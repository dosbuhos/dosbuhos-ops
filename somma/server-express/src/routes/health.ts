import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  try {
    await db.execute(sql`select 1`);
    res.json({ status: "ok", db: "ok" });
  } catch (err) {
    logger.error({ err }, "Health check DB query failed");
    res.status(503).json({ status: "degraded", db: "down" });
  }
});

router.get("/health", async (_req, res) => {
  try {
    await db.execute(sql`select 1`);
    res.json({ status: "ok", db: "ok" });
  } catch (err) {
    logger.error({ err }, "Health check DB query failed");
    res.status(503).json({ status: "degraded", db: "down" });
  }
});

export default router;
