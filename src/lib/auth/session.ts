import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  type AuthenticatedUser,
  PolicyError,
  requireAuth,
} from "@/lib/auth/policy";

/** Returns the current Auth.js session on the server. */
export async function getServerSession() {
  return auth();
}

/** Returns the authenticated user from the current session or throws a 401 PolicyError. */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser> {
  const session = await auth();
  return requireAuth(session);
}

/** Converts PolicyError or unexpected errors into safe JSON HTTP responses. */
export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof PolicyError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
      },
      { status: error.status },
    );
  }

  console.error("Unhandled API error:", error);
  return NextResponse.json(
    {
      error: "Beklenmeyen bir sunucu hatası oluştu.",
      code: "INTERNAL_SERVER_ERROR",
    },
    { status: 500 },
  );
}
