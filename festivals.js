/* festivals.js : DATA ONLY.
   ADDING A FESTIVAL: copy one block, change the date (year-month-day) and names. Save.
   REQUIRED: date, nameEn, nameTe, type ('festival')
   OPTIONAL: noteEn, noteTe
   Example:
   { date: '2028-01-15', nameEn: 'Makara Sankranti', nameTe: 'మకర సంక్రాంతి', type: 'festival' },

   Dates checked on 15 Dec 2026 from published calendars (Telangana 2027 holiday list,
   telugupanchangamdaily.com, and for Vaikuntha Ekadashi prokerala/drikpanchang).
   They can differ by a day between traditions: confirm with your own Panchangam. */
window.FESTIVALS = [
  { date: '2026-12-20', nameEn: 'Vaikuntha (Mukkoti) Ekadashi', nameTe: 'వైకుంఠ (ముక్కోటి) ఏకాదశి', type: 'festival' },
  { date: '2027-01-14', nameEn: 'Bhogi', nameTe: 'భోగి', type: 'festival' },
  { date: '2027-01-15', nameEn: 'Makara Sankranti', nameTe: 'మకర సంక్రాంతి', type: 'festival' },
  { date: '2027-01-16', nameEn: 'Kanuma', nameTe: 'కనుమ', type: 'festival' },
  { date: '2027-02-11', nameEn: 'Vasantha (Sri) Panchami', nameTe: 'వసంత (శ్రీ) పంచమి', type: 'festival' },
  { date: '2027-02-13', nameEn: 'Ratha Saptami', nameTe: 'రథ సప్తమి', type: 'festival' },
  { date: '2027-03-06', nameEn: 'Maha Shivaratri', nameTe: 'మహా శివరాత్రి', type: 'festival' },
  { date: '2027-03-22', nameEn: 'Holi', nameTe: 'హోళీ', type: 'festival',
    noteEn: 'Some calendars give 23 March.', noteTe: 'కొన్ని క్యాలెండర్లలో మార్చి 23.' },
  { date: '2027-04-07', nameEn: 'Ugadi', nameTe: 'ఉగాది', type: 'festival' },
  { date: '2027-04-15', nameEn: 'Sri Rama Navami', nameTe: 'శ్రీ రామ నవమి', type: 'festival' },
  { date: '2027-08-13', nameEn: 'Varalakshmi Vratham', nameTe: 'వరలక్ష్మీ వ్రతం', type: 'festival' },
  { date: '2027-08-17', nameEn: 'Sravana Pournami (Rakhi)', nameTe: 'శ్రావణ పౌర్ణమి (రాఖీ)', type: 'festival' },
  { date: '2027-09-04', nameEn: 'Vinayaka Chavithi', nameTe: 'వినాయక చవితి', type: 'festival' },
  { date: '2027-10-10', nameEn: 'Vijaya Dashami (Dasara)', nameTe: 'విజయదశమి (దసరా)', type: 'festival',
    noteEn: 'Some calendars give 9 October.', noteTe: 'కొన్ని క్యాలెండర్లలో అక్టోబర్ 9.' },
  { date: '2027-10-29', nameEn: 'Deepavali', nameTe: 'దీపావళి', type: 'festival' },
  { date: '2027-11-14', nameEn: 'Karthika Pournami', nameTe: 'కార్తీక పౌర్ణమి', type: 'festival' }
];
