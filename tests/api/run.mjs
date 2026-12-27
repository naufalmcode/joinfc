// Runs the API tests against a separate "joinfc_test" schema, never the live
// tables. Use --serve to only start the app on that schema, or name test files
// (e.g. "match") to run only those.
import "dotenv/config";
import { spawn, spawnSync } from "node:child_process";
import { globSync } from "node:fs";

const PORT = "3100";
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set("schema", "joinfc_test");
const env = { ...process.env, DATABASE_URL: url.href, TEST_BASE_URL: `http://localhost:${PORT}` };

const push = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"], { env, encoding: "utf8" });
if (push.status !== 0) {
  console.error(push.stdout, push.stderr);
  process.exit(1);
}

const serve = process.argv.includes("--serve");
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", PORT], { env, stdio: serve ? "inherit" : "ignore" });

function stop() {
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"]);
  else server.kill();
}

if (serve) {
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
} else {
  let status = 1;
  try {
    for (let i = 0; ; i++) {
      const ok = await fetch(`${env.TEST_BASE_URL}/api/settings`).then((r) => r.ok, () => false);
      if (ok) break;
      if (i > 60) throw new Error("server did not start");
      await new Promise((r) => setTimeout(r, 1000));
    }
    const names = process.argv.slice(2);
    const files = globSync("tests/api/*.test.mts").filter((f) => names.length === 0 || names.some((n) => f.includes(n)));
    status = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...files], { env, stdio: "inherit" }).status ?? 1;
  } finally {
    stop();
  }
  process.exit(status);
}
