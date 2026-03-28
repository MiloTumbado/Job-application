import { ApplicationStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

const router = Router();

const statusValues = Object.values(ApplicationStatus);

const vacancyLinkSchema = z
  .string()
  .url()
  .refine((value) => {
    const lower = value.toLowerCase();
    return lower.startsWith("http://") || lower.startsWith("https://");
  }, "Link must start with http:// or https://");

const createSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.APPLIED),
  platform: z.string().optional().nullable(),
  appliedAt: z.string(),
  followUpAt: z.string().optional().nullable(),
  firstContactAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  link: vacancyLinkSchema.optional().nullable()
});

const updateSchema = createSchema.partial();

router.get("/", async (req, res) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const statusQuery = req.query.status as string | undefined;
  const statusFilter = statusQuery && statusQuery !== "ALL" ? statusQuery : undefined;

  if (statusFilter && !statusValues.includes(statusFilter as ApplicationStatus)) {
    return res.status(400).json({ message: "Invalid status filter" });
  }

  const applications = await prisma.application.findMany({
    where: {
      userId,
      ...(statusFilter
        ? {
            status: statusFilter as ApplicationStatus
          }
        : {})
    },
    orderBy: { appliedAt: "desc" }
  });

  return res.json(applications);
});

router.post("/", async (req, res) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid payload", errors: parsed.error.flatten() });
  }

  const app = await prisma.application.create({
    data: {
      company: parsed.data.company,
      role: parsed.data.role,
      status: parsed.data.status,
      platform: parsed.data.platform,
      appliedAt: new Date(parsed.data.appliedAt),
      followUpAt: parsed.data.followUpAt ? new Date(parsed.data.followUpAt) : null,
      firstContactAt: parsed.data.firstContactAt ? new Date(parsed.data.firstContactAt) : null,
      notes: parsed.data.notes,
      link: parsed.data.link,
      userId
    }
  });

  return res.status(201).json(app);
});

router.patch("/:id", async (req, res) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid payload", errors: parsed.error.flatten() });
  }

  const existing = await prisma.application.findFirst({ where: { id: req.params.id, userId } });
  if (!existing) {
    return res.status(404).json({ message: "Application not found" });
  }

  const updated = await prisma.application.update({
    where: { id: req.params.id },
    data: {
      ...(parsed.data.company !== undefined ? { company: parsed.data.company } : {}),
      ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.platform !== undefined ? { platform: parsed.data.platform } : {}),
      ...(parsed.data.appliedAt !== undefined ? { appliedAt: new Date(parsed.data.appliedAt) } : {}),
      ...(parsed.data.followUpAt !== undefined
        ? { followUpAt: parsed.data.followUpAt ? new Date(parsed.data.followUpAt) : null }
        : {}),
      ...(parsed.data.firstContactAt !== undefined
        ? { firstContactAt: parsed.data.firstContactAt ? new Date(parsed.data.firstContactAt) : null }
        : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      ...(parsed.data.link !== undefined ? { link: parsed.data.link } : {})
    }
  });

  return res.json(updated);
});

router.delete("/:id", async (req, res) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const existing = await prisma.application.findFirst({ where: { id: req.params.id, userId } });
  if (!existing) {
    return res.status(404).json({ message: "Application not found" });
  }

  await prisma.application.delete({ where: { id: req.params.id } });
  return res.status(204).send();
});

export default router;
