# Voucher codes component

## Purpose and facilities
A gift card, a member voucher or an email confirmation is claimed by whoever holds its code, so the code must be impossible to guess and easy to read aloud and type. This component makes codes of `groups` groups of `groupLength` characters joined by hyphens (`ABCD-EFGH-JKMN` with the defaults: 60 random bits) and short one-group codes for email verification. Every character is one `int(alphabet length)` draw from the random source it is given (fair-shuffle's cryptographic source in a shop), so codes are as unbiased as that source. The default alphabet leaves out `I`, `O`, `0` and `1`. It also reads what people type or paste (any case, spaces or dashes between groups, or no separators) back into the stored form, so lookups find the card, and retries with a new code when the store reports the code is taken.

Facilities: `voucher-codes` (Generate grouped and short codes from a random source, normalise and recognise typed codes, and retry on a taken code).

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
`tools.lock.json` pins verification tools: node 26.5. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/voucher-codes.json` defines `voucher-codes` (com.clodhub/voucher-codes) version 1.0.0.

## Required interfaces
- `random-source` (com.clodhub/random-source) version 1.0.0: fair-shuffle's source created with `source` `secure`, passed as `createVoucherCodes({ source })`. Only its `int(bound)` is used.

## Integration
The application creates the random source once (`createSource({ source: "secure" })` from fair-shuffle) and passes it as `source` to `createVoucherCodes`, then hands the result to every component with a voucher-codes requirement (gift-cards, member-pricing, email-verification). Store codes as `generate()` returns them and pass anything a person typed through `normalise()` before a lookup; `null` means it cannot be a code. Wrap the insert of a new coded document in `withRetry(attempt, isDuplicateKey)` with a unique index on the code. Server only: codes are made where they are stored.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
No service or account; a pure library. Randomness comes from the random source the application passes in.

## Verification
`tests/web.test.ts` checks the settings template and its defaults, the setting ranges and the 40-bit floor, that each character is one draw over the alphabet's length mapped in order, a chi-squared test of 32,000 characters from a seeded source, short codes, the reading of typed codes (case, spaces, en dashes, full-width letters, wrong lengths, characters outside the alphabet), the collision retry and its limit, and the example with a cryptographic source. The voucher-codes class suite (`classes/voucher-codes-class/check.mjs`) checks the same contract against any implementation with its own doubles of the random source.

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)

## Scenarios and presentation
A customer buys a gift card: the shop stores `KQ7M-3TXA-HP9C` and emails it. The recipient reads it out over the phone as "kq7m 3txa hp9c"; the staff member types it in lower case with spaces and the shop finds the card. A shopper confirms an email address with the six-character code `X4KM9P`.

## Updates and removal
Patch updates replace the files only; the component keeps no data. Changing `groups`, `groupLength` or `alphabet` after codes have been issued stops `normalise` recognising the earlier codes, so keep the shape for the life of the shop.
