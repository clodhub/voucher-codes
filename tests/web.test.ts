import assert from "node:assert/strict";
import test from "node:test";
import { createVoucherCodes, DEFAULT_SETTINGS, settingsFrom } from "../implementation/server/index.ts";
import { issueAndFind } from "../examples/consumer.ts";
import { importRendered, placeholders } from "./render.ts";

test("the settings template renders all code-shape inputs", async () => {
  const template = new URL("../implementation/server/settings.ts", import.meta.url);
  assert.deepEqual(placeholders(template).sort(), ["alphabet", "groupLength", "groups"]);
  const rendered = await importRendered<{ rawSettings: Record<string, string> }>(template, DEFAULT_SETTINGS);
  assert.deepEqual(settingsFrom(rendered.rawSettings), DEFAULT_SETTINGS);
  for (const raw of [{ groups: "0" }, { groupLength: 1 }, { groups: 2.5 }, { alphabet: "AB" },
    { alphabet: "AABCDEFGHJKLMNPQ" }, { alphabet: "abcdefghjkmnpqr" }]) assert.throws(() => settingsFrom(raw), RangeError);
});

test("bearer codes accept shape settings but no repeatable random source", () => {
  const codes = createVoucherCodes();
  assert.deepEqual(codes.settings, DEFAULT_SETTINGS);
  assert.match(codes.generate(), /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){2}$/u);
  assert.throws(() => createVoucherCodes({ source: { int: () => 0 } } as never), TypeError);
  assert.throws(() => createVoucherCodes({ seed: "repeat" } as never), TypeError);
  assert.throws(() => settingsFrom({ groups: 1, groupLength: 4 }), RangeError);
  assert.equal(codes.normalise("abcd efgh jkmn"), "ABCD-EFGH-JKMN");
  assert.equal(codes.normalise("invalid"), null);
});

test("collision retries are bounded and non-collision failures are not retried", async () => {
  const codes = createVoucherCodes(), collision = new Error("collision");
  let calls = 0;
  await codes.withRetry(async code => { if (++calls === 1) throw collision; return code; }, error => error === collision);
  assert.equal(calls, 2);
  const failure = new Error("unavailable");
  calls = 0;
  await assert.rejects(codes.withRetry(async () => { calls++; throw failure; }, error => error === collision), error => error === failure);
  assert.equal(calls, 1);
});

test("the consumer issues a code and reads its typed form", async () => {
  assert.equal((await issueAndFind(code => code.toLowerCase().replaceAll("-", " "))).found, true);
});
