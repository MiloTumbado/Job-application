import { ApplicationStatus } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.get("/stats", async (req, res) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const apps = await prisma.application.findMany({ where: { userId } });

  const total = apps.length;
  const inProgress = apps.filter((a) => a.status === ApplicationStatus.APPLIED || a.status === ApplicationStatus.INTERVIEW).length;
  const interviews = apps.filter((a) => a.status === ApplicationStatus.INTERVIEW).length;
  const offers = apps.filter((a) => a.status === ApplicationStatus.OFFER).length;

  const monthMap = new Map<string, number>();
  for (const app of apps) {
    const key = `${app.appliedAt.getUTCFullYear()}-${String(app.appliedAt.getUTCMonth() + 1).padStart(2, "0")}`;
    monthMap.set(key, (monthMap.get(key) ?? 0) + 1);
  }

  const monthly = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, count]) => ({ month, count }));

  return res.json({ total, inProgress, interviews, offers, monthly });
});

export default router;
