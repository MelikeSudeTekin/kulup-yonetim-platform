import { readFileSync } from "node:fs";
import { ClubStatus, PrismaClient, UserRole } from "@prisma/client";
import { z } from "zod";
import { generateResetToken, hashResetToken } from "../src/lib/auth/password";

const bootstrapEnvSchema = z.object({
  universityName: z.string().trim().min(2),
  universitySlug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  universityDomain: z.string().trim().min(3).optional(),
  adminEmail: z.string().trim().email().toLowerCase(),
  adminName: z.string().trim().min(2),
  coordinatorEmail: z.string().trim().email().toLowerCase().optional(),
  coordinatorName: z.string().trim().min(2).optional(),
  dataFile: z.string().trim().min(1).optional(),
});

const bootstrapDataSchema = z.object({
  venues: z
    .array(
      z.object({
        name: z.string().trim().min(2),
        building: z.string().trim().min(1).optional(),
        capacity: z.number().int().positive().optional(),
      }),
    )
    .default([]),
  clubs: z
    .array(
      z.object({
        name: z.string().trim().min(2),
        slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
        category: z.string().trim().min(2),
        description: z.string().trim().min(10),
        contactEmail: z.string().trim().email().optional(),
      }),
    )
    .default([]),
});

export interface BootstrapResult {
  universityId: string;
  adminId: string;
  coordinatorId?: string | undefined;
  venuesUpserted: number;
  clubsUpserted: number;
  resetLinks: Array<{ email: string; role: UserRole; resetPath: string }>;
}

async function ensureOnboardingToken(
  prisma: PrismaClient,
  userId: string,
): Promise<string> {
  const rawToken = generateResetToken();
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.passwordResetToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return `/sifre-sifirla?token=${rawToken}`;
}

export async function runBootstrap(
  prisma: PrismaClient,
  env: NodeJS.ProcessEnv = process.env,
): Promise<BootstrapResult> {
  const parsedEnv = bootstrapEnvSchema.parse({
    universityName: env.BOOTSTRAP_UNIVERSITY_NAME,
    universitySlug: env.BOOTSTRAP_UNIVERSITY_SLUG,
    universityDomain: env.BOOTSTRAP_UNIVERSITY_DOMAIN || undefined,
    adminEmail: env.BOOTSTRAP_ADMIN_EMAIL,
    adminName: env.BOOTSTRAP_ADMIN_NAME,
    coordinatorEmail: env.BOOTSTRAP_COORDINATOR_EMAIL || undefined,
    coordinatorName: env.BOOTSTRAP_COORDINATOR_NAME || undefined,
    dataFile: env.BOOTSTRAP_DATA_FILE || undefined,
  });

  const university = await prisma.university.upsert({
    where: { slug: parsedEnv.universitySlug },
    update: {
      name: parsedEnv.universityName,
      domain: parsedEnv.universityDomain ?? null,
      timezone: "Europe/Istanbul",
      isActive: true,
    },
    create: {
      name: parsedEnv.universityName,
      slug: parsedEnv.universitySlug,
      domain: parsedEnv.universityDomain ?? null,
      timezone: "Europe/Istanbul",
      isActive: true,
    },
  });

  const resetLinks: BootstrapResult["resetLinks"] = [];

  const admin = await prisma.user.upsert({
    where: { email: parsedEnv.adminEmail },
    update: {
      fullName: parsedEnv.adminName,
      role: UserRole.ADMIN,
      universityId: university.id,
      isActive: true,
    },
    create: {
      universityId: university.id,
      email: parsedEnv.adminEmail,
      fullName: parsedEnv.adminName,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  if (!admin.passwordHash) {
    resetLinks.push({
      email: admin.email,
      role: admin.role,
      resetPath: await ensureOnboardingToken(prisma, admin.id),
    });
  }

  let coordinatorId: string | undefined;
  if (parsedEnv.coordinatorEmail && parsedEnv.coordinatorName) {
    const coordinator = await prisma.user.upsert({
      where: { email: parsedEnv.coordinatorEmail },
      update: {
        fullName: parsedEnv.coordinatorName,
        role: UserRole.COORDINATOR,
        universityId: university.id,
        isActive: true,
      },
      create: {
        universityId: university.id,
        email: parsedEnv.coordinatorEmail,
        fullName: parsedEnv.coordinatorName,
        role: UserRole.COORDINATOR,
        isActive: true,
      },
    });
    coordinatorId = coordinator.id;

    if (!coordinator.passwordHash) {
      resetLinks.push({
        email: coordinator.email,
        role: coordinator.role,
        resetPath: await ensureOnboardingToken(prisma, coordinator.id),
      });
    }
  }

  let venuesUpserted = 0;
  let clubsUpserted = 0;

  if (parsedEnv.dataFile) {
    const rawJson = JSON.parse(readFileSync(parsedEnv.dataFile, "utf8"));
    const data = bootstrapDataSchema.parse(rawJson);

    for (const venue of data.venues) {
      const existing = await prisma.eventVenue.findFirst({
        where: { universityId: university.id, name: venue.name },
      });
      if (existing) {
        await prisma.eventVenue.update({
          where: { id: existing.id },
          data: {
            building: venue.building ?? existing.building,
            capacity: venue.capacity ?? existing.capacity,
            isActive: true,
          },
        });
      } else {
        await prisma.eventVenue.create({
          data: {
            universityId: university.id,
            name: venue.name,
            building: venue.building ?? null,
            capacity: venue.capacity ?? null,
            isActive: true,
          },
        });
      }
      venuesUpserted++;
    }

    for (const club of data.clubs) {
      await prisma.club.upsert({
        where: {
          universityId_slug: {
            universityId: university.id,
            slug: club.slug,
          },
        },
        update: {
          name: club.name,
          category: club.category,
          description: club.description,
          contactEmail: club.contactEmail ?? null,
          status: ClubStatus.ACTIVE,
        },
        create: {
          universityId: university.id,
          name: club.name,
          slug: club.slug,
          category: club.category,
          description: club.description,
          contactEmail: club.contactEmail ?? null,
          status: ClubStatus.ACTIVE,
        },
      });
      clubsUpserted++;
    }
  }

  return {
    universityId: university.id,
    adminId: admin.id,
    coordinatorId,
    venuesUpserted,
    clubsUpserted,
    resetLinks,
  };
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const result = await runBootstrap(prisma);
    console.log("Production bootstrap completed:", {
      universityId: result.universityId,
      adminId: result.adminId,
      coordinatorId: result.coordinatorId,
      venuesUpserted: result.venuesUpserted,
      clubsUpserted: result.clubsUpserted,
      onboardingTokensGenerated: result.resetLinks.length,
    });
    for (const item of result.resetLinks) {
      console.log(
        `[${item.role}] ${item.email} ilk parola belirleme yolu (1 saat geçerli): ${item.resetPath}`,
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Production bootstrap failed:", error);
    process.exit(1);
  });
}
