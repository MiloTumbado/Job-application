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
  const respondedApps = apps.filter((a) => a.status !== ApplicationStatus.APPLIED || a.firstContactAt);
  const responseRate = total > 0 ? Number(((respondedApps.length / total) * 100).toFixed(1)) : 0;

  const responseDays = apps
    .filter((a) => a.firstContactAt)
    .map((a) => {
      const milliseconds = a.firstContactAt!.getTime() - a.appliedAt.getTime();
      return Math.max(0, milliseconds / (1000 * 60 * 60 * 24));
    });
  const avgResponseDays = responseDays.length > 0 ? Number((responseDays.reduce((sum, days) => sum + days, 0) / responseDays.length).toFixed(1)) : null;

  const monthMap = new Map<string, number>();
  for (const app of apps) {
    const key = `${app.appliedAt.getUTCFullYear()}-${String(app.appliedAt.getUTCMonth() + 1).padStart(2, "0")}`;
    monthMap.set(key, (monthMap.get(key) ?? 0) + 1);
  }

  const monthly = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, count]) => ({ month, count }));

  const platformMap = new Map<string, number>();
  for (const app of respondedApps) {
    const key = app.platform?.trim() || "Unknown";
    platformMap.set(key, (platformMap.get(key) ?? 0) + 1);
  }

  const platformResponses = Array.from(platformMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([platform, count]) => ({ platform, count }));

  return res.json({ total, inProgress, interviews, offers, responseRate, avgResponseDays, monthly, platformResponses });
});

export default router;
