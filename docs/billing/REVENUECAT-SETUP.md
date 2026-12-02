# In-app subscriptions (RevenueCat) — setup runbook

Code is in place; the steps below need accounts/credentials and cannot be done from the repo.

## How it fits together
App (Capacitor) --Purchases plugin--> App Store / Google Play --> RevenueCat --webhook--> `POST /api/billing/revenuecat`
--> `learn_apply_store_event()` (DB) --> `learn_entitlements` row (source `subscription`, scope `all`) --> `resolveAccess()` unlocks Premium.

- The RevenueCat **app user id is the learning Supabase user id**. `lib/billing/purchases.ts` reads it from `GET /api/billing/status` and calls `Purchases.logIn` before any purchase. Anonymous ids are ignored by the webhook.
- Basic and Pro both grant the same Premium entitlement today. Plan/cycle are recorded in `learn_store_subscriptions` so per-plan limits (Basic 9+1/day) can be enforced later; `checkProblemAccess()` in `lib/learn/domain/subscription.ts` is not wired to anything yet.
- math / english / korean are in `FREE_SITES` (nothing gated), so today a subscription only changes physics / chemistry. Remove a site from `FREE_SITES` to gate it again.

## 1. Database
Apply `supabase/migrations/202612020046_store_subscriptions.sql` to the **learning** Supabase project (rollback: `supabase/rollbacks/202612020046_store_subscriptions.down.sql`).

## 2. Store products (4 per store, identical ids)
`help.life.study.basic.monthly` ₩1,000 · `help.life.study.basic.annual` ₩10,000 · `help.life.study.pro.monthly` ₩10,000 · `help.life.study.pro.annual` ₩100,000.
- App Store Connect: one subscription group, 4 auto-renewable subscriptions, App Store Server Notifications V2 URL is configured **in RevenueCat**, not here. Sign Paid Apps agreement + banking/tax.
- Google Play Console: 4 subscriptions (a Play product id may carry a base plan suffix, `id:base-plan`; the webhook accepts both). Create a service-account for RevenueCat.

## 3. RevenueCat
- Project with an iOS app (bundle `help.life.app`) and an Android app (package `help.life.app`); upload the App Store Connect API key / Play service-account JSON.
- Entitlement `premium` attached to all 4 products. Offering `default` with the packages.
- Integrations > Webhooks: URL `https://life.help/api/billing/revenuecat`, **Authorization header value = the secret below**.

## 4. Secrets / env (Worker)
- `REVENUECAT_WEBHOOK_SECRET` — same value as the webhook Authorization header (`wrangler secret put REVENUECAT_WEBHOOK_SECRET`). Without it the endpoint answers 503.
- Build-time public SDK keys (not secret): `NEXT_PUBLIC_REVENUECAT_IOS_KEY`, `NEXT_PUBLIC_REVENUECAT_ANDROID_KEY`. `LEARN_SUPABASE_*` already exist.

## 5. Native apps (not created yet — no `ios/` or `android/` folders exist)
`npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android @revenuecat/purchases-capacitor`, `npx cap add ios && npx cap add android`, `npx cap sync`.
Xcode: add the In-App Purchase capability. `capacitor.config.ts` loads https://life.help in the shell, so the JS above runs against the live site and uses the native plugin through `window.Capacitor.Plugins.Purchases`.

## 6. Sandbox test checklist
1. Sign in to a learning account inside the app, open /payment, buy Basic monthly with a sandbox tester → `learn_entitlements` has a `subscription` row; `/api/billing/status` returns `premium: true`.
2. Redeliver the same webhook event → result `duplicate`, no second row.
3. Cancel in the store → status `cancelled`, access continues to `current_period_end`; let it expire → EXPIRATION event ends access.
4. Refund → `refunded`, entitlement revoked. Reinstall → "Restore purchases" brings it back.

## Policy (owner decision 2026-12-02)
- Free: the first 100 problems of every grade on every learning site (`FREE_PER_GRADE` in `lib/learn/domain/access.ts`); beyond that the monthly in-app subscription (Basic ₩1,000) unlocks the rest. The "premium" gate in the lesson runner links to https://life.help/payment.
- Referral discount: **web payment only**. The store apps hide the referral program, referral card and the bank-transfer block (`useIsNativeApp()` in `lib/platform/nativeApp.ts`) and charge the fixed store price.
- Still open: the legal documents are drafts; the store listing needs final privacy policy / terms URLs.
