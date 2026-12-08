# CareConnect Web App

A responsive web app for **St. Jude Therapy Center**. It puts therapy schedules, session notes, feedback and announcements in one place for **parents, therapists and the center admin**. It replaces the Messenger and Facebook threads the center uses today.

Built with plain **HTML, CSS and JavaScript**. There's no framework and no build step.

> **Status: v1 (demo).** There's no database yet. Sample data is saved in your browser (localStorage), and the AI features use built-in sample answers. See [Next steps](#next-steps).

---

## How to run it

**Option 1: double-click.** Open `index.html` in Chrome, Edge or Firefox. Everything works except installing the app and offline mode.

**Option 2: local server (recommended).** This also turns on install and offline mode.
- VS Code: install the **Live Server** extension, right-click `index.html`, then choose **Open with Live Server**.
- Or, in this folder, run `python -m http.server 8000` and open http://localhost:8000

**Option 3: GitHub Pages.** Go to Settings → Pages → Source: *Deploy from a branch* → `main` / root. The site will be at `https://<user>.github.io/CareConnect-WebApp/`.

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
  i18n.js               English + Filipino text
  utils.js              Dates, escaping, calendar file, small helpers
  data.js               SAMPLE DATA (seed), center info, programs
  store.js              DATA LAYER: the only file that reads/writes data
  scheduling.js         Free-slot finder + conflict checker
  ai.js                 AI features (mock now, live later)
  auth.js               Login, logout, password reset (demo)
  ui.js                 Icons, badges, dialogs, toasts, form helpers
  views/landing.js      Public landing page + inquiry form
  views/shared.js       Login + profile screens
  views/parent.js       Parent portal
  views/therapist.js    Therapist portal
  views/admin.js        Admin portal
  app.js                Router + app shell (top bar, menu)
serverless-example/     Example AI proxy for later (not used yet)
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

---

## Next steps

1. **Database.** Pick one as a team (Firebase, Supabase, or PHP + MySQL). Then rewrite **only `js/store.js`** (and the login part of `auth.js`) to use it. The screens don't need to change. Firebase Authentication also gives real password-reset emails and stores passwords safely.
2. **Live AI.** Follow the steps in the AI section above.
3. **Real notifications.** Use push notifications or email (for example Firebase Cloud Messaging) for session reminders.
4. **Security rules.** Once there's a database, make sure parents can only read their own children's data and therapists only their assigned children.

## Notes

- Demo passwords are stored as plain text because there's no server yet. A real system must not do this.
- All data, including inquiries from the public page, lives in each visitor's own browser until there's a database. An inquiry sent from a parent's phone does not reach the admin's computer yet.
- The demo password reset says whether an email has an account and shows the code on screen. A real login service should do neither.
- Children's names and diagnoses in `data.js` are made up.
