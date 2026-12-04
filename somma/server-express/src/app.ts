import express, { type Express, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { env } from "./lib/env";

const app: Express = express();

// Trust the Replit proxy / any reverse proxy in front of the service so that
// req.ip and rate-limit IP-based logic see the original client address.
app.set("trust proxy", 1);

// Disable ETag generation: every /api response is per-user dynamic data.
// ETags + missing Cache-Control let browsers and the reverse proxy revalidate
// and reuse cached bodies (e.g. /api/auth/me), which can leak one user's
// session data into another session after login/signup.
app.set("etag", false);

app.use(
  helmet({
    contentSecurityPolicy: false, // SPA is served separately by the proxy.
    crossOriginEmbedderPolicy: false,
  }),
);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

// CORS: in production lock to FRONTEND_URL (and any extra Replit domains);
// in development reflect the request origin to keep the iframe preview happy.
const allowList = new Set<string>();
if (env.FRONTEND_URL) allowList.add(env.FRONTEND_URL);
for (const d of (process.env.REPLIT_DOMAINS ?? "").split(",").map(s => s.trim()).filter(Boolean)) {
  allowList.add(`https://${d}`);
}
if (env.isProduction && allowList.size === 0) {
  logger.error(
    "CORS allowlist is empty in production. Set FRONTEND_URL or REPLIT_DOMAINS. All cross-origin requests will be rejected until configured.",
  );
}
app.use(
  cors({
    origin(origin, cb) {
      // Same-origin / non-browser requests (no Origin header) are always allowed.
      if (!origin) return cb(null, true);
      // In development, reflect any origin so the Replit iframe preview works.
      if (!env.isProduction) return cb(null, true);
      // In production, fail closed: only origins in the allowlist may pass.
      if (allowList.has(origin)) return cb(null, true);
      return cb(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Intenta de nuevo más tarde." },
});

// Never cache API responses anywhere (browser, proxy, CDN). All /api data is
// per-user and auth-dependent; a shared cache serving one user's response to
// another manifests as "logged in as someone else" after signup/login.
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

app.use("/api/auth", authLimiter);
app.use("/api", generalLimiter);

app.use("/api", router);

// 404 handler for /api/* paths so unknown endpoints return JSON.
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Centralised error handler. Logs full error server-side, returns minimal info
// to the client so we never leak stack traces or internal details in prod.
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const e = err as { status?: number; statusCode?: number; message?: string; expose?: boolean };
  const status = e?.status ?? e?.statusCode ?? 500;
  req.log?.error({ err }, "Unhandled error");
  if (res.headersSent) return;
  const message =
    status < 500 && e?.message ? e.message : "Internal server error";
  res.status(status).json({ error: message });
});

export default app;
