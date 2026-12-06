import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const wallSource = await readFile(new URL("../room-walls.js", import.meta.url), "utf8");
const RoomscapeWalls = runInNewContext(wallSource + "\nRoomscapeWalls");
const strikes = {
  punch: { range: 42, damage: 10, speed: 165, delay: 300 },
  slap: { range: 44, damage: 7, speed: 135, delay: 450 },
  kick: { range: 54, damage: 12, speed: 220, delay: 540 },
  "full-kick": { range: 60, damage: 18, speed: 340, delay: 660 },
  "long-slap": { range: 124, width: 18, damage: 12, speed: 240, delay: 700 }
};
const poses = new Set([...Object.keys(strikes), "puff", "knife-throw", "potty", "tapasya", "grab", "throw"]);
const indoor = new Set(["tile", "gym", "kitchen", "wood", "blue", "hall", "supply"]);
const clamp = (value, max) => Math.min(max, Math.max(0, Number.isFinite(value) ? value : 0));

export function createLanCombat(map, settings, inHouse) {
  const walls = RoomscapeWalls.joinedSegments(map.wallSegments, map.style?.wallWidth).map(wall => ({
    ...wall, dx: wall.x2 - wall.x1, dy: wall.y2 - wall.y1, radius: RoomscapeWalls.outlineWidth(wall) / 2
  }));
  const foot = settings.collision.footOffset;
  const bodyRadius = settings.collision.radius;

  function clear(x, y, padding = 2) {
    y -= foot;
    return map.walkable.some(rect => x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height)
      && walls.every(wall => {
        const { x1, y1, dx, dy, radius } = wall;
        const length = dx * dx + dy * dy;
        const along = length ? clamp(((x - x1) * dx + (y - y1) * dy) / length, 1) : 0;
        return (x - x1 - dx * along) ** 2 + (y - y1 - dy * along) ** 2 > (radius + padding) ** 2;
      });
  }

  function clearDistance(from, dx, dy, distance) {
    // Step across the original wall geometry so thin walls also block ranged effects.
    let travel = 0;
    while (travel < distance) {
      const next = Math.min(distance, travel + 5);
      if (!clear(from.x + dx * next, from.y + dy * next)) break;
      travel = next;
    }
    return travel;
  }

  function lineClear(from, to) {
    const dx = to.x - from.x, dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    return distance === 0 || clearDistance(from, dx / distance, dy / distance, distance) === distance;
  }

  function direction(event, flip) {
    const { dx, dy } = event;
    const distance = Math.hypot(dx, dy);
    if (!Number.isFinite(distance) || distance < .001) return { dx: flip ? -1 : 1, dy: 0 };
    return { dx: dx / distance, dy: dy / distance };
  }

  function createRoom() {
    return { nextId: 0, effects: [] };
  }

  function enter(member) {
    member.combat ??= { health: 100, down: 0, shield: 0, hand: null, heldBy: null };
    Object.assign(member.combat, { sequence: 0, meleeAt: 0, toolAt: 0, exposure: 0, gagAt: 0 });
  }

  function release(room, member) {
    if (!member.combat) return;
    const victim = room.members.get(member.combat.hand);
    const carrier = room.members.get(member.combat.heldBy);
    if (victim) victim.combat.heldBy = null;
    if (carrier) carrier.combat.hand = null;
    member.combat.hand = member.combat.heldBy = null;
  }

  function candidates(room, member, now) {
    return [...room.members.values()].filter(other => other !== member && other.pose && inHouse(other, now)
      && other.combat?.health > 0 && !other.combat.heldBy);
  }

  function react(room, member, kind, now, extras = {}) {
    member.combat.reaction = { id: ++room.combat.nextId, kind, time: now, ...extras };
  }

  function hit(room, member, damage, kind, now, movement = {}) {
    if (member.combat.shield > now) {
      member.combat.shield = 0;
      react(room, member, "block", now);
      return false;
    }
    member.combat.health = Math.max(0, member.combat.health - damage);
    if (member.combat.health === 0) {
      member.combat.down = now + 2400;
      release(room, member);
      kind = "down";
    }
    react(room, member, kind, now, movement);
    return true;
  }

  function effect(room, member, kind, now, duration, fields) {
    if (room.combat.effects.length >= 96) return;
    room.combat.effects.push({ id: ++room.combat.nextId, owner: member.id, kind, start: now, duration, ...fields });
  }

  function perform(room, member, event, now) {
    const combat = member.combat;
    if (!event || typeof event.kind !== "string" || !Number.isSafeInteger(event.seq) || event.seq <= combat.sequence) return;
    combat.sequence = event.seq;
    if (!combat.health || combat.heldBy) return;
    const from = member.pose;
    const strike = Object.hasOwn(strikes, event.kind) && strikes[event.kind];
    const targets = candidates(room, member, now);
    if (strike && !combat.hand && now >= combat.meleeAt) {
      combat.meleeAt = now + strike.delay;
      const facing = from.flip ? -1 : 1;
      const target = targets.map(other => {
        const dx = other.pose.x - from.x, dy = other.pose.y - from.y;
        return { other, dx, dy, range: Math.hypot(dx, dy) };
      }).filter(({ other, dx, dy, range }) => range > 0 && range <= strike.range
        && dx * facing >= range * .45 && Math.abs(dy) <= (strike.width ?? strike.range)
        && Math.abs(from.jump - other.pose.jump) <= 24 && lineClear(from, other.pose))
        .sort((a, b) => a.range - b.range)[0];
      if (!target) return;
      const strength = clamp(event.strength, 3);
      hit(room, target.other, Math.round(strike.damage * (1 + strength * .12)), "hit", now,
        { dx: target.dx / target.range, dy: target.dy / target.range, speed: strike.speed * (1 + strength * .06) });
      return;
    }
    if (now < combat.toolAt) return;
    const { kind } = event;
    const aim = direction(event, from.flip);
    if (combat.hand && kind !== "throw" && kind !== "protection") return;
    if (kind === "shield") {
      combat.shield = now + 5000;
    } else if (kind === "knife" || kind === "pod") {
      const range = kind === "knife" ? 186 : 119, speed = kind === "knife" ? 420 : 160;
      const travel = clearDistance(from, aim.dx, aim.dy, range);
      effect(room, member, kind, now, Math.max(1, 1000 * travel / speed),
        { x: from.x, y: from.y, ...aim, travel, previous: 0 });
    } else if (kind === "puff") {
      const dx = from.flip ? 1 : -1;
      effect(room, member, kind, now, 9000, { x: from.x, y: from.y, dx, travel: clearDistance(from, dx, 0, (settings.puff?.distance ?? 92) * .66) });
    } else if (kind === "pot") {
      const dx = event.x - from.x, dy = event.y - from.y;
      if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.hypot(dx, dy) > 160 || !clear(event.x, event.y)) return;
      effect(room, member, kind, now, 400, { x: from.x, y: from.y, endX: event.x, endY: event.y });
    } else if (kind === "potty") {
      effect(room, member, kind, now, 45_000, { x: from.x, y: from.y });
    } else if (kind === "grab" || kind === "protection") {
      const target = (targets.find(other => other.id === event.target && other.id !== combat.heldBy))
        || (kind === "protection" && room.members.get(combat.hand));
      if (!target?.pose || Math.hypot(target.pose.x - from.x, target.pose.y - from.y) > 48 || !lineClear(from, target.pose)) return;
      if (kind === "grab") {
        if (target.combat.hand || from.jump > 12 || target.pose.jump > 12 || (target.pose.x - from.x) * (from.flip ? -1 : 1) < 0) return;
        combat.hand = target.id;
        target.combat.heldBy = member.id;
        target.combat.releaseAt = now + 16_000;
      } else {
        const floor = [...map.floor.regions].reverse().find(region => from.x >= region.x && from.x < region.x + region.width
          && from.y - foot >= region.y && from.y - foot < region.y + region.height);
        if (!floor || !indoor.has(floor.material)) return;
        release(room, member);
        effect(room, member, kind, now, 960, { x: target.pose.x, y: target.pose.y });
        hit(room, target, 12, "scuffle", now);
      }
    } else if (kind === "throw") {
      const target = room.members.get(combat.hand);
      if (!target) return;
      let landing;
      const dx = event.x - from.x, dy = event.y - from.y;
      const projected = dx * aim.dx + dy * aim.dy;
      if (Number.isFinite(projected) && projected >= 18 && projected <= 110
        && Math.abs(dx * aim.dy - dy * aim.dx) < 16 && clear(event.x, event.y, bodyRadius)) {
        landing = { x: event.x, y: event.y };
      }
      for (let distance = 92; distance >= 28; distance -= 4) {
        if (landing) break;
        const x = from.x + aim.dx * distance, y = from.y + aim.dy * distance;
        // Character throws can cross walls when the landing spot is clear.
        if (clear(x, y, bodyRadius)) { landing = { x, y }; break; }
      }
      if (!landing) return;
      release(room, member);
      hit(room, target, 15, "throw", now, { landing, ...aim });
    } else return;
    combat.toolAt = now + (kind === "grab" ? 180 : 330);
  }

  function tick(room, now) {
    if (!room.combat) return;
    const active = [...room.members.values()].filter(member => member.pose && inHouse(member, now));
    for (const member of active) {
      const state = member.combat;
      if (!state.health && now >= state.down) {
        state.health = 100;
        state.reaction = null;
      }
      const carrier = room.members.get(state.heldBy);
      if (state.heldBy && (!carrier?.pose || !inHouse(carrier, now) || now >= state.releaseAt)) release(room, member);
    }
    room.combat.effects = room.combat.effects.filter(zone => {
      const age = Math.max(0, now - zone.start), t = Math.min(1, age / zone.duration);
      if (zone.kind === "puff" || zone.kind === "protection") return age < zone.duration;
      if (zone.kind === "pot") {
        if (age < zone.duration) return true;
        const landing = { x: zone.endX, y: zone.endY };
        for (const target of active) {
          if (target.id !== zone.owner && target.combat.health && !target.combat.heldBy && target.pose.jump < 18
            && Math.hypot(target.pose.x - landing.x, target.pose.y - landing.y) < 22 && lineClear(landing, target.pose)) {
            hit(room, target, 15, "squash", now);
          }
        }
        return false;
      }
      if (zone.kind === "potty") {
        if (age >= zone.duration) return false;
        if (age < 500) return true;
        const target = active.find(other => other.id !== zone.owner && other.combat.health && !other.combat.heldBy
          && other.pose.jump < 10 && Math.hypot(other.pose.x - zone.x, other.pose.y - zone.y) < 17);
        if (!target) return true;
        hit(room, target, 5, "slip", now);
        return false;
      }
      const end = zone.travel * t;
      const target = active.map(other => {
        const dx = other.pose.x - zone.x, dy = other.pose.y - zone.y;
        return { other, along: dx * zone.dx + dy * zone.dy, cross: Math.abs(dx * zone.dy - dy * zone.dx) };
      }).filter(({ other, along, cross }) => other.id !== zone.owner && other.combat.health && !other.combat.heldBy
        && other.pose.jump < 22 && along >= 0 && along + bodyRadius >= zone.previous && along - bodyRadius <= end
        && cross <= bodyRadius + (zone.kind === "knife" ? 3 : 13) && lineClear(zone, other.pose))
        .sort((a, b) => a.along - b.along)[0];
      if (target) {
        hit(room, target.other, zone.kind === "knife" ? 16 : 8, "hit", now, { dx: zone.dx, dy: zone.dy, speed: 125 });
        return false;
      }
      zone.previous = end;
      return age < zone.duration;
    });
    const clouds = room.combat.effects.filter(zone => zone.kind === "puff");
    for (const member of active) {
      const state = member.combat;
      const exposed = state.health && !state.heldBy && clouds.some(zone => {
        const age = now - zone.start;
        const center = project(zone, age);
        const size = Math.min(1, .28 + age * .0016);
        return ((member.pose.x - center.x) / 52) ** 2 + ((member.pose.y - center.y) / 32) ** 2 <= size ** 2
          && lineClear(center, member.pose);
      });
      if (!exposed) { state.exposure = state.gagAt = 0; continue; }
      if (!state.exposure) { state.exposure = now + 1000; state.gagAt = now; }
      if (now < state.exposure) continue;
      state.exposure += 1000;
      hit(room, member, 14, "gag", now);
    }
  }

  function project(zone, age) {
    const drift = Math.min(1, Math.max(0, age / 620));
    return { x: zone.x + zone.dx * zone.travel * (1 - (1 - drift) ** 2), y: zone.y };
  }

  function describe(member, now) {
    const state = member.combat;
    const { health, hand, heldBy } = state;
    const reaction = state.reaction;
    return {
      health, hand, heldBy, gag: state.gagAt ? now - state.gagAt : null, shield: state.shield > now,
      reaction: reaction && now - reaction.time < 2500 ? { ...reaction, age: now - reaction.time } : null
    };
  }

  function sync(room, member, data, now) {
    member.pose.action = poses.has(data.action) ? data.action : null;
    member.pose.phase = clamp(data.phase, 1);
    member.pose.carrying = data.carrying === true || Boolean(member.combat.hand);
    if (Array.isArray(data.events)) {
      for (const event of data.events.slice(0, 8)) perform(room, member, event, now);
    }
    tick(room, now);
    return {
      combat: describe(member, now), ack: member.combat.sequence,
      effects: room.combat.effects.map(({ previous, start, ...effect }) => ({ ...effect, age: Math.max(0, now - start) }))
    };
  }

  return { createRoom, enter, release, describe, sync };
}
