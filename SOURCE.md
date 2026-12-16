# Source mapping

Reference revision: `219d7dc979278f850fe0efd83c5e11eee26c3217` of `george-mcintyre/totalsculpt` (the totalsculpt.com web monorepo). Paths below are relative to that repository's root.

- `implementation/server/codes.ts` <-
  - grouped codes: `web/apps/beauty-center/src/lib/voucher-code.ts:1-13` (three groups of four characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, joined by hyphens), used for gift cards (`web/apps/beauty-center/src/lib/gift-fulfilment.ts:91`) and member vouchers (`web/apps/beauty-center/src/app/api/special-pricing/approve/route.ts:62`);
  - short codes: `web/apps/beauty-center/src/lib/email-verify-store.ts:14-21` (six characters from the same alphabet, no separator);
  - the retry on a taken code: `web/apps/beauty-center/src/lib/gift-fulfilment.ts:76-78,91-137` (a second code when the insert fails with MongoDB's duplicate key error 11000);
  - reading typed codes: the upper-casing of every code before a lookup, `web/apps/beauty-center/src/app/api/gift-cards/lookup/route.ts:5`, `web/apps/beauty-center/src/app/api/gift-cards/validate/route.ts:12`, `web/apps/beauty-center/src/app/api/gift-cards/redeem/route.ts:12,33`, `web/apps/beauty-center/src/app/api/special-pricing/validate/route.ts:11`, `web/apps/beauty-center/src/app/api/special-pricing/lookup/route.ts:35,81`, `web/apps/beauty-center/src/app/api/special-pricing/de-inscribe/route.ts:26`, `web/apps/beauty-center/src/app/api/special-pricing/resend/route.ts:31`, `web/apps/beauty-center/src/app/api/reserve/route.ts:168,181`, `web/apps/beauty-center/src/lib/email-verify-store.ts:36`; and the regrouping of the reserve page's code field, `web/apps/beauty-center/src/app/[locale]/reserve/page.tsx:234-239`.
  - Generalised: characters use Node's cryptographic bounded-integer generator; code shape is configurable with a 40-bit minimum, normalisation accepts typed separators and full-width characters, and collision retries use the caller's collision test.
  - Left behind: what the codes are for (gift cards, member vouchers, email verification), which belongs to those components.
- `implementation/server/settings.ts`: new; the settings template clod renders at install.
- `implementation/server/index.ts`: new; the entry module.
- `tests/web.test.ts`: new; the test names name the source behaviours kept.
- `examples/consumer.ts`: new.
