import test from "node:test";
import assert from "node:assert/strict";
import { describeCall, failureWorthShowing } from "../src/lib/api-activity.ts";

const origin = "https://x.test";

test("only this site's API calls are followed, and saving is told apart from reading", () => {
  assert.deepEqual(describeCall("/api/events", undefined, origin), { path: "/api/events", write: false });
  assert.deepEqual(describeCall("/api/events/1", { method: "delete" }, origin), { path: "/api/events/1", write: true });
  assert.deepEqual(describeCall(`${origin}/api/votes`, { method: "POST" }, origin), { path: "/api/votes", write: true });
  assert.equal(describeCall("/manage-jfc", undefined, origin), null);
  assert.equal(describeCall("https://other.test/api/events", { method: "POST" }, origin), null);
});

test("a picture being generated has its own waiting sign", () => {
  assert.equal(describeCall("/api/poster-background", { method: "POST" }, origin), null);
});

test("a save that failed without the form saying why is shown", () => {
  const remove = { path: "/api/events/1", write: true };
  for (const status of [0, 401, 403, 404, 500]) assert.equal(failureWorthShowing(remove, status), true, String(status));
  // Forms show these themselves
  for (const status of [200, 201, 400, 409, 429]) assert.equal(failureWorthShowing(remove, status), false, String(status));
  // A wrong password is not a broken save
  assert.equal(failureWorthShowing({ path: "/api/auth", write: true }, 401), false);
  assert.equal(failureWorthShowing({ path: "/api/players/session", write: true }, 404), false);
  assert.equal(failureWorthShowing({ path: "/api/events", write: false }, 500), false);
});
