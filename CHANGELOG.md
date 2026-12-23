# Changelog

All notable changes to Storify are documented in this file.

## [3.4.1] - 2026-12-23

### Fixed
- **Product Badges API 500 error (Root Cause):** Fixed reversed `withApi(handler, options)` argument order to `withApi(options, handler)` in `app/api/product-badges/route.ts` (`GET`, `POST`) and `app/api/product-badges/[id]/route.ts` (`PATCH`, `DELETE`). Previously, `typescript.ignoreBuildErrors: true` allowed compilation while runtime requests threw `TypeError: handler is not a function`.
- **Product Badges Team Permissions:** Added `{ prefix: "/api/product-badges", write: WRITE.products }` in `lib/access/team-route-permissions.ts` so restricted admin team members with product permissions can manage badges without 403 errors.
- **Product Badges Sidebar Localization:** Added `admin.sidebar.productBadges` across all 18 locale JSON files (`af`, `ar`, `bn`, `de`, `en`, `es`, `fr`, `ha`, `hi`, `ig`, `ja`, `nl`, `sw`, `tr`, `xh`, `yo`, `zh`, `zu`).
- **Product Badges Manager & Product Form Resilience:** Upgraded `components/admin/product-badges-manager.tsx` with explicit `response.ok` handling, unauthorized/server/network/malformed error states with Retry, shadcn `Dialog` create/edit popup, `AlertDialog` delete confirmation, and optimistic toggle rollback. Hardened `components/admin/product-form.tsx` with inline error/retry and quick admin badge creation without blocking product saves.
- **Mobile Scroll-to-Top Blanking & Main-Thread Reflows:** Optimized `components/store/global-ambient-backdrop.tsx` to replace oversized `120lvh` + `contain: strict` GPU layers with fixed `inset-0`, skip scroll-time DOM/canvas image scanning on mobile (`<768px`), reduced-motion, data-saver, and low-memory devices, and schedule desktop scans via `requestIdleCallback`.
- **Product Cards & Badges:** Removed per-card `setInterval` timers, letter-by-letter typing delays, and badge indicator dots in `components/products/modern-product-card.tsx`; replaced stacked/cycling timers with a single bounded swipeable badge container; removed duplicate out-of-stock pill and `Request a Quote` button from homepage/listing product cards (preserving the real quote flow on product detail pages); switched product title hover color from blue `store-link` to theme `primary`.
- **Product Detail Variants & Reviews:** Updated `components/products/option-value-selector.tsx` with horizontal snap-scrolling for overflowing mobile options and theme `primary` selection tokens. Updated `components/reviews/reviews-list.tsx` fallback sort label from `"Newest"` to `"Most Recent"`. Removed hard-coded blue alert classes in `components/products/preorder-waitlist-form.tsx`.

### Added
- **Back-in-Stock Notification System:**
  - Model `models/stock-notification.model.ts` (exported from `models/index.ts`) with idempotent partial unique index `{ productId: 1, variantId: 1, email: 1 }` (`status: "pending"`).
  - API `POST /api/products/[slug]/stock-notify` for guest and signed-in one-time restock subscriptions.
  - API `GET /api/stock-notify/unsubscribe?token=...` for one-click opt-out.
  - Dispatcher `lib/inventory/back-in-stock-notify.ts` hooked into `lib/products/product-after-save.ts` using existing `sendEmail` service with atomic claim transitions and `dedupeKey`.
  - Compact UI `components/products/back-in-stock-form.tsx` mounted on out-of-stock product detail pages.
- **Closing Tiles Sphere Homepage Showcase:** Added `components/ui/closing-tiles-sphere.tsx` fed by real Storify store data, replacing the homepage Top Vendors display in `components/store/home-top-vendors.tsx` without removing legacy vendor-list config. Includes centered store preview `Dialog` with Next.js `View full profile` navigation, app icon CTA (`Get it Now` -> `/become-vendor`), and reduced-motion/offscreen pause safeguards.

### Changed
- **Authentication & Account Sheet:** Updated `components/layout/account-drawer.tsx` to open as a mobile bottom sheet and `components/layout/account-drawer-content.tsx` to show a two-step `Login` / `Create account` choice first. Removed unnecessary borders on login/register cards, underlined `Forgot password?`, and added glassy Google, Apple, Facebook, and Shop.com buttons (`Coming soon` popup for unconfigured providers).
- **Footer, Track Order, Benefits, Vendor Cards & Blog:** Reset footer accordion on route change and updated bottom slogan to `YOUR ALL ECOMMERCE NEED ONE PLATFORM`; updated Track Order form card to glassy rounded styling; converted `ServiceBenefits` into a swipeable mobile carousel with `primary` icons; removed `priceTier` from vendor card stats; prefixed blog card and featured article author bylines with `By`.

### Safe Deployment & Index Notes
- No destructive migrations are required.
- On first startup or via index sync, MongoDB will create the idempotent partial unique index `uniq_pending_stock_notify_product_variant_email` on the `stocknotifications` collection.
