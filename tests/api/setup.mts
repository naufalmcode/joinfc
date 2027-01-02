import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const base = process.env.TEST_BASE_URL ?? "";
if (new URL(process.env.DATABASE_URL ?? "x:").searchParams.get("schema") !== "joinfc_test") {
  throw new Error("API tests only run on the joinfc_test schema; use npm run test:api");
}

export const db = new PrismaClient();

/** One visitor with its own cookies. */
export function visitor(cookies: Record<string, string> = {}) {
  const jar = { ...cookies };
  async function send(method: string, path: string, body?: unknown) {
    const res = await fetch(base + path, {
      method,
      redirect: "manual",
      headers: {
        cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; "),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    for (const line of res.headers.getSetCookie()) {
      const [, name, value] = line.match(/^([^=]+)=([^;]*)/)!;
      if (value) jar[name] = value;
      else delete jar[name];
    }
    const text = await res.text();
    let json: { data?: any; error?: string } = {}; // eslint-disable-line @typescript-eslint/no-explicit-any
    try { json = JSON.parse(text); } catch { /* a page, not JSON */ }
    return { status: res.status, text, data: json.data, error: json.error, location: res.headers.get("location") };
  }
  return {
    jar,
    send,
    get: (path: string) => send("GET", path),
    post: (path: string, body: unknown = {}) => send("POST", path, body),
    patch: (path: string, body: unknown) => send("PATCH", path, body),
    put: (path: string, body: unknown) => send("PUT", path, body),
    del: (path: string) => send("DELETE", path),
  };
}

export async function admin() {
  const token = randomUUID();
  await db.adminSession.create({ data: { token, expiresAt: new Date(Date.now() + 3600_000) } });
  return visitor({ jfc_admin_token: token });
}

export function newEvent(data: Record<string, unknown> = {}) {
  return db.event.create({
    data: {
      title: "Tes", location: "L", eventDate: new Date("2030-01-01T12:00:00Z"),
      bankAccount: "BCA 123456 a/n Tes", maxPlayers: 10, maxGoalkeepers: 2, ...data,
    },
  });
}

/** Registers a player through the API and returns the signed-in visitor. */
export async function player(username: string, nickname: string) {
  const v = visitor();
  const res = await v.post("/api/players", { username, nickname, birthMonth: 5, birthYear: 1998 });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${res.error}`);
  return Object.assign(v, { id: res.data.id as string });
}

/** Proves that the server reads the same test schema, then empties it. */
export async function reset() {
  const marker = await newEvent({ title: "marker" });
  const found = await (await admin()).get(`/api/events/${marker.id}`);
  if (found.data?.id !== marker.id) throw new Error("the server is not using the joinfc_test schema");
  await db.event.deleteMany();
  await db.player.deleteMany();
  await db.jerseyLaunch.deleteMany();
}
