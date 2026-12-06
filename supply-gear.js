const RoomscapeSupply = (() => {
  const { ink, block, line, disc, drawCanvas } = RoomscapePropArt;
  const gear = {
    cushion: { name: "Cushion shield", action: "Raise cushion shield" },
    slippers: { name: "Spring slippers", action: "Dash with spring slippers" },
    pod: { name: "Puff pod", action: "Launch puff pod" },
    protection: { name: "Protection Pack", action: "Use Protection Pack" },
    tapasya: { name: "Tapasya Pack", action: "Begin Tapasya" },
    "long-slap": { name: "Long Slap", action: "Use Long Slap" },
    knife: { name: "Kitchen knife", action: "Throw kitchen knife (R). Drag to aim." }
  };
  const tapasyaPowers = [
    { kind: "protection", description: "Catch a nearby opponent in a cartoon dust-cloud scuffle." },
    { kind: "long-slap", description: "Your next Slap stretches your sleeve to reach a rival across the room." }
  ];

  function bin(ctx) {
    block(ctx, 4, 6, 55, 35, 5, "#2a25323c", null);
    block(ctx, 2, 3, 55, 35, 5, "#805a4b");
    block(ctx, 5, 4, 49, 25, 4, "#9f785e");
    block(ctx, 8, 7, 43, 18, 3, "#594d4a");
    line(ctx, 6, 30, 54, 30, "#d5a478", 2.6);
    block(ctx, 23, 31, 13, 4, 1, "#f1c385");
  }

  function cushion(ctx) {
    block(ctx, 4, 4, 28, 19, 6, "#a16d98");
    block(ctx, 7, 7, 22, 12, 4, "#c28caf", null);
    line(ctx, 10, 17, 26, 17, "#f2bdc4");
    disc(ctx, 18, 12, 2, 1.4, "#efb48a", null);
  }

  function slippers(ctx) {
    for (const [x, y] of [[5, 4], [18, 7]]) {
      line(ctx, x + 2, y + 15, x + 11, y + 15, ink, 4);
      line(ctx, x + 2, y + 14, x + 11, y + 14, "#a7c8cd", 2.3);
      block(ctx, x, y, 13, 12, 4, "#dd8869");
      line(ctx, x + 3, y + 4, x + 9, y + 4, "#f8cb8d", 2);
    }
  }

  function pod(ctx) {
    disc(ctx, 17, 14, 11, 8, "#9db57c");
    disc(ctx, 15, 12, 6, 4.4, "#d2d998", null);
    block(ctx, 23, 8, 7, 10, 2, "#6c8c70");
    line(ctx, 7, 14, 11, 14, "#e7e1ac", 2);
    disc(ctx, 17, 14, 2.7, 2.3, "#6f8d6a");
  }

  function protection(ctx) {
    block(ctx, 6, 4, 24, 20, 3, "#aa70b6");
    line(ctx, 9, 7, 27, 7, "#ecc3f5");
    line(ctx, 9, 21, 27, 21, "#763e8c");
    disc(ctx, 18, 14, 6, 5, "#f8d487");
    line(ctx, 15.5, 14, 20.5, 14, "#936542", 1.3);
  }

  function tapasya(ctx) {
    block(ctx, 5, 4, 26, 20, 4, "#d68b48");
    block(ctx, 8, 7, 20, 14, 3, "#f3c97e", null);
    disc(ctx, 18, 14, 6.7, 6.1, "#518b83");
    line(ctx, 15, 14, 21, 14, "#e0f1c7", 1.5);
    line(ctx, 18, 11, 18, 17, "#e0f1c7", 1.5);
    disc(ctx, 18, 14, 1.1, 1.1, "#fff2b9", null);
  }

  function longSlap(ctx) {
    block(ctx, 3, 11, 21, 8, 4, "#f8ba46");
    disc(ctx, 26, 14, 5, 5.5, "#f4bd94");
    line(ctx, 14, 8, 21, 8, "#f1c385", 1.7);
    line(ctx, 18, 22, 25, 22, "#f1c385", 1.7);
  }

  function knife(ctx) {
    block(ctx, 4, 11.5, 12, 5, 2, "#865d48");
    disc(ctx, 8, 14, .9, .9, "#f5c687", null);
    ctx.beginPath();
    ctx.moveTo(15, 9);
    ctx.lineTo(32, 11);
    ctx.quadraticCurveTo(28, 18, 15, 18);
    ctx.closePath();
    ctx.fillStyle = "#b4ced6";
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    line(ctx, 17, 12, 27, 13, "#eaf5f0", 1.4);
  }

  function createKnifePocketTexture() {
    return drawCanvas(20, 21, (ctx) => {
      ctx.translate(10, 10);
      ctx.rotate(-.49);
      block(ctx, -2.4, -9, 4.8, 10, 2, "#9f674b");
      line(ctx, -.8, -7, -.8, -3, "#f2c392", 1.2);
      block(ctx, -3.6, -1, 7.2, 10, 2, "#3f5765");
      line(ctx, -2, 1.3, 2, 1.3, "#8096a0", 1.2);
    });
  }

  function createScuffleTexture() {
    return drawCanvas(100, 73, (ctx) => {
      const puffs = [[22,40,17],[30,23,16],[47,21,19],[67,24,18],[79,38,17],[66,51,19],[46,53,17],[28,49,16]];
      for (const [x, y, r] of puffs) disc(ctx, x, y, r + 2, r + 2, "#7a718e", null);
      for (const [x, y, r] of puffs) disc(ctx, x, y, r, r, "#ddd7e9", null);
      disc(ctx, 41, 31, 23, 17, "#faf3ff", null);
      disc(ctx, 69, 34, 16, 11, "#eee8f5", null);
      disc(ctx, 42, 53, 20, 10, "#bdb1ce", null);
      disc(ctx, 62, 49, 14, 7, "#d2c8e1", null);
    });
  }

  function createAssets() {
    const canvas = drawCanvas(60, 43, bin);
    return [{
      id: "supply-bin", name: "Supply bin", canvas, width: canvas.width, height: canvas.height,
      defaultSize: { width: 60, height: 43 },
      collider: { type: "polygon", points: [[.03,.08], [.95,.08], [.95,.89], [.03,.89]] }
    }];
  }

  const drawGear = { cushion, slippers, pod, protection, tapasya, "long-slap": longSlap, knife };
  function createGearTexture(kind) {
    return drawCanvas(36, 28, drawGear[kind]);
  }

  return { gear, tapasyaPowers, createAssets, createGearTexture, createScuffleTexture, createKnifePocketTexture };
})();
