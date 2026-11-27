import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SETTINGS, createVoucherCodes, installedSettings, settingsFrom } from "../implementation/server/index.ts";
import { importRendered, placeholders } from "./render.ts";
import { issueAndFind, secureSource } from "../examples/consumer.ts";

const template = new URL("../implementation/server/settings.ts", import.meta.url);
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// A seeded double of the random source: Mulberry32, the generator of fair-shuffle's seededSource, with its int.
function seeded(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { int: (bound: number) => Math.min(bound - 1, Math.floor(next() * bound)) };
}

// Returns 0, 1, 2 ... in turn and records the bound of every call.
function counting() {
  let value = 0;
  const bounds: number[] = [];
  return { bounds, int(bound: number) { bounds.push(bound); return value++ % bound; } };
}

test("the settings template names the three settings and renders to the defaults", async () => {
  assert.deepEqual(placeholders(template).sort(), ["alphabet", "groupLength", "groups"]);
  // The defaults declared in authoring/spec.json collect.
  const rendered = await importRendered<{ rawSettings: Record<string, string> }>(template, { groups: 3, groupLength: 4, alphabet: ALPHABET });
  assert.deepEqual(rendered.rawSettings, { groups: "3", groupLength: "4", alphabet: ALPHABET });
  assert.deepEqual(settingsFrom(rendered.rawSettings), DEFAULT_SETTINGS);
  assert.deepEqual(installedSettings(), DEFAULT_SETTINGS);
  const other = await importRendered<{ rawSettings: Record<string, string> }>(template, { groups: 4, groupLength: 5, alphabet: "ACDEFGHJKMNPRTUVWXY3479" });
  assert.deepEqual(settingsFrom(other.rawSettings), { groups: 4, groupLength: 5, alphabet: "ACDEFGHJKMNPRTUVWXY3479" });
});

test("settings are checked: ranges, an alphabet of distinct upper-case characters, and at least 40 random bits a code", () => {
  assert.deepEqual(settingsFrom({}), { groups: 3, groupLength: 4, alphabet: ALPHABET });
  assert.deepEqual(settingsFrom({ groups: 2, groupLength: "8" }), { groups: 2, groupLength: 8, alphabet: ALPHABET });
  assert.throws(() => settingsFrom({ groups: "0" }), /groups is a whole number from 1 to 8/);
  assert.throws(() => settingsFrom({ groupLength: 1 }), /groupLength is a whole number from 2 to 16/);
  assert.throws(() => settingsFrom({ groups: "2.5" }), RangeError);
  assert.throws(() => settingsFrom({ alphabet: "ABCDEFGHJKLMNPQRSTUVWXYZ23456782" }), /each once/);
  assert.throws(() => settingsFrom({ alphabet: "abcdefghjklmnpqr" }), /upper-case/);
  assert.throws(() => settingsFrom({ alphabet: "ABCD_EFGHJKLMNPQ" }), RangeError);
  // 2 groups of 4 from 32 characters is 40 bits; 1 group of 7 is 35.
  assert.deepEqual(settingsFrom({ groups: 2, groupLength: 4 }), { groups: 2, groupLength: 4, alphabet: ALPHABET });
  assert.throws(() => settingsFrom({ groups: 1, groupLength: 7 }), /at least 40 random bits/);
  assert.throws(() => settingsFrom({ alphabet: "AB" }), /at least 40 random bits/);
});

test("a code is groups of characters, each one int(alphabet length) draw from the source", () => {
  const source = counting();
  const codes = createVoucherCodes({ source });
  assert.equal(codes.generate(), "ABCD-EFGH-JKLM");
  assert.equal(codes.generate(), "NPQR-STUV-WXYZ");
  assert.equal(codes.generate(), "2345-6789-ABCD");
  assert.deepEqual(source.bounds, Array(36).fill(32));
  const wide = createVoucherCodes({ source: seeded(1), groups: 4, groupLength: 5, alphabet: "ACDEFGHJKMNPRTUVWXY3479" });
  assert.match(wide.generate(), /^[ACDEFGHJKMNPRTUVWXY3479]{5}(-[ACDEFGHJKMNPRTUVWXY3479]{5}){3}$/);
  assert.deepEqual(wide.settings, { groups: 4, groupLength: 5, alphabet: "ACDEFGHJKMNPRTUVWXY3479" });
});

test("codes are unbiased over the alphabet: a chi-squared test on 32,000 characters", () => {
  const codes = createVoucherCodes({ source: seeded(20261126) });
  const counts = new Map<string, number>([...ALPHABET].map((character) => [character, 0]));
  const seen = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const code = codes.generate();
    seen.add(code);
    for (const character of code.replaceAll("-", "")) counts.set(character, counts.get(character)! + 1);
    const short = codes.generateShort(20);
    for (const character of short) counts.set(character, counts.get(character)! + 1);
  }
  assert.equal(seen.size, 1000);
  assert.equal(counts.size, 32);
  const expected = 32000 / 32;
  const chiSquared = [...counts.values()].reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0);
  // 61.1 is the 0.1% critical value for 31 degrees of freedom.
  assert.ok(chiSquared < 61.1, `chi-squared ${chiSquared.toFixed(1)}`);
});

test("short codes for email verification are one group without separators", () => {
  const codes = createVoucherCodes({ source: seeded(5) });
  assert.match(codes.generateShort(6), /^[A-HJ-NP-Z2-9]{6}$/);
  for (const length of [0, 65, 1.5]) assert.throws(() => codes.generateShort(length), RangeError);
});

test("typed codes are read back in their stored form; anything else is not a code", () => {
  const codes = createVoucherCodes({ source: seeded(9) });
  // The routes upper-cased what they were given and the reserve page regrouped it.
  assert.equal(codes.normalise("  abcd-efgh-jkmn "), "ABCD-EFGH-JKMN");
  assert.equal(codes.normalise("abcd efgh jkmn"), "ABCD-EFGH-JKMN");
  assert.equal(codes.normalise("ABCDEFGHJKMN"), "ABCD-EFGH-JKMN");
  assert.equal(codes.normalise("ABCD\u2013EFGH\u2013JKMN"), "ABCD-EFGH-JKMN");
  assert.equal(codes.normalise("\uFF21BCD-EFGH-JKMN"), "ABCD-EFGH-JKMN");
  assert.equal(codes.normalise("ABCD-EFGH-JKMO"), null);
  assert.equal(codes.normalise("ABCD-EFGH"), null);
  assert.equal(codes.normalise("ABCD-EFGH-JKMN-PQRS"), null);
  assert.equal(codes.normalise(42), null);
  assert.equal(codes.normalise(null), null);
  assert.equal(codes.isCode("abcd efgh jkmn"), true);
  assert.equal(codes.isCode("not a code"), false);
  const generated = codes.generate();
  assert.equal(codes.normalise(generated.toLowerCase()), generated);
});

test("a taken code is replaced by a new one, as the source retried a duplicate key", async () => {
  const duplicate = Object.assign(new Error("duplicate key"), { code: "duplicate-key" });
  const isDuplicate = (error: unknown) => (error as { code?: unknown }).code === "duplicate-key";
  const codes = createVoucherCodes({ source: counting() });
  const taken = new Set(["ABCD-EFGH-JKLM", "NPQR-STUV-WXYZ"]);
  const issued = await codes.withRetry(async (code) => {
    if (taken.has(code)) throw duplicate;
    return code;
  }, isDuplicate);
  assert.equal(issued, "2345-6789-ABCD");
  let calls = 0;
  await assert.rejects(codes.withRetry(async () => { calls++; throw duplicate; }, isDuplicate), (error) => error === duplicate);
  assert.equal(calls, 3);
  calls = 0;
  await assert.rejects(codes.withRetry(async () => { calls++; throw duplicate; }, isDuplicate, 1), (error) => error === duplicate);
  assert.equal(calls, 1);
  const outage = new Error("unavailable");
  await assert.rejects(codes.withRetry(async () => { throw outage; }, isDuplicate, 5), (error) => error === outage);
  await assert.rejects(codes.withRetry(async (code) => code, isDuplicate, 0), RangeError);
});

test("a missing source or one that returns values outside [0, bound) is a programming error", () => {
  assert.throws(() => createVoucherCodes(undefined as never), TypeError);
  assert.throws(() => createVoucherCodes({ source: { int: undefined as never } }), TypeError);
  for (const value of [32, -1, 0.5, Number.NaN]) {
    assert.throws(() => createVoucherCodes({ source: { int: () => value } }).generate(), RangeError);
  }
  assert.throws(() => createVoucherCodes({ source: seeded(1), groups: 1, groupLength: 4 }), RangeError);
});

test("the example issues a code under a cryptographic source and finds the card from a typed copy", async () => {
  const typed = await issueAndFind((code) => ` ${code.toLowerCase().replaceAll("-", " ")} `);
  assert.match(typed.code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(typed.found, true);
  assert.equal((await issueAndFind(() => "AAAA-AAAA-AAA")).found, false);
  const draws = Array.from({ length: 3200 }, () => secureSource.int(32));
  assert.ok(draws.every((value) => Number.isInteger(value) && value >= 0 && value < 32));
});
