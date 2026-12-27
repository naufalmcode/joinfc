import { cookies } from "next/headers";
import { v4 as uuidv4 } from "uuid";
import type { Player } from "@prisma/client";
import { prisma, jakartaNow } from "@/lib/db/prisma";
import { validateAdminSession } from "@/lib/auth";

const PLAYER_COOKIE = "jfc_player_token"; // also read in src/proxy.ts
const SESSION_DURATION_MS = 365 * 24 * 60 * 60 * 1000; // 1 year

export async function createPlayerSession(playerId: string): Promise<void> {
  const token = uuidv4();
  await prisma.playerSession.create({
    data: { token, playerId, expiresAt: new Date(Date.now() + SESSION_DURATION_MS), createdAt: jakartaNow() },
  });
  (await cookies()).set(PLAYER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  });
}

export async function getCurrentPlayer(): Promise<Player | null> {
  const token = (await cookies()).get(PLAYER_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.playerSession.findUnique({ where: { token }, include: { player: true } });
  return session && session.expiresAt > new Date() ? session.player : null;
}

export async function destroyPlayerSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PLAYER_COOKIE)?.value;
  if (token) await prisma.playerSession.deleteMany({ where: { token } });
  cookieStore.delete(PLAYER_COOKIE);
}

export interface Viewer {
  isAdmin: boolean;
  player: Player | null;
}

/** Who is asking: an admin, a player, or both. Null when signed in as neither. */
export async function getViewer(): Promise<Viewer | null> {
  const [isAdmin, player] = await Promise.all([validateAdminSession(), getCurrentPlayer()]);
  return isAdmin || player ? { isAdmin, player } : null;
}
