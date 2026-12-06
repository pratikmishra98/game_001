(() => {
  const svg = document.querySelector("main > svg");
  const stick = document.getElementById("move-stick");
  const knob = document.getElementById("stick-knob");
  const actionControls = document.getElementById("character-actions");
  const attackButton = document.getElementById("attack-button");
  const attackIcon = document.getElementById("attack-icon");
  const jumpButton = document.getElementById("jump-button");
  const movesButton = document.getElementById("moves-toggle");
  const movePicker = document.getElementById("move-picker");
  const moveOptions = [...movePicker.querySelectorAll("[data-move]")];
  const actionButton = document.getElementById("interaction-action");
  const actionIcon = document.getElementById("interaction-icon");
  const gadgetButton = document.getElementById("gadget-button");
  const gadgetIcon = document.getElementById("gadget-icon");
  const tapasyaPicker = document.getElementById("tapasya-picker");
  const tapasyaOptions = document.getElementById("tapasya-options");
  const pottyButton = document.getElementById("potty-button");
  const workoutPanel = document.getElementById("workout-panel");
  const workoutLabel = document.getElementById("workout-label");
  const workoutProgress = document.getElementById("workout-progress");
  const playerHealthLabel = document.getElementById("player-health");
  const zoomButton = document.getElementById("zoom-cycle");
  const settingsButton = document.getElementById("settings-toggle");
  const graphicsMenu = document.getElementById("graphics-menu");
  const graphicsStatus = document.getElementById("graphics-status");
  const qualityButtons = [...document.querySelectorAll("[data-quality]")];
  const soundToggle = document.getElementById("sound-toggle");
  const soundStatus = document.getElementById("sound-status");
  const errorBox = document.getElementById("load-error");
  const input = { x: 0, y: 0, pointerId: null, destination: null, keys: new Set() };
  const zoomFactors = [1, 0.75, 0.5];
  const qualityProfiles = {
    low: { maxResolution: 1, scale: 0.75, label: "Low" },
    medium: { maxResolution: 1.5, scale: 1, label: "Medium" },
    high: { maxResolution: 2, scale: 1, label: "High" }
  };
  const QUALITY_STORAGE_KEY = "roomscape-graphics-quality";
  const FLOOR_PATTERN_SIZE = 128;
  const FLOOR_REPEAT_SIZE = 48;
  const FULL_KICK_TAPS = 4;
  const FULL_KICK_WINDOW_MS = 750;
  const JUMP_DURATION = 0.52;
  const JUMP_HEIGHT = 32;
  const VAULT_SPEED_MULTIPLIER = 1.65;
  const POT_HIT_DAMAGE = 15;
  const KNIFE_DAMAGE = 16;
  const KNIFE_RANGE = 186;
  const KNIFE_SPEED = 420;
  const KNIFE_RETURN_DELAY = 3;
  const PRACTICE_HEALTH = 100;
  const FART_CLOUD_DURATION = 9;
  const FART_CLOUD_DAMAGE = 14;
  const FART_CLOUD_RADIUS_X = 52;
  const FART_CLOUD_RADIUS_Y = 32;
  const SPRING_DURATION = .23;
  const PROTECTION_PACK_COUNT = 3;
  const FULLNESS_LIMIT = 3;
  const STRENGTH_LIMIT = 3;
  const RUN_DISTANCE_PER_STRENGTH = 1200;
  const STRENGTH_HIT_COST = .25;
  const POTTY_TRAP_RADIUS = 17;
  const POTTY_WIDTH = 25;
  const POTTY_HEIGHT = 20;
  const SLIP_DURATION = 1.12;
  const STINK_DURATION = 6;
  const SCUFFLE_DURATION = .96;
  const DRAG_SPEED = 260;
  const indoorMaterials = new Set(["tile", "gym", "kitchen", "wood", "blue", "hall", "supply"]);
  // Procedural action poses update a canvas-backed GPU texture. Pace those uploads
  // for mobile GPUs; character movement and camera follow still update every tick.
  const ACTION_RENDER_FPS = { low: 12, medium: 20, high: 26 };
  const MAX_FRAME_TIME = 0.1;
  const MAX_MOVEMENT_STEP = 0.04;
  const movementKeys = [
    ["ArrowLeft", -1, 0], ["a", -1, 0], ["ArrowRight", 1, 0], ["d", 1, 0],
    ["ArrowUp", 0, -1], ["w", 0, -1], ["ArrowDown", 0, 1], ["s", 0, 1]
  ];
  const exerciseSounds = {
    boxing: ["punch", .43, .53],
    press: ["weights", .5, .55],
    curls: ["weights", .5, .46],
    shoulders: ["weights", .5, .51],
    squats: ["effort", .5, .5],
    pushups: ["effort", .5, .39],
    situps: ["effort", .5, .42],
    run: ["step-tile", .44, .31, 2]
  };
  const footstepSounds = { grass: "step-grass", path: "step-grass", dirt: "step-grass", wood: "step-wood" };
  const strikeSounds = { punch: ["punch", .81], slap: ["slap", .71], "long-slap": ["slap", .9, .84], kick: ["kick", .78], "full-kick": ["kick", 1, .83] };
  const materialColors = {
    grass: ["#63aa5b", "#39894c", "#8cc76b"], path: ["#d9b987", "#bb9a69", "#e6cfaa"],
    paving: ["#bfc9d5", "#7f91a6", "#e7edf4"], parking: ["#50505c", "#f2e5d5", "#676876"],
    brick: ["#a7444b", "#692f3b", "#bd6460"], dirt: ["#98715e", "#bd9277", "#87614f"],
    tile: ["#dce2e8", "#8191a3", "#f0f2f4"], wood: ["#d7a15f", "#a96e3e", "#e9bd7c"],
    blue: ["#78a9ba", "#557d90", "#9bc7d2"], hall: ["#78c3fb", "#3978a2", "#d8efff"],
    gym: ["#546570", "#293942", "#9fb5ba"], kitchen: ["#ede5cf", "#9ca48e", "#d1dccc"],
    supply: ["#b5c3b8", "#748980", "#e2ddc5"]
  };
  let game, mapData, settings, catalog, objects = [], walls = [], player, playerSprite, playerShadow, camera, activeItem = null;
  let lanSession, syncLanPlayers;
  let lanCombat, lanStagger, lanToss, lastLanReaction;
  let zoomStep = 0, lastPromptAt = 0;
  let kickTapTimes = [], fullKickQueued = false;
  let practiceDummy, carriedDummy;
  let dummyFlight;
  let carriedPot = null, carryablePots = [];
  const potFlights = [];
  const heldTarget = () => carriedPot?.item || (carriedDummy ? practiceDummy : lanSession?.playerPose(lanCombat?.hand));
  let characterArt, characterSize, actionRenderer, actionTexture, characterAction;
  let longSlapRenderer, longSlapTexture;
  let characterTextures, playerBodyArt, playerBodyTexture;
  let running = false, runTime = 0, runBlend = 0;
  let floorRegions = [];
  let jumpElapsed = null, jumpHeight = 0, lastDrawnFrame = -1;
  let jumpCrossing;
  let skipNextDelta = true;
  let equippedMove = "punch", contextAction = null, targetMarker;
  let workoutStations = [], activeWorkout = null, workoutFinishedUntil = 0;
  let workoutResult = "";
  let kitchenSpots = [], activeMeal = null;
  let fullnessLevel = 0, strengthLevel = 0;
  let strengthSpent = 0;
  const speedBoost = () => 1 + strengthLevel * .04;
  let pottyScene, playerStinkSprite, dummyStinkSprite, playerSlip = null, playerStink = 0;
  const pottyTraps = [];
  let supplySpots = [], heldGear = null, shieldSprite, shieldTime = 0, springDash = null;
  let knifePickup, knifePocketSprite, knifeFlight, knifeReturn = 0;
  let tapasyaReady = false, tapasyaAura, tapasyaRing, tapasyaStars;
  let scuffle = null, scuffleCloud, scuffleStars;
  let gadgetNotice = "", gadgetNoticeUntil = 0, practiceCounter = 0;
  const throwAim = { x: 1, y: 0 };
  const carryAim = { x: 1, y: 0 };
  let throwDrag = null, throwGuide, lastThrowGuideAt = -Infinity, lastThrowPreview;
  const smokePuffs = [];
  const fartClouds = [];
  const playerExposure = { elapsed: 0, knockedOut: false, recovery: 0 };
  const dummyExposure = { elapsed: 0, knockedOut: false, recovery: 0 };
  let playerHealth = PRACTICE_HEALTH;
  const meditating = () => characterAction?.key === "tapasya";
  const stationaryAction = () => meditating() || characterAction?.key === "potty";
  const lanIncapacitated = () => Boolean(lanCombat && (lanCombat.health === 0 || lanCombat.heldBy || lanStagger || lanToss));
  const playerBusy = () => playerSlip || playerExposure.knockedOut || stationaryAction() || lanIncapacitated();
  const practiceMoves = {
    slap: { reach: 44, speed: 135, damage: 7 },
    "long-slap": { reach: 124, speed: 240, damage: 12, halfWidth: 18 },
    punch: { reach: 42, speed: 165, damage: 10 },
    kick: { reach: 54, speed: 220, damage: 12 },
    "full-kick": { reach: 60, speed: 340, damage: 18 }
  };
  const moveShortcuts = { punch: "J", slap: "F", kick: "K", puff: "G" };
  let qualityPreference = readQualityPreference(), activeQuality = "medium";

  function readQualityPreference() {
    try {
      const saved = localStorage.getItem(QUALITY_STORAGE_KEY);
      return ["auto", "low", "medium", "high"].includes(saved) ? saved : "auto";
    } catch { return "auto"; }
  }
  function detectQuality() {
    const memory = Number(navigator.deviceMemory) || 0;
    const cores = Number(navigator.hardwareConcurrency) || 0;
    if ((memory && memory <= 3) || (cores && cores <= 4)) return "low";
    if ((memory && memory <= 6) || cores === 5) return "medium";
    if (memory || cores) return "high";
    return matchMedia("(pointer: coarse)").matches ? "medium" : "high";
  }
  function resolutionScaleFor(profile) {
    const dpr = Math.max(1, Number(window.devicePixelRatio) || 1);
    const quality = qualityProfiles[profile] || qualityProfiles.medium;
    return Math.max(0.65, Math.min(dpr, quality.maxResolution) * quality.scale);
  }
  function applyQualityResolution() {
    if (!game?.scale?.gameSize) return;
    const renderScale = resolutionScaleFor(activeQuality);
    const host = game.canvas?.parentElement;
    const bounds = host?.getBoundingClientRect();
    const width = Math.max(1, Math.round((bounds?.width || window.innerWidth) * renderScale));
    const height = Math.max(1, Math.round((bounds?.height || window.innerHeight) * renderScale));
    if (game.scale.gameSize.width !== width || game.scale.gameSize.height !== height) {
      game.scale.resize(width, height);
    }
  }
  function chooseQuality(preference, save = true) {
    qualityPreference = preference;
    activeQuality = preference === "auto" ? detectQuality() : preference;
    if (save) {
      try { localStorage.setItem(QUALITY_STORAGE_KEY, preference); } catch { /* Use this selection for the current page. */ }
    }
    qualityButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.quality === preference)));
    const profile = qualityProfiles[activeQuality];
    const renderScale = resolutionScaleFor(activeQuality);
    graphicsStatus.textContent = preference === "auto"
      ? `Auto · ${profile.label} · ${renderScale.toFixed(2)}× render resolution`
      : `${profile.label} · ${renderScale.toFixed(2)}× render resolution`;
    applyQualityResolution();
  }
  function updateSoundSetting() {
    soundToggle.setAttribute("aria-pressed", String(RoomscapeAudio.enabled));
    soundStatus.textContent = RoomscapeAudio.enabled ? "On" : "Off";
  }

  chooseQuality(qualityPreference, false);
  updateSoundSetting();
  window.addEventListener("resize", applyQualityResolution);
  soundToggle.addEventListener("click", () => {
    RoomscapeAudio.setEnabled(!RoomscapeAudio.enabled);
    updateSoundSetting();
    RoomscapeAudio.play("click");
  });
  settingsButton.addEventListener("click", () => {
    RoomscapeAudio.play("click", .38);
    const opening = graphicsMenu.hidden;
    graphicsMenu.hidden = !opening;
    settingsButton.setAttribute("aria-expanded", String(opening));
    settingsButton.setAttribute("aria-label", opening ? "Close settings" : "Open settings");
  });
  qualityButtons.forEach((button) => button.addEventListener("click", () => {
    RoomscapeAudio.play("click", .38);
    chooseQuality(button.dataset.quality);
  }));
  document.addEventListener("pointerdown", (event) => {
    if (graphicsMenu.hidden || graphicsMenu.contains(event.target) || settingsButton.contains(event.target)) return;
    graphicsMenu.hidden = true;
    settingsButton.setAttribute("aria-expanded", "false");
    settingsButton.setAttribute("aria-label", "Open settings");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || graphicsMenu.hidden) return;
    graphicsMenu.hidden = true;
    settingsButton.setAttribute("aria-expanded", "false");
    settingsButton.setAttribute("aria-label", "Open settings");
    settingsButton.focus();
  });

  function fail(message) { errorBox.textContent = message; errorBox.style.display = "block"; }
  async function json(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error(`Could not load ${path} (${response.status}).`);
    return response.json();
  }
  const assetById = (id) => catalog.assets.find((asset) => asset.id === id);
  const colliderOf = (item) => {
    const asset = assetById(item.assetId);
    if (item.collidable === false || (item.collidable == null && asset?.collidable === false)) return null;
    return item.collider || asset?.collider || null;
  };
  function transformPoint(item, point) {
    const centerX = item.x + item.width / 2, centerY = item.y + item.height / 2;
    const x = item.x + point[0] * item.width - centerX, y = item.y + point[1] * item.height - centerY;
    const angle = (Number(item.rotation) || 0) * Math.PI / 180;
    return { x: centerX + x * Math.cos(angle) - y * Math.sin(angle), y: centerY + x * Math.sin(angle) + y * Math.cos(angle) };
  }
  function depthAtGroundY(y) {
    // Sort ground positions within the player's layer, below the dummy label.
    const { top, bottom } = mapData.bounds;
    const fraction = Math.max(0, Math.min(1, (y - top) / (bottom - top)));
    return 10000 + fraction * .5;
  }
  function pointInPolygon(cx, cy, radius, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[i], b = points[j];
      if ((a.y > cy) !== (b.y > cy) && cx < (b.x - a.x) * (cy - a.y) / (b.y - a.y) + a.x) inside = !inside;
      const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, ((cx - a.x) * dx + (cy - a.y) * dy) / len)) : 0;
      if ((cx - a.x - t * dx) ** 2 + (cy - a.y - t * dy) ** 2 < radius * radius) return true;
    }
    return inside;
  }

  function canOccupy(x, y, crossing) {
    const { radius, footOffset } = settings.player.collision;
    return clearGround(x, y - footOffset, radius, crossing);
  }

  function clearGround(x, cy, radius, crossing, ignoredItem) {
    const inside = (px, py) => mapData.walkable.some((r) => px >= r.x && px <= r.x + r.width && py >= r.y && py <= r.y + r.height);
    if (!inside(x, cy)) return false;
    for (let s = 0; s < 12; s++) {
      const a = s * Math.PI / 6;
      if (!inside(x + Math.cos(a) * radius, cy + Math.sin(a) * radius)) return false;
    }
    if (crossing !== "wall") {
      for (const wall of walls) {
        const dx = wall.x2 - wall.x1, dy = wall.y2 - wall.y1, len = dx * dx + dy * dy;
        const t = len ? Math.max(0, Math.min(1, ((x - wall.x1) * dx + (cy - wall.y1) * dy) / len)) : 0;
        const reach = radius + RoomscapeWalls.outlineWidth(wall) / 2;
        if ((x - wall.x1 - t * dx) ** 2 + (cy - wall.y1 - t * dy) ** 2 <= reach * reach) return false;
      }
    }
    if (crossing === "furniture") return true;
    for (const item of objects) {
      if (item === ignoredItem || item === carriedPot?.item) continue;
      const box = item._bounds;
      if (!box || x + radius < box.left || x - radius > box.right || cy + radius < box.top || cy - radius > box.bottom) continue;
      if (pointInPolygon(x, cy, radius, item._points)) return false;
    }
    return true;
  }

  function nearestSearchable() {
    if (activeItem) return activeItem;
    let nearest = null, best = Infinity;
    for (const item of objects) {
      if (item._carryable) continue;
      const asset = assetById(item.assetId);
      if (!asset?.interaction?.checkedAssetId || !assetById(asset.interaction.checkedAssetId)) continue;
      const x = item.x + item.width / 2, y = item.y + item.height * (asset.depthAnchor ?? 0.9);
      const distance = Math.hypot(player.x - x, player.y - settings.player.collision.footOffset - y);
      const range = Math.max(84, Math.min(132, Math.max(item.width, item.height) * 0.62));
      if (distance <= range && distance < best) { best = distance; nearest = item; }
    }
    return nearest;
  }

  function nearestWorkout() {
    if (!actionRenderer || activeItem || heldTarget() || jumpElapsed !== null) return null;
    let nearest = null, best = 30;
    const obstacle = dummyFlight || practiceDummy;
    for (const item of workoutStations) {
      const { x, y } = item._workout.stand;
      const dx = x - player.x, dy = y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > best) continue;
      if (![.25, .5, .75, 1].every(t => hasBodyRoom(player.x + dx * t, player.y + dy * t, obstacle))) continue;
      best = distance;
      nearest = item;
    }
    return nearest;
  }

  function nearestKitchenSpot() {
    if (!actionRenderer || activeMeal || activeWorkout || activeItem || heldTarget() || jumpElapsed !== null) return null;
    let nearest = null, best = 26;
    for (const spot of kitchenSpots) {
      if (spot.taken) continue;
      for (const stand of spot.stands) {
        const dx = stand.x - player.x, dy = stand.y - player.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= best) continue;
        if (![.25, .5, .75, 1].every(t => canOccupy(player.x + dx * t, player.y + dy * t))) continue;
        nearest = spot;
        best = distance;
      }
    }
    return nearest;
  }

  function kitchenMode(spot) {
    if (spot.openLabel && !spot.open) return "open";
    return spot.kind === "milk" ? "drink" : "eat";
  }

  function kitchenLabel(spot) {
    const mode = kitchenMode(spot);
    if (mode === "open") return spot.openLabel;
    return `${mode === "drink" ? "Drink" : "Eat"} ${RoomscapeKitchen.foods[spot.kind].toLowerCase()}`;
  }

  function useKitchenSpot(spot) {
    const { fixture, kind } = spot;
    const applianceSound = fixture.assetId === "kitchen-fridge" ? "fridge" : "cooker";
    if (kitchenMode(spot) === "open") {
      RoomscapeAudio.play(applianceSound);
      spot.open = true;
      fixture._sprite.setTexture(`asset-in-use:${fixture.assetId}`).setDisplaySize(fixture.width, fixture.height);
      spot.sprite.setVisible(true);
      updateAction();
      return;
    }
    spot.taken = true;
    spot.sprite.setVisible(false);
    if (spot.open) {
      RoomscapeAudio.play(applianceSound, .35, 1.27);
      spot.open = false;
      fixture._sprite.setTexture(`asset:${fixture.assetId}`).setDisplaySize(fixture.width, fixture.height);
    } else RoomscapeAudio.play("cloth", .27, 1.3);
    if (Math.abs(spot.x - player.x) > 4) playerSprite.setFlipX(spot.x < player.x);
    activeMeal = {
      kind, elapsed: 0, duration: kind === "milk" ? 1.25 : 1.55,
      nextFullness: Math.min(FULLNESS_LIMIT, fullnessLevel + 1)
    };
    input.destination = null;
    running = false;
    runBlend = 0;
    lastDrawnFrame = -1;
    updateAction();
  }

  function preparePlayerBody(fullness) {
    if (!fullness && !strengthLevel) return;
    playerBodyArt = RoomscapeExplorer.createAtlas(fullness / FULLNESS_LIMIT, strengthLevel / STRENGTH_LIMIT, playerBodyArt?.canvas);
    if (playerBodyTexture) {
      playerBodyTexture.refresh();
      return;
    }
    playerBodyTexture = characterTextures.addCanvas("player-body-atlas", playerBodyArt.canvas);
    playerBodyArt.frames.forEach((frame, index) => {
      playerBodyTexture.add(`walk:${index}`, 0, frame.x, frame.y, frame.width, frame.height);
    });
  }

  function spendStrength(amount) {
    if (!strengthLevel) return;
    strengthSpent += amount;
    const lost = Math.min(strengthLevel, Math.floor(strengthSpent));
    if (!lost) return;
    strengthLevel -= lost;
    strengthSpent = strengthLevel ? strengthSpent - lost : 0;
    preparePlayerBody(fullnessLevel);
    showGadgetNotice(strengthLevel ? `Strength · ${strengthLevel}/${STRENGTH_LIMIT}` : "Strength wore off");
  }

  function placeKitchenFood(scene) {
    return RoomscapeKitchen.stock(objects).map((stock) => {
      const { fixture, point, approaches, kind, openLabel } = stock;
      const { x, y } = transformPoint(fixture, point);
      const sprite = scene.add.image(x, y, `food:${kind}`)
        .setDisplaySize(16.5, 18).setDepth(100).setVisible(!openLabel);
      return { ...stock, x, y, sprite, stands: approaches.map(p => transformPoint(fixture, p)), open: false, taken: false };
    });
  }

  function placeSupplyGear(scene) {
    const kinds = ["cushion", "slippers", "pod"];
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    const spots = objects.filter(item => item.assetId === "supply-bin").map((bin, index) => {
      const kind = kinds[index % kinds.length];
      const { x, y } = transformPoint(bin, [.5, .36]);
      const sprite = scene.add.image(x, y, `gear:${kind}`).setDisplaySize(31, 24).setDepth(bin._restDepth + .1);
      return { kind, sprite, stand: transformPoint(bin, [.5, 1.42]), taken: false };
    });
    const packSpots = (mapData.protectionPackSpots || []).flatMap(({ fixtureId, point, stand }) => {
      const fixture = objects.find(item => item.id === fixtureId);
      if (!fixture) return [];
      const approach = transformPoint(fixture, stand);
      return canOccupy(approach.x, approach.y) ? [{ fixture, point, approach }] : [];
    });
    const rarePacks = ["tapasya", ...Array(PROTECTION_PACK_COUNT).fill("protection"), "long-slap"];
    for (const kind of rarePacks.slice(0, packSpots.length)) {
      const index = Math.floor(Math.random() * packSpots.length);
      const [{ fixture, point, approach }] = packSpots.splice(index, 1);
      const { x, y } = transformPoint(fixture, point);
      const sprite = scene.add.image(x, y, `gear:${kind}`).setDisplaySize(26, 20).setDepth(fixture._restDepth + .1);
      spots.push({ kind, sprite, stand: approach, taken: false });
    }
    return spots;
  }

  function placeKnife(scene) {
    const island = objects.find(item => item.id === "kitchen-island");
    if (!island) return;
    const stand = transformPoint(island, [1.16, .4]);
    if (!canOccupy(stand.x, stand.y)) return;
    const { x, y } = transformPoint(island, [.95, .19]);
    const depth = island._restDepth + .15;
    const sprite = scene.add.image(x, y, "gear:knife").setDisplaySize(29, 22).setDepth(depth);
    knifePickup = { kind: "knife", sprite, stand, x, y, depth, taken: false };
    supplySpots.push(knifePickup);
    scene.textures.addCanvas("knife-pocket", RoomscapeSupply.createKnifePocketTexture());
    knifePocketSprite = scene.add.image(0, 0, "knife-pocket").setDisplaySize(13, 14).setVisible(false);
  }

  function nearestSupplySpot() {
    if (heldGear || activeMeal || activeWorkout || activeItem || heldTarget() || jumpElapsed !== null || springDash) return null;
    let nearest = null, best = 26;
    for (const spot of supplySpots) {
      if (spot.taken) continue;
      const dx = spot.stand.x - player.x, dy = spot.stand.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= best || ![.25, .5, .75, 1].every(t => canOccupy(player.x + dx * t, player.y + dy * t))) continue;
      nearest = spot;
      best = distance;
    }
    return nearest;
  }

  function showGadgetNotice(text) {
    gadgetNotice = text;
    gadgetNoticeUntil = performance.now() + 1400;
  }

  function takeSupplyGear(spot) {
    spot.taken = true;
    spot.sprite.setVisible(false);
    equipSupplyGear(spot.kind);
  }

  function equipSupplyGear(kind) {
    RoomscapeAudio.play("reward", .52, 1.19);
    heldGear = kind;
    const gear = RoomscapeSupply.gear[kind];
    gadgetButton.title = gear.action;
    gadgetButton.setAttribute("aria-label", gear.action);
    gadgetIcon.setAttribute("href", `#hud-${heldGear}`);
    gadgetButton.hidden = false;
    if (kind === "long-slap") {
      if (!longSlapRenderer) {
        longSlapRenderer = RoomscapeExplorer.createActionRenderer(practiceMoves["long-slap"].reach / characterSize.height);
        longSlapTexture = characterTextures.addCanvas("explorer-long-slap", longSlapRenderer.canvas);
      }
      const slap = moveOptions.find(option => option.dataset.move === "slap");
      if (slap) equipMove(slap);
    }
    showGadgetNotice(`${gear.name} equipped`);
    updateAction();
  }

  function openTapasyaPicker() {
    if (!tapasyaReady || tapasyaPicker.open) return;
    clearMovementInput();
    setMovesOpen(false);
    const choices = RoomscapeSupply.tapasyaPowers.map(({ kind, description }) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "quality-option power-option";
      const name = document.createElement("strong");
      name.textContent = RoomscapeSupply.gear[kind].name;
      const detail = document.createElement("small");
      detail.textContent = description;
      option.append(name, detail);
      option.addEventListener("click", () => {
        if (!tapasyaReady || !tapasyaPicker.open || heldGear !== "tapasya") return;
        tapasyaReady = false;
        equipSupplyGear(kind);
        tapasyaPicker.close();
      });
      return option;
    });
    tapasyaOptions.replaceChildren(...choices);
    tapasyaPicker.showModal();
  }

  tapasyaPicker.addEventListener("close", () => {
    skipNextDelta = true;
    gadgetButton.focus();
  });

  function updateTapasyaAura() {
    if (!tapasyaAura) return;
    if (!meditating()) {
      if (tapasyaAura.visible) {
        tapasyaAura.setVisible(false);
        tapasyaRing.setVisible(false);
        tapasyaStars.setVisible(false);
      }
      return;
    }
    const elapsed = characterAction.elapsed;
    const progress = elapsed / RoomscapeExplorer.actions.tapasya.duration;
    const fade = Math.min(1, progress * 8, (1 - progress) * 8);
    const ripple = elapsed / 1.15 % 1;
    tapasyaAura.setPosition(player.x, player.y - 3)
      .setDisplaySize(62 + 4 * Math.sin(elapsed * 5), 23).setAlpha(fade).setVisible(true);
    tapasyaRing.setPosition(player.x, player.y - 3)
      .setDisplaySize(49 + 42 * ripple, 18 + 16 * ripple).setAlpha(fade * (1 - ripple)).setVisible(true);
    tapasyaStars.setPosition(player.x + Math.cos(elapsed * 3) * 14, player.y - 38 - 5 * Math.sin(elapsed * 3))
      .setAlpha(fade).setVisible(true);
  }

  function useSupplyGear(aim = throwAim) {
    if (playerExposure.knockedOut || lanIncapacitated()) return;
    if (heldGear === "long-slap") {
      if (!tapasyaPicker.open) requestGesture("slap");
      return;
    }
    if (!heldGear || activeWorkout || activeMeal || activeItem || characterAction || jumpElapsed !== null || springDash || scuffle || carriedPot || playerSlip || tapasyaPicker.open || throwDrag) return;
    if (heldGear === "protection") {
      const room = floorAt(player.x, player.y - settings.player.collision.footOffset);
      const peer = room && indoorMaterials.has(room.material) && (lanSession?.playerPose(lanCombat?.hand)
        || lanSession?.nearest(player, 43, target => floorAt(target.x, target.y - settings.player.collision.footOffset) === room
          && canOccupy((player.x + target.x) / 2, (player.y + target.y) / 2)));
      if (peer && !carriedDummy) {
        lanSession.queue("protection", { target: peer.id });
        RoomscapeAudio.play("cloth", .8, 1.22);
      } else if (lanCombat?.hand || !startScuffle()) { updateAction(); return; }
    } else if (heldTarget()) {
      return;
    } else if (heldGear === "knife") {
      if (Math.abs(aim.x) > .12) playerSprite.setFlipX(aim.x < 0);
      playCharacterAction("knife-throw", null, { ...aim });
      return;
    } else if (heldGear === "tapasya") {
      if (tapasyaReady) openTapasyaPicker();
      else {
        input.destination = null;
        running = false;
        runBlend = 0;
        RoomscapeAudio.play("spring", .33, .84);
        playCharacterAction("tapasya");
      }
      return;
    } else if (heldGear === "cushion") {
      RoomscapeAudio.play("cloth", .66);
      shieldTime = 5;
      lanSession?.queue("shield");
      showGadgetNotice("Cushion shield up");
    } else if (heldGear === "slippers") {
      RoomscapeAudio.play("spring", .77);
      springDash = { x: throwAim.x, y: throwAim.y, remaining: SPRING_DURATION };
      input.destination = null;
      showGadgetNotice("Spring dash");
    } else {
      const { x, y } = throwAim;
      if (!emitSmoke(x, y, 112, characterSize.height * .34, 0xd8c3fa)) return;
      lanSession?.queue("pod", { dx: x, dy: y });
      RoomscapeAudio.play("puff", .7, 1.35);
      showGadgetNotice("Puff pod launched");
    }
    heldGear = null;
    gadgetButton.hidden = true;
    updateAction();
  }

  function findScuffleRoute(origin, dx, dy, room) {
    const roomBottom = room.y + room.height;
    const roomRight = room.x + room.width;
    const corners = [[room.x, room.y, 1, 1], [roomRight, room.y, -1, 1],
      [room.x, roomBottom, 1, -1], [roomRight, roomBottom, -1, -1]];
    const foot = settings.player.collision.footOffset;
    corners.sort(([ax, ay], [bx, by]) => Math.hypot(ax - origin.x, ay - origin.y) - Math.hypot(bx - origin.x, by - origin.y));

    const clear = (x, y) => floorAt(x, y - foot) === room && floorAt(x + dx, y + dy - foot) === room
      && canOccupy(x, y) && canOccupy(x + dx, y + dy);
    function clearSegment(from, to) {
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const steps = Math.max(1, Math.ceil(length / 8));
      for (let i = 1; i <= steps; i++) {
        if (!clear(from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps)) return false;
      }
      return true;
    }
    let fallback = null;
    for (const [x, y, sx, sy] of corners) {
      for (const inset of [38, 56, 76]) {
        const end = { x: x + sx * inset - dx / 2, y: y + sy * inset - dy / 2 + foot };
        if (!clear(end.x, end.y)) continue;
        const bends = [{ x: origin.x, y: end.y }, { x: end.x, y: origin.y }];
        for (const points of [[end], ...bends.map(bend => [bend, end])]) {
          const route = points.filter((point, i) => i || Math.hypot(point.x - origin.x, point.y - origin.y) > 2);
          if (!route.length || !route.every((point, i) => clearSegment(route[i - 1] || origin, point))) continue;
          if ((route[0].x - origin.x) * dx + (route[0].y - origin.y) * dy <= 0) return route;
          fallback ||= route;
        }
      }
    }
    return fallback;
  }

  function startScuffle() {
    const target = practiceDummy;
    const foot = settings.player.collision.footOffset;
    const room = floorAt(player.x, player.y - foot);
    if (!room || !indoorMaterials.has(room.material)) {
      showGadgetNotice("Use the pack inside a room");
      return false;
    }
    const dx = target && target.x - player.x, dy = target && target.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (!target || !target.health || dummyFlight || target.slip || target.reaction?.squash || (!carriedDummy && (distance > 43
      || floorAt(target.x, target.y - foot) !== room || !canOccupy(player.x + dx / 2, player.y + dy / 2)))) {
      showGadgetNotice("Get close to Dani");
      return false;
    }
    const spacing = Math.max(24, settings.player.collision.radius * 2);
    const offsets = carriedDummy
      ? [[playerSprite.flipX ? spacing : -spacing, 0], [0, spacing], [0, -spacing], [playerSprite.flipX ? -spacing : spacing, 0]]
      : [[dx, dy]];
    for (const [x, y] of offsets) {
      if (floorAt(player.x + x, player.y + y - foot) !== room || !canOccupy(player.x + x, player.y + y)) continue;
      const route = findScuffleRoute(player, x, y, room);
      if (!route) continue;
      scuffle = { route, dx: x, dy: y, elapsed: 0, covered: false };
      carriedDummy = null;
      target.reaction = null;
      practiceCounter = 0;
      shieldTime = 0;
      input.destination = null;
      target.x = player.x + x;
      target.y = player.y + y;
      target.label.setVisible(false);
      target.sprite.setFrame(target.idleFrame).setOrigin(.5, .76)
        .setPosition(target.x, target.y - 5).setAngle(x < 0 ? 75 : -75).setTint(0x9ed4ff).setDepth(9999);
      RoomscapeAudio.play("cloth", .8, 1.22);
      return true;
    }
    showGadgetNotice("Move to a clear spot in the room");
    return false;
  }

  function updateScuffle(dt) {
    const action = scuffle;
    const target = practiceDummy;
    if (action.route.length) {
      const next = action.route[0];
      const dx = next.x - player.x, dy = next.y - player.y;
      const distance = Math.hypot(dx, dy);
      const step = DRAG_SPEED * dt;
      if (distance <= step) {
        player.setPosition(next.x, next.y);
        action.route.shift();
      } else {
        player.setPosition(player.x + dx * step / distance, player.y + dy * step / distance);
      }
      if (Math.abs(dx) > 2) playerSprite.setFlipX(dx < 0);
      running = true;
      runTime += dt;
      target.x = player.x + action.dx;
      target.y = player.y + action.dy;
      target.sprite.setPosition(target.x, target.y - 5 + Math.sin(runTime * 32) * 2);
      return;
    }
    if (!action.covered) {
      action.covered = true;
      playerSprite.setVisible(false);
      target.sprite.setVisible(false);
      RoomscapeAudio.play("scuffle-yelp", .82);
    }
    action.elapsed += dt;
    const t = action.elapsed / SCUFFLE_DURATION;
    if (t < 1) {
      const x = (player.x + target.x) / 2, y = (player.y + target.y) / 2 - characterSize.height * .44;
      const pulse = 1 + .09 * Math.sin(t * Math.PI * 9);
      const width = 79 + Math.abs(action.dx);
      scuffleCloud.setPosition(x + Math.sin(t * 36) * 4, y).setDisplaySize(width * pulse, 64 * pulse)
        .setAngle(Math.sin(t * 38) * 8).setAlpha(Math.min(1, (1 - t) * 7)).setVisible(true);
      scuffleStars.setPosition(x + 28 * Math.cos(t * 20), y - 20 - 19 * Math.abs(Math.sin(t * 12)))
        .setAngle(t * 220).setVisible(true);
      return;
    }
    scuffleCloud.setVisible(false);
    scuffleStars.setVisible(false);
    playerSprite.setVisible(true);
    target.sprite.setOrigin(.5, 1).setPosition(target.x, target.y).setAngle(0).setVisible(true);
    target.label.setPosition(target.x, target.y - target.height - 4).setVisible(true);
    target.reaction = { elapsed: 0, duration: .45, vx: 0, vy: 0, direction: 1 };
    scuffle = null;
    running = false;
    runBlend = 0;
    lastDrawnFrame = -1;
    input.destination = null;
    RoomscapeAudio.play("spring", .46, 1.28);
    updateAction();
  }

  function updateSupplyGear(dt) {
    if (shieldTime > 0) shieldTime = Math.max(0, shieldTime - dt);
    if (practiceCounter <= 0) return;
    practiceCounter -= dt;
    if (practiceCounter > 0 || carriedDummy || dummyFlight || practiceDummy.slip || practiceDummy.reaction?.squash
      || activeWorkout || activeMeal || activeItem || heldTarget() || springDash || jumpElapsed !== null || playerBusy()) return;
    const dx = player.x - practiceDummy.x, dy = player.y - practiceDummy.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1 || distance > 58 || !canOccupy(player.x - dx * .5, player.y - dy * .5)) return;
    if (shieldTime > 0) {
      RoomscapeAudio.play("squash", .68, 1.25);
      shieldTime = 0;
      showGadgetNotice("Cushion blocked Dani’s shove");
      return;
    }
    input.destination = null;
    RoomscapeAudio.play("punch", .52, .89);
    for (let step = 0; step < 5; step++) {
      const x = player.x + dx / distance * 4, y = player.y + dy / distance * 4;
      if (!hasBodyRoom(x, y, practiceDummy)) break;
      player.setPosition(x, y);
    }
  }

  function updateWorkoutPanel(station, kitchenSpot, supplySpot) {
    const complete = !activeWorkout && performance.now() < workoutFinishedUntil;
    const meal = activeMeal && (activeMeal.kind === "milk" ? "Drinking milk" : `Eating ${RoomscapeKitchen.foods[activeMeal.kind].toLowerCase()}`);
    const text = meal || activeWorkout?.item._workout.exercise.name || (kitchenSpot && kitchenLabel(kitchenSpot))
      || (performance.now() < gadgetNoticeUntil && gadgetNotice)
      || (!characterAction && heldTarget() && (throwDrag ? "Release to throw" : "Drag Throw to aim"))
      || (supplySpot && `Take ${RoomscapeSupply.gear[supplySpot.kind].name.toLowerCase()}`)
      || (complete ? workoutResult : station?._workout.exercise.name);
    workoutPanel.hidden = !text;
    workoutProgress.hidden = !activeWorkout;
    if (text && workoutLabel.textContent !== text) workoutLabel.textContent = text;
  }

  function updateAction() {
    pottyButton.hidden = fullnessLevel < FULLNESS_LIMIT;
    pottyButton.disabled = !canDropPottyTrap();
    gadgetButton.disabled = meditating() || playerExposure.knockedOut || lanIncapacitated();
    if (scuffle || playerBusy()) {
      actionButton.disabled = attackButton.disabled = jumpButton.disabled = true;
      contextAction = null;
      workoutPanel.hidden = workoutProgress.hidden = !meditating();
      if (meditating()) {
        workoutLabel.textContent = "Tapasya";
        workoutProgress.setAttribute("aria-label", "Tapasya progress");
        workoutProgress.value = characterAction.elapsed / RoomscapeExplorer.actions.tapasya.duration;
      }
      return;
    }
    workoutProgress.setAttribute("aria-label", "Exercise progress");
    jumpButton.disabled = false;
    const held = heldTarget();
    const station = activeWorkout?.item || nearestWorkout();
    const kitchenSpot = !station && !characterAction ? nearestKitchenSpot() : null;
    const supplySpot = !station && !kitchenSpot && !characterAction ? nearestSupplySpot() : null;
    const pot = !station && !kitchenSpot && !supplySpot ? nearestPot() : null;
    const peer = !station && !kitchenSpot && !supplySpot && !pot && actionRenderer && !held && !activeItem ? nearestLanGrab() : null;
    const dummy = !peer && !station && !kitchenSpot && !supplySpot && !pot && actionRenderer && !held && !activeItem && canReachDummy() ? practiceDummy : null;
    const item = !station && !kitchenSpot && !supplySpot && !pot && !dummy && !peer && !held ? nearestSearchable() : null;
    const asset = item && assetById(item.assetId);
    const mode = kitchenSpot ? kitchenMode(kitchenSpot) : supplySpot ? "supply" : activeWorkout ? "stop" : station ? "workout" : held ? "throw" : activeItem ? "done" : item ? "check" : "grab";
    const target = station || kitchenSpot || supplySpot || item || pot || peer || dummy || held;
    const label = kitchenSpot ? kitchenLabel(kitchenSpot) : {
      throw: "Throw", grab: "Grab", check: asset?.interaction?.actionLabel || "Check", done: "Done",
      workout: station?._workout.exercise.name, stop: "Stop exercise",
      supply: supplySpot && `Take ${RoomscapeSupply.gear[supplySpot.kind].name.toLowerCase()}`
    }[mode];
    const targetName = item ? item.name || asset.name : target?._carryable ? "plant" : target?.combat ? target.name : target === practiceDummy && target ? "Dani" : "";
    const available = Boolean(target && !characterAction && !activeMeal);
    if (contextAction?.mode !== mode || contextAction.target !== target || contextAction.available !== available) {
      contextAction = { mode, target, available };
      actionButton.disabled = !available;
      actionIcon.setAttribute("href", `#hud-${mode}`);
      const accessibleLabel = targetName ? `${label} ${targetName}` : label;
      actionButton.setAttribute("aria-label", accessibleLabel);
      actionButton.title = mode === "throw" ? `${accessibleLabel} · Drag to aim or tap to throw` : accessibleLabel;
      actionButton.setAttribute("aria-keyshortcuts", station || item || kitchenSpot || supplySpot ? "E" : "Q");
    }
    attackButton.disabled = Boolean(activeWorkout || activeMeal || activeItem || held);
    updateWorkoutPanel(characterAction ? null : station, kitchenSpot, supplySpot);
  }
  function updateTargetMarker() {
    const target = contextAction?.available && contextAction.target;
    if (!target || activeWorkout || heldTarget() || characterAction || (target === practiceDummy && dummyFlight)) {
      targetMarker.setVisible(false);
      return;
    }
    if (target === practiceDummy || target.combat) {
      targetMarker.setPosition(target.x, target.y - 3).setDisplaySize(27, 11).setVisible(true);
    } else if (contextAction.mode === "workout") {
      const { x, y } = target._workout.stand;
      targetMarker.setPosition(x, y - settings.player.collision.footOffset).setDisplaySize(28, 13).setVisible(true);
    } else if (contextAction.mode === "supply") {
      const { x, y } = target.stand;
      targetMarker.setPosition(x, y - settings.player.collision.footOffset).setDisplaySize(24, 11).setVisible(true);
    } else if (target._carryable) {
      const { x, y } = potGround(target);
      targetMarker.setPosition(x, y).setDisplaySize(24, 12).setVisible(true);
    } else if (target.fixture) {
      const point = contextAction.mode === "open" ? target.stands[0] : target;
      const y = point.y + (contextAction.mode === "open" ? -settings.player.collision.footOffset : 8);
      targetMarker.setPosition(point.x, y).setDisplaySize(22, 10).setVisible(true);
    } else {
      const asset = assetById(target.assetId);
      targetMarker.setPosition(target.x + target.width / 2, target.y + target.height * (asset.depthAnchor ?? 0.9))
        .setDisplaySize(Math.min(64, target.width), 14).setVisible(true);
    }
  }

  function updateThrowGuide(now) {
    const held = heldTarget();
    const aimingKnife = heldGear === "knife" && throwDrag?.button === gadgetButton;
    if (!throwGuide) return;
    if ((!held && !aimingKnife) || playerBusy() || scuffle || tapasyaPicker.open
      || (characterAction && characterAction.key !== "throw")) {
      if (throwGuide.visible) throwGuide.setVisible(false);
      return;
    }
    const foot = settings.player.collision.footOffset;
    const startX = player.x, startY = player.y - foot;
    // Keep the anchor in sync with the character even between landing checks.
    throwGuide.setPosition(startX, startY);
    if (throwGuide.visible && now - lastThrowGuideAt < 34) return;
    lastThrowGuideAt = now;
    const aim = characterAction?.aim || carryAim;
    const heldPeer = held?.combat;
    const sprite = aimingKnife ? knifePocketSprite : heldPeer
      ? { x: player.x, y: player.y - jumpHeight - characterSize.height }
      : held === practiceDummy ? held.sprite : held._sprite;
    const other = held !== practiceDummy && (dummyFlight || practiceDummy);
    const preview = [aimingKnife ? knifePickup : held, startX, startY, sprite.x, sprite.y, aim.x, aim.y, other?.x, other?.y, Boolean(dummyFlight)];
    if (throwGuide.visible && lastThrowPreview && preview.every((value, i) => value === lastThrowPreview[i])) return;
    lastThrowPreview = preview;
    const landing = aimingKnife ? traceKnife(player.x, player.y, aim, KNIFE_RANGE)
      : held === practiceDummy || heldPeer ? findThrowLanding(aim, Boolean(heldPeer)) : findPotLanding(held, aim);
    const knifeHeight = characterSize.height * .52;
    const endX = landing ? (landing.impact?.x ?? landing.x) - startX : aim.x * 42;
    const endY = landing?.impact ? landing.impact.y - foot - startY
      : landing ? landing.y - (aimingKnife ? knifeHeight : held === practiceDummy || heldPeer ? foot : 0) - startY : aim.y * 42;
    const arcX = aimingKnife ? 0 : sprite.x - startX;
    const arcY = aimingKnife ? foot - knifeHeight : sprite.y - startY;
    const dx = endX - arcX, dy = endY - arcY;
    const color = landing?.impact || landing?.target ? 0x9de7c8 : landing && !landing.stopped ? 0xffd166 : 0xf58091;
    const opacity = landing ? .96 : .62;
    const lift = aimingKnife ? 0 : 24 + 12 * Math.abs(aim.y);
    // A slight side bend keeps the arc legible when its height and depth project onto the same line.
    const sideBend = aimingKnife ? 0 : 13 * Math.abs(aim.y) * (aim.y < 0 ? -1 : 1);
    const arcPoint = (t) => {
      const bow = 4 * t * (1 - t);
      return { x: arcX + dx * t + sideBend * bow, y: arcY + dy * t - lift * bow };
    };
    const dashes = 12;
    throwGuide.clear().setVisible(true);
    for (let i = 0; i < dashes; i++) {
      const t = (i + .12) / dashes;
      const a = arcPoint(t), mid = arcPoint(t + .27 / dashes), b = arcPoint(t + .54 / dashes);
      const thickness = 2.4 + .5 * aim.y * t;
      throwGuide.lineStyle(thickness + 2, 0x232031, .78).beginPath()
        .moveTo(a.x, a.y + 1).lineTo(mid.x, mid.y + 1).lineTo(b.x, b.y + 1).strokePath();
      throwGuide.lineStyle(thickness, color, opacity).beginPath()
        .moveTo(a.x, a.y).lineTo(mid.x, mid.y).lineTo(b.x, b.y).strokePath();
    }
    for (const [width, shade, alpha] of [[4.7, 0x232031, .85], [2.35, color, opacity]]) {
      throwGuide.lineStyle(width, shade, alpha);
      if (landing) throwGuide.strokeEllipse(endX, endY, aimingKnife ? 12 : 17, aimingKnife ? 12 : 9);
      else throwGuide.beginPath().moveTo(endX - 4, endY - 4).lineTo(endX + 4, endY + 4)
        .moveTo(endX - 4, endY + 4).lineTo(endX + 4, endY - 4).strokePath();
    }
  }
  function toggleAction() {
    if (heldTarget() || characterAction || activeMeal || springDash || scuffle || playerBusy()) return;
    if (activeWorkout) return endWorkout();
    const station = nearestWorkout();
    if (station) return startWorkout(station);
    const kitchenSpot = nearestKitchenSpot();
    if (kitchenSpot) return useKitchenSpot(kitchenSpot);
    const supplySpot = nearestSupplySpot();
    if (supplySpot) return takeSupplyGear(supplySpot);
    if (activeItem) {
      const asset = assetById(activeItem.assetId), image = activeItem._sprite;
      RoomscapeAudio.play("cloth", .44, 1.16);
      image.setTexture(`asset:${asset.id}`); activeItem = null; updateAction(); return;
    }
    const item = nearestSearchable(); if (!item) return;
    const asset = assetById(item.assetId), checked = assetById(asset.interaction.checkedAssetId);
    if (!checked) return;
    RoomscapeAudio.play("cloth", .55);
    activeItem = item; item._sprite.setTexture(`asset:${checked.id}`);
    input.destination = null; input.x = input.y = 0; updateAction();
  }
  function requestContextAction() {
    if (actionButton.disabled || characterAction || springDash) return;
    const { mode, target } = contextAction;
    if (target?.fixture && nearestKitchenSpot() === target) useKitchenSpot(target);
    else if (mode === "supply" && nearestSupplySpot() === target) takeSupplyGear(target);
    else if (mode === "throw" || mode === "grab") requestGrab(target);
    else if (mode === "stop" && activeWorkout) endWorkout();
    else if (mode === "workout" && nearestWorkout() === target) startWorkout(target);
    else if ((mode === "check" || mode === "done") && nearestSearchable() === target) toggleAction();
  }

  function startWorkout(item) {
    const { stand, pose, rotation, inUseTexture } = item._workout;
    activeWorkout = { item, elapsed: 0 };
    RoomscapeAudio.play(item._workout.key === "run" ? "click" : "cloth", .5);
    if (item._workout.exercise.hideEquipment) item._sprite.setVisible(false);
    if (inUseTexture) item._sprite.setTexture(inUseTexture).setDisplaySize(item.width, item.height);
    input.destination = null;
    running = false;
    runBlend = 0;
    player.setPosition(stand.x, stand.y);
    playerSprite.setPosition(pose.x - stand.x, pose.y - stand.y).setRotation(rotation);
    if (item._workout.key === "boxing") playerSprite.setFlipX(item.x + item.width / 2 < stand.x);
    else playerSprite.setFlipX(false);
    workoutProgress.value = 0;
    lastDrawnFrame = -1;
    updateAction();
  }

  function endWorkout(complete = false) {
    const { item } = activeWorkout;
    const { exercise } = item._workout;
    if (exercise.hideEquipment) item._sprite.setVisible(true);
    if (item._workout.inUseTexture) item._sprite.setTexture(`asset:${item.assetId}`).setDisplaySize(item.width, item.height);
    if (item._workout.key === "boxing") item._sprite.setRotation((Number(item.rotation) || 0) * Math.PI / 180);
    activeWorkout = null;
    if (complete) {
      const gainedStrength = exercise.strength && strengthLevel < STRENGTH_LIMIT;
      const refreshedStrength = exercise.strength && !gainedStrength && strengthSpent > 0;
      const usedFullness = fullnessLevel > 0;
      if (gainedStrength) strengthLevel++;
      if (refreshedStrength) strengthSpent = 0;
      if (usedFullness) fullnessLevel--;
      if (gainedStrength || usedFullness) preparePlayerBody(fullnessLevel);
      workoutResult = gainedStrength ? `+1 Strength · ${strengthLevel}/${STRENGTH_LIMIT}`
        : refreshedStrength ? "Strength refreshed" : exercise.strength ? "Strength maxed" : "Set complete";
    }
    RoomscapeAudio.play(complete ? "reward" : "click", .59);
    workoutFinishedUntil = complete ? performance.now() + 900 : 0;
    playerSprite.setPosition(0, 0).setRotation(0);
    lastDrawnFrame = -1;
    updateAction();
  }

  function updateWorkout(dt) {
    const workout = activeWorkout;
    const { key, exercise } = workout.item._workout;
    const [sound, contact, gain, contacts = 1] = exerciseSounds[key];
    const cyclesPerSecond = contacts * exercise.reps / exercise.duration;
    const phase = workout.elapsed * cyclesPerSecond - contact;
    workout.elapsed += dt;
    if (Math.floor(phase) !== Math.floor(workout.elapsed * cyclesPerSecond - contact)) {
      RoomscapeAudio.play(sound, gain, .94 + Math.random() * .12);
    }
    if (workout.elapsed >= exercise.duration) endWorkout(true);
  }

  function playCharacterAction(key, target = null, aim = null) {
    characterAction = { key, target, aim, elapsed: 0, contacted: false };
    lastDrawnFrame = -1;
    updateAction();
  }

  function hasBodyRoom(x, y, other, crossing) {
    return canOccupy(x, y, crossing) && (!other || Math.hypot(x - other.x, y - other.y) >= 2 * settings.player.collision.radius);
  }

  function addPracticeDummy(scene, idle, liftedFrame, width, height) {
    const spawn = settings.player.spawn;
    // In LAN, leave the guest spawn points clear of Dani's collider.
    const spacing = lanSession ? 76 : 48;
    for (const [dx, dy] of [[spacing, 0], [-spacing, 0], [0, -spacing], [0, spacing]]) {
      const x = spawn.x + dx, y = spawn.y + dy;
      if (!hasBodyRoom(x, y, player)) continue;
      const sprite = scene.add.image(x, y, idle.key, idle.frame)
        .setOrigin(0.5, 1).setDisplaySize(width, height).setTint(0x9ed4ff)
        .setFlipX(dx > 0).setDepth(9999);
      const label = scene.add.text(x, y - height - 4, "Dani", {
        fontFamily: "system-ui", fontSize: "10px", fontStyle: "bold",
        color: "#ffffff", stroke: "#25334a", strokeThickness: 3
      }).setOrigin(0.5, 1).setDepth(10001);
      const stars = scene.add.text(x, y, "✦  ✧", {
        fontFamily: "system-ui", fontSize: "12px", fontStyle: "bold",
        color: "#ffd166", stroke: "#624531", strokeThickness: 2
      }).setOrigin(.5, 1).setDepth(10003).setVisible(false);
      practiceDummy = { x, y, sprite, label, stars, width, height, idleFrame: idle.frame, liftedFrame, health: PRACTICE_HEALTH, reaction: null, slip: null, stink: 0 };
      break;
    }
  }

  function clearGroundReach(dx, dy, length) {
    const groundY = player.y - settings.player.collision.footOffset;
    let clear = 0;
    while (clear < length) {
      const next = Math.min(length, clear + 8);
      if (!clearGround(player.x + dx * next, groundY + dy * next, 5, "furniture")) break;
      clear = next;
    }
    return clear;
  }

  function resolvePracticeHit(move) {
    const target = practiceDummy;
    if (!target || !target.health || carriedDummy || dummyFlight || target.slip || target.reaction?.squash) return false;
    const dx = target.x - player.x, dy = target.y - player.y;
    const distance = Math.hypot(dx, dy);
    const facing = playerSprite.flipX ? -1 : 1;
    const ahead = dx * facing;
    if (distance === 0 || distance > move.reach || ahead < distance * 0.45) return false;
    if (move.halfWidth && (Math.abs(dy) > move.halfWidth || clearGroundReach(dx / distance, dy / distance, distance) < distance)) return false;
    const knockback = move.speed * (1 + strengthLevel * .06);
    target.reaction = {
      elapsed: 0, duration: 0.31,
      vx: dx / distance * knockback, vy: dy / distance * knockback, direction: Math.sign(dx)
    };
    if (move.damage) {
      damagePracticeDummy(target, Math.round(move.damage * (1 + strengthLevel * .12)));
      spendStrength(STRENGTH_HIT_COST);
    }
    if ((shieldTime > 0 || heldGear === "cushion") && practiceCounter <= 0) practiceCounter = .25;
    return true;
  }

  function emitPuff() {
    const direction = playerSprite.flipX ? 1 : -1;
    RoomscapeAudio.play("puff", .85);
    lanSession?.queue("puff");
    const cloud = fartClouds.find(entry => entry.age >= FART_CLOUD_DURATION);
    if (!cloud) return;
    const travel = clearGroundReach(direction, 0, (settings.player.puff?.distance ?? 92) * .66);
    Object.assign(cloud, {
      age: 0, x: player.x, y: player.y, startX: player.x, drift: travel * direction
    });
  }

  function cloudGrowth(age) {
    return Math.min(1, .28 + age * 1.6);
  }

  function inFartCloud(actor, cloud) {
    if (cloud.age >= FART_CLOUD_DURATION) return false;
    const dx = actor.x - cloud.x, dy = actor.y - cloud.y;
    const growth = cloudGrowth(cloud.age);
    if ((dx / FART_CLOUD_RADIUS_X) ** 2 + (dy / FART_CLOUD_RADIUS_Y) ** 2 > growth ** 2) return false;
    // The sprite can overlap the edge of a wall. Damage stays on the same side as the cloud.
    const steps = Math.ceil(Math.hypot(dx, dy) / 8);
    const foot = settings.player.collision.footOffset;
    for (let i = 1; i <= steps; i++) {
      if (!clearGround(cloud.x + dx * i / steps, cloud.y - foot + dy * i / steps, 1, "furniture")) return false;
    }
    return true;
  }

  function setPlayerHealth(health) {
    playerHealth = health;
    playerHealthLabel.textContent = `${health} HP`;
    playerHealthLabel.hidden = false;
  }

  function receiveLanCombat(state) {
    const previous = lanCombat;
    lanCombat = state;
    if (!previous || previous.health !== state.health) setPlayerHealth(state.health);
    if (state.hand && state.hand !== previous?.hand) {
      Object.assign(carryAim, { x: playerSprite.flipX ? -1 : 1, y: 0 });
      RoomscapeAudio.play("effort", .6, 1.18);
    }
    const reaction = state.reaction;
    const fresh = reaction && reaction.id !== lastLanReaction;
    if (fresh) {
      lastLanReaction = reaction.id;
      if (reaction.kind === "block") {
        shieldTime = 0;
        RoomscapeAudio.play("squash", .68, 1.25);
        showGadgetNotice("Cushion blocked the hit");
      } else if (reaction.kind === "slip") {
        playerSlip = beginSlip(playerSprite, throwAim.x, throwAim.y);
        playerStink = STINK_DURATION;
      } else if (reaction.kind === "throw" && reaction.landing && canOccupy(reaction.landing.x, reaction.landing.y)) {
        lanToss = { fromX: player.x, fromY: player.y, ...reaction.landing, age: 0 };
        RoomscapeAudio.play("swish", .72);
      } else if (reaction.kind !== "gag") {
        const duration = reaction.kind === "scuffle" ? .96 : reaction.kind === "squash" ? .6 : .29;
        lanStagger = { ...reaction, age: 0, duration };
        RoomscapeAudio.play(reaction.kind === "scuffle" ? "scuffle-yelp" : "punch", .58);
      } else {
        RoomscapeAudio.play("effort", .34, 1.17);
      }
    }
    if (lanIncapacitated() || playerSlip) {
      if (!previous || fresh || state.heldBy !== previous.heldBy) {
        if (activeWorkout) endWorkout();
        if (tapasyaPicker.open) tapasyaPicker.close();
        activeMeal = null;
        characterAction = null;
        fullKickQueued = false;
        kickTapTimes = [];
        attackButton.classList.remove("kick-control-full");
        springDash = null;
        // Resolve an in-progress vault before interrupting the character in midair.
        if (jumpCrossing && !canOccupy(player.x, player.y)) player.setPosition(jumpCrossing.startX, jumpCrossing.startY);
        jumpCrossing = null;
        jumpElapsed = null;
        jumpHeight = 0;
        playerShadow.setVisible(false);
        playerSprite.setPosition(0, 0);
        running = false;
        runBlend = 0;
        clearMovementInput();
      }
    }
    if (previous?.heldBy && !state.heldBy && !lanToss && !canOccupy(player.x, player.y)) {
      player.setPosition(settings.player.spawn.x, settings.player.spawn.y);
    }
    if (fresh || state.hand !== previous?.hand || state.heldBy !== previous?.heldBy || state.health !== previous?.health) updateAction();
  }

  function updateLanCombat(dt) {
    if (!lanCombat) return false;
    if (lanCombat.heldBy) {
      const holder = lanSession.playerPose(lanCombat.heldBy);
      if (holder) player.setPosition(holder.x, holder.y);
      playerSprite.y = -characterSize.height * .92;
      playerSprite.setAngle(86);
      return true;
    }
    if (lanToss) {
      const toss = lanToss;
      toss.age = Math.min(.43, toss.age + dt);
      const t = toss.age / .43;
      player.setPosition(toss.fromX + (toss.x - toss.fromX) * t, toss.fromY + (toss.y - toss.fromY) * t);
      playerSprite.y = -(1 - t) * characterSize.height * .92 - 90 * t * (1 - t);
      playerSprite.setAngle(Math.sin(Math.PI * t) * 65);
      if (t === 1) {
        lanToss = null;
        RoomscapeAudio.play("land", .78);
        updateAction();
      }
      return true;
    }
    if (lanStagger) {
      const hit = lanStagger;
      hit.age = Math.min(hit.duration, hit.age + dt);
      const remaining = 1 - hit.age / hit.duration;
      if (hit.speed) {
        const step = hit.speed * remaining * dt;
        const x = player.x + hit.dx * step, y = player.y + hit.dy * step;
        if (hasBodyRoom(x, player.y, practiceDummy)) player.x = x;
        if (hasBodyRoom(player.x, y, practiceDummy)) player.y = y;
      }
      const swing = Math.sin(Math.PI * remaining);
      playerSprite.setAngle((hit.dx || 0) * swing * 15);
      playerSprite.y = -3 * swing;
      if (!remaining) {
        lanStagger = null;
        updateAction();
      }
      return true;
    }
    if (playerSprite.y && jumpElapsed === null && !activeWorkout && !playerSlip) playerSprite.setPosition(0, 0).setAngle(0);
    return lanCombat.health === 0;
  }

  function updateCloudExposure(status, actor, dt, grounded = true) {
    const isPlayer = actor === player;
    const inside = grounded && fartClouds.some(cloud => inFartCloud(actor, cloud));
    if (!inside) {
      status.elapsed = 0;
      if (status.knockedOut) {
        status.recovery += dt;
        if (status.recovery >= .7) {
          status.knockedOut = false;
          if (isPlayer) {
            setPlayerHealth(PRACTICE_HEALTH);
            updateAction();
          } else resetPracticeHealth(actor);
        }
      }
      return;
    }
    status.recovery = 0;
    if (status.knockedOut) return;
    const previous = status.elapsed;
    status.elapsed += dt;
    if (Math.floor(status.elapsed + 1e-7) === Math.floor(previous + 1e-7)) return;
    if (isPlayer) setPlayerHealth(Math.max(0, playerHealth - FART_CLOUD_DAMAGE));
    else damagePracticeDummy(actor, FART_CLOUD_DAMAGE);
    RoomscapeAudio.play("effort", isPlayer ? .34 : .23, 1.17);
    if ((isPlayer ? playerHealth : actor.health) > 0) return;
    status.knockedOut = true;
    if (isPlayer) {
      clearMovementInput();
      running = false;
      runBlend = 0;
      if (activeWorkout) endWorkout();
      updateAction();
    }
  }

  function updateFartClouds(dt) {
    if (!fartClouds.length) return;
    for (const cloud of fartClouds) {
      if (cloud.age >= FART_CLOUD_DURATION) continue;
      cloud.age = Math.min(FART_CLOUD_DURATION, cloud.age + dt);
      if (cloud.age >= FART_CLOUD_DURATION) {
        cloud.sprite.setVisible(false);
        continue;
      }
      const drift = Math.min(1, cloud.age / .62);
      cloud.x = cloud.startX + cloud.drift * (1 - (1 - drift) ** 2);
      const growth = cloudGrowth(cloud.age);
      const breath = 1 + Math.sin(cloud.age * 2.3) * .026;
      const opacity = .69 * Math.min(1, cloud.age / .23, (FART_CLOUD_DURATION - cloud.age) / .6);
      cloud.sprite.setPosition(cloud.x, cloud.y - characterSize.height * .35)
        .setDisplaySize(FART_CLOUD_RADIUS_X * 2.18 * growth * breath, FART_CLOUD_RADIUS_Y * 2.18 * growth)
        .setAlpha(opacity).setVisible(true);
    }
    if (!lanSession) updateCloudExposure(playerExposure, player, dt);
    if (practiceDummy) updateCloudExposure(dummyExposure, practiceDummy, dt, !carriedDummy && !dummyFlight);
  }

  function cloudReactionFrame(art, status) {
    if (!art.gagFrames) return null;
    if (status.knockedOut) return `walk:${art.slipFrames[Math.floor(art.slipFrames.length * .55)]}`;
    if (status.elapsed > 0) return `walk:${art.gagFrames[Math.floor(status.elapsed * 9) % art.gagFrames.length]}`;
    return null;
  }

  function emitSmoke(dx, dy, travel, height, tint = 0xffffff) {
    const burst = { hit: false };
    let emitted = false;
    for (let index = 0; index < 3; index++) {
      const puff = smokePuffs.find(part => !part.burst);
      if (!puff) break;
      emitted = true;
      puff.sprite.setTint(tint);
      Object.assign(puff, {
        burst, dx, dy, age: -index * .065, startGroundY: player.y + dy * 7,
        startX: player.x + dx * 7, rise: height,
        travel: travel * (1 - index * .23), scale: 1 - index * .14
      });
    }
    return emitted;
  }

  function updateSmoke(dt) {
    for (const puff of smokePuffs) {
      if (!puff.burst) continue;
      puff.age += dt;
      if (puff.age < 0) continue;
      const t = Math.min(1, puff.age / .95);
      const distance = puff.travel * (1 - (1 - t) ** 1.6);
      const x = puff.startX + puff.dx * distance, groundY = puff.startGroundY + puff.dy * distance;
      if (t === 1 || !canOccupy(x, groundY)) {
        puff.sprite.setVisible(false);
        puff.burst = null;
        continue;
      }
      const y = groundY - puff.rise - (5 * t + 2 * Math.sin(t * Math.PI)) * puff.scale;
      const width = (9 + 31 * t) * puff.scale, height = width * .73;
      const alpha = .81 * Math.min(1, (1 - t) / .26);
      puff.sprite.setPosition(x, y).setDisplaySize(width, height).setAlpha(alpha).setVisible(true);

      const target = practiceDummy;
      if (!target || carriedDummy || dummyFlight || scuffle || target.slip || target.reaction?.squash || puff.burst.hit) continue;
      const dx = target.x - x, dy = target.y - target.height * .34 - y;
      const bodyRadius = settings.player.collision.radius;
      if ((dx / (width * .46 + bodyRadius)) ** 2 + (dy / (height * .46 + bodyRadius)) ** 2 > 1) continue;
      puff.burst.hit = true;
      RoomscapeAudio.play("squash", .32, 1.26);
      target.reaction = { elapsed: 0, duration: .31, vx: puff.dx * 120, vy: puff.dy * 120, direction: Math.sign(puff.dx) };
    }
  }

  function damagePracticeDummy(target, damage) {
    target.health = Math.max(0, target.health - damage);
    target.label.setText(`Dani · ${target.health} HP`);
  }

  function traceKnife(startX, startY, aim, range) {
    const { radius, footOffset } = settings.player.collision;
    const target = practiceDummy;
    const canHit = target?.health > 0 && !carriedDummy && !dummyFlight && !scuffle && !target.slip && !target.reaction?.squash;
    let x = startX, y = startY, distance = 0;
    while (distance < range) {
      const next = Math.min(range, distance + 5);
      const nextX = startX + aim.x * next, nextY = startY + aim.y * next;
      if (!clearGround(nextX, nextY - footOffset, 3, "furniture")) return { x, y, stopped: true };
      x = nextX;
      y = nextY;
      distance = next;
      if (canHit && (x - target.x) ** 2 + (y - target.y) ** 2 <= (radius + 3) ** 2) {
        return { x, y, stopped: true, target };
      }
    }
    return { x, y, stopped: false };
  }

  function launchKnife(aim) {
    knifeFlight = { x: player.x, y: player.y, aim, remaining: KNIFE_RANGE };
    heldGear = null;
    lanSession?.queue("knife", { dx: aim.x, dy: aim.y });
    gadgetButton.hidden = true;
    knifePickup.sprite.setPosition(player.x, player.y - characterSize.height * .52)
      .setRotation(Math.atan2(aim.y, aim.x)).setDepth(depthAtGroundY(player.y) + .2).setVisible(true);
    RoomscapeAudio.play("swish", .7, 1.38);
    updateAction();
  }

  function updateKnife(dt) {
    if (!knifeFlight) {
      if (knifeReturn <= 0) return;
      knifeReturn = Math.max(0, knifeReturn - dt);
      if (knifeReturn === 0) {
        const { sprite, x, y, depth } = knifePickup;
        knifePickup.taken = false;
        sprite.setPosition(x, y).setRotation(0).setDepth(depth).setVisible(true);
      }
      return;
    }
    const flight = knifeFlight;
    const step = Math.min(KNIFE_SPEED * dt, flight.remaining);
    const { x, y, stopped, target } = traceKnife(flight.x, flight.y, flight.aim, step);
    Object.assign(flight, { x, y, remaining: flight.remaining - step });
    knifePickup.sprite.setPosition(x, y - characterSize.height * .52).setDepth(depthAtGroundY(y) + .2);
    if (target) {
      const { x: dx, y: dy } = flight.aim;
      damagePracticeDummy(target, KNIFE_DAMAGE);
      target.reaction = { elapsed: 0, duration: .25, vx: dx * 125, vy: dy * 125, direction: Math.sign(dx) };
      RoomscapeAudio.play("punch", .53, 1.29);
    }
    if (stopped || flight.remaining === 0) {
      if (!target) RoomscapeAudio.play("land", .36, 1.37);
      knifePickup.sprite.setVisible(false);
      knifeFlight = null;
      knifeReturn = KNIFE_RETURN_DELAY;
    }
  }

  function resetPracticeHealth(target) {
    if (!target || target.health > 0 || dummyExposure.knockedOut) return;
    target.health = PRACTICE_HEALTH;
    target.label.setText("Dani");
  }

  function squashPracticeDummy(target) {
    RoomscapeAudio.play("squash", .91);
    damagePracticeDummy(target, POT_HIT_DAMAGE);
    target.reaction = { squash: true, elapsed: 0, duration: .7 };
    target.stars.setVisible(true);
  }

  function updateSquash(target, progress) {
    // Snap flat, hold for a beat, then overshoot slightly on the way back up.
    const spring = Math.max(0, (progress - .3) / .7);
    const heightScale = progress < .12 ? 1 - .78 * (progress / .12)
      : 1 - .78 * Math.cos(spring * Math.PI * 1.5) * (1 - spring) ** 1.25;
    const height = target.height * heightScale;
    target.sprite.setPosition(target.x, target.y).setAngle(0)
      .setDisplaySize(target.width * (1 + .56 * Math.max(0, 1 - heightScale)), height)
      .setTint(progress < .3 ? 0xffbe95 : 0x9ed4ff);
    target.stars.setPosition(target.x + 4 * Math.sin(progress * Math.PI * 6), target.y - height - 2);
    target.label.setPosition(target.x, target.y - height - 15);
    if (progress === 1) {
      target.stars.setVisible(false);
      target.label.setPosition(target.x, target.y - target.height - 4);
      target.reaction = null;
      resetPracticeHealth(target);
    }
  }

  function updatePracticeDummy(dt) {
    if (carriedDummy) return;
    if (dummyFlight) {
      updateDummyFlight(dt);
      return;
    }
    const target = practiceDummy;
    if (target?.slip) {
      const finished = advanceSlip(target, target.slip, player, dt);
      target.sprite.setPosition(target.x, target.y)
        .setFrame(finished ? target.idleFrame : slipFrame(characterArt, target.slip));
      target.label.setPosition(target.x, target.y - target.height - 4);
      if (finished) target.slip = null;
      return;
    }
    const hit = target?.reaction;
    if (!hit) {
      resetPracticeHealth(target);
      return;
    }
    hit.elapsed = Math.min(hit.duration, hit.elapsed + dt);
    const progress = hit.elapsed / hit.duration;
    if (hit.squash) {
      updateSquash(target, progress);
      return;
    }
    const swing = Math.sin(progress * Math.PI);
    const travel = (1 - progress) * dt;
    const nextX = target.x + hit.vx * travel;
    const nextY = target.y + hit.vy * travel;
    if (nextX !== target.x && hasBodyRoom(nextX, target.y, player)) target.x = nextX;
    if (nextY !== target.y && hasBodyRoom(target.x, nextY, player)) target.y = nextY;
    const hop = 3 * swing;
    const tilt = 14 * swing * hit.direction;
    target.sprite.setPosition(target.x, target.y - hop).setAngle(tilt)
      .setTint(progress < 0.3 ? 0xffa699 : 0x9ed4ff);
    target.label.setPosition(target.x, target.y - target.height - 4);
    if (progress === 1) {
      target.sprite.setAngle(0);
      target.reaction = null;
      resetPracticeHealth(target);
    }
  }

  function canReachDummy() {
    const target = practiceDummy;
    if (!target || !target.health || dummyFlight || target.slip || target.reaction?.squash) return false;
    const direction = playerSprite.flipX ? -1 : 1;
    const dx = target.x - player.x, dy = target.y - player.y;
    if (dx * direction < 12 || Math.hypot(dx, dy) > 37 || Math.abs(dy) > 20) return false;
    for (const step of [0.25, 0.5, 0.75]) {
      if (!canOccupy(player.x + dx * step, player.y + dy * step)) return false;
    }

    return true;
  }

  function liftPracticeDummy() {
    if (!canReachDummy()) return;
    RoomscapeAudio.play("effort", .65, 1.18);
    const target = practiceDummy;
    const sprite = target.sprite;
    carriedDummy = { elapsed: 0, fromX: sprite.x, fromY: sprite.y - target.height * 0.44, fromAngle: sprite.angle };
    carryAim.x = playerSprite.flipX ? -1 : 1;
    carryAim.y = 0;
    target.reaction = null;
    sprite.setFrame(target.liftedFrame).setOrigin(0.5, 0.56).setPosition(carriedDummy.fromX, carriedDummy.fromY)
      .setTint(0x9ed4ff).setDepth(10002);
    target.label.setVisible(false);
    updateAction();
  }

  function updateCarriedDummy(dt) {
    const carry = carriedDummy;
    if (!carry) return;
    const target = practiceDummy;
    carry.elapsed = Math.min(0.27, carry.elapsed + dt);
    const progress = carry.elapsed / 0.27;
    const ease = progress * progress * (3 - 2 * progress);
    const direction = playerSprite.flipX ? -1 : 1;
    const x = player.x + direction * target.width * 0.08;
    const y = player.y - jumpHeight - target.height * 0.94;
    target.sprite.setPosition(carry.fromX + (x - carry.fromX) * ease, carry.fromY + (y - carry.fromY) * ease)
      .setAngle(carry.fromAngle + (88 * direction - carry.fromAngle) * ease);
  }

  function findThrowLanding(aim = carryAim, peer = false) {
    const radius = settings.player.collision.radius;
    const step = Math.max(1, Math.min(4, radius / 2));
    const minDistance = 2 * radius + 2;
    const { x: aimX, y: aimY } = aim;
    const landingAt = (dx, dy, distance) => {
      const x = player.x + dx * distance;
      const y = player.y + dy * distance;
      if (hasBodyRoom(x, y, player)) return { x, y };
    };

    // The airborne dummy can pass through walls. Only the landing needs clearance.
    const range = Math.max(92, minDistance);
    for (let distance = range; distance <= range + (peer ? 0 : 32); distance += step) {
      const landing = landingAt(aimX, aimY, distance);
      if (landing) return landing;
    }
    for (let distance = range - step; distance >= minDistance; distance -= step) {
      const landing = landingAt(aimX, aimY, distance);
      if (landing) return landing;
    }
  }

  function launchPracticeDummy(aim = carryAim) {
    const target = practiceDummy;
    const landing = findThrowLanding(aim);
    if (!landing) { showGadgetNotice("No clear landing"); return; }
    RoomscapeAudio.play("swish", .78, .81);
    const { x, y } = landing;
    if (Math.abs(x - player.x) > 0.01) playerSprite.setFlipX(x < player.x);
    const direction = playerSprite.flipX ? -1 : 1;
    dummyFlight = {
      x, y, elapsed: 0, fromX: target.sprite.x, fromY: target.sprite.y,
      fromAngle: target.sprite.angle, endAngle: direction * 360
    };
    carriedDummy = null;
    updateAction();
  }

  function updateDummyFlight(dt) {
    const flight = dummyFlight;
    const target = practiceDummy;
    flight.elapsed += dt;
    const progress = Math.min(1, flight.elapsed / 0.46);
    if (progress < 1) {
      const height = 25 * 4 * progress * (1 - progress);
      const endY = flight.y - target.height * 0.44;
      target.sprite.setPosition(
        flight.fromX + (flight.x - flight.fromX) * progress,
        flight.fromY + (endY - flight.fromY) * progress - height
      ).setAngle(flight.fromAngle + (flight.endAngle - flight.fromAngle) * progress);
      return;
    }
    target.x = flight.x;
    target.y = flight.y;
    RoomscapeAudio.play("land", .88, .8);
    target.sprite.setFrame(target.idleFrame).setOrigin(0.5, 1).setPosition(target.x, target.y).setAngle(0).setDepth(9999);
    target.label.setPosition(target.x, target.y - target.height - 4).setVisible(true);
    dummyFlight = null;
  }

  function potGround(item) {
    const box = item._bounds;
    return box ? { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 } : transformPoint(item, [.5, .72]);
  }

  function potReach(item) {
    if (!item?._carryable || item._airborne) return Infinity;
    const { x, y } = potGround(item);
    const groundY = player.y - settings.player.collision.footOffset;
    const dx = x - player.x, dy = y - groundY;
    const distance = Math.hypot(dx, dy);
    if (distance > 42) return Infinity;
    for (const t of [.25, .5, .75, 1]) {
      if (!clearGround(player.x + dx * t, groundY + dy * t, 2, undefined, item)) return Infinity;
    }
    return distance;
  }

  function nearestPot() {
    if (!actionRenderer || activeWorkout || activeMeal || activeItem || heldTarget()) return null;
    let nearest = null, best = Infinity;
    for (const item of carryablePots) {
      const distance = potReach(item);
      if (distance < best) {
        nearest = item;
        best = distance;
      }
    }
    return nearest;
  }

  function liftPot(item) {
    if (!Number.isFinite(potReach(item))) return;
    RoomscapeAudio.play("pot", .47, 1.19);
    const sprite = item._sprite;
    carriedPot = { item, fromX: sprite.x, fromY: sprite.y, elapsed: 0 };
    carryAim.x = playerSprite.flipX ? -1 : 1;
    carryAim.y = 0;
    sprite.setDepth(10002);
    updateAction();
  }

  function updateCarriedPot(dt) {
    if (!carriedPot) return;
    const { item, fromX, fromY } = carriedPot;
    carriedPot.elapsed += dt;
    const progress = Math.min(1, carriedPot.elapsed / .22);
    const ease = progress * progress * (3 - 2 * progress);
    const x = player.x + (playerSprite.flipX ? -4 : 4);
    const y = player.y - jumpHeight - characterSize.height * .9 - item.height * .38;
    item._sprite.setPosition(fromX + (x - fromX) * ease, fromY + (y - fromY) * ease);
  }

  function findPotLanding(item, aim = carryAim) {
    const body = settings.player.collision;
    const box = item._bounds;
    const radius = box ? Math.hypot(box.right - box.left, box.bottom - box.top) / 2 : 10;
    const groundY = player.y - body.footOffset;
    const other = dummyFlight || practiceDummy;
    let landing = null;
    for (let distance = 4; distance <= 104; distance += 4) {
      const x = player.x + aim.x * distance;
      const y = groundY + aim.y * distance;
      if (!clearGround(x, y, 4)) break;
      if (other && Math.hypot(x - other.x, y - (other.y - body.footOffset)) < radius + body.radius) {
        if (dummyFlight) break;
        const targetGroundY = other.y - body.footOffset;
        if (![.25, .5, .75, 1].every(t => clearGround(x + (other.x - x) * t, y + (targetGroundY - y) * t, 4))) break;
        const impact = { x: other.x, y: other.y };
        const sideDistance = radius + body.radius + 8;
        for (const side of [1, -1]) {
          const dx = -aim.y * sideDistance * side, dy = aim.x * sideDistance * side;
          const bounceX = other.x + dx, bounceY = targetGroundY + dy;
          if (Math.hypot(bounceX - player.x, bounceY - groundY) <= radius + body.radius + 2) continue;
          if (!clearGround(bounceX, bounceY, radius)) continue;
          if (![.33, .66].every(t => clearGround(other.x + dx * t, targetGroundY + dy * t, 4))) continue;
          return { x: bounceX, y: bounceY, impact };
        }
        return landing && { ...landing, impact };
      }
      if (distance <= radius + body.radius + 2 || !clearGround(x, y, radius)) continue;
      landing = { x, y };
    }
    return landing;
  }

  function launchPot(aim = carryAim) {
    const item = carriedPot?.item;
    if (!item) return;
    const landing = findPotLanding(item, aim);
    if (!landing) { showGadgetNotice("No clear landing"); return; }
    RoomscapeAudio.play("swish", .7, 1.1);
    const ground = potGround(item);
    const dx = landing.x - ground.x, dy = landing.y - ground.y;
    // Reserve the landing footprint so movement cannot enter it before the pot lands.
    item.x += dx;
    item.y += dy;
    if (item._bounds) {
      for (const point of item._points) {
        point.x += dx;
        point.y += dy;
      }
      item._bounds.left += dx;
      item._bounds.right += dx;
      item._bounds.top += dy;
      item._bounds.bottom += dy;
    }
    const sprite = item._sprite;
    const landingX = item.x + item.width / 2, landingY = item.y + item.height / 2;
    const impact = landing.impact;
    lanSession?.queue("pot", { x: impact?.x ?? landing.x, y: (impact?.y ?? landing.y) + (impact ? 0 : settings.player.collision.footOffset) });
    item._airborne = true;
    potFlights.push({
      item, fromX: sprite.x, fromY: sprite.y, landingX, landingY, impact,
      x: impact?.x ?? landingX,
      y: impact ? impact.y - practiceDummy.height * .83 - item.height * .32 : landingY,
      duration: impact ? .33 : .4, lift: impact ? 17 : 25, rotation: sprite.rotation, elapsed: 0
    });
    carriedPot = null;
    updateAction();
  }

  function updatePotFlights(dt) {
    for (let i = potFlights.length - 1; i >= 0; i--) {
      const flight = potFlights[i];
      const { item, fromX, fromY, x, y, rotation } = flight;
      flight.elapsed += dt;
      const progress = Math.min(1, flight.elapsed / flight.duration);
      const arc = flight.lift * 4 * progress * (1 - progress);
      item._sprite.setPosition(fromX + (x - fromX) * progress, fromY + (y - fromY) * progress - arc)
        .setRotation(rotation + Math.sin(progress * Math.PI) * .42);
      if (progress < 1) continue;
      if (flight.impact) {
        const target = practiceDummy;
        if (target && !carriedDummy && !dummyFlight && !scuffle && !target.slip
          && Math.hypot(target.x - flight.impact.x, target.y - flight.impact.y) < 18) {
          squashPracticeDummy(target);
        }
        Object.assign(flight, {
          impact: null, fromX: x, fromY: y, x: flight.landingX, y: flight.landingY,
          elapsed: 0, duration: .23, lift: 8
        });
        continue;
      }
      item._sprite.setDepth(item._restDepth);
      RoomscapeAudio.play("pot", .78);
      item._airborne = false;
      potFlights.splice(i, 1);
    }
  }

  function nearestLanGrab() {
    const forward = playerSprite.flipX ? -1 : 1;
    return lanSession?.nearest(player, 46, target => jumpHeight < 12 && target.jump < 12
      && (target.x - player.x) * forward > 0
      && canOccupy((player.x + target.x) / 2, (player.y + target.y) / 2));
  }

  function requestGrab(target) {
    if (!actionRenderer || activeWorkout || activeMeal || activeItem || characterAction || scuffle || playerBusy() || throwDrag) return;
    const held = heldTarget();
    let aim = null;
    if (held) {
      aim = { ...carryAim };
      if (!(held === practiceDummy || held.combat ? findThrowLanding(aim, Boolean(held.combat)) : findPotLanding(held, aim))) {
        showGadgetNotice("No clear landing");
        updateAction();
        return;
      }
      if (Math.abs(aim.x) > .12) playerSprite.setFlipX(aim.x < 0);
    } else {
      target ||= nearestPot() || nearestLanGrab() || (canReachDummy() ? practiceDummy : null);
      if (!target || (target === practiceDummy ? !canReachDummy()
        : target.combat ? nearestLanGrab()?.id !== target.id : !Number.isFinite(potReach(target)))) return;
      if (target._carryable && Math.abs(potGround(target).x - player.x) > 4) {
        playerSprite.setFlipX(potGround(target).x < player.x);
      }
    }
    kickTapTimes = [];
    playCharacterAction(held ? "throw" : "grab", held || target, aim);
  }

  function requestJump() {
    if (!player || activeWorkout || activeMeal || activeItem || springDash || jumpElapsed !== null || scuffle || playerBusy()) return;
    jumpElapsed = 0;
    RoomscapeAudio.play("spring", .48, 1.48);
    lastDrawnFrame = -1;
  }

  function requestKick() {
    if (!actionRenderer || activeWorkout || activeMeal || activeItem || fullKickQueued || heldTarget() || scuffle || playerBusy()) return;
    const action = characterAction?.key;
    if (action && action !== "kick") return;

    const now = performance.now();
    kickTapTimes = kickTapTimes.filter((time) => now - time <= FULL_KICK_WINDOW_MS);
    kickTapTimes.push(now);
    if (kickTapTimes.length >= FULL_KICK_TAPS) {
      kickTapTimes = [];
      attackButton.classList.add("kick-control-full");
      if (action) fullKickQueued = true;
      else playCharacterAction("full-kick");
    } else if (!action) {
      playCharacterAction("kick");
    }
  }
  function requestGesture(animation) {
    if (!actionRenderer || activeWorkout || activeMeal || activeItem || heldTarget() || characterAction || scuffle || playerBusy()) return;
    kickTapTimes = [];
    if (animation === "slap" && heldGear === "long-slap") {
      heldGear = null;
      gadgetButton.hidden = true;
      gadgetNoticeUntil = 0;
      animation = "long-slap";
    }
    playCharacterAction(animation);
  }

  function canDropPottyTrap() {
    return Boolean(pottyScene && fullnessLevel === FULLNESS_LIMIT && !scuffle && !activeWorkout && !activeMeal
      && !activeItem && !heldTarget() && !characterAction && jumpElapsed === null && !springDash && !playerBusy());
  }

  function requestPotty() {
    if (!canDropPottyTrap()) return;
    if (pottyTraps.some(trap => Math.hypot(player.x - trap.x, player.y - trap.y) < 34)) {
      showGadgetNotice("Pick a clear spot");
      updateAction();
      return;
    }
    input.destination = null;
    running = false;
    runBlend = 0;
    playCharacterAction("potty");
  }

  function dropPottyTrap() {
    const { x, y } = player;
    const groundY = y - settings.player.collision.footOffset;
    const direction = playerSprite.flipX ? -1 : 1;
    const sprite = pottyScene.add.image(x + direction * 4, groundY - 8, "potty-trap")
      .setOrigin(.5, .83).setDisplaySize(4, 3).setDepth(60);
    pottyTraps.push({ x, y, groundY, direction, sprite, drop: 0, spread: 0, playerSteppedAway: false });
    lanSession?.queue("potty");
    RoomscapeAudio.play("puff", .64, .8);
  }

  function animatePottyTrap(trap, distance, dt) {
    const { sprite } = trap;
    if (trap.drop < 1) {
      trap.drop = Math.min(1, trap.drop + dt / .24);
      const fall = trap.drop ** 2;
      const size = .16 + .28 * Math.sin(trap.drop * Math.PI / 2);
      sprite.setPosition(trap.x + trap.direction * 4 * (1 - fall), trap.groundY - 8 * (1 - fall));
      sprite.setDisplaySize(POTTY_WIDTH * size, POTTY_HEIGHT * size);
      return;
    }
    if (trap.spread === 1 || (trap.spread === 0 && (characterAction?.key === "potty" || distance < 10))) return;
    trap.spread = Math.min(1, trap.spread + dt / .29);
    const size = .44 + .56 * (1 - (1 - trap.spread) ** 3);
    const settle = .10 * Math.sin(Math.PI * trap.spread);
    sprite.setDisplaySize(POTTY_WIDTH * (size + settle), POTTY_HEIGHT * (size - settle / 2));
  }

  function beginSlip(sprite, dx, dy) {
    const speed = Math.hypot(dx, dy);
    const x = speed > 0 ? dx / speed : (sprite.flipX ? -1 : 1);
    const y = speed > 0 ? dy / speed : 0;
    if (Math.abs(x) > .2) sprite.setFlipX(x < 0);
    sprite.setAngle(0);
    RoomscapeAudio.play("swish", .62, .82);
    return { elapsed: 0, x, y };
  }

  function slipFrame(art, slip) {
    const index = Math.min(art.slipFrames.length - 1, Math.floor(slip.elapsed / SLIP_DURATION * art.slipFrames.length));
    return `walk:${art.slipFrames[index]}`;
  }

  function advanceSlip(actor, slip, obstacle, dt) {
    const before = slip.elapsed;
    const impact = RoomscapeExplorer.slipImpact * SLIP_DURATION;
    slip.elapsed = Math.min(SLIP_DURATION, before + dt);
    if (before < impact) {
      const stride = 97 * (1 - before / impact) * Math.min(dt, impact - before);
      const x = actor.x + slip.x * stride, y = actor.y + slip.y * stride;
      if (hasBodyRoom(x, actor.y, obstacle)) actor.x = x;
      if (hasBodyRoom(actor.x, y, obstacle)) actor.y = y;
      if (slip.elapsed >= impact) RoomscapeAudio.play("slip-impact", .88);
    }
    return slip.elapsed === SLIP_DURATION;
  }

  function updatePottyTraps(dt) {
    if (playerStink > 0) playerStink = Math.max(0, playerStink - dt);
    const target = practiceDummy;
    if (target?.stink > 0) target.stink = Math.max(0, target.stink - dt);
    if (scuffle) return;
    for (let i = pottyTraps.length - 1; i >= 0; i--) {
      const trap = pottyTraps[i];
      const distance = Math.hypot(player.x - trap.x, player.y - trap.y);
      animatePottyTrap(trap, distance, dt);
      if (trap.drop < 1) continue;
      if (distance > POTTY_TRAP_RADIUS + 6) trap.playerSteppedAway = true;
      const playerHit = trap.playerSteppedAway && distance <= POTTY_TRAP_RADIUS && jumpElapsed === null
        && !activeWorkout && !activeMeal && !activeItem && !playerBusy();
      const dummyHit = !playerHit && target && !target.slip && !target.reaction?.squash && !carriedDummy
        && !dummyFlight && Math.hypot(target.x - trap.x, target.y - trap.y) <= POTTY_TRAP_RADIUS;
      if (!playerHit && !dummyHit) continue;
      trap.sprite.destroy();
      pottyTraps.splice(i, 1);
      if (playerHit) {
        playerSlip = beginSlip(playerSprite, throwAim.x, throwAim.y);
        playerStink = STINK_DURATION;
        characterAction = null;
        fullKickQueued = false;
        kickTapTimes = [];
        attackButton.classList.remove("kick-control-full");
        springDash = null;
        input.destination = null;
        running = false;
        runBlend = 0;
        lastDrawnFrame = -1;
        updateAction();
      } else {
        target.slip = beginSlip(target.sprite, target.reaction?.vx || 0, target.reaction?.vy || 0);
        target.reaction = null;
        target.stink = STINK_DURATION;
        target.sprite.setFrame(target.idleFrame).setTint(0x9ed4ff);
        target.label.setPosition(target.x, target.y - target.height - 4);
      }
    }
  }

  function showStink(sprite, actor, time, remaining) {
    if (!sprite) return;
    if (!actor || !remaining || scuffle) {
      if (sprite.visible) sprite.setVisible(false);
      return;
    }
    sprite.setPosition(actor.x + Math.sin(time * .006) * 4,
      actor.y - characterSize.height - Math.sin(time * .009) * 2)
      .setAlpha(Math.min(.85, remaining)).setVisible(true);
  }

  function setMovesOpen(open) {
    movePicker.hidden = !open;
    movesButton.setAttribute("aria-expanded", String(open));
  }

  function equipMove(option) {
    RoomscapeAudio.play("click", .48, 1.13);
    equippedMove = option.dataset.move;
    const label = option.textContent.trim();
    const shortcut = moveShortcuts[equippedMove];
    kickTapTimes = [];
    attackIcon.setAttribute("href", `#hud-${equippedMove}`);
    attackButton.dataset.move = equippedMove;
    attackButton.title = equippedMove === "kick" ? "Kick (K). Tap four times quickly for a full kick." : `${label} (${shortcut})`;
    attackButton.setAttribute("aria-label", `Attack with ${label}`);
    attackButton.setAttribute("aria-keyshortcuts", shortcut);
    for (const choice of moveOptions) choice.setAttribute("aria-pressed", String(choice === option));
    setMovesOpen(false);
  }

  function bindActionButton(button, perform) {
    // A second touch can activate an action while the first is captured by the joystick.
    button.addEventListener("pointerdown", (event) => {
      if (event.button === 0) perform(event);
    });
    button.addEventListener("click", (event) => {
      if (event.detail === 0) perform(event);
    });
  }
  bindActionButton(attackButton, () => {
    if (equippedMove === "kick") requestKick();
    else requestGesture(equippedMove);
  });
  actionButton.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || actionButton.disabled || throwDrag) return;
    if (contextAction?.mode !== "throw") {
      requestContextAction();
      return;
    }
    beginThrowDrag(event, actionButton);
  });

  function beginThrowDrag(event, button) {
    throwDrag = {
      button, pointerId: event.pointerId, x: event.clientX, y: event.clientY,
      initialAim: { ...carryAim }, initialFacing: playerSprite.flipX
    };
    input.destination = null;
    button.setPointerCapture(event.pointerId);
    updateAction();
    event.preventDefault();
  }

  function pointThrow(event) {
    if (event.pointerId !== throwDrag?.pointerId) return;
    const dx = event.clientX - throwDrag.x, dy = event.clientY - throwDrag.y;
    const length = Math.hypot(dx, dy);
    if (length < 8) return;
    carryAim.x = dx / length;
    carryAim.y = dy / length;
    if (Math.abs(carryAim.x) > .12) playerSprite.setFlipX(carryAim.x < 0);
  }

  function finishThrowDrag(event, shouldThrow = false) {
    if (!throwDrag || (event && event.pointerId !== throwDrag.pointerId)) return;
    const { button, pointerId, initialAim, initialFacing } = throwDrag;
    if (shouldThrow) pointThrow(event);
    else {
      Object.assign(carryAim, initialAim);
      playerSprite.setFlipX(initialFacing);
    }
    throwDrag = null;
    if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    if (shouldThrow) {
      if (button === gadgetButton) useSupplyGear(carryAim);
      else requestContextAction();
    }
    updateAction();
  }

  for (const button of [actionButton, gadgetButton]) {
    button.addEventListener("pointermove", pointThrow);
    button.addEventListener("pointerup", (event) => finishThrowDrag(event, true));
    button.addEventListener("pointercancel", finishThrowDrag);
    button.addEventListener("lostpointercapture", finishThrowDrag);
  }
  actionButton.addEventListener("click", (event) => {
    if (event.detail === 0 && !throwDrag) requestContextAction();
  });
  gadgetButton.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || throwDrag) return;
    if (heldGear !== "knife") return useSupplyGear();
    if (characterAction || activeWorkout || activeMeal || activeItem || heldTarget() || jumpElapsed !== null || scuffle || playerSlip || tapasyaPicker.open) return;
    Object.assign(carryAim, throwAim);
    beginThrowDrag(event, gadgetButton);
  });
  gadgetButton.addEventListener("click", (event) => {
    if (event.detail === 0 && !throwDrag) useSupplyGear();
  });
  bindActionButton(pottyButton, requestPotty);
  bindActionButton(jumpButton, requestJump);
  bindActionButton(movesButton, (event) => {
    RoomscapeAudio.play("click", .44);
    const open = movePicker.hidden;
    setMovesOpen(open);
    if (open && event.type === "click") moveOptions.find((option) => option.dataset.move === equippedMove)?.focus();
  });
  for (const option of moveOptions) {
    bindActionButton(option, (event) => {
      equipMove(option);
      if (event.type === "click") movesButton.focus();
    });
  }
  document.addEventListener("pointerdown", (event) => {
    if (!movePicker.hidden && !movePicker.contains(event.target) && !movesButton.contains(event.target)) setMovesOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !movePicker.hidden) {
      setMovesOpen(false);
      movesButton.focus();
    }
  });

  function patternCanvas(key) {
    const [base, line, accent] = materialColors[key] || materialColors.hall;
    const size = FLOOR_PATTERN_SIZE;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    if (key === "kitchen") {
      const tile = size / 2;
      ctx.fillStyle = accent;
      ctx.fillRect(tile, 0, tile, tile);
      ctx.fillRect(0, tile, tile, tile);
    }

    if (key === "gym") {
      ctx.fillStyle = line;
      ctx.fillRect(0, 0, size, 3);
      ctx.fillRect(0, 0, 3, size);
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = accent;
      for (let i = 0; i < 28; i++) {
        ctx.fillRect(5 + i * 37 % 119, 5 + i * 61 % 119, i % 5 === 0 ? 3 : 2, 2);
      }
      return canvas;
    }

    if (key === "grass" || key === "dirt") {
      const pixels = (worldUnits) => Math.round(worldUnits * size / FLOOR_REPEAT_SIZE);
      const dot = pixels(2);
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = accent;
      for (let i = 0; i < 18; i++) {
        const x = pixels((i * 17) % FLOOR_REPEAT_SIZE);
        const y = pixels((i * 29) % FLOOR_REPEAT_SIZE);
        ctx.fillRect(x, y, dot, dot);
      }
      return canvas;
    }

    // Fill whole texels so the grout is sharp before the camera scales it.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = line;
    ctx.beginPath();
    if (key === "brick") {
      const rowHeight = size / 4;
      for (let row = 0; row < 4; row++) {
        const y = row * rowHeight;
        const offset = (row % 2) * size / 4;
        ctx.rect(0, y, size, 4);
        ctx.rect(offset, y, 4, rowHeight);
        ctx.rect(offset + size / 2, y, 4, rowHeight);
      }
    } else if (key === "wood") {
      for (let column = 0; column < 3; column++) {
        ctx.rect(Math.round(column * size / 3), 0, 3, size);
      }
    } else {
      for (let stride = 0; stride < size; stride += size / 2) {
        ctx.rect(stride, 0, 3, size);
        ctx.rect(0, stride, size, 3);
      }
    }
    ctx.fill();
    return canvas;
  }
  function addFloor(scene) {
    const tileScale = FLOOR_REPEAT_SIZE / FLOOR_PATTERN_SIZE;
    floorRegions = mapData.floor.regions || [mapData.floor];
    for (const region of floorRegions) {
      const material = region.material || "hall";
      const key = `floor:${material}`;
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, patternCanvas(material));
      scene.add.tileSprite(region.x, region.y, region.width, region.height, key)
        .setOrigin(0)
        .setDepth(-1000)
        .setTileScale(tileScale)
        .setTilePosition((region.x % FLOOR_REPEAT_SIZE) / tileScale, (region.y % FLOOR_REPEAT_SIZE) / tileScale);
    }
  }

  function floorAt(x, y) {
    for (let i = floorRegions.length - 1; i >= 0; i--) {
      const region = floorRegions[i];
      if (x >= region.x && x < region.x + region.width && y >= region.y && y < region.y + region.height) return region;
    }
  }

  function playFootstep() {
    const region = floorAt(player.x, player.y - settings.player.collision.footOffset);
    RoomscapeAudio.play(footstepSounds[region?.material] || "run-tile", .31, .92 + Math.random() * .16);
  }
  function addWalls(scene) {
    const g = scene.add.graphics().setDepth(-100);
    // Paint each band across the whole network so no segment caps cut across a junction.
    for (const layer of RoomscapeWalls.layers) {
      for (const wall of walls) {
        const width = layer.width(wall);
        const color = Phaser.Display.Color.HexStringToColor(layer.color(wall)).color;
        g.lineStyle(width, color).beginPath().moveTo(wall.x1, wall.y1).lineTo(wall.x2, wall.y2).strokePath();
        g.fillStyle(color).fillCircle(wall.x1, wall.y1, width / 2).fillCircle(wall.x2, wall.y2, width / 2);
      }
    }
  }
  function addLandscape(scene) {
    const g = scene.add.graphics().setDepth(-500);
    for (const item of mapData.landscape || []) {
      if (item.type === "tree") {
        g.fillStyle(0x584233, 1).fillRoundedRect(item.x - 5, item.y + 5, 10, item.size * .48, 4);
        g.fillStyle(0x317d45, 1).fillCircle(item.x, item.y, item.size * .52);
        g.fillStyle(0x65ad57, 1).fillCircle(item.x - item.size * .1, item.y - item.size * .12, item.size * .34);
      } else if (item.type === "hedge") {
        g.fillStyle(0x317b43, 1).fillRoundedRect(item.x, item.y, item.width, item.height, 10);
        g.fillStyle(0x66a951, 1).fillRoundedRect(item.x + 2, item.y + 2, item.width - 4, item.height * .5, 8);
      } else if (item.type === "fence") {
        g.lineStyle(3, 0x363640, 1).strokeRect(item.x, item.y, item.width, item.height);
      } else if (item.type === "bench") {
        g.fillStyle(0x785238, 1).fillRoundedRect(item.x, item.y, item.width, item.height, 4);
        g.lineStyle(2, 0x493a32, 1).strokeRect(item.x, item.y, item.width, item.height);
      } else if (item.type === "sign") {
        g.fillStyle(0x8c5e38, 1).fillRoundedRect(item.x, item.y, item.width, item.height, 3);
        scene.add.text(item.x + item.width / 2, item.y + item.height / 2, item.text || "", { fontFamily: "system-ui", fontSize: "10px", color: "#fff2d6" }).setOrigin(.5).setDepth(-499);
      }
    }
  }

  function addRoomLabels(scene) {
    const labels = mapData.labels || [];
    if (!labels.length) return;
    const plaques = scene.add.graphics().setDepth(-50);
    for (const { x, y, text } of labels) {
      if (!text) continue;
      const width = Math.max(70, text.length * 6.7 + 18);
      plaques.fillStyle(0x211923, 0.4).fillRoundedRect(x + 2, y + 3, width, 26, 4);
      plaques.fillStyle(0x8e5b3d).fillRoundedRect(x, y, width, 26, 4);
      plaques.lineStyle(1.8, 0x452e2b).strokeRoundedRect(x, y, width, 26, 4);
      plaques.lineStyle(1, 0xd4a476).strokeRoundedRect(x + 3, y + 3, width - 6, 20, 2);
      plaques.fillStyle(0xf0c184).fillCircle(x + 7, y + 13, 1.4).fillCircle(x + width - 7, y + 13, 1.4);
      scene.add.text(x + width / 2, y + 13, text, {
        fontFamily: "system-ui", fontSize: "11px", color: "#fff2db", fontStyle: "bold", resolution: 2
      }).setOrigin(.5).setDepth(-49);
    }
  }

  function sceneConfig() {
    const spriteSettings = settings.player.sprite;
    const useDrawnArt = spriteSettings.art === "drawn" && typeof RoomscapeExplorer !== "undefined";
    return {
      preload() {
        if (!useDrawnArt) this.load.image("walk-atlas", spriteSettings.src);
        const needed = new Set();
        for (const item of mapData.objects) {
          const asset = assetById(item.assetId);
          if (asset) {
            needed.add(asset.id);
            if (asset.interaction?.checkedAssetId) needed.add(asset.interaction.checkedAssetId);
          }
        }
        for (const id of needed) {
          const asset = assetById(id);
          if (asset?.canvas) this.textures.addCanvas(`asset:${asset.id}`, asset.canvas);
          else if (asset) this.load.image(`asset:${asset.id}`, asset.src);
          if (asset?.inUseCanvas) this.textures.addCanvas(`asset-in-use:${asset.id}`, asset.inUseCanvas);
        }
      },
      create() {
        const scene = this;
        characterTextures = scene.textures;
        walls = RoomscapeWalls.joinedSegments(mapData.wallSegments || [], mapData.style?.wallWidth);
        addFloor(scene); addLandscape(scene); addWalls(scene);
        addRoomLabels(scene);
        characterArt = useDrawnArt ? RoomscapeExplorer.createAtlas() : spriteSettings;
        const atlas = useDrawnArt
          ? scene.textures.addCanvas("walk-atlas", characterArt.canvas)
          : scene.textures.get("walk-atlas");
        characterArt.frames.forEach((frame, index) => atlas.add(`walk:${index}`, 0, frame.x, frame.y, frame.width, frame.height));
        objects = mapData.objects.map((item) => {
          const asset = assetById(item.assetId); if (!asset) return null;
          const depth = asset.playerDepthAnchor
            ? depthAtGroundY(transformPoint(item, asset.playerDepthAnchor).y)
            : Number(item.z) || 0;
          const sprite = scene.add.image(item.x + item.width / 2, item.y + item.height / 2, `asset:${asset.id}`)
            .setOrigin(.5, .5).setDisplaySize(item.width, item.height)
            .setRotation((Number(item.rotation) || 0) * Math.PI / 180).setDepth(depth);
          const collider = colliderOf(item);
          const points = collider?.type === "polygon" && collider.points?.length >= 3 ? collider.points.map((p) => transformPoint(item, p)) : null;
          item._sprite = sprite; item._points = points;
          item._carryable = Boolean(asset.carryable);
          item._restDepth = depth;
          item._bounds = points ? { left: Math.min(...points.map(p => p.x)), top: Math.min(...points.map(p => p.y)), right: Math.max(...points.map(p => p.x)), bottom: Math.max(...points.map(p => p.y)) } : null;
          const key = item.exercise || asset.exercise;
          const exercise = Object.hasOwn(RoomscapeGym.exercises, key) && RoomscapeGym.exercises[key];
          if (exercise) {
            const stand = transformPoint(item, exercise.stand);
            const size = exercise.displaySize;
            item._workout = {
              key, exercise, stand, pose: exercise.onMachine ? transformPoint(item, exercise.onMachine) : stand,
              rotation: exercise.onMachine ? sprite.rotation : 0,
              displaySize: size && { width: item.width * size[0], height: item.height * size[1] },
              inUseTexture: key === asset.exercise && asset.inUseCanvas ? `asset-in-use:${asset.id}` : null
            };
          }
          return item;
        }).filter(Boolean);
        workoutStations = objects.filter((item) => item._workout);
        carryablePots = objects.filter((item) => item._carryable);
        const height = spriteSettings.displayHeight;
        const width = Math.max(...characterArt.frames.map((pose) => pose.width / pose.height * height));
        characterSize = { width, height };
        const idle = { key: "walk-atlas", frame: `walk:${characterArt.idleFrame}` };
        const spawn = { ...settings.player.spawn };
        if (lanSession?.slot) {
          const angle = (lanSession.slot - 1) * Math.PI * 2 / 7;
          const x = spawn.x + Math.cos(angle) * 43, y = spawn.y + Math.sin(angle) * 43;
          if (canOccupy(x, y)) Object.assign(spawn, { x, y });
        }
        playerSprite = scene.add.sprite(0, 0, idle.key, idle.frame).setOrigin(.5, 1).setDisplaySize(width, height);
        player = scene.add.container(spawn.x, spawn.y, [playerSprite]).setDepth(depthAtGroundY(spawn.y));
        playerShadow = scene.add.ellipse(spawn.x, spawn.y - 3, width * 0.5, height * 0.12, 0x1a1f2b, 0.3)
          .setDepth(9998).setVisible(false);
        targetMarker = scene.add.ellipse(0, 0, 27, 11, 0xffd166, 0.16).setStrokeStyle(2, 0xffd166)
          .setDepth(9997).setVisible(false);
        throwGuide = scene.add.graphics().setDepth(9996).setVisible(false);
        addPracticeDummy(scene, idle, `walk:${characterArt.liftedDummyFrame}`, width, height);
        if (useDrawnArt) {
          actionRenderer = RoomscapeExplorer.createActionRenderer();
          actionTexture = scene.textures.addCanvas("explorer-action", actionRenderer.canvas);
          pottyScene = scene;
          scene.textures.addCanvas("potty-trap", RoomscapeHouse.createPottyTexture());
          scene.textures.addCanvas("potty-stink", RoomscapeHouse.createStinkTexture());
          playerStinkSprite = scene.add.image(0, 0, "potty-stink").setDisplaySize(20, 22).setDepth(10001).setVisible(false);
          dummyStinkSprite = scene.add.image(0, 0, "potty-stink").setDisplaySize(20, 22).setDepth(10001).setVisible(false);
          scene.textures.addCanvas("puff-smoke", RoomscapeExplorer.createPuffTexture());
          scene.textures.addCanvas("fart-cloud", RoomscapeExplorer.createFartCloudTexture());
          const cloudCount = Math.ceil(FART_CLOUD_DURATION / RoomscapeExplorer.actions.puff.duration) + 1;
          for (let i = 0; i < cloudCount; i++) {
            const sprite = scene.add.image(0, 0, "fart-cloud").setDepth(10000.6).setVisible(false);
            fartClouds.push({ sprite, age: FART_CLOUD_DURATION });
          }
          // Three billows per burst, with room for two overlapping bursts.
          for (let i = 0; i < 6; i++) {
            smokePuffs.push({ sprite: scene.add.image(0, 0, "puff-smoke").setDepth(9998).setVisible(false), burst: null });
          }
          for (const kind of Object.keys(RoomscapeKitchen.foods)) {
            scene.textures.addCanvas(`food:${kind}`, RoomscapeKitchen.createFoodTexture(kind));
          }
          kitchenSpots = placeKitchenFood(scene);
          for (const kind of Object.keys(RoomscapeSupply.gear)) {
            scene.textures.addCanvas(`gear:${kind}`, RoomscapeSupply.createGearTexture(kind));
          }
          shieldSprite = scene.add.image(0, 0, "gear:cushion").setDisplaySize(31, 24).setVisible(false);
          scene.textures.addCanvas("scuffle-cloud", RoomscapeSupply.createScuffleTexture());
          scuffleCloud = scene.add.image(0, 0, "scuffle-cloud").setDepth(10004).setVisible(false);
          scuffleStars = scene.add.text(0, 0, "✦  ✧", {
            fontFamily: "system-ui", fontSize: "20px", fontStyle: "bold",
            color: "#ffd166", stroke: "#6b4e69", strokeThickness: 3
          }).setOrigin(.5, .5).setDepth(10005).setVisible(false);
          tapasyaAura = scene.add.ellipse(0, 0, 62, 23, 0xf6ca70, .23)
            .setStrokeStyle(2, 0xffd28b).setDepth(9996).setVisible(false);
          tapasyaRing = scene.add.ellipse(0, 0, 62, 23)
            .setStrokeStyle(2, 0x97e4d2).setDepth(9996).setVisible(false);
          tapasyaStars = scene.add.text(0, 0, "✦    ✧", {
            fontFamily: "system-ui", fontSize: "14px", color: "#ffe1a2", stroke: "#916449", strokeThickness: 2
          }).setOrigin(.5, .5).setDepth(10003).setVisible(false);
          supplySpots = placeSupplyGear(scene);
          placeKnife(scene);
        }
        attackButton.hidden = movesButton.hidden = !actionRenderer;
        if (lanSession) {
          syncLanPlayers = lanSession.attach(scene, characterArt, width, height, depthAtGroundY, receiveLanCombat);
          const hint = document.getElementById("game-hint");
          hint.textContent += " Use Back to lobby to exit the house.";
        }
        updateAction();
        actionControls.hidden = false;
        camera = scene.cameras.main;
        camera.setBounds(mapData.bounds.left, mapData.bounds.top, mapData.bounds.right - mapData.bounds.left, mapData.bounds.bottom - mapData.bounds.top);
        camera.startFollow(player, false);
        const zoom = () => camera.setZoom((game.scale.height / mapData.viewport.worldHeight) * settings.camera.zoom * zoomFactors[zoomStep]);
        zoom();
        scene.scale.on("resize", () => { applyQualityResolution(); zoom(); });
        applyQualityResolution();
        scene.input.keyboard.on("keydown", (event) => {
          if (tapasyaPicker.open || playerExposure.knockedOut || lanIncapacitated()) return;
          const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
          if (key === " " && event.target?.closest?.("button:not(#move-stick)")) return;
          if (key === " ") event.preventDefault();
          input.keys.add(key);
          if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
          if (key === "e") toggleAction();
          if (key === "r") useSupplyGear();
          if (key === "p") requestPotty();
          if (key === " ") requestJump();
          if (key === "k") requestKick();
          if (key === "j") requestGesture("punch");
          if (key === "f") requestGesture("slap");
          if (key === "g") requestGesture("puff");
          if (key === "q") requestGrab();
        });
        scene.input.keyboard.on("keyup", (event) => input.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
        scene.input.on("pointerdown", (p) => {
          if (tapasyaPicker.open || playerExposure.knockedOut || lanIncapacitated() || p.button !== 0 || p.event.target === stick || p.event.target.closest?.("button")) return;
          input.destination = camera.getWorldPoint(p.x, p.y);
        });
        scene.events.on("update", updateFrame);
      }
    };
  }
  function updateCharacterAction(dt) {
    const action = characterAction;
    const clip = RoomscapeExplorer.actions[action.key];
    action.elapsed += dt;
    const progress = Math.min(1, action.elapsed / clip.duration);
    if (!action.contacted && progress >= clip.contact) {
      action.contacted = true;
      lastDrawnFrame = -1;
      if (action.key === "grab") {
        if (action.target.combat) lanSession.queue("grab", { target: action.target.id });
        else if (action.target === practiceDummy) liftPracticeDummy();
        else liftPot(action.target);
      } else if (action.key === "throw") {
        if (action.target.combat) {
          const landing = findThrowLanding(action.aim, true);
          lanSession.queue("throw", { dx: action.aim.x, dy: action.aim.y, ...landing });
          RoomscapeAudio.play("swish", .78, .81);
        } else if (action.target === practiceDummy) launchPracticeDummy(action.aim);
        else launchPot(action.aim);
      } else if (action.key === "knife-throw") {
        launchKnife(action.aim);
      } else if (action.key === "puff") {
        emitPuff();
      } else if (action.key === "potty") {
        dropPottyTrap();
        if (strengthLevel) preparePlayerBody(0);
      } else if (action.key === "tapasya") {
        RoomscapeAudio.play("reward", .49, .84);
      } else {
        lanSession?.queue(action.key, { strength: strengthLevel });
        if (resolvePracticeHit(practiceMoves[action.key])) RoomscapeAudio.play(...strikeSounds[action.key]);
        else RoomscapeAudio.play("swish", .57, action.key === "full-kick" ? .76 : 1.12);
      }
    }
    if (progress < 1) return;
    characterAction = null;
    if (action.key === "potty") fullnessLevel = 0;
    if (action.key === "tapasya") {
      tapasyaReady = true;
      gadgetButton.title = "Choose Tapasya power";
      gadgetButton.setAttribute("aria-label", "Choose Tapasya power");
      openTapasyaPicker();
    }
    lastDrawnFrame = -1;
    if (action.key === "kick" && fullKickQueued) {
      fullKickQueued = false;
      playCharacterAction("full-kick");
    }
    if (action.key === "full-kick") attackButton.classList.remove("kick-control-full");
    updateAction();
  }

  function renderCharacter(step, now) {
    let texture = "walk-atlas";
    let frame;
    let widthScale = 1;
    if (activeWorkout || activeMeal || characterAction || (actionRenderer && jumpElapsed !== null)) {
      const action = characterAction;
      const extended = action?.key === "long-slap";
      const paintFrame = Math.floor(now * ACTION_RENDER_FPS[activeQuality] / 1000);
      if (paintFrame !== lastDrawnFrame) {
        lastDrawnFrame = paintFrame;
        if (activeMeal) {
          actionRenderer.drawMeal(activeMeal.kind, activeMeal.elapsed / activeMeal.duration,
            fullnessLevel / FULLNESS_LIMIT, activeMeal.nextFullness / FULLNESS_LIMIT, strengthLevel / STRENGTH_LIMIT);
        } else if (activeWorkout) {
          const { item, elapsed } = activeWorkout;
          const { key, exercise } = item._workout;
          const progress = elapsed / exercise.duration;
          const phase = progress * exercise.reps % 1;
          actionRenderer.drawWorkout(key, phase, elapsed, exercise.displayScale,
            fullnessLevel / FULLNESS_LIMIT, strengthLevel / STRENGTH_LIMIT);
          workoutProgress.value = progress;
          if (key === "boxing") {
            const restRotation = (Number(item.rotation) || 0) * Math.PI / 180;
            item._sprite.setRotation(restRotation + Math.sin(Math.max(0, phase - .42) / .58 * Math.PI * 2) * .13);
          }
        } else {
          const progress = action ? action.elapsed / RoomscapeExplorer.actions[action.key].duration : 0;
          const renderer = extended ? longSlapRenderer : actionRenderer;
          const reach = extended ? clearGroundReach(playerSprite.flipX ? -1 : 1, 0, practiceMoves["long-slap"].reach) : 0;
          renderer.draw(action?.key, progress, step, runBlend, Boolean(heldTarget()), jumpHeight / JUMP_HEIGHT,
            fullnessLevel / FULLNESS_LIMIT, strengthLevel / STRENGTH_LIMIT, reach / characterSize.height);
        }
        (extended ? longSlapTexture : actionTexture).refresh();
      }
      if (extended) widthScale = longSlapRenderer.canvas.width / actionRenderer.canvas.width;
      texture = extended ? "explorer-long-slap" : "explorer-action";
      frame = "__BASE";
    } else {
      const held = heldTarget();
      const art = (fullnessLevel || strengthLevel) && playerBodyArt ? playerBodyArt : characterArt;
      if (art === playerBodyArt) texture = "player-body-atlas";
      const frames = held ? art.carryRunFrames : art.runFrames || art.walkFrames;
      const smellsDani = !held && !playerSlip && !scuffle && !dummyFlight && practiceDummy?.stink > 0
        && Math.hypot(player.x - practiceDummy.x, player.y - practiceDummy.y) < 56;
      const idle = held ? art.carryIdleFrame : smellsDani ? art.nosePinchFrame : art.idleFrame;
      if (lanCombat?.heldBy || lanToss) frame = `walk:${art.liftedDummyFrame}`;
      else if (lanCombat?.health === 0 || lanStagger?.kind === "squash") frame = `walk:${art.slipFrames[Math.floor(art.slipFrames.length * .55)]}`;
      else if (!held && lanCombat?.gag != null) frame = `walk:${art.gagFrames[Math.floor(now * .009) % art.gagFrames.length]}`;
      else frame = playerSlip ? slipFrame(art, playerSlip)
        : (!held && cloudReactionFrame(art, playerExposure)) || `walk:${running && frames?.length ? frames[step % frames.length] : idle}`;
    }
    if (playerSprite.texture.key !== texture || playerSprite.frame.name !== frame) {
      const workout = activeWorkout?.item._workout;
      const { width, height } = workout?.displaySize || characterSize;
      const displayScale = workout?.exercise.displayScale ?? 1;
      playerSprite.setTexture(texture, frame).setDisplaySize(width * displayScale * widthScale, height * displayScale);
    }
  }

  function updateJump(dt) {
    if (jumpElapsed === null) return;
    jumpElapsed += dt;
    const progress = Math.min(1, jumpElapsed / JUMP_DURATION);
    jumpHeight = 4 * JUMP_HEIGHT * progress * (1 - progress);
    playerSprite.y = -jumpHeight;
    playerShadow.setPosition(player.x, player.y - 3).setVisible(progress < 1);
    if (progress === 1) {
      RoomscapeAudio.play("land", .56);
      jumpElapsed = null;
      lastDrawnFrame = -1;
    }
  }

  function findJumpLanding(aimX, aimY, step, obstacle, crossing) {
    const speed = settings.player.movement.maximumSpeed * speedBoost() * (crossing === "furniture" ? VAULT_SPEED_MULTIPLIER : 1);
    const range = (JUMP_DURATION - jumpElapsed) * speed;
    const startX = player.x, startY = player.y;
    // Commit to the crossing only when there is ground within reach on the other side.
    for (let distance = step; distance <= range; distance = Math.min(range, distance + 3)) {
      const x = startX + aimX * distance, y = startY + aimY * distance;
      if (!hasBodyRoom(x, y, obstacle, crossing)) break;
      if (hasBodyRoom(x, y, obstacle)) return { x, y, startX, startY, speed, crossing };
      if (distance === range) break;
    }
  }

  function advanceJumpCrossing(dt, obstacle) {
    const landing = jumpCrossing;
    const step = landing.speed * dt;
    const dx = landing.x - player.x, dy = landing.y - player.y;
    const distance = Math.hypot(dx, dy);
    const arrived = distance <= step + 1e-6;
    const x = arrived ? landing.x : player.x + dx * step / distance;
    const y = arrived ? landing.y : player.y + dy * step / distance;
    if (!hasBodyRoom(x, y, obstacle, arrived ? undefined : landing.crossing)) {
      player.setPosition(landing.startX, landing.startY);
      jumpCrossing = null;
      return;
    }
    player.setPosition(x, y);
    if (arrived) jumpCrossing = null;
  }

  function update(dt) {
    updateFartClouds(dt);
    updatePracticeDummy(dt);
    updatePotFlights(dt);
    updateKnife(dt);
    updateSmoke(dt);
    updateSupplyGear(dt);
    if (updateLanCombat(dt)) {
      updateCarriedDummy(dt);
      updateCarriedPot(dt);
      return;
    }
    if (scuffle) {
      updateScuffle(dt);
      return;
    }
    if (playerSlip) {
      const obstacle = carriedDummy ? null : dummyFlight || practiceDummy;
      if (advanceSlip(player, playerSlip, obstacle, dt)) {
        playerSlip = null;
        updateAction();
      }
      updateCarriedDummy(dt);
      updateCarriedPot(dt);
      return;
    }
    if (stationaryAction()) {
      updateCharacterAction(dt);
      return;
    }
    if (activeWorkout) {
      updateWorkout(dt);
      return;
    }
    if (activeMeal) {
      const phase = activeMeal.elapsed / activeMeal.duration;
      activeMeal.elapsed += dt;
      const nextPhase = activeMeal.elapsed / activeMeal.duration;
      const drinking = activeMeal.kind === "milk";
      for (const contact of drinking ? [.39] : [.38, .57, .76]) {
        if (phase < contact && nextPhase >= contact) {
          RoomscapeAudio.play(drinking ? "gulp" : "bite", drinking ? .74 : .59, .93 + Math.random() * .18);
        }
      }
      if (phase < .8 && nextPhase >= .8 && activeMeal.nextFullness > fullnessLevel) {
        preparePlayerBody(activeMeal.nextFullness);
        RoomscapeAudio.play("spring", .24, 1.13);
      }
      if (activeMeal.elapsed >= activeMeal.duration) {
        fullnessLevel = activeMeal.nextFullness;
        activeMeal = null;
        lastDrawnFrame = -1;
        updateAction();
      }
      return;
    }
    if (playerExposure.knockedOut) {
      if (jumpCrossing) advanceJumpCrossing(dt, carriedDummy ? null : dummyFlight || practiceDummy);
      updateJump(dt);
      if (characterAction) updateCharacterAction(dt);
      return;
    }
    const move = { x: 0, y: 0 };
    for (const [key, x, y] of movementKeys) {
      if (input.keys.has(key)) {
        move.x += x;
        move.y += y;
      }
    }
    if (!move.x && !move.y && Math.hypot(input.x, input.y) > 0.06) {
      move.x = input.x;
      move.y = input.y;
    }
    const dash = springDash;
    if (dash) {
      move.x = dash.x;
      move.y = dash.y;
      dash.remaining -= dt;
      if (dash.remaining <= 0) springDash = null;
    }
    const stride = settings.player.movement.maximumSpeed * speedBoost() * dt * (dash ? 2.4 : 1);
    let step = stride;
    if (!move.x && !move.y && input.destination) {
      move.x = input.destination.x - player.x;
      move.y = input.destination.y - player.y;
      const remaining = Math.hypot(move.x, move.y);
      step = Math.min(step, remaining);
      if (remaining < 0.01) input.destination = null;
    }
    const oldX = player.x, oldY = player.y;
    const length = Math.hypot(move.x, move.y);
    const obstacle = carriedDummy ? null : dummyFlight || practiceDummy;
    if (jumpCrossing) {
      advanceJumpCrossing(dt, obstacle);
    } else if (length > 0 && step > 0 && !activeItem) {
      throwAim.x = move.x / length;
      throwAim.y = move.y / length;
      if (heldTarget() && !throwDrag && characterAction?.key !== "throw") {
        carryAim.x = throwAim.x;
        carryAim.y = throwAim.y;
      }
      const nextX = oldX + throwAim.x * step;
      const nextY = oldY + throwAim.y * step;
      if (jumpElapsed !== null && !hasBodyRoom(nextX, nextY, obstacle)) {
        jumpCrossing = findJumpLanding(throwAim.x, throwAim.y, step, obstacle, "furniture")
          || findJumpLanding(throwAim.x, throwAim.y, step, obstacle, "wall");
      }
      if (jumpCrossing) {
        advanceJumpCrossing(dt, obstacle);
      } else {
        const peerRadius = 2 * settings.player.collision.radius;
        if (nextX !== oldX) {
          if (hasBodyRoom(nextX, oldY, obstacle) && (!lanSession || jumpHeight > 18
            || lanSession.canMove(player, nextX, oldY, peerRadius))) player.x = nextX;
          else input.destination = null;
        }
        if (nextY !== oldY) {
          if (hasBodyRoom(player.x, nextY, obstacle) && (!lanSession || jumpHeight > 18
            || lanSession.canMove(player, player.x, nextY, peerRadius))) player.y = nextY;
          else input.destination = null;
        }
      }
    }
    const dx = player.x - oldX, dy = player.y - oldY;
    // Keep the previous facing when the player is moving mostly up or down.
    if (!throwDrag && !characterAction?.aim && Math.abs(dx) > Math.max(6 * dt, Math.abs(dy) * 0.25)) {
      playerSprite.setFlipX(dx < 0);
    }
    const distanceMoved = Math.hypot(dx, dy);
    const speed = dt > 0 ? distanceMoved / dt : 0;
    running = speed > (running ? 5 : 10) && settings.player.sprite.walkingEnabled;
    if (running) {
      const frames = characterArt.runFrames || characterArt.walkFrames;
      const cycleRate = (characterArt.runFps || characterArt.walkFps) / (frames?.length || 12);
      const contact = (runTime * cycleRate + .12) * 2;
      runTime += dt * speedBoost();
      if (!dash && jumpElapsed === null && Math.floor(contact) !== Math.floor((runTime * cycleRate + .12) * 2)) {
        playFootstep();
      }
    }
    if (distanceMoved > 0) spendStrength(distanceMoved / RUN_DISTANCE_PER_STRENGTH);
    runBlend = running ? Math.min(1, runBlend + dt * 14) : Math.max(0, runBlend - dt * 14);
    updateJump(dt);
    updateCarriedDummy(dt);
    updateCarriedPot(dt);
    if (characterAction) updateCharacterAction(dt);
  }

  function updateFrame(now, delta) {
    if (document.hidden) return;
    if (skipNextDelta) {
      skipNextDelta = false;
    } else if (!tapasyaPicker.open) {
      // Use real frame time, while keeping each collision step short and bounding catch-up.
      const elapsed = Math.min(delta / 1000, MAX_FRAME_TIME);
      const steps = Math.ceil(elapsed / MAX_MOVEMENT_STEP);
      for (let i = 0; i < steps && !tapasyaPicker.open; i++) {
        update(elapsed / steps);
        updatePottyTraps(elapsed / steps);
      }
    }
    const depth = depthAtGroundY(player.y);
    if (player.depth !== depth) player.setDepth(depth);
    const step = Math.floor(runTime * (characterArt.runFps || characterArt.walkFps));
    renderCharacter(step, now);
    if (syncLanPlayers) {
      const action = characterAction?.key;
      syncLanPlayers(now, delta, { x: player.x, y: player.y, jump: lanToss ? Math.max(0, -playerSprite.y) : jumpHeight, flip: Boolean(playerSprite.flipX),
        running, action, phase: action ? characterAction.elapsed / RoomscapeExplorer.actions[action].duration : 0,
        carrying: Boolean(heldTarget()) });
    }
    if (knifePocketSprite) {
      // Mirror the offset and sheath with the character, using the same step as the run atlas.
      const showKnife = heldGear === "knife" && characterAction?.key !== "knife-throw"
        && playerSprite.visible && !activeWorkout && !playerSlip;
      if (showKnife) {
        const facing = playerSprite.flipX ? -1 : 1;
        const bob = running ? Math.sin(step * Math.PI / 3) * 1.1 : 0;
        knifePocketSprite.setPosition(player.x - facing * characterSize.width * .16,
          player.y + playerSprite.y - characterSize.height * .34 + bob)
          .setFlipX(playerSprite.flipX).setDepth(depth + .1);
      }
      if (knifePocketSprite.visible !== showKnife) knifePocketSprite.setVisible(showKnife);
    }
    updateTapasyaAura();
    const target = practiceDummy;
    if (target && actionRenderer && !target.reaction && !target.slip && !dummyFlight && !scuffle && !carriedDummy) {
      const smellsPlayer = playerStink > 0 && Math.hypot(player.x - target.x, player.y - target.y) < 56;
      const frame = cloudReactionFrame(characterArt, dummyExposure)
        || (smellsPlayer ? `walk:${characterArt.nosePinchFrame}` : target.idleFrame);
      if (target.sprite.frame.name !== frame) target.sprite.setFrame(frame);
    }
    showStink(playerStinkSprite, player, now, playerStink);
    showStink(dummyStinkSprite, !carriedDummy && !dummyFlight && target, now, target?.stink);
    if (shieldSprite && shieldTime > 0) {
      const facing = playerSprite.flipX ? -1 : 1;
      shieldSprite.setPosition(player.x + facing * 9, player.y - characterSize.height * .41 - jumpHeight)
        .setDepth(depth + .1).setVisible(true);
    } else if (shieldSprite?.visible) {
      shieldSprite.setVisible(false);
    }
    if (now - lastPromptAt > 60) { lastPromptAt = now; updateAction(); }
    updateTargetMarker();
    updateThrowGuide(now);
  }
  function setStick(event) {
    const rect = stick.getBoundingClientRect(), max = (rect.width - knob.offsetWidth) / 2;
    let dx = event.clientX - (rect.left + rect.width / 2), dy = event.clientY - (rect.top + rect.height / 2), distance = Math.hypot(dx, dy);
    if (distance > max) { dx *= max / distance; dy *= max / distance; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; input.x = dx / max; input.y = dy / max;
  }
  stick.addEventListener("pointerdown", (e) => {
    if (input.pointerId !== null || e.button !== 0) return;
    input.pointerId = e.pointerId; input.destination = null;
    stick.setPointerCapture(e.pointerId); setStick(e); e.preventDefault();
  });
  stick.addEventListener("pointermove", (e) => { if (e.pointerId === input.pointerId) setStick(e); });
  function releaseStick(e) { if (e.pointerId !== input.pointerId) return; input.pointerId = null; input.x = input.y = 0; knob.style.transform = "translate(0,0)"; }
  stick.addEventListener("pointerup", releaseStick);
  stick.addEventListener("pointercancel", releaseStick);
  stick.addEventListener("lostpointercapture", releaseStick);

  function clearMovementInput() {
    finishThrowDrag();
    input.keys.clear();
    input.destination = null;
    if (input.pointerId !== null) {
      const pointerId = input.pointerId;
      releaseStick({ pointerId });
      if (stick.hasPointerCapture(pointerId)) stick.releasePointerCapture(pointerId);
    }
  }

  window.addEventListener("blur", clearMovementInput);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearMovementInput();
    else {
      skipNextDelta = true;
      lastDrawnFrame = -1;
    }
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) skipNextDelta = true;
  });
  zoomButton.addEventListener("click", () => {
    RoomscapeAudio.play("click", .41, 1 - zoomStep * .09);
    zoomStep = (zoomStep + 1) % zoomFactors.length;
    zoomButton.textContent = `${zoomFactors[zoomStep]}×`;
    if (camera) camera.setZoom((game.scale.height / mapData.viewport.worldHeight) * settings.camera.zoom * zoomFactors[zoomStep]);
  });

  async function start() {
    [mapData, settings, catalog] = await Promise.all([json("maps/room-01/map.json"), json("game-settings.json"), json("assets/asset-manifest.json")]);
    if (globalThis.RoomscapeLanGame?.requested) {
      lanSession = await RoomscapeLanGame.connect();
      if (!lanSession) return;
    }
    catalog.assets.push(...RoomscapeGym.createAssets(), ...RoomscapeKitchen.createAssets(), ...RoomscapeHouse.createAssets(), ...RoomscapeSupply.createAssets());
    const canvasHost = document.createElement("div"); canvasHost.id = "game-container"; canvasHost.style.cssText = "position:absolute;inset:0;width:100%;height:100%;";
    svg.style.display = "none"; svg.parentElement.insertBefore(canvasHost, svg);
    const renderScale = resolutionScaleFor(activeQuality);
    game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: canvasHost,
      width: Math.round(innerWidth * renderScale),
      height: Math.round(innerHeight * renderScale),
      backgroundColor: "#343640",
      fps: { smoothStep: false },
      scale: { mode: Phaser.Scale.NONE, width: Math.round(innerWidth * renderScale), height: Math.round(innerHeight * renderScale) },
      render: { antialias: true, antialiasGL: true, pixelArt: false, roundPixels: false, powerPreference: "high-performance" },
      scene: sceneConfig()
    });
  }
  start().catch((error) => fail(`${error.message} Open the game through a local web server so its JSON files can load.`));
})();
