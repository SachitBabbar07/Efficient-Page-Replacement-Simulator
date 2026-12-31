const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const source = readFileSync(join(__dirname, "..", "script.js"), "utf8");

async function clickRun(frames, references) {
  const elements = new Map();
  const alerts = [];
  const requests = [];
  let run;
  function element() {
    return {
      value: "",
      innerText: "",
      innerHTML: "",
      appendChild() {},
      addEventListener(event, handler) {
        if (this === elements.get("runBtn") && event === "click") run = handler;
      }
    };
  }
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
    createElement: element,
    addEventListener() {}
  };
  document.getElementById("frames").value = frames;
  document.getElementById("refString").value = references;
  document.getElementById("algo").value = "FIFO";

  vm.runInNewContext(source, {
    document,
    alert: message => alerts.push(message),
    fetch: async (url, options) => {
      const payload = JSON.parse(options.body);
      requests.push(payload);
      return {
        ok: true,
        json: async () => ({ frames: payload.frames, sequence: payload.refs, steps: [] })
      };
    },
    setInterval: () => 1,
    clearInterval() {},
    console
  });
  await run();
  return { alerts, requests };
}

for (const references of ["", "1,,2", "1, ", ",1", "1,abc,2", "-1,2", "1.5,2", "9007199254740992", "Infinity"]) {
  test(`reject reference input ${JSON.stringify(references)} before sending any request`, async () => {
    const { alerts, requests } = await clickRun("3", references);
    assert.equal(alerts.length, 1);
    assert.deepEqual(requests, []);
  });
}

for (const frames of ["", "0", "11", "1.5", "3abc"]) {
  test(`reject frame count ${JSON.stringify(frames)} before sending any request`, async () => {
    const { alerts, requests } = await clickRun(frames, "1,2");
    assert.equal(alerts.length, 1);
    assert.deepEqual(requests, []);
  });
}

test("send all valid references in order, preserving zero and repeated pages", async () => {
  const { alerts, requests } = await clickRun("3", " 1, 0, 1, 2 ");
  assert.deepEqual(alerts, []);
  assert.deepEqual(requests, [{ algorithm: "FIFO", frames: 3, refs: [1, 0, 1, 2] }]);
});
