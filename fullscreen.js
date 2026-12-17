(() => {
  const root = document.documentElement;
  const button = document.getElementById("fullscreen-toggle");
  const help = document.getElementById("fullscreen-help");
  const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches ||
    matchMedia("(display-mode: fullscreen)").matches;
  if (installed) return;

  const enter = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const supported = enter && exit && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
  const active = () => document.fullscreenElement || document.webkitFullscreenElement;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function explain() {
    help.textContent = ios
      ? "For fullscreen, open the lobby in Safari. Tap Share → Add to Home Screen, enable Open as Web App, then launch Roomscape from the Home Screen."
      : "Fullscreen is unavailable in this browser. Try opening the game directly in a browser tab.";
    help.hidden = false;
  }
  if (!supported) {
    explain();
    return;
  }

  function update() {
    button.hidden = false;
    button.textContent = active() ? "Exit fullscreen" : "Enter fullscreen";
    help.hidden = true;
  }
  async function toggle() {
    window.removeEventListener("pointerup", firstPlay, true);
    try {
      if (active()) await exit.call(document);
      else await enter.call(root, { navigationUI: "hide" });
    } catch {
      explain();
    }
  }
  // Fullscreen needs a user gesture. Leave navigation and menu taps alone.
  function firstPlay(event) {
    if (event.button !== 0 || !event.target.closest("main, #move-stick, #character-actions")) return;
    if (!active()) toggle();
  }
  window.addEventListener("pointerup", firstPlay, true);
  button.addEventListener("click", toggle);
  for (const type of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(type, update);
  for (const type of ["fullscreenerror", "webkitfullscreenerror"]) document.addEventListener(type, explain);
  update();
})();
