const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { before, after, test } = require("node:test");

let server;

// Run from backend/ after npm ci: node --test server.test.js
// Stop any existing local simulator first; the API binds to port 3000.
before(async () => {
  server = spawn(process.execPath, ["server.js"], {
    cwd: __dirname,
    stdio: ["ignore", "pipe", "pipe"]
  });

  await new Promise((resolve, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error(`API startup timed out: ${output}`)), 5000);
    function finish(error) {
      clearTimeout(timer);
      if (error) reject(error);
      else resolve();
    }
    server.once("error", finish);
    server.once("exit", code => finish(new Error(`API exited with code ${code}: ${output}`)));
    server.stdout.on("data", chunk => {
      output += chunk;
      if (output.includes("Server started on port 3000")) finish();
    });
    server.stderr.on("data", chunk => {
      output += chunk;
    });
  });
});

after(() => {
  if (server && server.exitCode === null) server.kill();
});

async function run(algorithm, frames, refs) {
  return fetch("http://127.0.0.1:3000/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ algorithm, frames, refs }),
    signal: AbortSignal.timeout(3000)
  });
}

const refs = [1, 2, 1, 3, 1, 2, 3];
const cases = [
  { algorithm: "fifo", hits: 1, misses: 6, firstReplacement: [3, 2] },
  { algorithm: "lru", hits: 2, misses: 5, firstReplacement: [1, 3] },
  { algorithm: "optimal", hits: 3, misses: 4, firstReplacement: [1, 3] }
];

for (const { algorithm, hits, misses, firstReplacement } of cases) {
  test(`${algorithm}: expected totals and frame replacement`, async () => {
    const response = await run(algorithm, 2, refs);
    assert.equal(response.status, 200);
    const result = await response.json();

    assert.equal(result.frames, 2);
    assert.deepEqual(result.sequence, refs);
    assert.equal(result.hits, hits);
    assert.equal(result.misses, misses);
    assert.equal(result.steps.length, refs.length);
    assert.deepEqual(result.steps[3].state, firstReplacement);
    assert.equal(result.steps.filter(step => step.result === "hit").length, hits);
    assert.equal(result.steps.filter(step => step.result === "miss").length, misses);
    for (const [index, step] of result.steps.entries()) {
      assert.equal(step.idx, index);
      assert.equal(step.ref, refs[index]);
      assert.equal(step.state.length, 2);
      assert.ok(step.state.includes(step.ref));
    }
  });
}

test("unknown algorithm returns a client error", async () => {
  const response = await run("unknown", 2, refs);
  assert.equal(response.status, 400);
  assert.match(await response.text(), /Unknown algorithm/);
});

for (const frames of [0, -1, 1.5, 11, null, true, " "]) {
  test(`invalid frame count ${JSON.stringify(frames)} returns 400`, async () => {
    const response = await run("fifo", frames, [0, 1]);
    assert.equal(response.status, 400);
  });
}

for (const refs of [[], [-1], [1.5], [null], [true], [" "], ["not a page"], [Number.MAX_SAFE_INTEGER + 1]]) {
  test(`invalid references ${JSON.stringify(refs)} return 400`, async () => {
    const response = await run("fifo", 2, refs);
    assert.equal(response.status, 400);
  });
}

test("valid numeric strings and page zero remain supported", async () => {
  const response = await run("lru", "10", ["0", "1", "0"]);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.frames, 10);
  assert.deepEqual(result.sequence, [0, 1, 0]);
  assert.equal(result.hits, 1);
  assert.equal(result.misses, 2);
});
