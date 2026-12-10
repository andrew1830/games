// All event facts come from the FMCMEA director's letter, room list, schedule sheet,
// the FMCMEA band page, and the campus maps in the shared Drive folder.

export const STUDENT = { first: 'Ella', instrument: 'Flute', group: 'Intermediate Honor Band' };

// Local scene origin (metres): x = east, z = south. Origin lat/lng below.
export const ORIGIN = { lat: 36.70895, lng: -119.6806 };
export const toLatLng = (x, z) => ({
  lat: +(ORIGIN.lat - z / 111320).toFixed(6),
  lng: +(ORIGIN.lng + x / 89241).toFixed(6),
});

export const PLACES = {
  jensenLot: { name: 'Jensen Ave parking lot (west end)', ...toLatLng(-40, 100) },
  fowlerLot: { name: 'Fowler Ave parking lot', ...toLatLng(-98, -60) },
  southGate: { name: 'Campus south entrance', ...toLatLng(10, 75) },
  jfkGym: { name: 'JFK Gym', ...toLatLng(60, 25) },
  pac: {
    name: 'Paul Shaghoian Concert Hall',
    address: '2770 E International Ave, Fresno, CA 93730',
  },
};

const T = (iso) => new Date(iso);

export const EVENTS = [
  {
    id: 'audition',
    tab: 'audition',
    title: 'Audition',
    date: T('2026-12-12T08:05:00-08:00'),
    end: T('2026-12-12T08:15:00-08:00'),
    arriveBy: T('2026-12-12T07:15:00-08:00'),
    where: 'JFK Middle School, A-Building, 2nd floor',
    rooms: { warmup: 'A206', audition: 'A207' },
    dest: 'jensenLot',
  },
  {
    id: 'reh1',
    tab: 'rehearsals',
    title: 'First rehearsal (mandatory)',
    date: T('2026-12-12T14:30:00-08:00'),
    end: T('2026-12-12T17:30:00-08:00'),
    arriveBy: T('2026-12-12T14:15:00-08:00'),
    where: 'JFK Gym, same campus as the audition',
    dest: 'jensenLot',
    onlyIfSelected: true,
    note: 'Missing this rehearsal means losing the chair. The spot goes to the next student on the list.',
  },
  {
    id: 'reh2',
    tab: 'rehearsals',
    title: 'Full-day rehearsal',
    date: T('2027-01-08T09:00:00-08:00'),
    end: T('2027-01-08T16:00:00-08:00'),
    arriveBy: T('2027-01-08T08:45:00-08:00'),
    where: 'JFK Gym, same campus as the audition',
    dest: 'jensenLot',
    onlyIfSelected: true,
    note: 'Friday, a school day. Seven hours, so pack a lunch and water.',
  },
  {
    id: 'reh3',
    tab: 'rehearsals',
    title: 'Concert-day rehearsal',
    date: T('2027-01-09T09:00:00-08:00'),
    end: T('2027-01-09T12:00:00-08:00'),
    arriveBy: T('2027-01-09T08:45:00-08:00'),
    where: 'Clovis North Educational Center',
    dest: 'pac',
    onlyIfSelected: true,
    note: 'The letter says the Intermediate band rehearses in the Clovis North HS band room. The FMCMEA website lists the Performing Arts Center. Confirm with the director which door to use.',
  },
  {
    id: 'concert',
    tab: 'concert',
    title: 'Concert',
    date: T('2027-01-09T18:00:00-08:00'),
    end: T('2027-01-09T19:00:00-08:00'),
    arriveBy: null,
    where: 'Paul Shaghoian Concert Hall, Clovis North',
    dest: 'pac',
    onlyIfSelected: true,
    note: 'Student arrival time has not been announced yet. The director says details will follow.',
  },
];

export const AUDITION_TIMELINE = [
  { t: '7:15', what: 'Park in the Jensen Ave lot', detail: 'All 15 sections start at 8:00, so about 475 families arrive at once. Get a spot before the rush.' },
  { t: '7:20', what: 'Walk in through the south entrance', detail: 'Cross the plaza to the east doors of A-Building, then take the stairs to the 2nd floor.' },
  { t: '7:25', what: 'Warm up in A206', detail: 'East side of the 2nd-floor balcony, next door to the audition room.' },
  { t: '7:55', what: 'Wait outside A207', detail: 'Ella is second in line (8:00 goes first). Students wait outside until 1 to 2 students before their time.' },
  { t: '8:05', what: 'Audition in A207', detail: 'Timed. If a judge stops her early, that is normal and not a bad sign.' },
  { t: 'After', what: 'Watch for results', detail: 'Posted on the FMCMEA band page. If selected, the first rehearsal is at 2:30 PM today in the JFK Gym.' },
];

export const LINKS = {
  results: 'https://www.fmcmea.org/band',
  music: 'https://drive.google.com/drive/folders/1-2M-QxMfNmKADwPUxUqp8tiDFyyGrI8C?usp=sharing',
  schedule: 'https://docs.google.com/spreadsheets/d/1F1JciveY2X2qt4V6nZb-IdDuTgeQ8N2D4E7iQ3ykOjU/edit?usp=sharing',
  folder: 'https://drive.google.com/drive/folders/1DubKF-Aav0RpASIiH1ULzR0Z0tHupFTz',
  director: 'mailto:melissa_vallejos@sangerusd.net',
};

export const CHECKLIST = {
  'Audition morning': [
    'Flute, cleaning rod and cloth',
    'Printed Intermediate excerpts from the FMCMEA site',
    'Pencil',
    'Water bottle and a small snack',
    'Warm layer (fog mornings are cold)',
    'Phone charged, this app opened once on Wi-Fi so it works offline',
  ],
  'If selected (Dec 12, 2:30 PM)': [
    'Stay nearby. The rehearsal is the same afternoon',
    'Music folder and pencils',
    'Ask the director whether to bring a stand',
  ],
  'Jan 8 full day': [
    'Lunch and water',
    'Excuse from school for Friday',
  ],
  'Concert day, Jan 9': [
    'Concert attire (ask the director what to wear)',
    'Morning rehearsal 9 to 12, concert at 6:00 PM',
  ],
};
