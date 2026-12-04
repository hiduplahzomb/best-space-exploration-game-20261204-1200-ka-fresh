// Builds the Lumen Reach: 14 named systems, 61 planets, 48 discovery sites, two stations,
// asteroid belts and drifting anomalies. Everything is derived from the seed, so the same
// seed always charts the same sky; the counts are fixed by design, not by luck.
import { ANOMALIES, LANDMARKS, MINERALS, ROMAN, SYSTEMS } from './config.js';

const PLANET_KINDS = [
  { kind: 'rock', colors: ['#8a7a6a', '#6a5a4a'], weight: 3 },
  { kind: 'ocean', colors: ['#2f7fd0', '#1c4f8a'], weight: 2 },
  { kind: 'desert', colors: ['#d8a05c', '#a8763a'], weight: 2 },
  { kind: 'ice', colors: ['#cfe8ff', '#8fb8dd'], weight: 2 },
  { kind: 'jungle', colors: ['#3fae6a', '#1f6b3f'], weight: 2 },
  { kind: 'gas', colors: ['#e0a458', '#b06a2e'], weight: 2 },
  { kind: 'lava', colors: ['#e05c3a', '#7a1e10'], weight: 1 },
];

const SITE_NAMES = [
  'Reruntuhan Kuno', 'Beacon Hilang', 'Puing Stasiun', 'Kawah Kristal', 'Monolit Hitam',
  'Arsip Derelict', 'Tambang Tua', 'Sinyal Terkubur', 'Kapal Hantu', 'Observatorium Mati',
  'Gua Es', 'Menara Sinyal', 'Bangkai Drone', 'Kuil Orbit', 'Gudang Es', 'Relik Perang',
];

function pickWeighted(rng, table) {
  const total = table.reduce((sum, row) => sum + row.weight, 0);
  let roll = rng.next() * total;
  for (const row of table) {
    roll -= row.weight;
    if (roll <= 0) return row;
  }
  return table[0];
}

/** A point of interest worth flying to: derelict, anomaly, beacon, ruin or mine. */
function makeSite(rng, system, index, usedNames) {
  const base = rng.pick(SITE_NAMES);
  let name = base;
  let suffix = 2;
  while (usedNames.has(name)) {
    name = `${base} ${suffix}`;
    suffix += 1;
  }
  usedNames.add(name);
  const roll = rng.next();
  const kind = roll < 0.18 ? 'derelict' : roll < 0.38 ? 'anomaly' : roll < 0.62 ? 'ruin' : roll < 0.82 ? 'beacon' : 'mine';
  const angle = rng.range(0, Math.PI * 2);
  const dist = rng.range(240, 620);
  return {
    id: `${system.name}#${index}`,
    name,
    kind,
    x: system.x + Math.cos(angle) * dist,
    y: system.y + Math.sin(angle) * dist,
    mineral: rng.pick(MINERALS).id,
    richness: rng.int(6, 18),
    found: false,
    mined: 0,
  };
}

export function buildGalaxy(rng) {
  const systems = [];
  const planets = [];
  const sites = [];
  const belts = [];
  const usedNames = new Set();

  for (const def of SYSTEMS) {
    const system = { ...def, found: false, planets: [], sites: [] };
    const orbitBase = def.starR + 130;
    for (let i = 0; i < def.planets; i += 1) {
      const key = `${def.name} ${ROMAN[i]}`;
      const landmark = LANDMARKS[key];
      const kindRow = landmark ? { kind: landmark.kind, colors: pickWeighted(rng, PLANET_KINDS).colors } : pickWeighted(rng, PLANET_KINDS);
      const isGas = kindRow.kind === 'gas';
      const planet = {
        id: key,
        name: landmark ? landmark.name : key,
        system: def.name,
        kind: kindRow.kind,
        x: 0, y: 0, // placed on its orbit below
        orbitR: orbitBase + i * rng.range(105, 150),
        orbitSpeed: rng.range(0.02, 0.06) * (rng.next() < 0.5 ? 1 : -1),
        orbitAngle: rng.range(0, Math.PI * 2),
        radius: landmark ? landmark.radius : isGas ? rng.int(52, 68) : rng.int(20, 42),
        colorA: kindRow.colors[0],
        colorB: kindRow.colors[1],
        ring: isGas || rng.next() < 0.22,
        minerals: [rng.pick(MINERALS).id, rng.pick(MINERALS).id],
        richness: rng.int(4, 14),
        mass: isGas ? 3.2 : landmark ? 2.0 : rng.range(0.8, 1.6),
        found: false,
        mined: 0,
      };
      system.planets.push(planet);
      planets.push(planet);
    }
    // 2-4 sites per system, 48 in total across the Reach.
    const siteCount = def.home ? 4 : systems.length % 3 === 1 ? 4 : 3;
    for (let i = 0; i < siteCount; i += 1) {
      const site = makeSite(rng, def, i, usedNames);
      system.sites.push(site);
      sites.push(site);
    }
    systems.push(system);
  }

  // The derelict flagship of the contract hides in Senja Hollow.
  const senja = systems.find((s) => s.name === 'Senja Hollow');
  const flagship = senja.sites[0];
  flagship.name = 'SS Layar Patah';
  flagship.kind = 'derelict';
  flagship.richness = 30;

  // Asteroid belts: three dense rings worth threading for ore and risk.
  const beltDefs = [
    { x: 2050, y: 1400, r: 260, n: 70 },
    { x: 4900, y: 2900, r: 300, n: 90 },
    { x: 900, y: 2600, r: 220, n: 60 },
  ];
  for (const b of beltDefs) {
    const rocks = [];
    for (let i = 0; i < b.n; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const d = b.r + rng.range(-70, 70);
      rocks.push({ x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d, r: rng.range(3, 9), spin: rng.range(-1, 1) });
    }
    belts.push({ ...b, rocks });
  }

  const stations = [
    { id: 'port', name: 'Port Cakrawala', system: 'Vela Prime', x: 700, y: 560, found: true },
    { id: 'depot', name: 'Depot Kirana', system: 'Kirana Belt', x: 5420, y: 1750, found: false },
  ];

  const anomalies = ANOMALIES.map((a, i) => ({
    ...a,
    x: [2900, 4600, 1500][i],
    y: [1500, 2600, 2900][i],
    drift: rng.range(0.02, 0.05),
    phase: rng.range(0, Math.PI * 2),
  }));

  return { systems, planets, sites, belts, stations, anomalies };
}

/** Place every planet on its orbit for time `t` (seconds since chart start). */
export function placePlanets(galaxy, t) {
  for (const planet of galaxy.planets) {
    const sys = galaxy.systems.find((s) => s.name === planet.system);
    const a = planet.orbitAngle + planet.orbitSpeed * t;
    planet.x = sys.x + Math.cos(a) * planet.orbitR;
    planet.y = sys.y + Math.sin(a) * planet.orbitR * 0.92;
  }
}
