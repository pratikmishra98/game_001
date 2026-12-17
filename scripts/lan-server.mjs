import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { extname, resolve, sep } from "node:path";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createLanCombat } from "./lan-combat.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const base = "/gameforcouples/prototype/";
const port = Number(process.env.PORT || 4173);
const map = JSON.parse(await readFile(resolve(root, "maps/room-01/map.json"), "utf8"));
const { bounds, walkable } = map;
const { player } = JSON.parse(await readFile(resolve(root, "game-settings.json"), "utf8"));
const rooms = new Map();
const sessions = new Map();
const maxPlayers = 8;
const fighters = new Set(["max", "frog", "egg", "cat", "devil"]);
const memberTimeout = 90_000;
const avatarTimeout = 6_000;
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const combat = createLanCombat(map, player, inHouse);
const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png",
  ".jpeg": "image/jpeg", ".jpg": "image/jpeg", ".mp3": "audio/mpeg", ".wav": "audio/wav",
  ".ogg": "audio/ogg", ".gif": "image/gif", ".avif": "image/avif", ".woff2": "font/woff2", ".ttf": "font/ttf"
};

function lanAddresses() {
  const interfaces = Object.entries(networkInterfaces())
    .sort(([a], [b]) => Number(b === "en0") - Number(a === "en0"));
  const addresses = interfaces.flatMap(([name, entries]) => entries
    .filter(({ internal }) => !internal)
    .map(entry => ({ ...entry, name })));
  // RFC 7335 translation addresses never reach peers on the local network.
  const ipv4 = addresses.filter(({ family, address }) => family === "IPv4" && !/^192\.0\.0\.[0-7]$/.test(address));
  // Link-local IPv6 addresses require a zone identifier specific to each guest's device.
  const ipv6 = addresses.filter(({ family, scopeid, address }) => family === "IPv6" && !scopeid && !/^fe[89ab]/i.test(address));
  return [...ipv4, ...ipv6];
}

function lobbyUrl(address, port) {
  const hostname = address.includes(":") ? `[${address}]` : address;
  return `http://${hostname}:${port}${base}lobby.html`;
}

function reject(status, message) {
  throw Object.assign(new Error(message), { status });
}

function json(response, data, status = 200) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

async function readBody(request) {
  if (!request.headers["content-type"]?.startsWith("application/json")) reject(415, "Expected JSON.");
  let bytes = 0;
  const chunks = [];
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 2048) reject(413, "Request is too large.");
    chunks.push(chunk);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks)); } catch { reject(400, "Invalid request."); }
  if (!data || typeof data !== "object" || Array.isArray(data)) reject(400, "Invalid request.");
  return data;
}

function code() {
  let result;
  do result = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
  while (rooms.has(result));
  return result;
}

function drop(room, member) {
  combat.release(room, member);
  room.members.delete(member.id);
  sessions.delete(member.token);
}

function closeRoom(room) {
  for (const member of room.members.values()) drop(room, member);
  rooms.delete(room.code);
}

function cleanUp(now) {
  for (const room of rooms.values()) {
    if (now - room.members.get(room.hostId).seen > memberTimeout) {
      closeRoom(room);
      continue;
    }
    for (const member of room.members.values()) {
      if (now - member.seen > memberTimeout) drop(room, member);
    }
  }
}

function getSession(request) {
  return sessions.get(request.headers.authorization?.slice(7));
}

function addMember(room, name, approved, now) {
  if (room.members.size >= maxPlayers) reject(409, "This room is full.");
  const slots = new Set(Array.from(room.members.values(), member => member.slot));
  let slot = 0;
  while (slots.has(slot)) slot++;
  const member = { id: randomUUID(), token: randomBytes(24).toString("hex"), name, slot, approved, seen: now, entered: false };
  room.members.set(member.id, member);
  sessions.set(member.token, { room, member });
  return member;
}

function inHouse(member, now) {
  return Boolean(member.visit && now - member.gameSeen <= avatarTimeout);
}

function snapshot(room, member, now) {
  const host = member.id === room.hostId;
  return {
    code: room.code, approval: room.approval, started: room.started, maxPlayers,
    you: { id: member.id, host, approved: member.approved, entered: member.entered },
    members: Array.from(room.members.values())
      .filter(other => other.approved || host || other === member)
      .map(other => ({ id: other.id, name: other.name, slot: other.slot, fighter: other.fighter,
        host: other.id === room.hostId, approved: other.approved, inside: inHouse(other, now) }))
  };
}

function requestOrigin(request) {
  const peer = request.socket.remoteAddress?.replace(/^::ffff:/i, "");
  const loopback = peer === "127.0.0.1" || peer === "::1";
  // A local tunnel agent appends the browser-facing scheme to this header.
  const forwardedScheme = request.headers["x-forwarded-proto"]?.split(",").at(-1).trim();
  const scheme = loopback && forwardedScheme === "https" ? "https" : "http";
  return `${scheme}://${request.headers.host}`;
}

async function api(request, action) {
  const now = Date.now();
  cleanUp(now);
  const origin = requestOrigin(request);
  if (request.method === "GET" && action === "config") {
    // The lobby can share its current public URL when reached through a tunnel.
    if (origin.startsWith("https://")) return { inviteBase: null };
    const localAddress = request.socket.localAddress?.replace(/^::ffff:/i, "");
    const addresses = lanAddresses();
    const network = addresses.find(({ address }) => address === localAddress) ?? addresses[0];
    return { inviteBase: network ? lobbyUrl(network.address, request.socket.localPort) : null };
  }
  if (request.method !== "POST") reject(405, "Method unavailable.");
  if (request.headers.origin && request.headers.origin !== origin) reject(403, "Open the lobby from this server.");
  const data = await readBody(request);
  const session = getSession(request);
  if (action === "host" || action === "join") {
    if (session) reject(409, "Leave your current room first.");
    const name = typeof data.name === "string" ? data.name.trim().replace(/\s+/g, " ") : "";
    if (!name || name.length > 20) reject(400, "Enter a player name of 1–20 characters.");
    const hosting = action === "host";
    const room = hosting ? { code: code(), approval: data.approval === true, started: false, members: new Map(), combat: combat.createRoom() }
      : rooms.get(typeof data.code === "string" ? data.code.trim().toUpperCase() : "");
    if (!room) reject(404, "Room code not found on this server.");
    if (hosting && rooms.size >= 64) reject(409, "This server has too many open rooms.");
    const member = addMember(room, name, hosting || !room.approval, now);
    member.fighter = fighters.has(data.fighter) ? data.fighter : "max";
    if (hosting) {
      room.hostId = member.id;
      rooms.set(room.code, room);
    }
    return { token: member.token, ...snapshot(room, member, now) };
  }
  if (!session) reject(401, "This room session ended. Create or join a room again.");
  const { room, member } = session;
  member.seen = now;
  if (action === "state") {
    if (fighters.has(data.fighter) && !inHouse(member, now)) member.fighter = data.fighter;
    return snapshot(room, member, now);
  }
  if (action === "leave") {
    if (room.hostId === member.id) closeRoom(room);
    else drop(room, member);
    return {};
  }
  if (["approve", "decline", "start"].includes(action)) {
    if (room.hostId !== member.id) reject(403, "Only the host can do that.");
    if (action === "start") room.started = true;
    else {
      const guest = room.members.get(data.id);
      if (!guest || guest.approved) reject(409, "That join request is no longer pending.");
      if (action === "approve") guest.approved = true;
      else drop(room, guest);
    }
    return snapshot(room, member, now);
  }
  if (!room.started || !member.approved) reject(403, "Wait for the host to let you into the house.");
  if (action === "enter") {
    combat.release(room, member);
    combat.enter(member);
    member.entered = true;
    member.visit = randomUUID();
    member.gameSeen = now;
    member.pose = null;
    return { visit: member.visit, slot: member.slot, id: member.id };
  }
  if (!member.visit || member.visit !== data.visit) reject(409, "This visit ended. Re-enter the house from the lobby.");
  if (action === "exit") {
    combat.release(room, member);
    member.visit = null;
    member.pose = null;
    return {};
  }
  if (action !== "sync") reject(404, "Unknown room action.");
  const { x, y, jump, flip, running } = data;
  const footY = y - player.collision.footOffset;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(jump)
    || x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom
    || !walkable.some(rect => x >= rect.x && x <= rect.x + rect.width && footY >= rect.y && footY <= rect.y + rect.height)) {
    reject(400, "Invalid player position.");
  }
  const fighter = fighters.has(data.fighter) ? data.fighter : member.fighter;
  member.fighter = fighter;
  member.pose = { x, y, fighter, jump: Math.min(40, Math.max(0, jump)), flip: flip === true, running: running === true };
  member.gameSeen = now;
  const state = combat.sync(room, member, data, now);
  return { ...state, players: Array.from(room.members.values()).filter(other => other !== member && other.pose && inHouse(other, now))
    .map(other => ({ id: other.id, name: other.name, slot: other.slot, ...other.pose, combat: combat.describe(other, now) })) };
}

const server = createServer(async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  try {
    const pathname = new URL(request.url, "http://localhost").pathname;
    if (pathname.startsWith(`${base}lan/`)) return json(response, await api(request, pathname.slice(base.length + 4)));
    if (request.method !== "GET" && request.method !== "HEAD") reject(405, "Method unavailable.");
    if (pathname === "/" || pathname === base.slice(0, -1)) {
      response.writeHead(302, { Location: `${base}index.html` });
      return response.end();
    }
    if (!pathname.startsWith(base)) reject(404, "Page not found.");
    const relative = decodeURIComponent(pathname.slice(base.length)) || "index.html";
    const file = resolve(root, relative);
    const contentType = mime[extname(file)];
    if (!file.startsWith(root + sep) || !contentType || relative.split("/").some(part => part.startsWith("."))) reject(404, "Page not found.");
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) reject(404, "Page not found.");
    response.writeHead(200, { "Content-Type": contentType, "Content-Length": info.size, "Cache-Control": "no-cache" });
    if (request.method === "HEAD") return response.end();
    createReadStream(file).on("error", () => response.destroy()).pipe(response);
  } catch (error) {
    if (!error.status) console.error(error);
    json(response, { error: error.status ? error.message : "The LAN server could not finish the request." }, error.status || 500);
  }
});

const cleanup = setInterval(() => cleanUp(Date.now()), 10_000);
cleanup.unref();
server.listen(port, () => {
  const actualPort = server.address().port;
  console.log(`Roomscape lobby  ${lobbyUrl("localhost", actualPort)}`);
  for (const { name, address } of lanAddresses()) {
    console.log(`Wi-Fi or hotspot (${name})  ${lobbyUrl(address, actualPort)}`);
  }
});
