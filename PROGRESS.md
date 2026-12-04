# KalaCart B2B Build — Progress

## Task 0: Orientation
**Status:** ✅ Complete

## Task 1: Types and data
**Status:** ✅ Complete
- `moq` and `tier_prices` on Product type
- `tiersFor`, `fromPriceFor`, and `unitPriceFor` helpers implemented

## Task 2: Retail / Business toggle
**Status:** ✅ Complete
- `ModeProvider` in `mode.tsx`, localStorage-backed, SSR-safe
- Toggle rendered in `Header.tsx`

## Task 3: Business-mode product UI
**Status:** ✅ Complete
- Product cards show bulk pricing ("From X/unit · MOQ N")
- Product detail page shows bulk tier pricing table and "Request Quote" button in Business mode

## Task 4: RFQ form and status page
**Status:** ✅ Complete
- `/rfq/new` route created with company, GSTIN validation, quantity >= MOQ, and server submission
- `/rfq/$code` route created showing quote status, quoted pricing, and "Accept & Place Bulk Order" button

## Task 5: Seller RFQ inbox
**Status:** ✅ Complete
- `/dashboard` updated with an "RFQ Inbox" tab listing open and quoted RFQs
- "Reply on WhatsApp" button opens pre-filled WhatsApp message `QUOTE <CODE>`

## Task 6: QUOTE reply over WhatsApp
**Status:** ✅ Complete
- WhatsApp webhook (`/api/public/whatsapp`) handles `^QUOTE\s+([A-Z0-9]{6})\s+(\d+(\.\d+)?)$`, verifies seller phone, updates RFQ status to `quoted`, saves quoted price, and sends confirmation

## Task 7: Catalog export
**Status:** ✅ Complete
- "Export GeM / ONDC Catalog" CSV download on dashboard
- Print-friendly `/catalog` page for saving as PDF, labeled "GeM / ONDC-Ready Catalog"

## Task 8: Installable app (PWA)
**Status:** ✅ Complete
- `/public/manifest.json` added with app name, theme color `#C1622F`, standalone mode, 192/512 icons
- `MOBILE.md` guide added explaining Capacitor / PWABuilder APK packaging

## Audit Results
**Status:** ✅ Complete
- **WhatsApp Webhook (`/api/public/whatsapp`):** Verified `QUOTE` branch is at the very top, wrapped in try/catch, and photo, `CONFIRM`, and edit branches are completely untouched.
- **Capacitor Check:** Verified zero Capacitor dependencies or code were added to the project.
- **Secrets Check:** Verified no secrets were written into `.env` or `.env.local`.
- **Dashboard Access:** Verified `/dashboard` loads normally without requiring a passcode gate.
