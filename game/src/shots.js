// The four screenshot scenes behind ?shot=launch|slingshot|discovery|docking. Each one
// stages a real world state through the game's own rules (discoveries, slingshot records,
// cargo, log) and lets the renderer paint it — the frame is what a real game looks like
// at that moment, and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_CONTRACT, SCREEN_PLAY } from './render.js';

const IDLE = { up: false, down: false, left: false, right: false, mouse: null, mine: false, dock: false, brake: false };

function settle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP, IDLE, false);
}

function addLog(world, text, t) {
  world.state.log.unshift({ t, text });
  if (world.state.log.length > 7) world.state.log.pop();
}

function loadCargo(world, entries) {
  for (const [id, n] of entries) {
    world.state.cargo[id] = n;
    world.state.cargoUsed += n;
  }
}

function setSector(world) {
  let best = world.galaxy.systems[0];
  let bestD = Infinity;
  for (const sys of world.galaxy.systems) {
    const d = Math.hypot(world.state.ship.x - sys.x, world.state.ship.y - sys.y);
    if (d < bestD) { bestD = d; best = sys; }
  }
  world.state.sector = best.name;
}

function setSpeed(world) {
  world.state.speed = Math.hypot(world.state.ship.vx, world.state.ship.vy);
}

/** Stage `name` (launch, slingshot, discovery, docking; anything else is launch). */
export function stageShot(name, world) {
  const { state, galaxy } = world;
  world.reset();
  settle(world, 2);
  // The settle drift may have brushed a planet: clear its accidental slingshot so
  // each scene's own numbers are the ones on screen, and rebuild the log clean.
  state.slingshots = 0;
  state.fuelSaved = 0;
  state.slingshotBest = null;
  state._slingCooldown = 0;
  state.log.length = 0;
  addLog(world, 'Berangkat dari Port Cakrawala — kontrak survei Lumen Reach aktif.', 2);
  addLog(world, '14 sistem • 61 planet • 48 situs • 6 mineral • 6 misi.', 1);

  if (name === 'slingshot') {
    // Pick the gas giant furthest from the chart's edges, so it sits fully in frame.
    const giants = galaxy.planets.filter((p) => p.kind === 'gas');
    const planet = giants.reduce((best, p) => {
      const edge = Math.min(p.x, 6400 - p.x, p.y, 4200 - p.y);
      const bestEdge = Math.min(best.x, 6400 - best.x, best.y, 4200 - best.y);
      return edge > bestEdge ? p : best;
    }, giants[0]);
    state.time = 940;
    state.ship.x = planet.x + planet.radius * 2.2;
    state.ship.y = planet.y + 175;
    state.ship.vx = 430;
    state.ship.vy = -40;
    state.ship.angle = 0;
    state.ship.thrusting = true;
    setSpeed(world);
    setSector(world);
    state.shipScale = 1.5;
    state.fuel = 71;
    state.hull = 94;
    state.credits = 1180;
    world.forceDiscover('Kestrel Reach', 'Raksasa Gas Baruna', 'Beacon Hilang');
    world.forceDiscover('Nusa Biru', 'Samudra Biru', 'Kawah Kristal');
    loadCargo(world, [['aurium', 14], ['velacite', 9], ['lumite', 6]]);
    state.mined = 29;
    world.triggerSlingshot(planet, 42, 38, 12);
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'discovery') {
    const site = galaxy.sites.find((s) => s.name === 'SS Layar Patah');
    state.time = 512;
    state.ship.x = site.x + 150;
    state.ship.y = site.y + 90;
    state.ship.vx = -40;
    state.ship.vy = -20;
    state.ship.angle = -Math.PI * 0.75;
    setSpeed(world);
    setSector(world);
    state.shipScale = 1.5;
    state.fuel = 58;
    state.hull = 88;
    state.credits = 3420;
    world.forceDiscover('Aruna Vale', 'Aruna Vale II', 'Monolit Hitam');
    world.forceDiscover('Pelangi Rift', 'Pelangi Rift I', 'Arsip Derelict');
    world.forceDiscover('Senja Hollow', 'Kuburan Kapal Senja', 'SS Layar Patah');
    loadCargo(world, [['aurium', 26], ['velacite', 18], ['zenthium', 14], ['thalorite', 12], ['ferronova', 10], ['lumite', 8]]);
    state.mined = 88;
    state.slingshots = 6;
    state.fuelSaved = 61;
    state.slingshotBest = { km: 42, bonus: 38, planet: 'Raksasa Gas Baruna' };
    addLog(world, 'Arsip SS Layar Patah: koordinat 12 situs baru terbuka.', 512);
    addLog(world, 'Sinyal misterius mengarah ke Senja Hollow — ikuti ping ungu.', 488);
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'docking') {
    const station = galaxy.stations[0];
    state.time = 1840;
    state.ship.x = station.x + 420;
    state.ship.y = station.y + 240;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.dockedAt = station;
    state.fuel = 100;
    state.hull = 100;
    state.credits = 6840;
    state.systems = 14;
    state.sites = 48;
    state.mined = 112;
    state.slingshots = 7;
    state.fuelSaved = 74;
    state.derelict = 1;
    state.contractDone = true;
    state.gameOver = true;
    state.banner = null;
    state.slingshotBest = { km: 42, bonus: 38, planet: 'Raksasa Gas Baruna' };
    for (const s of galaxy.systems) s.found = true;
    for (const p of galaxy.planets) p.found = true;
    for (const s of galaxy.sites) s.found = true;
    loadCargo(world, [['aurium', 30], ['velacite', 24], ['zenthium', 18], ['thalorite', 16], ['ferronova', 14], ['lumite', 18]]);
    state.log.length = 0;
    addLog(world, 'KONTRAK SELESAI — Lumen Reach berhasil dipetakan.', 1840);
    addLog(world, 'Muatan terjual di Port Cakrawala: +2.140 cr.', 1836);
    addLog(world, 'SS Layar Patah ditemukan! Arsipnya bernilai besar.', 1520);
    addLog(world, 'Slingshot Raksasa Gas Baruna: 42 km, +38 km/s, hemat 12% bahan bakar.', 940);
    addLog(world, 'Berangkat dari Port Cakrawala — kontrak survei Lumen Reach aktif.', 0);
    return { screen: SCREEN_CONTRACT, best: 0 };
  }

  // launch (default): at home port, contract fresh, ship big in frame.
  state.ship.x = 700;
  state.ship.y = 600;
  state.ship.vx = 0;
  state.ship.vy = -30;
  state.ship.angle = -Math.PI / 2;
  state.ship.thrusting = true;
  setSpeed(world);
  state.fuel = 96;
  state.credits = 250;
  world.showBanner('KONTRAK SURVEI AKTIF — 14 SISTEM • 61 PLANET', 'petakan semuanya • tambang 6 mineral • temukan SS Layar Patah', 3600, '#ffd75e');
  return { screen: SCREEN_PLAY, best: 0 };
}
