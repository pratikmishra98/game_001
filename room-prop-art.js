const RoomscapePropArt = (() => {
  const ink = "#1e202c";

  function block(ctx, x, y, width, height, radius, color, outline = ink) {
    const right = x + width, bottom = y + height;
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(right, y, right, bottom, r);
    ctx.arcTo(right, bottom, x, bottom, r);
    ctx.arcTo(x, bottom, x, y, r);
    ctx.arcTo(x, y, right, y, r);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
  }

  function line(ctx, x1, y1, x2, y2, color, width = 1.4) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function disc(ctx, x, y, rx, ry, color, outline = ink) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
  }

  function drawCanvas(width, height, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext("2d");
    ctx.scale(2, 2);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    draw(ctx);
    // Bake a warm top edge and indigo shade into large furniture sprites.
    // Source-atop keeps the transparent margins and contact shadows intact.
    if (width >= 40 || height >= 40) {
      ctx.globalCompositeOperation = "source-atop";
      const light = ctx.createLinearGradient(0, 0, width * .12, height);
      light.addColorStop(0, "#ffdf9921");
      light.addColorStop(.38, "#ffdf9900");
      light.addColorStop(1, "#1b193e39");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, width, height);
    }
    return canvas;
  }

  return { ink, block, line, disc, drawCanvas };
})();
