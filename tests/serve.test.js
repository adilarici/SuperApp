const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const path = require("node:path");

const PORT = 5291;

function get(p) {
  return fetch(`http://127.0.0.1:${PORT}${p}`).then((r) => r.status);
}

test("serve.js survives malformed percent-encoding and keeps serving", async (t) => {
  const proc = spawn(process.execPath, [path.join(__dirname, "..", "scripts", "serve.js"), String(PORT)], { stdio: "pipe" });
  t.after(() => proc.kill());
  await new Promise((resolve) => proc.stdout.once("data", resolve));

  assert.equal(await get("/%E0%A4%A"), 400);
  assert.equal(await get("/modules/ev/"), 200);
});
