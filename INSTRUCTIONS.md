# Voucher codes instructions

## For the agent
Select this component for the voucher-codes slot whenever gift cards, member pricing or email verification are included. Keep the default settings unless the owner asks for another code shape. Connect its `random-source` requirement to the fair-shuffle component (setting `source` `secure`), and connect the provided `voucher-codes` to gift-cards, member-pricing and email-verification.

- Select package `pkg:clod/com.clodhub/voucher-codes` version `0.1.0`.
- Settings to configure:
  - `groups` (integer; optional; default `3`)
  - `groupLength` (integer; optional; default `4`)
  - `alphabet` (string, identifier; optional; default `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`)
- Connect the provided `voucher-codes` (com.clodhub/voucher-codes 1.0.0) to gift-cards, member-pricing and email-verification.
- Supply `random-source` (com.clodhub/random-source 1.0.0) from fair-shuffle with `source` `secure`; never a seeded source in a shop.
- No accounts or keys are needed.

## For the developer
Nothing to supply. Create one instance at start-up: `createVoucherCodes({ source: createSource({ source: "secure" }) })` (fair-shuffle's entry module), and pass it to the components with a voucher-codes requirement. Normalise every code that comes from a person, a link or a form before looking it up.

## How to check
From the component directory:

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)
- `python3 -m clod review <digest> --store STORE --policy POLICY --trusted --allow-network` runs the packaged checks.
