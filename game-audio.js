const RoomscapeAudio = (() => {
  const storageKey = "roomscape-sfx-enabled";
  const assetPath = "assets/sfx/roomscape";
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
        fetchAsset(`${assetPath}.json?v=4`, "json"),
        fetchAsset(`${assetPath}.mp3?v=4`, "arrayBuffer").then(bytes => context.decodeAudioData(bytes))
      ]).then(([regions, decoded]) => {
        cues = regions;
        audio = decoded;
        flushPending();
      }).catch(() => { pending = []; });
    } catch { /* Keep the game playable on browsers without usable audio. */ }
  }

  function play(key, gain = .65, rate = 1) {
    if (!enabled || !context || document.hidden) return;
    if (!audio || context.state !== "running") {
      if (pending.length === 6) pending.shift();
      pending.push([key, gain, rate, performance.now()]);
      return;
    }
    const cue = cues[key];
    if (!cue || activeSources.size >= 8) return;
    const [offset, duration] = cue;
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
