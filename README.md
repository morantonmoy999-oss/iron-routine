# IRON ROUTINE — Installable Android PWA

## What is included
- Mobile-first training dashboard and 21-day calendar
- 4 strength days/week plus recovery/rest
- Exercise checkmarks and per-set tracking
- Rest timer, session notes and day completion
- Nutrition checklist and protein target calculator
- Weight/push-up/waist check-ins and chart
- Local browser persistence, JSON export/import
- PWA manifest and service worker for offline use

## Install on Android
A PWA must be served from HTTPS (or localhost). Opening `index.html` directly from Downloads will let you preview the app, but **will not install it as a PWA or enable its service worker**.

### Easiest route: GitHub Pages
1. Create a GitHub repository (for example `iron-routine`).
2. Upload all files and the `icons` folder from this project.
3. In repository Settings → Pages, deploy from the `main` branch and `/ (root)`.
4. Open the resulting `https://...github.io/...` URL in Chrome on Android.
5. Chrome menu → **Install app** or **Add to Home screen**.

Alternative: deploy the folder to Netlify or Cloudflare Pages. Any HTTPS static hosting works.

## Data and privacy
Workout data is stored in `localStorage` on the device/browser. It is not uploaded to a server. Use Progress → Export backup before clearing browser data or changing phones. Import the JSON backup to restore.

## Important
- This is a web app, not an APK.
- Background push notifications are not included; the app works offline after the first successful load from HTTPS.
- The exercise plan is a general beginner template, not medical advice. Use pain-free range of motion, conservative loading and seek qualified advice for injuries or persistent symptoms.
