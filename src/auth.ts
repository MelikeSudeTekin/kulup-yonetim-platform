import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { recordAuditEvent } from "@/lib/audit/audit-log";
import { verifyPassword } from "@/lib/auth/password";
import { loginSchema } from "@/lib/auth/schemas";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const LOGIN_RATE_LIMIT = {
  limit: 10,
  windowMs: 15 * 60 * 1000,
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "E-posta ve Parola",
      credentials: {
        email: { label: "E-posta", type: "email" },
        password: { label: "Parola", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const ipAddress = request ? getClientIp(request) : "unknown";
        const email = parsed.data.email;
        const rateCheck = checkRateLimit(
          `login:${ipAddress}:${email}`,
          LOGIN_RATE_LIMIT,
        );
        if (!rateCheck.allowed) {
          return null;
        }

        const user = await db.user.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            fullName: true,
            passwordHash: true,
            role: true,
            universityId: true,
            isActive: true,
          },
        });

        if (!user || !user.isActive || !user.passwordHash) {
          await recordAuditEvent({
            universityId: user?.universityId,
            actorId: user?.id,
            action: "AUTH_LOGIN_FAILED",
            entityType: "User",
            entityId: user?.id ?? email,
            metadata: { reason: "invalid_credentials_or_inactive" },
            ipAddress,
          });
          return null;
        }

        const isValid = await verifyPassword(
          parsed.data.password,
          user.passwordHash,
        );
        if (!isValid) {
          await recordAuditEvent({
            universityId: user.universityId,
            actorId: user.id,
            action: "AUTH_LOGIN_FAILED",
            entityType: "User",
            entityId: user.id,
            metadata: { reason: "invalid_password" },
            ipAddress,
          });
          return null;
        }

        await recordAuditEvent({
          universityId: user.universityId,
          actorId: user.id,
          action: "AUTH_LOGIN_SUCCESS",
          entityType: "User",
          entityId: user.id,
          ipAddress,
        });

        return {
          id: user.id,
          email: user.email,
          name: user.fullName,
          fullName: user.fullName,
          role: user.role,
          universityId: user.universityId,
        };
      },
    }),
  ],
});
