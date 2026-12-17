globalThis.RoomscapeLanGame = (() => {
  const interval = 85;

  // The atlas is 128 units tall. The raised hands are at y=12 and
  // the horizontal torso extends about 16 units below its centre.
  const carryOrigin = .51;
  const carryHeight = 1.06;
  function startLift(x, y, height) {
    return { x, y: y - height * (1 - carryOrigin), start: performance.now() };
  }

  function drawLift(sprite, lift, x, y, height, flipped, now) {
    const t = Math.min(1, Math.max(0, (now - lift.start) / 260));
    const blend = t * t * (3 - 2 * t);
    const direction = flipped ? -1 : 1;
    sprite.setOrigin(.5, carryOrigin).setFlipX(!flipped)
      .setPosition(x + lift.x * (1 - blend) + direction * height * .04 * blend,
        y + lift.y * (1 - blend) - height * carryHeight * blend)
      .setAngle(RoomscapeExplorer.struggleAngle(now - lift.start) * direction * blend);
  }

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

    // Keep a missed swing light. Add the impact on a fresh hit snapshot.
    function expectStrike(id, sound) {
      const peer = peers.get(id);
      if (peer) peer.strike = { sound, until: performance.now() + 420 };
    }

    function renderedPlayers() {
      return peers.values();
    }

    function renderedPose(id) {
      return peers.get(id);
    }

    function advancePeers(delta) {
      for (const peer of peers.values()) {
        if (peer.moveRemaining <= 0) continue;
        const elapsed = Math.min(delta, peer.moveRemaining);
        const progress = elapsed / peer.moveRemaining;
        const { target } = peer;
        peer.x += (target.x - peer.x) * progress;
        peer.y += (target.y - peer.y) * progress;
        peer.jump += (target.jump - peer.jump) * progress;
        peer.moveRemaining -= elapsed;
      }
    }

    function playerAt(point) {
      let front;
      for (const peer of peers.values()) {
        const state = peer.target.combat;
        if (!state?.health || state.heldBy || !peer.image.visible || !peer.image.getBounds().contains(point.x, point.y)) continue;
        if (!front || peer.image.depth > front.image.depth) front = peer;
      }
      return front?.target;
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

    function attach(scene, art, width, height, depthAt, onCombat, onProps) {
      const effects = new Map();
      const idle = `walk:${art.idleFrame}`;
      const frames = art.runFrames || art.walkFrames;
      const fps = art.runFps || art.walkFps;
      const labelGap = height * (carryHeight + .24) + 4;
      let pending = false, nextSync = 0, lastSuccess = 0, warning = false;

      function removePeer(peer) {
        peer.image.destroy();
        peer.label.destroy();
        for (const render of Object.values(peer.renderers)) scene.textures.remove(render.key);
      }

      function apply(players) {
        const ids = new Set(players.map(peer => peer.id));
        const received = performance.now();
        for (const [id, peer] of peers) {
          if (ids.has(id)) continue;
          removePeer(peer);
          peers.delete(id);
        }
        for (const pose of players) {
          const fighter = RoomscapeCast.find(pose.fighter);
          let peer = peers.get(pose.id);
          if (peer && peer.fighter !== fighter.id) {
            removePeer(peer);
            peer = null;
          }
          if (!peer) {
            const color = lan.colors[pose.slot];
            const image = scene.add.image(pose.x, pose.y - pose.jump, "walk-atlas", idle)
              .setOrigin(.5, 1).setDisplaySize(width, height).setTint(color);
            const label = scene.add.text(pose.x, pose.y - height - 4, pose.name, {
              fontFamily: "system-ui", fontSize: "11px", fontStyle: "bold",
              color: `#${color.toString(16)}`, stroke: "#211d2a", strokeThickness: 3
            }).setOrigin(.5, 1).setDepth(10002);
            peer = { image, label, fighter: fighter.id, texture: fighter.id === "max" ? "walk-atlas" : RoomscapeCast.texture(scene, fighter.id), x: pose.x, y: pose.y, jump: pose.jump, received, moveRemaining: 0, renderers: {} };
            peers.set(pose.id, peer);
          } else {
            peer.moveRemaining = Math.max(interval, Math.min(3 * interval, received - peer.received));
          }
          const reaction = pose.combat?.reaction;
          if (peer.strike && reaction?.id !== peer.target?.combat?.reaction?.id
            && (reaction?.kind === "hit" || reaction?.kind === "down")) {
            if (received <= peer.strike.until && reaction.age < 350) RoomscapeAudio.play(...peer.strike.sound);
            peer.strike = null;
          }
          if (reaction?.kind === "hit" && reaction.id !== peer.target?.combat?.reaction?.id) {
            // Start once, then animate between packets without rewinding.
            peer.hitStart = received - (pose.running || !peer.target ? reaction.age : Math.max(0, reaction.age - interval));
          }
          peer.target = pose;
          const hp = pose.combat?.health ?? 100;
          const name = `${pose.name} · ${hp} HP`;
          if (name !== peer.label.text) peer.label.setText(name);
          peer.received = received;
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
            if (zone.kind === "protection" && zone.age < 300) RoomscapeAudio.play("corner-pop", .85);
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
          const pulse = 1 + .09 * Math.sin(t * Math.PI * 9);
          sprite.setPosition(x + Math.sin(t * 36) * 4, y - height * .44)
            .setDisplaySize(93 * pulse, 68 * pulse).setAngle(Math.sin(t * 38) * 8).setDepth(10004)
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
          if (data.combat) onCombat(data.combat, data.struggle);
          if (data.props) onProps(data.props);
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

      return (now, pose) => {
        if (warning && now - lastSuccess > 3500 && status.textContent !== "Reconnecting…") {
          apply([]);
          applyEffects([]);
          status.textContent = "Reconnecting…";
        }
        if (active && !pending && now >= nextSync) {
          nextSync = now + interval;
          synchronize(pose);
        }
        for (const effect of effects.values()) drawEffect(effect, now);
        for (const peer of peers.values()) {
          const { image, label, target } = peer;
          const state = target.combat;
          const holder = state?.heldBy === id ? pose : renderedPose(state?.heldBy);
          const { x, y: groundY, jump } = holder || peer;
          const y = groundY - jump;
          const reactionAge = state?.reaction ? state.reaction.age + Math.max(0, now - peer.received) : Infinity;
          const flash = reactionAge < 180 && (state.reaction.kind === "hit" || state.reaction.kind === "down");
          const flight = RoomscapeExplorer.throwFlight;
          const reaction = state?.reaction;
          if (peer.lift && !state?.heldBy && reaction?.kind === "throw" && reaction.landing) {
            // Animate from the last visible grip instead of waiting for the
            // passenger's next position packet. Keep interpolation running underneath.
            peer.toss = { start: now, x: image.x, y: image.y + height * carryHeight,
              angle: image.angle, landing: reaction.landing, id: reaction.id };
            peer.lift = null;
          }
          if (peer.toss && (state?.heldBy || reaction?.id !== peer.toss.id ||
              now - peer.toss.start >= (flight.duration + flight.rebound) * 1000)) peer.toss = null;
          const toss = peer.toss;
          const age = toss ? (now - toss.start) / 1000 : Infinity;
          const airborne = age < flight.duration;
          if (toss) {
            if (airborne) {
              const t = age / flight.duration;
              flight.draw(image, height, toss.x + (toss.landing.x - toss.x) * t,
                toss.y + (toss.landing.y - toss.y) * t, height * carryHeight, toss.angle, t);
            } else {
              const elapsed = age - flight.duration;
              const blend = elapsed / flight.rebound;
              image.setOrigin(.5, 1).setAngle(0)
                .setPosition(toss.landing.x + (x - toss.landing.x) * blend,
                  toss.landing.y + (y - toss.landing.y) * blend - flight.bounce(elapsed, height));
              if (!toss.landed) {
                toss.landed = true;
                RoomscapeAudio.play("spring", .32, 1.32);
              }
            }
          } else if (state?.heldBy) {
            if (!peer.lift) peer.lift = startLift(image.x - x, image.y - y, height);
            drawLift(image, peer.lift, x, y, height, Boolean(holder?.target?.flip ?? holder?.flip), now);
          } else {
            if (peer.lift || image.originY !== 1) {
              peer.lift = null;
              image.setOrigin(.5, 1).setAngle(0);
            }
            image.setPosition(x, y).setFlipX(target.flip).setAngle(0);
          }
          image.setDepth(airborne ? 10003 : depthAt(groundY) + (holder ? -.1 : 0))
            .setTint(flash ? 0xffa077 : state?.shield ? 0xbdedff : 0xffffff);
          const step = Math.floor(now * fps / 1000);
          const action = !state?.heldBy && target.action && RoomscapeExplorer.actions[target.action];
          const hitTime = reaction?.kind === "hit" && !holder && !toss
            ? Math.max(0, now - peer.hitStart) / (RoomscapeExplorer.recoil.duration * 1000) : Infinity;
          if (hitTime < 1) {
            RoomscapeExplorer.recoil.apply(image, hitTime, reaction.dx, height, target.running || action);
          }
          const slip = state?.reaction?.kind === "slip" && reactionAge < 1120;
          let texture = peer.texture, drawWidth = width;
          let frame = target.running && frames?.length ? `walk:${frames[step % frames.length]}` : idle;
          if (state?.heldBy) frame = `walk:${RoomscapeExplorer.struggleFrame(art, now - peer.lift.start)}`;
          else if (airborne) frame = `walk:${art.liftedDummyFrame}`;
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
              const painter = RoomscapeCast.artist(peer.fighter).createActionRenderer(reach);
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
          } else if (hitTime < 1 && !target.running && !target.carrying) {
            frame = `walk:${RoomscapeExplorer.recoil.frame(art, hitTime)}`;
          } else if (target.carrying) {
            frame = `walk:${target.running ? art.carryRunFrames[step % art.carryRunFrames.length] : art.carryIdleFrame}`;
          }
          if (image.texture.key !== texture || image.frame.name !== frame) image.setTexture(texture, frame).setDisplaySize(drawWidth, height);
          // A spectator sees both names. Stack them above the lifted body.
          const secondRow = state?.heldBy && state.heldBy !== id ? label.height + 2 : 0;
          label.setVisible(!airborne);
          if (toss) label.setPosition(image.x, image.y - height - 4);
          else label.setPosition(x, y - (state?.hand || state?.heldBy ? labelGap : height + 4) - secondRow);
        }
      };
    }
    return { id, slot, attach, queue, playerPose, renderedPose, renderedPlayers, advancePeers, playerAt, expectStrike, nearest, canMove };
  }

  return { connect, startLift, drawLift, requested: new URLSearchParams(location.search).has("lan") };
})();
