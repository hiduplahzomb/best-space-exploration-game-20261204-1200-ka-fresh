// Every tuning number, name and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule depends on screen size.
// World space is a 6400x4200 star chart holding 14 named systems.

export const FIELD = { width: 1280, height: 720 };
export const WORLD = { width: 6400, height: 4200 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const SHIP = {
  name: 'KSV Cakrawala',
  thrust: 260,
  brake: 320,
  maxSpeed: 560,
  turnRate: 0, // free 8-way thrust, no turning model
  fuelMax: 100,
  fuelBurn: 2.6, // per second of full thrust
  hullMax: 100,
  cargoMax: 120,
  radius: 14,
};

export const SLINGSHOT = {
  /** Band around a planet (in multiples of its radius) where the assist counts. */
  inner: 1.35,
  outer: 3.2,
  /** Speed gained per second spent inside the band, scaled by planet mass. */
  pull: 190,
  /** How close the pass must be (km) for the "perfect" bonus. */
  perfectKm: 60,
};

export const MINING = {
  rate: 9, // units per second while the beam is on a site
  range: 150,
  beamSeconds: 1.6, // a full beam cycle before the haul lands
};

export const FUEL = {
  stationRefuel: 40, // per second while docked
  repairRate: 25, // hull per second while docked
};

/** Credits paid per discovery class. */
export const BOUNTY = { system: 120, planet: 40, site: 90, derelict: 500, anomaly: 160 };

/** The six minerals, each with its own colour, unit price and home terrain. */
export const MINERALS = [
  { id: 'aurium', name: 'Aurium', color: '#ffd75e', price: 14, blurb: 'logam surya' },
  { id: 'velacite', name: 'Velacite', color: '#4fd8ff', price: 11, blurb: 'kristal layar' },
  { id: 'thalorite', name: 'Thalorite', color: '#7dff9a', price: 9, blurb: 'bijih hijau' },
  { id: 'zenthium', name: 'Zenthium', color: '#c78bff', price: 18, blurb: 'inti ungu' },
  { id: 'lumite', name: 'Lumite', color: '#fff3c4', price: 7, blurb: 'debu cahaya' },
  { id: 'ferronova', name: 'Ferronova', color: '#ff8a5c', price: 12, blurb: 'besi nova' },
];

/** The 14 named star systems of the Lumen Reach, fixed on the chart. */
export const SYSTEMS = [
  { name: 'Vela Prime', x: 700, y: 760, star: '#ffd27a', starR: 46, planets: 4, home: true },
  { name: 'Kestrel Reach', x: 1650, y: 520, star: '#ff9d5c', starR: 40, planets: 5 },
  { name: 'Nusa Biru', x: 2620, y: 940, star: '#7ab8ff', starR: 38, planets: 4 },
  { name: 'Talang Awan', x: 3450, y: 620, star: '#ffe9a8', starR: 42, planets: 5 },
  { name: 'Seroja Deep', x: 4300, y: 980, star: '#ff7a9d', starR: 36, planets: 4 },
  { name: 'Kalimaya', x: 5200, y: 560, star: '#a8ffce', starR: 40, planets: 4 },
  { name: 'Bintang Timur', x: 5950, y: 1150, star: '#ffd27a', starR: 44, planets: 5 },
  { name: 'Cendana Drift', x: 1150, y: 1850, star: '#c78bff', starR: 38, planets: 4 },
  { name: 'Aruna Vale', x: 2280, y: 2150, star: '#ff9d5c', starR: 42, planets: 5 },
  { name: 'Pelangi Rift', x: 3320, y: 1920, star: '#7ab8ff', starR: 36, planets: 4 },
  { name: 'Samudra Gate', x: 4380, y: 2250, star: '#ffe9a8', starR: 44, planets: 4 },
  { name: 'Kirana Belt', x: 5420, y: 1950, star: '#ff7a9d', starR: 38, planets: 5 },
  { name: 'Senja Hollow', x: 1780, y: 3250, star: '#8a7dff', starR: 40, planets: 4 },
  { name: 'Mahakam Expanse', x: 3650, y: 3350, star: '#ffd27a', starR: 46, planets: 4 },
];

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** Proper names given to a few landmark planets. */
export const LANDMARKS = {
  'Kestrel Reach IV': { name: 'Raksasa Gas Baruna', kind: 'gas', radius: 74 },
  'Nusa Biru II': { name: 'Samudra Biru', kind: 'ocean', radius: 40 },
  'Senja Hollow III': { name: 'Kuburan Kapal Senja', kind: 'derelict', radius: 30 },
  'Talang Awan I': { name: 'Mercusuar Talang', kind: 'rock', radius: 26 },
  'Mahakam Expanse II': { name: 'Mahakam Hijau', kind: 'jungle', radius: 44 },
  'Bintang Timur V': { name: 'Timur Es', kind: 'ice', radius: 36 },
};

/** Anomaly kinds that drift through the Reach. */
export const ANOMALIES = [
  { id: 'flare', name: 'Solar Flare', color: '#ffb347', text: 'SOLAR FLARE — hull -6, cari bayangan planet!' },
  { id: 'storm', name: 'Ion Storm', color: '#7ab8ff', text: 'ION STORM — sensor kabur, kecepatan +20%' },
  { id: 'signal', name: 'Sinyal Misterius', color: '#c78bff', text: 'SINYAL MISTERIUS — ikuti ping ungu ke situs langka' },
];

export const PALETTE = {
  backdrop: '#05070f',
  panel: 'rgba(10, 16, 32, 0.82)',
  panelBorder: 'rgba(120, 180, 255, 0.35)',
  text: '#eaf2ff',
  muted: '#93a7c9',
  gold: '#ffd75e',
  cyan: '#4fd8ff',
  green: '#7dff9a',
  red: '#ff6b6b',
  violet: '#c78bff',
  orange: '#ff8a5c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

export const BEST_KEY = 'cakrawala-drift.best';
