# శ్రవణమిత్ర (Sravanamithra)  -  version 3.1.1
Telugu and English Panchangam companion. Plain HTML, CSS and JavaScript on GitHub Pages. No server, no paid service, no secret keys.

## 3.1.1 (Android preparation)
- Added `icon-maskable-512.png`: a launcher icon with safe padding, so Android can crop it into a circle or rounded shape without cutting the artwork. It is listed in `manifest.json` with `"purpose": "maskable"`.
- The manifest description no longer mentions Kundali (that feature was removed in 3.1).
- Nothing else changed. This is the file set to upload before packaging the app for Google Play.

## What is in 3.1
| Tab | What it does | What it does NOT do |
|---|---|---|
| **Reminders** | Daily Panchangam, daily Moon sign, festivals, Ekadashi and Pournami, Rahu Kalam, Yamagandam, Abhijit and Brahma Muhurtham reminders. Choices are saved on the device. Saved notifications and announcements can be read offline. | It cannot promise delivery while the app is closed (see "Three kinds of reminder"). |
| **Navagraha** | Nine Grahas with weekday, symbol, significance, colour, gem and grain in Telugu and English. The Graha of the selected day is highlighted. | Lists follow common tradition and can differ between traditions. |
| **Privacy** | A Privacy Policy page (`privacy.html`, English and Telugu) linked from the menu, Settings and the About tab. | It is a plain description of what this app stores and which sites it connects to. It is not legal advice. |
| **Offline / install** | Works without internet after one visit. Install button, offline bar, "new version" bar, offline page. | New calculations for data that was never opened, announcements and updates need internet. |

## Three kinds of reminder (they are different, and the app says so)
1. **Local (in-app) reminders.** The app works the reminders out on your device and shows them inside the app. No internet. Only while the app is open (even in another tab). If the app was closed, the reminder is saved in "Saved notifications" as *Missed*.
2. **Browser notifications.** The same reminders shown in the phone or computer notification area. The person must allow notifications. They are still started by this app or the browser on the device, **not by a server**. While the app is closed, delivery is **not guaranteed**:
   * Chrome on Android can wake an *installed* app every few hours ("periodic background sync"). The browser chooses the time. It is not exact and may never happen if the phone saves battery.
   * "Exact scheduled notifications" (Notification Triggers) are almost never supported. The app uses them only if the browser reports support, and the Reminders tab shows whether it does.
   * iPhone and iPad: notifications work only for an app added to the Home Screen, and background timing is up to iOS.
3. **Real push.** A server sends the message to the device even when the app is closed. This needs a push server and keys that the **owner** sets up. It is **not set up** in this app, so nothing is sent this way until you do the steps below.

## Real push: what you need (optional, later)
Nothing in this app sends push messages by itself. To add it:
1. Make a VAPID key pair (free). Example: `npx web-push generate-vapid-keys`.
2. Put **only the public key** and your server address in `push-config.js`. Never put the private key in any file of this app or in GitHub.
3. Run a small push server (a free Cloudflare Worker, Firebase Cloud Messaging, or your own). It must:
   * accept `POST <serverUrl>/subscribe` with `{ "subscription": {...}, "lang": "te", "city": "hyderabad" }` and store it,
   * allow cross-origin requests from your GitHub Pages address,
   * later send a Web Push message to each stored subscription, signed with the private key. Body format: `{"title":"...","body":"...","url":"./#festivals"}`.
4. When both values in `push-config.js` are filled, the "Connect to push server" button becomes active. `sw.js` already shows incoming push messages and opens the right tab when tapped.

Push services are run by the browser makers (for Chrome, Google's service). Whether a message arrives also depends on the phone's battery and data settings.

## Announcements (a message you can send to everyone)
Edit `announcements.json` on GitHub (give every message a new, unique `id`). The app downloads it when it is opened with internet (and on a background check where supported), saves it, and shows new messages in the Reminders tab and, if allowed, as a notification. This is **not** push: people only get it the next time the app or its background check runs.

## Files
| File | What it holds |
|---|---|
| `index.html`, `style.css` | Page and design |
| `script.js` | The screens, tabs, menu |
| `translations.js` | All Telugu and English screen text (data) |
| `navagraha.js` | The nine Grahas (data) and the Navagraha tab |
| `reminders.js` | Which reminders are due and when (shared by the page and `sw.js`) |
| `notify.js` | Reminders tab, permission, notifications, announcements sync |
| `pwa.js` | Offline bar, install button, update bar, service worker start |
| `push-config.js` | Optional real push settings (empty) |
| `announcements.json` | Owner messages (data) |
| `privacy.html` | Privacy Policy (English and Telugu). Update the date and text if the app starts storing or sending anything new. |
| `sw.js` | Service worker: offline files, background reminder check, push |
| `offline.html` | Page shown if the app was never saved and there is no internet |
| `manifest.json` | Name, colours and icons for installing |
| `icon-maskable-512.png` | Launcher icon with safe padding for Android (used when the app is packaged for Google Play) |
| `version.js` | App version. **Change it on every release** so phones refresh their saved files. |
| `book.js`, `festivals.js`, `cities.js`, `info.js` | Data |
| `panchangam.js` | Calculations and the "book first" rule |

`sw.js` keeps this name on purpose: renaming the service worker would leave the old one running on phones that already installed the app.

## How to update (GitHub: open the file, press the pencil, edit, Commit changes)
**New Panchangam date** (`book.js`): paste a block after the last date, inside `window.BOOK_DATA = { ... }`.

    '2027-01-01': {
      tithi: ['నవమి', '12:40'], nakshatra: ['చిత్త', '17:05'],
      sunrise: '06:36', sunset: '17:46',
      varjyam: ['23:10-00:52'], durmuhurtham: ['08:50-09:35'], amrita: []
    },

(These numbers only show the format. Type the real ones from your book.)

**New festival** (`festivals.js`): `{ date: '2028-01-15', nameEn: 'Makara Sankranti', nameTe: 'మకర సంక్రాంతి', type: 'festival' },`

**New city** (`cities.js`): `{ id: 'khammam', nameEn: 'Khammam', nameTe: 'ఖమ్మం', lat: 17.247, lon: 80.150 },`

**New text** (`translations.js`): add `key: ['English', 'తెలుగు'],` then use `data-t="key"` in `index.html` or `t('key')` in the scripts.

**Navagraha wording** (`navagraha.js`): change a sentence inside quotes and save.

**Removed in 3.1:** the voice reader and My Kundali. If your GitHub still has `voice.js` and `kundali.js`, you can delete those two files; the app no longer uses them.

Keep the commas and quote marks exactly as in the examples.

## Privacy
Language, city, reminder choices and saved notifications stay in this browser (localStorage and IndexedDB). Nothing is uploaded. Deleting the site data removes them. The full text is in `privacy.html`. Only two outside sites are contacted: Google Fonts (fonts) and GitHub Pages (the app files). If you ever add real push, or anything else that sends data, update `privacy.html` first.

## Accuracy
Calculated values are approximate. The traditional method was compared with the Butte Gantala Panchangam only for 5-15 December 2026. Reminder times are calculated values too. Confirm important dates and muhurthams in a Panchangam or with a priest. The app makes no predictions.
