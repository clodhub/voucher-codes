# Voucher codes instructions

## For the agent
Select this component for bearer codes. Connect voucher-codes to its consumers; there is no random-source input. Short codes need consumer-enforced expiry and attempt limits.

- Select package `pkg:clod/com.clodhub/voucher-codes` version `0.2.0`.
- Settings to configure:
  - `groups` (integer; optional; default `3`)
  - `groupLength` (integer; optional; default `4`)
  - `alphabet` (string, identifier; optional; default `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`)
- Connect the provided `voucher-codes` (com.clodhub/voucher-codes 1.0.0) to the consumer that needs it.
- No accounts or keys are needed.

## For the developer
Use createVoucherCodes(installedSettings()). Normalise every external code before lookup and retain a unique code index.

## How to check
From the component directory:

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.14)
- `python3 -m clod review <digest> --store STORE --policy POLICY --trusted --allow-network` runs the packaged checks.
