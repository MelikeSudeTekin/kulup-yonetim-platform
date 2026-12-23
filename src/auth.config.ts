import type { UserRole } from "@prisma/client";
import type { NextAuthConfig } from "next-auth";

const PROTECTED_PAGE_PREFIXES = [
  "/profil",
  "/bildirimler",
  "/yonetim",
  "/koordinator",
  "/admin",
];

/**
 * Edge-compatible Auth.js configuration shared between middleware and server auth.
 */
export const authConfig: NextAuthConfig = {
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7,
  },
  pages: {
    signIn: "/giris",
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.universityId = user.universityId ?? null;
        token.fullName = user.fullName;
        token.name = user.fullName;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && typeof token.id === "string") {
        session.user.id = token.id;
        session.user.role = (token.role as UserRole) ?? "STUDENT";
        session.user.universityId =
          typeof token.universityId === "string" ? token.universityId : null;
        session.user.fullName =
          typeof token.fullName === "string"
            ? token.fullName
            : (session.user.name ?? "");
      }
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const requiresAuth = PROTECTED_PAGE_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      );

      if (!requiresAuth) {
        return true;
      }

      return Boolean(auth?.user?.id);
    },
  },
};
