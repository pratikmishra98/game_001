globalThis.RoomscapeLan = (() => {
  const key = "roomscape.lan.session";
  const lobbyUrl = "lobby.html";
  const colors = [0xffd166, 0x78c3fb, 0xf69db4, 0xa4e7b0, 0xc6adff, 0xf4ac82, 0x87e0d6, 0xe6ddfa];
  let token = sessionStorage.getItem(key);

  function save(value) {
    token = value;
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  }

  async function request(action, data, keepalive = false) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (data) headers["Content-Type"] = "application/json";
    let response;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    try {
      response = await fetch(`lan/${action}`, {
        method: data ? "POST" : "GET", headers, body: data && JSON.stringify(data), keepalive,
        signal: controller.signal
      });
    } catch {
      throw new Error("Can't reach the LAN server. Check your Wi-Fi and try again.");
    } finally {
      clearTimeout(timeout);
    }
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      throw Object.assign(new Error(result?.error || "Open this page from the Roomscape LAN server."), { status: response.status });
    }
    return result;
  }

  return { lobbyUrl, colors, request, save, hasSession: () => Boolean(token) };
})();
