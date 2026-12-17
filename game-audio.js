const RoomscapeAudio = (() => {
  const storageKey = "roomscape-sfx-enabled";
  const assetPath = "assets/sfx/midnight";
  const activeSources = new Set();
  let enabled = true, context, mixer, audio, cues, loading;
  let pending = [];

  try { enabled = localStorage.getItem(storageKey) !== "off"; } catch { /* Use the default. */ }

  function stopAll() {
    pending = [];
    for (const source of activeSources) source.stop();
    activeSources.clear();
  }

  function setEnabled(value) {
    enabled = value;
    try { localStorage.setItem(storageKey, value ? "on" : "off"); } catch { /* Keep the setting for this session. */ }
    if (mixer) mixer.gain.value = value ? .68 : 0;
    if (value) unlock();
    else stopAll();
  }

  async function fetchAsset(path, format) {
    const response = await fetch(path);
    if (!response.ok) throw Error(`Could not load ${path}`);
    return response[format]();
  }

  function flushPending() {
    if (!audio || context.state !== "running") return;
    const queued = pending;
    pending = [];
    for (const [key, gain, rate, time] of queued) {
      if (performance.now() - time < 200) play(key, gain, rate);
    }
  }

  function unlock() {
    if (!enabled || document.hidden) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      if (!context) {
        context = new AudioContext();
        mixer = context.createGain();
        mixer.gain.value = .68;
        mixer.connect(context.destination);
      }
      if (context.state !== "running") context.resume().then(flushPending).catch(() => {});
      if (loading) return;
      loading = Promise.all([
        fetchAsset(`${assetPath}.json?v=1`, "json"),
        fetchAsset(`${assetPath}.wav?v=1`, "arrayBuffer").then(bytes => context.decodeAudioData(bytes))
      ]).then(([regions, decoded]) => {
        cues = regions;
        audio = decoded;
        flushPending();
      }).catch(() => { pending = []; loading = null; });
    } catch { /* Keep the game playable on browsers without usable audio. */ }
  }

  // Leave room for impacts when several players move and throw at once.
  const lastPlayed = new Map();
  const steps = new Set(["step-tile", "step-wood", "step-grass", "mat", "run-tile", "carry-step"]);
  const cooldown = { skid: 360, crash: 80, pot: 70, punch: 50, "corner-pop": 200 };
  let stride = 0;

  function play(key, gain = .65, rate = 1) {
    if (!enabled || !context || document.hidden) return;
    if (!audio || context.state !== "running") {
      if (pending.length === 6) pending.shift();
      pending.push([key, gain, rate, performance.now()]);
      return;
    }
    const step = steps.has(key);
    const now = performance.now();
    const group = step ? "footsteps" : key;
    if (!cues[key] || activeSources.size >= (step ? 5 : 8)
      || now - (lastPlayed.get(group) ?? -Infinity) < (step ? 85 : cooldown[key] ?? 0)) return;
    lastPlayed.set(group, now);
    if (step) {
      stride = (stride + 1) % 2;
      rate *= stride ? 1.06 : .96;
      if (stride) gain *= .86;
    }
    const [offset, duration] = cues[key];
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = audio;
    source.playbackRate.value = rate;
    level.gain.value = gain;
    source.connect(level).connect(mixer);
    source.onended = () => {
      activeSources.delete(source);
      source.disconnect();
      level.disconnect();
    };
    activeSources.add(source);
    source.start(0, offset, duration);
  }

  document.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  document.addEventListener("pointerup", unlock, { capture: true, passive: true });
  document.addEventListener("keydown", unlock, { capture: true, passive: true });
  document.addEventListener("click", unlock, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAll();
  });

  return { play, setEnabled, get enabled() { return enabled; } };
})();
