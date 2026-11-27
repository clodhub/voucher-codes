import { rawSettings } from "./settings.ts";

export type VoucherCodeSettings = { groups: number; groupLength: number; alphabet: string };

// The random source the component requires: fair-shuffle's RandomSource, created with source "secure"; only int is used.
export type RandomSource = { int(bound: number): number };

export type CreateOptions = { source: RandomSource; groups?: number; groupLength?: number; alphabet?: string };

export type VoucherCodes = {
  readonly settings: VoucherCodeSettings;
  generate(): string;
  generateShort(length: number): string;
  normalise(text: unknown): string | null;
  isCode(text: unknown): boolean;
  withRetry<T>(attempt: (code: string) => Promise<T>, isCollision: (error: unknown) => boolean, attempts?: number): Promise<T>;
};

export const DEFAULT_SETTINGS: VoucherCodeSettings = Object.freeze({ groups: 3, groupLength: 4, alphabet: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789" });

const MINIMUM_BITS = 40;
const DEFAULT_ATTEMPTS = 3;
// Spaces and dashes people type or paste between groups.
const SEPARATORS = /[\s\u2010-\u2015\u2212-]+/gu;

// A value still in its {{name}} form (the source, before installation renders it) takes the default.
const unrendered = (value: unknown) => typeof value === "string" && /^\{\{[A-Za-z][A-Za-z0-9_.-]*\}\}$/.test(value);
const given = (value: unknown, fallback: unknown) => (value === undefined || unrendered(value) ? fallback : value);

function whole(value: unknown, name: string, low: number, high: number): number {
  const number = typeof value === "string" && /^[0-9]+$/.test(value) ? Number(value) : value;
  if (typeof number !== "number" || !Number.isInteger(number) || number < low || number > high) {
    throw new RangeError(`${name} is a whole number from ${low} to ${high}`);
  }
  return number;
}

export function settingsFrom(raw: { groups?: unknown; groupLength?: unknown; alphabet?: unknown } = {}): VoucherCodeSettings {
  const groups = whole(given(raw.groups, DEFAULT_SETTINGS.groups), "groups", 1, 8);
  const groupLength = whole(given(raw.groupLength, DEFAULT_SETTINGS.groupLength), "groupLength", 2, 16);
  const alphabet = given(raw.alphabet, DEFAULT_SETTINGS.alphabet);
  if (typeof alphabet !== "string" || !/^[A-Z][A-Z0-9]{1,63}$/.test(alphabet) || new Set(alphabet).size !== alphabet.length) {
    throw new RangeError("alphabet is upper-case letters and digits, each once, starting with a letter");
  }
  if (groups * groupLength * Math.log2(alphabet.length) < MINIMUM_BITS) {
    throw new RangeError(`a code carries at least ${MINIMUM_BITS} random bits: use more or longer groups or a larger alphabet`);
  }
  return { groups, groupLength, alphabet };
}

export const installedSettings = (): VoucherCodeSettings => settingsFrom(rawSettings);

export function createVoucherCodes(options: CreateOptions): VoucherCodes {
  const source = options?.source;
  if (!source || typeof source.int !== "function") throw new TypeError("createVoucherCodes needs a random source with an int function (fair-shuffle's RandomSource)");
  const replaced: Record<string, unknown> = {};
  for (const key of ["groups", "groupLength", "alphabet"] as const) if (options[key] !== undefined) replaced[key] = options[key];
  const settings: VoucherCodeSettings = Object.freeze(settingsFrom({ ...installedSettings(), ...replaced }));
  const { groups, groupLength, alphabet } = settings;

  const draw = (): string => {
    const index = source.int(alphabet.length);
    if (!Number.isInteger(index) || index < 0 || index >= alphabet.length) {
      throw new RangeError(`the random source returned ${String(index)}, not a whole number in [0, ${alphabet.length})`);
    }
    return alphabet[index];
  };
  const characters = (count: number): string => {
    let text = "";
    for (let i = 0; i < count; i++) text += draw();
    return text;
  };
  const grouped = (compact: string): string => {
    const parts: string[] = [];
    for (let i = 0; i < compact.length; i += groupLength) parts.push(compact.slice(i, i + groupLength));
    return parts.join("-");
  };
  const generate = (): string => grouped(characters(groups * groupLength));
  const normalise = (text: unknown): string | null => {
    if (typeof text !== "string") return null;
    const compact = text.normalize("NFKC").toUpperCase().replace(SEPARATORS, "");
    if (compact.length !== groups * groupLength) return null;
    for (const character of compact) if (!alphabet.includes(character)) return null;
    return grouped(compact);
  };

  return Object.freeze({
    settings,
    generate,
    generateShort(length: number): string {
      if (!Number.isInteger(length) || length < 1 || length > 64) throw new RangeError("a short code is a whole number of characters from 1 to 64");
      return characters(length);
    },
    normalise,
    isCode: (text: unknown): boolean => normalise(text) !== null,
    async withRetry<T>(attempt: (code: string) => Promise<T>, isCollision: (error: unknown) => boolean, attempts: number = DEFAULT_ATTEMPTS): Promise<T> {
      if (!Number.isInteger(attempts) || attempts < 1) throw new RangeError("attempts is a whole number of at least 1");
      for (let tried = 1; ; tried++) {
        try {
          return await attempt(generate());
        } catch (error) {
          if (tried >= attempts || !isCollision(error)) throw error;
        }
      }
    },
  });
}
