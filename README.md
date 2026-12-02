<<<<<<< HEAD
# AquaPure – Water Purifier E-Commerce (Califnco Round 1)

Customer + Dealer mobile app (Expo / React Native) with a live admin panel (Next.js on Vercel), backed by Firebase Auth and Firestore.

## Links

| Item | Link |
|---|---|
| Admin panel (Vercel) | `PASTE_VERCEL_URL` |
| Mobile app code | `PASTE_GITHUB_REPO_URL` (folder `mobile-app`) |
| Admin panel code | `PASTE_GITHUB_REPO_URL` (folder `admin-panel`) |
| Demo recording | `PASTE_RECORDING_LINK` |
| APK | `PASTE_APK_LINK_OR_REMOVE` |

## Architecture

```
Expo app (Customer / Dealer) --read/write--> Firestore <--realtime onSnapshot-- Next.js Admin (Vercel)
                                                  ^
Admin changes status --> /api/notify (Vercel) --> FCM / EmailJS / TextBee (optional channels)
```

- **Mobile app:** Expo (React Native), Firebase Auth (email/password), Firestore.
- **Admin panel:** Next.js on Vercel, Firebase client SDK for live data, `firebase-admin` in API routes.
- **Database:** Firestore collections `users`, `products`, `orders`, `serviceRequests`.
- **Security:** `firestore.rules` stop users from making themselves admin or approving their own dealer account. Admin-only writes on products, order status and service requests.

## What is working

- Customer and dealer signup / login with role-based routing
- Dealer approval flow: dealer sees a "pending" screen until the admin approves; the screen updates live
- Catalog of 52 products in 5 categories (purifiers, dispensers, pumps, filters, spares) with search, category filter, product detail and image zoom
- Retail price for customers, wholesale price and minimum bulk quantity for dealers
- Cart and checkout with delivery address picked on an OpenStreetMap map (reverse geocoded with Nominatim)
- Orders saved to Firestore and shown live in the admin panel (`onSnapshot`)
- Order history in the app; status changes made by the admin appear live in the app with an in-app alert
- Service booking (installation / repair / filter change / AMC) with an admin service desk
- Admin panel: dashboard stats, live orders with status control, dealer approve/reject, service desk with technician notes
- Dark mode, referral code (shareable)
- `/api/notify` route that can send push, email and SMS when an order status changes (activates when the matching keys are set)

## In progress

- **Razorpay payment (test mode):** WebView checkout is integrated; final end-to-end test pending account activation
- **AI Instagram automation (n8n):** workflow design done (schedule trigger, Gemini caption, image generation, Cloudinary, Instagram Graph API); not built yet
- **Push notifications (FCM):** needs a standalone APK build (not possible in Expo Go); the server route is ready
- **Android APK:** to be built with EAS Build
- **Email / SMS (EmailJS, TextBee):** server route is written; keys not configured yet
- **Bonus items:** WhatsApp status automation, referral discount at checkout

## Tool choices and alternatives

| Need | Used | Why |
|---|---|---|
| Backend logic | Vercel API routes (not Cloud Functions) | Cloud Functions need the paid Blaze plan |
| Product images | Pollinations AI image URLs | Free, no key, image matches product name |
| Maps | OpenStreetMap + Leaflet + Nominatim | Free, no credit card |
| Notifications | FCM + EmailJS + TextBee | Free tiers |

## Run locally

**Mobile app**
```bash
cd mobile-app
npm install
npx expo install react-native-webview react-native-safe-area-context
npm install firebase@latest
# put your Firebase config and Razorpay test Key ID inside App.js
npx expo start -c
```

**Admin panel**
```bash
cd admin-panel
npm install
# copy .env.local.example to .env.local and fill the values
npm run dev
```

**Firestore rules**
```bash
firebase deploy --only firestore:rules --project <your-project-id>
```

**First admin:** sign up in the app, then in Firestore set `users/<uid>.role` to `admin`.

## Notes

- Secrets (`.env.local`, service-account JSON) are not committed; they are set as Vercel environment variables.
- Razorpay is used in test mode only (card `4111 1111 1111 1111`).
=======
# aquapure-ecommerce
>>>>>>> e64adc7df14db57cdb8a5490fe5c193980611f3b
