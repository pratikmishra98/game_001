(() => {
  const lan = RoomscapeLan;
  const byId = id => document.getElementById(id);
  const fighter = byId("fighter");
  for (const person of RoomscapeCast.lineup) fighter.add(new Option(person.name, person.id));
  fighter.value = RoomscapeCast.selected().id;
  fighter.addEventListener("change", () => RoomscapeCast.select(fighter.value));
  const entry = byId("entry");
  const room = byId("room");
  const name = byId("player-name");
  const code = byId("room-input");
  const roster = byId("roster");
  const notice = byId("notice");
  const start = byId("start");
  const enter = byId("enter");
  const leave = byId("leave");
  const invite = byId("invite-link");
  const inviteQr = byId("invite-qr");
  const inviteQrImage = byId("invite-qr-image");
  let inviteBase = location.href;
  let current, working = false, navigating = false, rosterKey = "";

  const linkedCode = new URLSearchParams(location.search).get("code");
  if (linkedCode && /^[a-z0-9]{6}$/i.test(linkedCode)) {
    code.value = linkedCode.toUpperCase();
    byId("host-form").before(byId("join-form"));
  }
  name.value = sessionStorage.getItem("roomscape.lan.name") || "";

  function message(text = "") {
    notice.textContent = text;
    notice.hidden = !text;
  }
  message(sessionStorage.getItem("roomscape.lan.notice") || "");
  sessionStorage.removeItem("roomscape.lan.notice");

  function openHouse() {
    navigating = true;
    location.replace("play.html?lan&fighter=" + fighter.value);
  }

  function appendButton(row, label, id, action, player) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-label", `${label} ${player}`);
    button.addEventListener("click", () => run(action, { id }));
    row.append(button);
  }

  function renderInviteQr(url, host) {
    const { hostname, href } = url;
    const localOnly = hostname === "localhost" || hostname.endsWith(".localhost")
      || hostname === "[::1]" || hostname.startsWith("127.");
    inviteQr.hidden = !host || localOnly || typeof globalThis.qrcode !== "function";
    if (inviteQr.hidden || inviteQrImage.dataset.url === href) return;

    const qr = globalThis.qrcode(0, "M");
    qr.addData(href);
    qr.make();
    inviteQrImage.src = qr.createDataURL(6, 24);
    inviteQrImage.dataset.url = href;
  }

  function render(state) {
    current = state;
    entry.hidden = Boolean(state);
    room.hidden = !state;
    if (!state) return;
    const { you, members, started } = state;
    const approved = members.filter(player => player.approved);
    byId("room-code").textContent = state.code;
    byId("player-count").textContent = `${approved.length} / ${state.maxPlayers}`;
    const url = new URL(inviteBase);
    url.search = new URLSearchParams({ code: state.code });
    if (invite.value !== url.href) invite.value = url.href;
    renderInviteQr(url, you.host);
    start.hidden = !you.host || started;
    enter.hidden = !you.approved || !started;
    leave.textContent = you.host ? "Close room" : "Leave room";
    const roomStatus = byId("room-status");
    const text = !you.approved ? "Waiting for host approval."
      : started ? "The house is open for free roam."
      : you.host ? "Start when your players are ready." : "Waiting for the host to start.";
    if (roomStatus.textContent !== text) roomStatus.textContent = text;

    const nextKey = JSON.stringify(members);
    if (nextKey !== rosterKey) {
      rosterKey = nextKey;
      roster.replaceChildren(...members.map(player => {
        const row = document.createElement("li");
        const dot = document.createElement("canvas");
        dot.className = "player-dot";
        dot.width = dot.height = 112;
        const person = RoomscapeCast.find(player.fighter);
        dot.title = person.name;
        dot.setAttribute("aria-label", person.name);
        RoomscapeCast.artist(person.id).preview(dot, true);
        dot.style.setProperty("--player-color", `#${lan.colors[player.slot].toString(16)}`);
        const playerName = document.createElement("strong");
        playerName.className = "player-name";
        playerName.textContent = player.name + (you.id === player.id ? " (you)" : "");
        const status = document.createElement("span");
        status.className = "player-state";
        status.textContent = (player.host ? "Host · " : "") + (player.inside ? "In house" : player.approved ? "In lobby" : "Pending");
        row.append(dot, playerName, status);
        if (you.host && !player.approved) {
          appendButton(row, "Approve", player.id, "approve", player.name);
          appendButton(row, "Decline", player.id, "decline", player.name);
        }
        return row;
      }));
    }
    if (you.approved && started && !you.entered) openHouse();
  }

  async function run(action, data) {
    if (navigating || (working && action === "state")) return;
    if (working) {
      // A brief roster refresh should never swallow a button press.
      queued = { action, data };
      return;
    }
    working = true;
    try {
      const response = await lan.request(action, data);
      if (action === "leave") {
        lan.save(null);
        render(null);
      } else {
        if (response.token) lan.save(response.token);
        render(response);
      }
      message();
    } catch (error) {
      if (error.status === 401) {
        lan.save(null);
        render(null);
      }
      message(error.message);
    } finally {
      working = false;
      if (queued) {
        const next = queued;
        queued = null;
        run(next.action, next.data);
      }
    }
  }
  let queued = null;

  for (const action of ["host", "join"]) {
    byId(`${action}-form`).addEventListener("submit", event => {
      event.preventDefault();
      if (!name.reportValidity()) return;
      sessionStorage.setItem("roomscape.lan.name", name.value.trim());
      run(action, { fighter: fighter.value, name: name.value, code: code.value, approval: byId("approval").checked });
    });
  }
  start.addEventListener("click", () => run("start", {}));
  enter.addEventListener("click", openHouse);
  leave.addEventListener("click", () => run("leave", {}));
  byId("copy-link").addEventListener("click", async () => {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(invite.value);
      else {
        invite.select();
        if (!document.execCommand("copy")) throw new Error();
      }
      byId("copy-link").textContent = "Copied";
      setTimeout(() => { byId("copy-link").textContent = "Copy"; }, 1200);
    } catch {
      invite.select();
      message("Select and copy the invite link.");
    }
  });
  lan.request("config").then(({ inviteBase: url }) => {
    if (url) inviteBase = url;
    if (current && !navigating) render(current);
  }).catch(error => { if (!lan.hasSession()) message(error.message); });
  function refresh() {
    if (lan.hasSession()) run("state", { fighter: fighter.value });
  }
  refresh();
  setInterval(refresh, 700);
})();
