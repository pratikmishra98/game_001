(() => {
  const get = id => document.getElementById(id);
  const cast = RoomscapeCast.lineup;
  const preview = get("preview");
  let selected = RoomscapeCast.selected();
  function draw(phase = 0) {
    RoomscapeCast.artist(selected.id).preview(preview, false, phase);
  }
  function choose(person, sound = true) {
    selected = person;
    if (sound) {
      RoomscapeCast.select(person.id);
      RoomscapeAudio.play("spring", .32, 1.15 + cast.indexOf(person) * .09);
    }
    get("who").textContent = person.name;
    get("solo").href = "play.html?fighter=" + person.id;
    for (const button of get("lineup").children) button.setAttribute("aria-pressed", button.dataset.id === person.id);
    draw();
  }
  function cycle(step) { choose(cast[(cast.indexOf(selected) + step + cast.length) % cast.length]); }
  for (const person of cast) {
    const button = document.createElement("button");
    button.dataset.id = person.id;
    button.style.setProperty("--color", person.color);
    button.setAttribute("aria-label", person.name);
    button.title = person.name;
    const face = document.createElement("canvas");
    face.width = face.height = 200;
    RoomscapeCast.artist(person.id).preview(face, true);
    button.append(face);
    button.onclick = () => choose(person);
    get("lineup").append(button);
  }
  get("prev").onclick = () => cycle(-1);
  get("forward").onclick = () => cycle(1);
  document.addEventListener("keydown", event => {
    if (document.querySelector("dialog[open]")) return;
    if (event.key === "ArrowLeft") cycle(-1);
    if (event.key === "ArrowRight") cycle(1);
  });
  function soundUI() {
    get("sound").setAttribute("aria-pressed", RoomscapeAudio.enabled);
    get("sound").querySelector("use").setAttribute("href", RoomscapeAudio.enabled ? "#speaker" : "#quiet");
    get("sfx").checked = RoomscapeAudio.enabled;
  }
  get("sfx").onchange = get("sound").onclick = () => {
    RoomscapeAudio.setEnabled(!RoomscapeAudio.enabled);
    soundUI();
    RoomscapeAudio.play("click");
  };
  for (const [button, dialog] of [["settings","options"], ["guide","help"]]) {
    get(button).onclick = () => {
      RoomscapeAudio.play("click");
      get(dialog).showModal();
    };
  }
  const prefs = { quality: "roomscape-graphics-quality", zoom: "roomscape-zoom" };
  for (const [id, key] of Object.entries(prefs)) {
    get(id).onchange = () => {
      try { localStorage.setItem(key, get(id).value); } catch {}
      RoomscapeAudio.play("click");
    };
  }
  function refresh() {
    choose(RoomscapeCast.selected(), false);
    try {
      for (const [id, key] of Object.entries(prefs)) {
        const value = localStorage.getItem(key);
        if ([...get(id).options].some(o => o.value === value)) get(id).value = value;
      }
      if ((localStorage.getItem("roomscape-sfx-enabled") !== "off") !== RoomscapeAudio.enabled) RoomscapeAudio.setEnabled(!RoomscapeAudio.enabled);
    } catch {}
    soundUI();
  }
  refresh();
  window.addEventListener("pageshow", refresh);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => {
      if (!document.hidden && !document.querySelector("dialog[open]")) draw(performance.now() / 470);
    }, 100);
  }
})();
