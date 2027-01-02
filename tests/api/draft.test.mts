import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { admin, db, newEvent, reset } from "./setup.mts";
import { buildPositions } from "../../src/lib/formations.ts";
import { draftTeams } from "../../src/lib/team-lists.ts";

before(reset);
after(() => db.$disconnect());

type Reg = { id: string; name: string; status: string; teamNumber: number | null; assignedPosition: string | null };
const placesOf = (regs: Reg[]) => Object.fromEntries(regs.map((r) => [r.name, [r.status, r.teamNumber, r.assignedPosition]]).sort());

async function filled(data: Record<string, unknown>) {
  const event = await newEvent({
    matchMode: true, gameType: "miniSoccer", teamCount: 2, maxPlayers: 14,
    matchPositions: JSON.stringify(buildPositions("miniSoccer", "7", [])), ...data,
  });
  // Enough people for the same places that two draws would hardly ever match
  const prefs = ['["cm"]', '["cb"]', '["st"]', '["rm","lm"]', '["kiper"]'];
  for (let i = 0; i < 16; i++) {
    await db.eventRegistration.create({ data: {
      eventId: event.id, name: `P${i}`, phone: "", status: "registered", positionPrefs: prefs[i % prefs.length],
      paymentStatus: i % 3 === 0 ? "unpaid" : "paid", paidAt: i % 3 === 0 ? null : new Date(2027, 0, 1, 0, i),
    } });
  }
  return event;
}

test("Split teams follows the event's team order and makes what the line-up showed before it", async () => {
  const boss = await admin();
  const shown = async (id: string) => (await boss.get("/api/events")).data.find((e: { id: string }) => e.id === id);
  const split = async (id: string, body: Record<string, unknown> = {}) => {
    assert.equal((await boss.post(`/api/events/${id}/split-teams`, body)).status, 200);
    return placesOf((await shown(id)).registrations);
  };

  for (const teamOrder of ["ordered", "random"]) {
    const { id } = await filled({ teamOrder });
    const draft = placesOf(draftTeams(await shown(id))!);
    assert.deepEqual(await split(id), draft, teamOrder);
    const again = new Set<string>();
    for (let i = 0; i < 4; i++) again.add(JSON.stringify(await split(id)));
    // In order there is nothing to draw; a random event draws anew each time
    if (teamOrder === "ordered") assert.deepEqual([...again], [JSON.stringify(draft)]);
    else assert.ok(again.size > 1);
  }
});

test("the team order is chosen with the event and can be changed", async () => {
  const boss = await admin();
  const body = { title: "Tes", location: "L", eventDate: "2030-01-01T12:00:00Z", bankAccount: "BCA 1 a/n T", matchMode: true, teamCount: 2, matchPositions: [] };
  const made = await boss.post("/api/events", { ...body, teamOrder: "random" });
  assert.equal(made.data.teamOrder, "random");
  assert.equal((await boss.post("/api/events", body)).data.teamOrder, "ordered");
  assert.equal((await boss.put(`/api/events/${made.data.id}`, { teamOrder: "siapa saja" })).data.teamOrder, "ordered");
});
