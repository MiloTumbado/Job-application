import { ApplicationStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

const router = Router();

const createSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.APPLIED),
  platform: z.string().optional().nullable(),
  appliedAt: z.string(),
  notes: z.string().optional().nullable(),
  link: z.string().url().optional().nullable()
});

const updateSchema = createSchema.partial();

router.get("/", async (req, res) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const statusQuery = req.query.status as string | undefined;

  const applications = await prisma.application.findMany({
    where: {
      userId,
      ...(statusQuery && statusQuery !== "ALL"
        ? {
            status: statusQuery as ApplicationStatus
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
      ...parsed.data,
      appliedAt: new Date(parsed.data.appliedAt),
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
      ...parsed.data,
      ...(parsed.data.appliedAt ? { appliedAt: new Date(parsed.data.appliedAt) } : {})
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
