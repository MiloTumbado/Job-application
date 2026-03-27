import bcrypt from "bcryptjs";
import { ApplicationStatus, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const demoEmail = "demo@jobtracker.dev";
  const demoPasswordHash = await bcrypt.hash("Demo1234!", 10);

  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {
      name: "Demo User",
      passwordHash: demoPasswordHash
    },
    create: {
      email: demoEmail,
      name: "Demo User",
      passwordHash: demoPasswordHash
    }
  });

  await prisma.application.deleteMany({ where: { userId: user.id } });

  await prisma.application.createMany({
    data: [
      {
        userId: user.id,
        company: "Vercel",
        role: "Frontend Engineer",
        status: ApplicationStatus.INTERVIEW,
        platform: "LinkedIn",
        appliedAt: new Date("2026-03-24"),
        followUpAt: new Date("2026-03-28"),
        firstContactAt: new Date("2026-03-26"),
        notes: "Technical screen next week",
        link: "https://www.linkedin.com/jobs"
      },
      {
        userId: user.id,
        company: "Linear",
        role: "QA Automation",
        status: ApplicationStatus.APPLIED,
        platform: "Built In",
        appliedAt: new Date("2026-03-22"),
        followUpAt: new Date("2026-03-25"),
        notes: "Waiting response",
        link: "https://builtin.com"
      },
      {
        userId: user.id,
        company: "Rappi",
        role: "Full-Stack Dev",
        status: ApplicationStatus.OFFER,
        platform: "Get on Board",
        appliedAt: new Date("2026-03-18"),
        firstContactAt: new Date("2026-03-20"),
        notes: "Reviewing offer terms",
        link: "https://www.getonbrd.com"
      },
      {
        userId: user.id,
        company: "Stripe",
        role: "Frontend Intern",
        status: ApplicationStatus.REJECTED,
        platform: "LinkedIn",
        appliedAt: new Date("2026-03-15"),
        firstContactAt: new Date("2026-03-17"),
        notes: "No sponsorship available",
        link: "https://www.linkedin.com/jobs"
      },
      {
        userId: user.id,
        company: "Notion",
        role: "Frontend Engineer",
        status: ApplicationStatus.INTERVIEW,
        platform: "Wellfound",
        appliedAt: new Date("2026-03-14"),
        followUpAt: new Date("2026-03-21"),
        firstContactAt: new Date("2026-03-16"),
        notes: "AI interview completed",
        link: "https://wellfound.com"
      },
      {
        userId: user.id,
        company: "Fintual",
        role: "Full-Stack Junior",
        status: ApplicationStatus.APPLIED,
        platform: "Get on Board",
        appliedAt: new Date("2026-03-12"),
        followUpAt: new Date("2026-03-18"),
        notes: "",
        link: "https://www.getonbrd.com"
      }
    ]
  });

  console.log("Seed completado.");
  console.log(`Usuario demo: ${demoEmail}`);
  console.log("Password demo: Demo1234!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
