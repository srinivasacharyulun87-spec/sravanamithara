# శ్రవణమిత్ర (Sravanamithra)
Telugu and English Panchangam companion. Plain HTML, CSS and JavaScript on GitHub Pages.

## Files
| File | What it holds |
|---|---|
| `book.js` | Values from the printed Panchangam (data) |
| `festivals.js` | Festival dates (data) |
| `cities.js` | Cities (data) |
| `translations.js` | All Telugu and English screen text (data) |
| `info.js` | Tithi, Nakshatra, Rasi names and facts (data) |
| `version.js` | App version |
| `panchangam.js` | Calculations and the "book first" rule |
| `script.js` | The screens |
| `index.html`, `style.css` | Page and design |
| `sw.js`, `manifest.json` | Offline use and installing |

## How to update (GitHub: open the file, press the pencil, edit, Commit changes)

**New Panchangam date** (`book.js`): paste a block after the last date, inside `window.BOOK_DATA = { ... }`.

    '2027-01-01': {
      tithi: ['నవమి', '12:40'], nakshatra: ['చిత్త', '17:05'],
      sunrise: '06:36', sunset: '17:46',
      varjyam: ['23:10-00:52'], durmuhurtham: ['08:50-09:35'], amrita: []
    },

(These numbers only show the format. Type the real ones from your book.)

**New festival** (`festivals.js`):

    { date: '2028-01-15', nameEn: 'Makara Sankranti', nameTe: 'మకర సంక్రాంతి', type: 'festival' },

**New city** (`cities.js`):

    { id: 'khammam', nameEn: 'Khammam', nameTe: 'ఖమ్మం', lat: 17.247, lon: 80.150 },

**New translation** (`translations.js`): add `key: ['English', 'తెలుగు'],`
then use `data-t="key"` in `index.html` or `t('key')` in `script.js`.

Keep the commas and quote marks exactly as in the examples.

## Accuracy
Calculated values are approximate. The traditional method was compared with the Butte Gantala
Panchangam only for 5-15 December 2026. Confirm important dates and muhurthams in a Panchangam.
