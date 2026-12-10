# CareConnect Web App

A responsive web app for **St. Jude Therapy Center**. It puts therapy schedules, session notes, feedback and announcements in one place for **parents, therapists and the center admin**. It replaces the Messenger and Facebook threads the center uses today.

Built with plain **HTML, CSS and JavaScript**. There's no framework and no build step.

> **Two modes.** With no Firebase config, the app runs in **demo mode**: sample data is saved in your browser (localStorage) only. Paste your Firebase config into `js/firebase-config.js` to switch to **cloud mode**: real logins (Firebase Authentication) and shared live data (Cloud Firestore). See [Firebase setup](#firebase-setup). The AI features still use built-in sample answers.

---

## How to run it

**Option 1: double-click.** Open `index.html` in Chrome, Edge or Firefox. Everything works except installing the app and offline mode.

**Option 2: local server (recommended).** This also turns on install and offline mode.
- VS Code: install the **Live Server** extension, right-click `index.html`, then choose **Open with Live Server**.
- Or, in this folder, run `python -m http.server 8000` and open http://localhost:8000

**Option 3: GitHub Pages.** Go to Settings → Pages → Source: *Deploy from a branch* → `main` / root. The site will be at `https://<user>.github.io/CareConnect-WebApp/`.

**Option 4: Firebase Hosting (the live site).** https://care-connect-web-app.web.app updates by itself when something is merged into `main` (see [Firebase setup](#firebase-setup)).

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Parent (2 children) | ana@example.com | parent123 |
| Therapist | maria@stjude.test | therapist123 |
| Admin | admin@stjude.test | admin123 |

The login page also has buttons that sign in as each role. To start over with the original sample data, go to **Profile → Reset demo data**.

---

## Features

**Everyone**
- Login, "keep me signed in", and forgot password (email → 6-digit code → new password)
- Profile view and edit, and change password
- Notifications (bell icon)
- **English / Filipino** switch
- Top bar navigation with an icon per page (hamburger menu on phones) and the center's logo
- Floating round "+" button for create actions (request session, add note, new accounts, announcements, schedules)
- Public landing page under the login: center overview, the 4 programs, how to get started, and an inquiry form. Inquiries appear in Admin → Inquiries (New / Replied / Closed). Photos are free Unsplash photos; contact details in `js/data.js` (`CENTER`) are dummy placeholders
- **Installable PWA** that works offline after the first visit

**Parent / Guardian**
- Home: child switcher (for more than one child), next session, add to calendar (.ics), latest AI progress summary, and announcements
- Schedule: upcoming and past sessions, **cancel** (24-hour rule, approved by the admin), and **request a session** with AI-suggested open slots
- **AI Assistant** chatbot that answers in English or Filipino
- Feedback: star rating, topic, message, and an anonymous option

**Therapist**
- Today: today's sessions and sessions that still need notes
- **Session notes**, then **"Write parent summary with AI"**. The therapist edits and approves it, and the parent gets notified.
- My children: assigned children, their programs, next session and parent contact

**Admin**
- Dashboard: sessions today, pending requests, feedback numbers and quick actions
- Requests: approve or decline parents' new-session and cancellation requests
- Schedule: week view with a therapist filter, plus **Create schedule** with conflict checks, weekly repeat and **AI slot suggestion**
- Accounts: create parent accounts (with child info; the birthday fills in the age automatically), add more children, create therapist accounts, and activate or deactivate accounts
- Feedback summary: average rating, rating spread, counts by topic, and a filter
- Announcements: post in English and Filipino, and all parents get notified

**Programs:** Language and Communication Development, Applied Behavior Analysis (ABA), School Readiness and Playgroup Class.

---

## AI features (emerging technology)

| Feature | Where | What it does |
|---|---|---|
| Parent chatbot | Parent → AI Assistant | Answers questions about the parent's own children's schedule, the programs, cancelling, progress and center hours, in EN or FIL. It never gives medical advice. |
| Progress summaries | Therapist → Session notes | Turns short clinical notes into a friendly summary for parents. The therapist must approve it before parents see it. |
| Smart scheduling | Parent → Request a session, Admin → Create schedule | Normal code (`scheduling.js`) finds slots with **no conflicts**. AI ranks them by the child's usual time and therapist, how soon the date is, and therapist workload, then explains the top pick. |

Right now `js/ai.js` runs in **`mock` mode**: rules in that file create the answers, so the demo works offline and costs nothing. To use a real free AI (Google Gemini):

1. Get a free API key from Google AI Studio.
2. Deploy the site on Netlify and use `serverless-example/netlify/functions/ai.js`. It keeps the key secret.
3. Set `AI_CONFIG.mode = 'live'` in `js/ai.js`.

**Never put an API key in the browser JavaScript.** Anyone can open DevTools and copy it.

---

## Project structure

```
index.html              Single page. Loads all scripts in order.
manifest.json, sw.js    PWA: install and offline support
css/styles.css          All styles (brand green, responsive rules)
js/
  storage.js            Safe localStorage wrapper (never throws)
  firebase-config.js    Firebase web config (null = demo mode)
  cloud.js              Starts Firebase in cloud mode
  vendor/firebase/      Firebase JS SDK files (served from this site, work offline)
  i18n.js               English + Filipino text
  utils.js              Dates, escaping, calendar file, small helpers
  data.js               SAMPLE DATA (seed), center info, programs
  store.js              DATA LAYER: the only file that reads/writes data (localStorage or Firestore)
  scheduling.js         Free-slot finder + conflict checker
  ai.js                 AI features (mock now, live later)
  auth.js               Login, logout, passwords, new accounts (demo or Firebase Auth)
  ui.js                 Icons, badges, dialogs, toasts, form helpers
  views/landing.js      Public landing page + inquiry form
  views/shared.js       Login + profile screens
  views/parent.js       Parent portal
  views/therapist.js    Therapist portal
  views/admin.js        Admin portal
  app.js                Router + app shell (top bar, menu)
serverless-example/     Example AI proxy for later (not used yet)
firebase.json           Firebase Hosting + Firestore + emulator settings
.firebaserc             Firebase project id (care-connect-web-app)
firestore.rules         WHO CAN READ/WRITE WHAT (the real security)
tools/seed.js           Puts demo logins + sample data into Firebase
.github/workflows/      Deploys to Firebase when main changes
```

Each screen is an object with `render(user)`, which returns HTML, and `mount(element, user)`, which adds button clicks. URLs look like `#/parent/schedule`.

### How errors are handled

- **Storage.** Always use `SafeStorage` (js/storage.js), never `localStorage` directly. If the browser blocks storage, the app still runs and shows a banner.
- **Saving.** `Store` checks saved data when it loads and repairs or resets damaged data. If a save fails (storage full), a banner appears, and `UI.savedToast(...)` shows an error instead of the success message. Use `UI.savedToast` after any change.
- **Missing items.** `Store.*.update()` returns `null` if the item no longer exists. Call `UI.goneToast()` in that case.
- **Crashes.** If a page throws an error, `App.render()` shows a "Something went wrong" screen with "Back to home" and "Reset demo data".
- **Two tabs.** A change saved in one tab is loaded in the other, so tabs don't overwrite each other.
- **AI.** In live mode, if the AI is offline, slow (15 s) or sends a bad answer, the built-in rules answer instead and the screen says so.
- **Dates.** "Today" and the 24-hour cancel rule use the center's time zone (Asia/Manila), whatever the phone is set to.

## Firebase setup

The live site is https://care-connect-web-app.web.app (Firebase Hosting, project `care-connect-web-app`). These steps are done **once**, by someone who is an Owner or Editor of that Firebase project.

1. **Turn on logins.** [Firebase console](https://console.firebase.google.com/) → your project → Build → **Authentication** → Get started → Sign-in method → **Email/Password** → Enable.
2. **Create the database.** Build → **Firestore Database** → Create database → choose a location near the Philippines (e.g. `asia-southeast1`, Singapore) → start in **production mode**. (The rules in `firestore.rules` replace the default ones on the first deploy.)
3. **Connect the app.** Project settings (gear) → General → Your apps. If there's no web app yet, click the `</>` icon and register one (no need to set up Hosting there). Copy the `firebaseConfig` values into `js/firebase-config.js` instead of `null`.
4. **Install the Firebase CLI** on your computer: install [Node.js](https://nodejs.org/) (LTS), then run `npm install -g firebase-tools` and `firebase login`.
5. **Add the sample data and demo logins.** Project settings → Service accounts → **Generate new private key**. Save the file **outside** this folder (never commit it). Then:
   ```
   cd tools
   npm install
   # Mac/Linux:
   GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json node seed.js
   # Windows (Command Prompt):
   set GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\key.json
   node seed.js
   ```
   This creates the demo accounts (same emails and passwords as demo mode) and the sample data. Session dates are relative to today, so run `node seed.js --reset` again before a class demo to get fresh dates. `--reset` **deletes all data** first.
6. **Automatic deploys from GitHub.** In GitHub: this repo → Settings → Secrets and variables → Actions → **New repository secret**. Name: `FIREBASE_SERVICE_ACCOUNT`. Value: the whole content of the key file from step 5. From then on, every merge into `main` deploys the site and the Firestore rules, and every pull request gets a temporary preview link. (The site deploys with only *Firebase Hosting Admin*. For the Firestore rules job, the service account also needs *Firebase Rules Admin*, *Cloud Datastore Index Admin* and *Service Usage Consumer*: add them in Google Cloud console → IAM, on the account whose email is in the key file.)
   - To deploy by hand instead: `firebase deploy` from this folder.
7. **Before real families use it:** set `SHOW_DEMO_ACCOUNTS = false` in `js/firebase-config.js`, delete or deactivate the demo accounts, and create the real admin account (Authentication → Add user, then a matching document in Firestore `users/{that user's UID}` with `role: "admin"`, `name`, `email`, `status: "active"`).

### How cloud mode works

- **Logins:** Firebase Authentication. Passwords never reach Firestore. "Forgot password" sends a real reset email. The admin creates parent and therapist accounts from the Accounts page. Deactivated accounts are signed out and lose all access in the rules.
- **Data:** each collection (`users`, `children`, `sessions`, `requests`, `notes`, `feedback`, `announcements`, `inquiries`, `notifications`, `settings`) is a Firestore collection. A person's document id in `users` is their Firebase UID (the demo accounts use `U_0001` to `U_0010`).
- **IDs:** every other record gets a short numbered ID of at most 10 characters: a letter for the kind of record and a number that counts up, e.g. `S_0001` (session), `C_0001` (child), `R_` request, `N_` note, `F_` feedback, `A_` announcement, `Q_` inquiry, `NT_` notification. The numbers come from the `counters` collection, inside a transaction, so two people never get the same ID.
- **Real data:** the admin adds real families, children and therapists in the app (Accounts), and edits the center's address, phone, email, Facebook page and hours in Profile → Center details (saved in `settings/center`). The demo accounts and sample data stay alongside them. `node seed.js` without `--reset` refreshes only the sample data and keeps the real data.
- **Testing locally:** add `?demo=1` to a localhost address to force demo mode, or `?emulator=1` to use the Firebase emulators.
- **Who sees what** (`firestore.rules`): parents see only their own children, requests, notes, feedback and notifications, plus staff names, announcements and session times (needed to find free slots). Therapists see children, sessions and notes, but not requests, feedback or inquiries. The admin sees everything. Visitors who aren't signed in can only send an inquiry and read the 4 to 5 star reviews shown on the landing page.
- **Live updates:** a request a parent sends shows up on the admin's screen without reloading.
- **Offline:** Firestore keeps a copy on the device, and changes made offline are sent when the connection comes back.
- Profile → "Reset demo data" is hidden in cloud mode. Use `tools/seed.js --reset` instead.

### Testing on your computer (no real project needed)

```
firebase emulators:start          # in this folder; needs Java 11+
cd tools && npm install && npm run seed:emulator
```
Then open the app from a local server (e.g. `python -m http.server 8000`) at http://localhost:8000/?emulator=1. The emulator UI at http://localhost:4000 shows the data and logins.

---

## Next steps

1. **Live AI.** Follow the steps in the AI section above (Firebase Cloud Functions can host the AI proxy).
2. **Real notifications.** Use push notifications or email (for example Firebase Cloud Messaging) for session reminders.
3. **Tighter therapist access.** Therapists can currently read all children and notes. Limit it to their assigned children if the center wants that.

## Notes

- **Demo mode only:** passwords are plain text in `js/data.js`, all data lives in each visitor's own browser, and the password reset shows the code on screen. Cloud mode fixes all three.
- Children's names and diagnoses in `data.js` are made up.
