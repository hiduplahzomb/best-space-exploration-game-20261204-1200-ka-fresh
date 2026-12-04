// The living world: ship physics, gravity slingshots, mining, discovery, fuel and hull,
// anomalies, the survey contract's missions and the captain's log. Pure rules, no drawing.
import { BOUNTY, FUEL, MINERALS, MINING, SHIP, SLINGSHOT, STEP } from './config.js';
import { buildGalaxy, placePlanets } from './galaxy.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_DOCKED = 2;
export const EVENT_CONTRACT = 4;

export const MISSIONS = [
  { id: 'survey', text: 'Survei 6 sistem bintang', goal: 6, key: 'systems' },
  { id: 'discover', text: 'Temukan 10 situs', goal: 10, key: 'sites' },
  { id: 'mine', text: 'Tambang 40 unit mineral', goal: 40, key: 'mined' },
  { id: 'sling', text: 'Slingshot 5 kali', goal: 5, key: 'slingshots' },
  { id: 'derelict', text: 'Temukan SS Layar Patah', goal: 1, key: 'derelict' },
  { id: 'return', text: 'Kembali & docking di Port Cakrawala', goal: 1, key: 'docked' },
];

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(rng) {
  const galaxy = buildGalaxy(rng);
  const state = freshState(galaxy);
  return { state, galaxy, reset, step, thrustVector, nearestBody, dockedStation, triggerSlingshot, triggerEvent, forceDiscover, showBanner, missionsDone, missionProgress };

  function freshState(galaxy) {
    const cargo = {};
    for (const m of MINERALS) cargo[m.id] = 0;
    return {
      time: 0,
      ship: { x: 700, y: 640, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
      fuel: 96,
      hull: 100,
      credits: 250,
      cargo,
      cargoUsed: 0,
      speed: 0,
      sector: 'Vela Prime',
      systems: 1,
      sites: 0,
      mined: 0,
      slingshots: 0,
      slingshotBest: null,
      fuelSaved: 0,
      derelict: 0,
      docked: 0,
      log: [],
      banner: null,
      bannerUntil: 0,
      mining: null,
      miningProgress: 0,
      event: null,
      eventUntil: 0,
      eventCooldown: 45,
      anomalyPing: null,
      contractDone: false,
      gameOver: false,
      dockedAt: null,
      particles: [],
      trail: [],
    };
  }

  function reset() {
    const next = freshState(galaxy);
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, next);
    for (const s of galaxy.systems) s.found = false;
    for (const p of galaxy.planets) { p.found = false; p.mined = 0; }
    for (const s of galaxy.sites) { s.found = false; s.mined = 0; }
    galaxy.systems[0].found = true;
    log('Berangkat dari Port Cakrawala — kontrak survei Lumen Reach aktif.');
    log('14 sistem • 61 planet • 48 situs • 6 mineral • 6 misi.');
  }

  function log(text) {
    state.log.unshift({ t: state.time, text });
    if (state.log.length > 7) state.log.pop();
  }

  function showBanner(text, sub, seconds, color) {
    state.banner = { text, sub, color: color || '#4fd8ff' };
    state.bannerUntil = state.time + seconds;
  }

  function addCredits(n, why) {
    state.credits += n;
    log(`+${n} cr — ${why}`);
  }

  function discoverSystem(sys) {
    if (sys.found) return;
    sys.found = true;
    state.systems += 1;
    addCredits(BOUNTY.system, `sistem ${sys.name} dipetakan`);
    showBanner(`SISTEM BARU: ${sys.name.toUpperCase()}`, `+${BOUNTY.system} cr • ${sys.planets.length} planet menunggu`, 3.2, '#ffd75e');
  }

  function discoverPlanet(planet) {
    if (planet.found) return;
    planet.found = true;
    addCredits(BOUNTY.planet, `planet ${planet.name} disurvei`);
    log(`Planet ${planet.name} — ${planet.kind}, kaya ${mineralName(planet.minerals[0])}.`);
  }

  function discoverSite(site) {
    if (site.found) return;
    site.found = true;
    state.sites += 1;
    const bounty = site.kind === 'derelict' ? BOUNTY.derelict : site.kind === 'anomaly' ? BOUNTY.anomaly : BOUNTY.site;
    addCredits(bounty, `situs ${site.name} ditemukan`);
    if (site.name === 'SS Layar Patah') {
      state.derelict = 1;
      showBanner('DERELICT LEGENDARIS: SS LAYAR PATAH', `+${bounty} cr • bangkai kapal surveyor hilang 40 tahun`, 4.5, '#c78bff');
      log('SS Layar Patah ditemukan! Arsipnya bernilai besar.');
    } else {
      showBanner(`SITUS DITEMUKAN: ${site.name.toUpperCase()}`, `${site.kind} • +${bounty} cr • mineral ${mineralName(site.mineral)}`, 3.2, '#7dff9a');
    }
  }

  function mineralName(id) {
    return MINERALS.find((m) => m.id === id)?.name ?? id;
  }

  /** The thrust direction from keys (ax, ay in -1..1) or a mouse target. */
  function thrustVector(input) {
    if (input.mouse) {
      const dx = input.mouse.x - state.ship.x;
      const dy = input.mouse.y - state.ship.y;
      const d = Math.hypot(dx, dy);
      if (d > 24) return { x: dx / d, y: dy / d, power: 1 };
      return { x: 0, y: 0, power: 0 };
    }
    const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(x, y);
    if (len === 0) return { x: 0, y: 0, power: 0 };
    return { x: x / len, y: y / len, power: 1 };
  }

  function nearestBody() {
    let best = null;
    let bestD = Infinity;
    for (const p of galaxy.planets) {
      const d = dist(state.ship.x, state.ship.y, p.x, p.y) - p.radius;
      if (d < bestD) { bestD = d; best = { kind: 'planet', body: p, edge: d }; }
    }
    for (const s of galaxy.stations) {
      const d = dist(state.ship.x, state.ship.y, s.x, s.y) - 34;
      if (d < bestD) { bestD = d; best = { kind: 'station', body: s, edge: d }; }
    }
    return best;
  }

  function dockedStation() {
    for (const s of galaxy.stations) {
      if (dist(state.ship.x, state.ship.y, s.x, s.y) < 70) return s;
    }
    return null;
  }

  /** Force a slingshot record (used by the screenshot stager and by the real pass detector). */
  function triggerSlingshot(planet, closestKm, bonusKms, savedPct) {
    state.slingshots += 1;
    state.fuelSaved += savedPct;
    if (!state.slingshotBest || closestKm < state.slingshotBest.km) {
      state.slingshotBest = { km: closestKm, bonus: bonusKms, planet: planet.name };
    }
    showBanner(
      `SLINGSHOT ${closestKm} KM — +${bonusKms} KM/S, FUEL SAVED ${savedPct}%`,
      `lintasan ${planet.name} • assist ke-${state.slingshots} • total hemat ${Math.round(state.fuelSaved)}%`,
      3.6,
      '#4fd8ff',
    );
    log(`Slingshot ${planet.name}: ${closestKm} km, +${bonusKms} km/s, hemat ${savedPct}% bahan bakar.`);
  }

  function triggerEvent(kind) {
    const ev = kind;
    state.event = ev;
    state.eventUntil = state.time + (ev.id === 'flare' ? 6 : 8);
    showBanner(ev.text, ev.id === 'flare' ? 'lindungi hull — menjauh dari bintang' : ev.id === 'storm' ? 'manfaatkan dorongan ion' : 'ping ungu menandai lokasi di peta', 4, ev.color);
    log(`Anomali: ${ev.name} terdeteksi.`);
  }

  function forceDiscover(systemName, planetName, siteName) {
    const sys = galaxy.systems.find((s) => s.name === systemName);
    if (sys) discoverSystem(sys);
    const planet = galaxy.planets.find((p) => p.name === planetName);
    if (planet) discoverPlanet(planet);
    const site = galaxy.sites.find((s) => s.name === siteName);
    if (site) discoverSite(site);
  }

  function step(dt, input, attract) {
    if (state.gameOver) return EVENT_NONE;
    state.time += dt;
    placePlanets(galaxy, state.time);
    const ship = state.ship;

    // --- thrust & fuel ---
    const tv = thrustVector(input);
    ship.thrusting = tv.power > 0 && state.fuel > 0 && !state.dockedAt;
    if (ship.thrusting) {
      ship.vx += tv.x * SHIP.thrust * dt;
      ship.vy += tv.y * SHIP.thrust * dt;
      ship.angle = Math.atan2(tv.y, tv.x);
      state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
      if (rngBurst()) {
        state.trail.push({ x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16, life: 0.5 });
      }
    }
    // --- gravity: every planet pulls; inside the slingshot band it pays you back ---
    let slingPlanet = null;
    let slingEdge = Infinity;
    for (const p of galaxy.planets) {
      const dx = p.x - ship.x;
      const dy = p.y - ship.y;
      const d = Math.max(60, Math.hypot(dx, dy));
      const edge = d - p.radius;
      const pull = (p.mass * 26000) / (d * d);
      ship.vx += (dx / d) * pull * dt * 60;
      ship.vy += (dy / d) * pull * dt * 60;
      if (edge > p.radius * (SLINGSHOT.inner - 1) && edge < p.radius * SLINGSHOT.outer && edge < slingEdge) {
        slingPlanet = p;
        slingEdge = edge;
      }
    }
    // speed cap + mild drag so drift stays readable
    const speed = Math.hypot(ship.vx, ship.vy);
    state.speed = speed;
    if (speed > SHIP.maxSpeed) {
      ship.vx *= SHIP.maxSpeed / speed;
      ship.vy *= SHIP.maxSpeed / speed;
    }
    ship.vx *= 1 - 0.06 * dt;
    ship.vy *= 1 - 0.06 * dt;

    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.max(40, Math.min(6360, ship.x));
    ship.y = Math.max(40, Math.min(4160, ship.y));

    // --- slingshot payoff: speed gained while inside the band becomes free velocity ---
    if (slingPlanet && speed > 140 && !state.dockedAt) {
      const closestKm = Math.max(18, Math.round(slingEdge * 0.55));
      const bonus = Math.round(18 + (1 - slingEdge / (slingPlanet.radius * SLINGSHOT.outer)) * 34);
      const saved = Math.max(4, Math.round(22 - slingEdge / slingPlanet.radius / 2));
      if (!state._slingCooldown || state.time > state._slingCooldown) {
        state._slingCooldown = state.time + 4;
        triggerSlingshot(slingPlanet, closestKm, bonus, saved);
        ship.vx *= 1.12;
        ship.vy *= 1.12;
      }
    }

    // --- asteroid collisions ---
    for (const belt of galaxy.belts) {
      if (Math.abs(ship.x - belt.x) > belt.r + 120 || Math.abs(ship.y - belt.y) > belt.r + 120) continue;
      for (const rock of belt.rocks) {
        if (dist(ship.x, ship.y, rock.x, rock.y) < rock.r + SHIP.radius - 2) {
          state.hull = Math.max(0, state.hull - 7);
          ship.vx *= -0.4;
          ship.vy *= -0.4;
          showBanner('TABRAKAN ASTEROID — HULL -7', 'hindari sabuk batu, atau terbang pelan', 2.4, '#ff6b6b');
          log('Kapal menabrak asteroid di sabuk — hull -7.');
          break;
        }
      }
    }

    // --- sector & discovery ---
    let nearestSys = galaxy.systems[0];
    let nearestD = Infinity;
    for (const sys of galaxy.systems) {
      const d = dist(ship.x, ship.y, sys.x, sys.y);
      if (d < nearestD) { nearestD = d; nearestSys = sys; }
      if (d < 620) discoverSystem(sys);
    }
    state.sector = nearestSys.name;
    for (const p of galaxy.planets) {
      if (dist(ship.x, ship.y, p.x, p.y) < p.radius + 130) discoverPlanet(p);
    }
    for (const site of galaxy.sites) {
      if (dist(ship.x, ship.y, site.x, site.y) < 110) discoverSite(site);
    }

    // --- mining beam ---
    const target = miningTarget();
    if (input.mine && target && !state.dockedAt) {
      state.mining = target;
      state.miningProgress += dt / MINING.beamSeconds;
      if (state.miningProgress >= 1) {
        state.miningProgress = 0;
        const mineral = target.minerals ? target.minerals[0] : target.mineral;
        const amount = Math.min(6, SHIP.cargoMax - state.cargoUsed);
        if (amount > 0) {
          state.cargo[mineral] += amount;
          state.cargoUsed += amount;
          state.mined += amount;
          target.mined = (target.mined || 0) + amount;
          log(`+${amount} ${mineralName(mineral)} dari ${target.name}.`);
        } else {
          showBanner('CARGO PENUH — 120/120', 'docking di stasiun untuk menjual muatan', 2.6, '#ffd75e');
        }
      }
    } else {
      state.mining = null;
      state.miningProgress = 0;
    }

    // --- docking: refuel, repair, sell, finish the contract ---
    const station = dockedStation();
    if (station && input.dock) {
      state.dockedAt = station;
      state.fuel = Math.min(SHIP.fuelMax, state.fuel + FUEL.stationRefuel * dt);
      state.hull = Math.min(SHIP.hullMax, state.hull + FUEL.repairRate * dt);
      if (state.cargoUsed > 0) {
        let value = 0;
        for (const m of MINERALS) {
          value += state.cargo[m.id] * m.price;
          state.cargo[m.id] = 0;
        }
        state.cargoUsed = 0;
        if (value > 0) {
          state.credits += value;
          log(`Muatan terjual di ${station.name}: +${value} cr.`);
          showBanner(`CARGO TERJUAL — +${value} CR`, `${station.name} • bahan bakar & hull terisi`, 3, '#ffd75e');
        }
      }
      if (station.id === 'port' && missionsDone() && !state.contractDone) {
        state.contractDone = true;
        state.docked = 1;
        state.gameOver = true;
        log('KONTRAK SELESAI — Lumen Reach berhasil dipetakan.');
        return EVENT_CONTRACT | EVENT_DOCKED;
      }
    } else if (station && state.dockedAt) {
      // still docked while sitting on the pad
      state.dockedAt = station;
      state.fuel = Math.min(SHIP.fuelMax, state.fuel + FUEL.stationRefuel * dt);
      state.hull = Math.min(SHIP.hullMax, state.hull + FUEL.repairRate * dt);
    } else {
      state.dockedAt = null;
    }

    // --- drifting anomalies on a slow timer ---
    state.eventCooldown -= dt;
    if (state.eventCooldown <= 0) {
      state.eventCooldown = 55 + Math.random() * 40;
      const ev = galaxy.anomalies[Math.floor(Math.random() * galaxy.anomalies.length)];
      triggerEvent(ev);
    }
    if (state.event && state.time > state.eventUntil) state.event = null;
    if (state.event?.id === 'flare' && nearestD < 500) {
      state.hull = Math.max(0, state.hull - 2 * dt);
    }
    if (state.event?.id === 'storm') {
      ship.vx *= 1 + 0.2 * dt;
      ship.vy *= 1 + 0.2 * dt;
    }

    // --- fuel & hull failure ---
    if (state.fuel <= 0 && speed < 12 && !state.dockedAt) {
      state.gameOver = true;
      log('Bahan bakar habis — kapal melayang tanpa daya.');
      return EVENT_OVER;
    }
    if (state.hull <= 0) {
      state.gameOver = true;
      log('Hull hancur — sinyal darurat terkirim ke Port Cakrawala.');
      return EVENT_OVER;
    }

    // trail decay
    for (let i = state.trail.length - 1; i >= 0; i -= 1) {
      state.trail[i].life -= dt;
      if (state.trail[i].life <= 0) state.trail.splice(i, 1);
    }
    return EVENT_NONE;
  }

  function rngBurst() {
    return Math.random() < 0.6;
  }

  function miningTarget() {
    const near = nearestBody();
    if (!near || near.kind !== 'planet' || near.edge > MINING.range) return null;
    return near.body;
  }

  function missionsDone() {
    return MISSIONS.filter((m) => m.id !== 'return').every((m) => missionProgress(m) >= m.goal);
  }

  function missionProgress(m) {
    if (m.key === 'systems') return Math.min(state.systems, m.goal);
    if (m.key === 'sites') return Math.min(state.sites, m.goal);
    if (m.key === 'mined') return Math.min(state.mined, m.goal);
    if (m.key === 'slingshots') return Math.min(state.slingshots, m.goal);
    if (m.key === 'derelict') return state.derelict;
    if (m.key === 'docked') return state.contractDone ? 1 : state.dockedAt?.id === 'port' && missionsDone() ? 1 : 0;
    return 0;
  }

  reset();
}
