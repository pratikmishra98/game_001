globalThis.RoomscapeLanGame = (() => {
  const interval = 85;

  async function connect() {
    const lan = RoomscapeLan;
    if (!lan.hasSession()) {
      location.replace(lan.lobbyUrl);
      return null;
    }
    let connection;
    try {
      connection = await lan.request("enter", {});
    } catch (error) {
      if (error.status === 401) lan.save(null);
      sessionStorage.setItem("roomscape.lan.notice", error.message);
      location.replace(lan.lobbyUrl);
      return null;
    }
    const { slot, visit, id } = connection;
    const hud = document.getElementById("lan-hud");
    const status = document.getElementById("lan-status");
    const leave = document.getElementById("lan-exit");
    const peers = new Map();
    const events = [];
    let sequence = 0;
    let active = true;
    hud.hidden = false;
    document.body.classList.add("lan-game");

    function exitRequest() {
      return lan.request("exit", { visit }, true);
    }

    leave.addEventListener("click", async () => {
      active = false;
      leave.disabled = true;
      await exitRequest().catch(() => {});
      location.replace(lan.lobbyUrl);
    });
    window.addEventListener("pagehide", event => {
      if (!active) return;
      if (!event.persisted) exitRequest().catch(() => {});
    });

    function queue(kind, details = {}) {
      if (active && events.length < 24) events.push({ kind, ...details, seq: ++sequence });
    }

    function playerPose(id) {
      return peers.get(id)?.target;
    }

    function nearest(from, range, check) {
      let target = null, best = range;
      for (const { target: pose } of peers.values()) {
        const distance = Math.hypot(pose.x - from.x, pose.y - from.y);
        if (pose.combat?.health > 0 && !pose.combat.heldBy && distance < best && check(pose)) {
          target = pose;
          best = distance;
        }
      }
      return target;
    }

    function canMove(from, x, y, radius) {
      for (const peer of peers.values()) {
        const { combat, jump } = peer.target;
        if (!combat?.health || combat.heldBy || jump > 18) continue;
        const next = Math.hypot(peer.x - x, peer.y - y);
        if (next < radius && next <= Math.hypot(peer.x - from.x, peer.y - from.y)) return false;
      }
      return true;
    }

    function attach(scene, art, width, height, depthAt, onCombat) {
      const effects = new Map();
      const idle = `walk:${art.idleFrame}`;
      const frames = art.runFrames || art.walkFrames;
      const fps = art.runFps || art.walkFps;
      let pending = false, nextSync = 0, lastSuccess = 0, warning = false;

      function removePeer(peer) {
        peer.image.destroy();
        peer.label.destroy();
        for (const render of Object.values(peer.renderers)) scene.textures.remove(render.key);
      }

      function apply(players) {
        const ids = new Set(players.map(peer => peer.id));
        for (const [id, peer] of peers) {
          if (ids.has(id)) continue;
          removePeer(peer);
          peers.delete(id);
        }
        for (const pose of players) {
          let peer = peers.get(pose.id);
          if (!peer) {
            const color = lan.colors[pose.slot];
            const image = scene.add.image(pose.x, pose.y - pose.jump, "walk-atlas", idle)
              .setOrigin(.5, 1).setDisplaySize(width, height).setTint(color);
            const label = scene.add.text(pose.x, pose.y - height - 4, pose.name, {
              fontFamily: "system-ui", fontSize: "11px", fontStyle: "bold",
              color: `#${color.toString(16)}`, stroke: "#211d2a", strokeThickness: 3
            }).setOrigin(.5, 1).setDepth(10002);
            peer = { image, label, color, x: pose.x, y: pose.y, jump: pose.jump, renderers: {} };
            peers.set(pose.id, peer);
          }
          peer.target = pose;
          const hp = pose.combat?.health ?? 100;
          const name = `${pose.name} · ${hp} HP`;
          if (name !== peer.label.text) peer.label.setText(name);
          peer.received = performance.now();
        }
        const count = players.length + 1;
        const text = `${count} in house`;
        if (status.textContent !== text) status.textContent = text;
      }

      const effectTextures = { puff: "fart-cloud", knife: "gear:knife", pod: "puff-smoke", protection: "scuffle-cloud", pot: "asset:house-plant", potty: "potty-trap" };
      function applyEffects(zones) {
        const ids = new Set(zones.map(zone => zone.id));
        for (const [id, effect] of effects) {
          if (ids.has(id)) continue;
          effect.sprite.destroy();
          effects.delete(id);
        }
        for (const zone of zones) {
          const texture = effectTextures[zone.kind];
          if (!texture || !scene.textures.exists(texture)) continue;
          let effect = effects.get(zone.id);
          if (!effect) {
            const sprite = scene.add.image(zone.x, zone.y, texture);
            if (zone.kind === "pod") sprite.setTint(0xd8c3fa);
            effect = { sprite };
            effects.set(zone.id, effect);
          }
          effect.zone = zone;
          effect.received = performance.now();
        }
      }

      function drawEffect({ sprite, zone, received }, now) {
        const age = zone.age + Math.max(0, now - received);
        const t = Math.min(1, age / zone.duration);
        const { x, y, dx, dy, travel } = zone;
        if (zone.kind === "puff") {
          const drift = Math.min(1, age / 620);
          const growth = Math.min(1, .28 + age * .0016);
          sprite.setPosition(x + dx * travel * (1 - (1 - drift) ** 2), y - height * .35)
            .setDisplaySize(113 * growth * (1 + Math.sin(age * .0023) * .026), 70 * growth)
            .setDepth(10000.6).setAlpha(.69 * Math.min(1, age / 230, Math.max(0, zone.duration - age) / 600));
        } else if (zone.kind === "protection") {
          sprite.setPosition(x, y - height * .4).setDisplaySize(84, 64).setDepth(10004)
            .setAlpha(Math.min(1, age / 130, Math.max(0, zone.duration - age) / 160));
        } else if (zone.kind === "pot") {
          sprite.setPosition(x + (zone.endX - x) * t, y + (zone.endY - y) * t - 26 - 50 * t * (1 - t))
            .setDisplaySize(25, 29).setDepth(10001).setRotation(t * 3);
        } else if (zone.kind === "potty") {
          const growth = Math.min(1, .3 + age / 700);
          sprite.setPosition(x, y - 8).setDisplaySize(25 * growth, 20 * growth).setDepth(60);
        } else {
          const groundY = y + dy * travel * t;
          sprite.setPosition(x + dx * travel * t, groundY - height * .52).setDepth(depthAt(groundY) + .2);
          if (zone.kind === "knife") sprite.setDisplaySize(29, 22).setRotation(Math.atan2(dy, dx));
          else sprite.setDisplaySize(13 + 32 * t, 10 + 25 * t).setAlpha(.73 * (1 - .6 * t));
        }
        sprite.setVisible(age < zone.duration);
      }

      async function synchronize(pose) {
        pending = true;
        try {
          const data = await lan.request("sync", { ...pose, visit, events: events.slice(0, 8) });
          if (!active) return;
          lastSuccess = performance.now();
          warning = false;
          apply(data.players);
          while (events.length && events[0].seq <= data.ack) events.shift();
          // The local renderer already draws the sender's own effects and props.
          applyEffects((data.effects || []).filter(effect => effect.owner !== id || effect.kind === "protection"));
          if (data.combat) onCombat(data.combat);
        } catch (error) {
          if (!active) return;
          if ([401, 403, 409].includes(error.status)) {
            active = false;
            if (error.status === 401) lan.save(null);
            sessionStorage.setItem("roomscape.lan.notice", error.message);
            location.replace(lan.lobbyUrl);
          } else warning = true;
        } finally {
          pending = false;
        }
      }

      return (now, delta, pose) => {
        if (warning && now - lastSuccess > 3500 && status.textContent !== "Reconnecting…") {
          apply([]);
          applyEffects([]);
          status.textContent = "Reconnecting…";
        }
        if (active && !pending && now >= nextSync) {
          nextSync = now + interval;
          synchronize(pose);
        }
        const ease = 1 - Math.exp(-Math.min(delta, 90) / 55);
        for (const effect of effects.values()) drawEffect(effect, now);
        for (const peer of peers.values()) {
          const { image, label, target } = peer;
          peer.x += (target.x - peer.x) * ease;
          peer.y += (target.y - peer.y) * ease;
          peer.jump += (target.jump - peer.jump) * ease;
          const holder = target.combat?.heldBy && peers.get(target.combat.heldBy);
          const heldByYou = target.combat?.heldBy === id;
          const x = heldByYou ? pose.x : holder?.x ?? peer.x;
          const y = heldByYou ? pose.y - 50 : holder ? holder.y - 50 : peer.y - peer.jump;
          const state = target.combat;
          const reactionAge = state?.reaction ? state.reaction.age + Math.max(0, now - peer.received) : Infinity;
          const flash = reactionAge < 180 && (state.reaction.kind === "hit" || state.reaction.kind === "down");
          image.setPosition(x, y).setDepth(depthAt(peer.y)).setFlipX(target.flip)
            .setAngle(state?.heldBy ? 86 : 0)
            .setTint(flash ? 0xffa077 : state?.shield ? 0xbdedff : peer.color);
          const step = Math.floor(now * fps / 1000);
          const action = !state?.heldBy && target.action && RoomscapeExplorer.actions[target.action];
          const slip = state?.reaction?.kind === "slip" && reactionAge < 1120;
          let texture = "walk-atlas", drawWidth = width;
          let frame = target.running && frames?.length ? `walk:${frames[step % frames.length]}` : idle;
          if (state?.heldBy) frame = `walk:${art.liftedDummyFrame}`;
          else if (state?.health === 0 || slip) {
            const index = Math.floor(art.slipFrames.length * (slip ? Math.min(.99, reactionAge / 1120) : .55));
            frame = `walk:${art.slipFrames[index]}`;
          } else if (state?.gag != null) {
            frame = `walk:${art.gagFrames[Math.floor((state.gag + Math.max(0, now - peer.received)) * .009) % art.gagFrames.length]}`;
          } else if (action && target.phase < 1) {
            const extended = target.action === "long-slap";
            const mode = extended ? "wide" : "action";
            const reach = extended ? 124 / height : 0;
            let render = peer.renderers[mode];
            if (!render) {
              const painter = RoomscapeExplorer.createActionRenderer(reach);
              const key = `lan-${target.id}-${mode}`;
              render = peer.renderers[mode] = { painter, key, texture: scene.textures.addCanvas(key, painter.canvas), sample: -1 };
            }
            const sample = Math.floor(now / 66);
            if (render.sample !== sample) {
              render.sample = sample;
              const progress = Math.min(1, target.phase + Math.max(0, now - peer.received) / (action.duration * 1000));
              render.painter.draw(target.action, progress, step, target.running ? 1 : 0, Boolean(target.carrying), peer.jump / 32, 0, 0, reach);
              render.texture.refresh();
            }
            texture = render.key;
            drawWidth = render.painter.canvas.width / render.painter.canvas.height * height;
            frame = "__BASE";
          } else if (target.carrying) {
            frame = `walk:${target.running ? art.carryRunFrames[step % art.carryRunFrames.length] : art.carryIdleFrame}`;
          }
          if (image.texture.key !== texture || image.frame.name !== frame) image.setTexture(texture, frame).setDisplaySize(drawWidth, height);
          label.setPosition(x, y - height - 4);
        }
      };
    }
    return { slot, attach, queue, playerPose, nearest, canMove };
  }

  return { connect, requested: new URLSearchParams(location.search).has("lan") };
})();
