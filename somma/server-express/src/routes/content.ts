import { Router } from "express";
import { requireAuth, requireAdmin } from "../middlewares/auth";
import {
  parseContent,
  validateContent,
  countContent,
} from "../lib/markdown-parser";
import { getCurrentContent, publishContent } from "../lib/content-store";
import { UploadContentBody } from "@workspace/api-zod";

const router = Router();

router.get("/content", requireAuth, async (_req, res): Promise<void> => {
  const md = await getCurrentContent();
  const parsed = parseContent(md);
  res.json(parsed);
});

router.get("/content/download", requireAuth, requireAdmin, async (_req, res): Promise<void> => {
  const md = await getCurrentContent();
  res.setHeader("Content-Type", "text/markdown");
  res.setHeader("Content-Disposition", 'attachment; filename="training-content.md"');
  res.send(md);
});

router.post("/content/upload", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const parsed = UploadContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", missingSections: [] });
    return;
  }

  const { content } = parsed.data;
  const validation = validateContent(content);

  if (!validation.valid) {
    res.status(400).json({
      error: "Validation failed — required sections are missing",
      missingSections: validation.missingSections,
    });
    return;
  }

  const counts = countContent(content);

  res.json({
    valid: true,
    ...counts,
    errors: [],
  });
});

router.post("/content/confirm-import", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const parsed = UploadContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", missingSections: [] });
    return;
  }

  const { content } = parsed.data;
  const validation = validateContent(content);

  if (!validation.valid) {
    res.status(400).json({
      error: "Validation failed — required sections are missing",
      missingSections: validation.missingSections,
    });
    return;
  }

  await publishContent(content, req.user?.id ?? null);
  res.json({ ok: true });
});

export default router;
