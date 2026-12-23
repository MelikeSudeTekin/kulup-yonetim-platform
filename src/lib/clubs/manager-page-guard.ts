import { redirect } from "next/navigation";
import { PolicyError, requireClubManager } from "@/lib/auth/policy";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

/**
 * Verifies the current user is authenticated and a MANAGER (or ADMIN) of clubId.
 * Redirects unauthenticated users to /giris and returns null when forbidden.
 */
export async function loadManagedClub(clubId: string) {
  let actor;
  try {
    actor = await getAuthenticatedUser();
  } catch {
    redirect(`/giris?callbackUrl=/yonetim/${clubId}`);
  }

  try {
    await requireClubManager(actor, clubId);
  } catch (error) {
    if (error instanceof PolicyError && error.status === 403) {
      return { authorized: false as const, club: null };
    }
    throw error;
  }

  const club = await db.club.findUnique({
    where: { id: clubId },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      category: true,
      contactEmail: true,
      logoUrl: true,
      bannerUrl: true,
      status: true,
    },
  });

  return { authorized: true as const, club };
}
