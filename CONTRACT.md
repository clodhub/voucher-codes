# Voucher codes component

## Purpose and facilities
Readable bearer codes use the platform cryptographic generator with unbiased bounded sampling. The default grouped shape carries 60 random bits; short codes require expiry and attempt limits enforced by their consumer. Typed codes are normalised before lookup.

Facilities: `voucher-codes` (Generate grouped and short bearer codes with platform cryptography, normalise typed codes and retry collisions).

## User inputs
`groups` (1 to 8) and `groupLength` (2 to 16) give the shape; `alphabet` is upper-case letters and digits, each once. A shape that would carry fewer than 40 random bits is refused at start-up. Change the shape only before any code is issued: codes of another shape are no longer recognised by `normalise`.

- `groups` (integer; optional; default `3`)
- `groupLength` (integer; optional; default `4`)
- `alphabet` (string, identifier; optional; default `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`)

## Artefacts and dependencies
`component.json` maps every `implementation/` source into `components/voucher-codes/`:

- `implementation/server/codes.ts` -> `components/voucher-codes/server/codes.ts`
- `implementation/server/index.ts` -> `components/voucher-codes/server/index.ts`
- `implementation/server/settings.ts` -> `components/voucher-codes/server/settings.ts`

Dependencies: none.
`tools.lock.json` pins verification tools: node 26.14. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/voucher-codes.json` defines `voucher-codes` (com.clodhub/voucher-codes) version 1.0.0.

## Required interfaces
None.

## Integration
Create one instance with createVoucherCodes(installedSettings()). Store generated codes under a unique index and normalise external text before lookup. Use withRetry for code collisions. Callers cannot select a seeded or custom random source.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
Node cryptographic randomness; no service or account.

## Verification
Package and shared checks cover code shapes, refusal of caller-supplied randomness, normalisation, short-code bounds and collision retry limits.

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.14)

## Scenarios and presentation
A customer buys a gift card: the shop stores `KQ7M-3TXA-HP9C` and emails it. The recipient reads it out over the phone as "kq7m 3txa hp9c"; the staff member types it in lower case with spaces and the shop finds the card. A shopper confirms an email address with the six-character code `X4KM9P`.

## Updates and removal
Patch updates replace the files only; the component keeps no data. Changing `groups`, `groupLength` or `alphabet` after codes have been issued stops `normalise` recognising the earlier codes, so keep the shape for the life of the shop.
