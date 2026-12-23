import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: [
    "/profil/:path*",
    "/bildirimler/:path*",
    "/yonetim/:path*",
    "/koordinator/:path*",
    "/admin/:path*",
  ],
};
