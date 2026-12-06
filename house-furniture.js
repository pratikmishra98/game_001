const RoomscapeHouse = (() => {
  const { ink, block, line, disc, drawCanvas } = RoomscapePropArt;
  const shade = "#302b3940";
  const wood = "#b78056";
  const oak = "#e2b381";
  const walnut = "#735347";
  const cream = "#f5e7ca";
  const linen = "#d9ccb4";
  const teal = "#5d9189";
  const rust = "#b9685c";
  const brass = "#f2c580";
  const porcelain = "#dce8e5";
  const metal = "#95aaa8";

  function bed(ctx, twin = false) {
    const width = twin ? 72 : 102;
    const color = twin ? teal : rust;
    block(ctx, 5, 6, width - 5, 139, 7, shade, null);
    block(ctx, 3, 6, width - 8, 136, 7, walnut);
    block(ctx, 3, 2, width - 8, 22, 5, wood);
    line(ctx, 10, 7, width - 12, 7, oak, 2);
    block(ctx, 8, 20, width - 18, 115, 7, linen);
    block(ctx, 8, 16, width - 18, 113, 7, cream);
    const pillowWidth = twin ? 40 : 35;
    for (const x of twin ? [15] : [12, 51]) {
      block(ctx, x, 22, pillowWidth, 24, 7, "#fff3d9");
      line(ctx, x + 6, 27, x + pillowWidth - 6, 27, "#e5d0b1");
    }
    block(ctx, 8, 47, width - 18, 83, 6, color);
    block(ctx, 8, 47, width - 18, 12, 3, twin ? "#99b6a1" : "#e6a58b");
    for (const x of [16, width - 18]) line(ctx, x, 65, x, 124, twin ? "#45736e" : "#93574f");
    line(ctx, 13, 115, width - 15, 115, "#e4c592", 2);
    line(ctx, 12, 120, width - 14, 120, "#e4c592", 1);
    block(ctx, 4, 130, width - 10, 10, 3, wood);
  }

  function plant(ctx) {
    disc(ctx, 18, 33, 14, 8, shade, null);
    block(ctx, 7, 23, 18, 15, 5, "#aa7160");
    disc(ctx, 16, 24, 10, 5, "#5b5344");
    for (const [x, y, rx, ry, color] of [
      [10, 16, 8, 6, "#5a8266"], [21, 15, 8, 7, "#568572"],
      [15, 11, 6, 8, "#85a777"], [24, 9, 5, 6, "#6e956e"], [8, 8, 5, 5, "#779f70"]
    ]) disc(ctx, x, y, rx, ry, color);
    line(ctx, 16, 23, 16, 12, "#425e50");
    line(ctx, 8, 27, 24, 27, "#d99b79", 2);
  }

  function lamp(ctx, x, y) {
    disc(ctx, x, y + 6, 6, 3.1, "#876c54");
    line(ctx, x, y - 2, x, y + 5, walnut, 2);
    disc(ctx, x, y - 2, 7, 5, brass);
    line(ctx, x - 3, y - 3, x + 3, y - 3, cream);
  }

  function drawers(ctx, x, y, width, height, columns = 1) {
    block(ctx, x + 2, y + 4, width, height, 4, shade, null);
    block(ctx, x, y + 2, width, height, 4, walnut);
    block(ctx, x, y, width, height * .52, 4, oak);
    line(ctx, x + 5, y + 3, x + width - 5, y + 3, cream);
    const drawerWidth = (width - 6) / columns;
    for (let col = 0; col < columns; col++) {
      const left = x + 3 + col * drawerWidth;
      block(ctx, left, y + height * .58, drawerWidth - 2, height * .32, 2, wood, null);
      line(ctx, left + drawerWidth / 2 - 3, y + height * .7, left + drawerWidth / 2 + 2, y + height * .7, brass, 2);
    }
  }

  function nightstand(ctx) {
    drawers(ctx, 2, 4, 34, 30);
    lamp(ctx, 13, 12);
    block(ctx, 22, 7, 9, 8, 1.5, teal);
  }

  function dresser(ctx) {
    drawers(ctx, 2, 4, 75, 38, 3);
    block(ctx, 10, 7, 18, 12, 2, teal);
    line(ctx, 11, 15, 26, 15, cream);
    disc(ctx, 63, 13, 6, 4.2, rust);
    disc(ctx, 63, 12, 3.2, 2.4, "#f2ac87", null);
  }

  function desk(ctx) {
    drawers(ctx, 2, 4, 86, 37, 2);
    block(ctx, 18, 9, 25, 13, 2, teal);
    block(ctx, 20, 9, 21, 10, 1, cream);
    line(ctx, 31, 10, 31, 18, "#bd9c7c");
    lamp(ctx, 70, 14);
  }

  function sofa(ctx, chair = false) {
    const width = chair ? 61 : 168;
    block(ctx, 3, 7, width - 4, 58, 11, shade, null);
    block(ctx, 2, 3, width - 6, 58, 11, "#365c56");
    block(ctx, 8, 3, width - 18, 21, 7, teal);
    line(ctx, 13, 8, width - 15, 8, "#99c0a5", 2);
    const cushions = chair ? 1 : 3;
    const cushionWidth = (width - 25) / cushions;
    for (let i = 0; i < cushions; i++) {
      block(ctx, 11 + i * cushionWidth, 24, cushionWidth - 1, 27, 6, "#74a298");
    }
    for (const x of [2, width - 16]) block(ctx, x, 14, 12, 40, 5, "#588279");
    block(ctx, 10, 51, width - 22, 8, 3, "#456c62");
    block(ctx, 16, 11, 17, 16, 4, brass);
    line(ctx, 20, 14, 29, 14, cream);
    if (!chair) {
      block(ctx, width - 42, 14, 23, 16, 4, rust);
      line(ctx, width - 36, 18, width - 23, 18, "#edaa88");
    }
  }

  function rug(ctx, color = "#9b615d") {
    block(ctx, 4, 2, 112, 70, 6, color, null);
    block(ctx, 9, 7, 102, 60, 4, "#ffffff20", null);
    for (const y of [8, 13, 61, 66]) line(ctx, 10, y, 110, y, "#e8bc95", 1.3);
    for (let y = 9; y <= 65; y += 4) {
      line(ctx, 1, y, 4, y, linen);
      line(ctx, 116, y, 119, y, linen);
    }
    for (const x of [36, 60, 84]) {
      ctx.beginPath();
      ctx.moveTo(x, 25);
      ctx.lineTo(x + 10, 37);
      ctx.lineTo(x, 49);
      ctx.lineTo(x - 10, 37);
      ctx.closePath();
      ctx.strokeStyle = "#e8bc956e";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  function coffeeTable(ctx) {
    block(ctx, 3, 7, 82, 36, 15, shade, null);
    block(ctx, 2, 5, 82, 35, 15, walnut);
    block(ctx, 2, 2, 82, 32, 14, oak);
    line(ctx, 15, 8, 70, 8, cream, 2);
    block(ctx, 22, 12, 20, 13, 2, teal);
    line(ctx, 25, 21, 39, 21, cream);
    disc(ctx, 58, 19, 8, 5, cream);
    disc(ctx, 58, 17, 4.7, 3.6, rust);
  }

  function television(ctx) {
    drawers(ctx, 2, 9, 150, 31, 3);
    block(ctx, 37, 2, 77, 26, 3, "#28343f");
    block(ctx, 41, 5, 69, 19, 2, "#435a67", null);
    line(ctx, 45, 18, 66, 7, "#69838b", 2);
    disc(ctx, 109, 23, 1.4, 1.1, "#afd09b", null);
    block(ctx, 20, 14, 9, 9, 2, rust);
    block(ctx, 125, 14, 13, 4, 1, "#354751");
  }

  function bookcase(ctx) {
    block(ctx, 3, 5, 89, 33, 5, shade, null);
    block(ctx, 2, 2, 89, 33, 4, walnut);
    block(ctx, 5, 5, 83, 8, 2, oak);
    for (let i = 0; i < 9; i++) {
      block(ctx, 8 + i * 8.6, 16 + i % 3, 7, 13 - i % 3, 1, [teal, rust, brass, linen][i % 4]);
    }
    line(ctx, 5, 31, 88, 31, wood, 3);
  }

  function supplyShelf(ctx) {
    drawers(ctx, 2, 5, 87, 40, 2);
    block(ctx, 9, 7, 23, 18, 3, "#8b9c82");
    block(ctx, 11, 9, 19, 5, 2, "#a9b8a0");
    block(ctx, 39, 10, 22, 16, 3, "#c58d64");
    line(ctx, 43, 14, 57, 14, cream, 2);
    block(ctx, 66, 8, 14, 17, 3, "#6e8d96");
    line(ctx, 69, 12, 76, 12, porcelain);
  }

  function bathtub(ctx) {
    block(ctx, 4, 6, 46, 100, 16, shade, null);
    block(ctx, 2, 2, 46, 101, 16, porcelain);
    block(ctx, 7, 10, 36, 84, 14, "#94b7b9", "#719098");
    block(ctx, 10, 16, 30, 74, 12, "#b8d5d4", null);
    disc(ctx, 25, 85, 3, 2.5, "#6d9194");
    line(ctx, 25, 6, 25, 16, "#587781", 5);
    line(ctx, 25, 6, 25, 16, "#d3e5df", 2.3);
    block(ctx, 35, 70, 12, 18, 3, "#d6aa7f");
    line(ctx, 37, 83, 45, 83, cream);
  }

  function vanity(ctx) {
    drawers(ctx, 2, 9, 53, 33, 2);
    block(ctx, 2, 4, 53, 24, 4, porcelain);
    disc(ctx, 28, 17, 19, 8.5, "#a9c8c7", "#709696");
    disc(ctx, 28, 19, 3, 2, "#63838a", null);
    line(ctx, 28, 8, 28, 14, "#6c8c90", 4.5);
    line(ctx, 28, 8, 28, 14, porcelain, 2);
    block(ctx, 46, 7, 5, 6, 1.5, rust);
  }

  function toilet(ctx) {
    disc(ctx, 20, 32, 16, 12, shade, null);
    block(ctx, 4, 3, 29, 15, 4, porcelain);
    line(ctx, 26, 7, 29, 7, metal, 2);
    disc(ctx, 18, 28, 13, 15, porcelain);
    disc(ctx, 18, 28, 8.5, 10, "#94b9bc", "#6c8d95");
    disc(ctx, 18, 30, 5, 5, "#bcd6d3", null);
  }

  function washer(ctx, dryer = false) {
    block(ctx, 4, 5, 54, 56, 6, shade, null);
    block(ctx, 2, 2, 54, 56, 6, dryer ? "#d6c2a5" : porcelain);
    block(ctx, 5, 6, 48, 11, 3, cream);
    block(ctx, 9, 9, 14, 4, 1, "#516d73");
    disc(ctx, 45, 11, 3.8, 3.8, dryer ? rust : teal);
    disc(ctx, 29, 36, 16, 15, "#576f79");
    disc(ctx, 29, 36, 12, 11, dryer ? "#9a806a" : "#88b3be");
    line(ctx, 22, 35, 28, 30, dryer ? "#bd9b82" : "#cae0dc", 2.4);
  }

  function laundryBasket(ctx) {
    disc(ctx, 24, 31, 22, 11, shade, null);
    block(ctx, 3, 10, 43, 27, 10, wood);
    for (const y of [23, 28, 33]) line(ctx, 8, y, 40, y, "#8a6b55");
    disc(ctx, 24, 14, 21, 10, oak);
    disc(ctx, 24, 14, 16, 7, "#99765c");
    block(ctx, 13, 8, 17, 11, 4, cream);
    block(ctx, 21, 11, 14, 10, 4, teal);
  }

  const furniture = [
    ["bed", "Double bed", 102, 146, bed, [.03, .10, .92, .96]],
    ["twin-bed", "Guest bed", 72, 146, ctx => bed(ctx, true), [.04, .10, .89, .96]],
    ["nightstand", "Bedside table with lamp", 40, 39, nightstand, [.05, .10, .90, .87]],
    ["dresser", "Dresser", 80, 47, dresser, [.03, .09, .96, .89]],
    ["desk", "Writing desk", 92, 48, desk, [.03, .09, .94, .86]],
    ["plant", "Potted plant", 34, 42, plant, [.20, .49, .77, .91]],
    ["sofa", "Sofa", 168, 67, sofa, [.02, .06, .97, .91]],
    ["armchair", "Armchair", 61, 67, ctx => sofa(ctx, true), [.04, .06, .91, .91]],
    ["rug", "Woven rug", 120, 74, rug],
    ["blue-rug", "Blue woven rug", 120, 74, ctx => rug(ctx, "#597c81")],
    ["coffee-table", "Coffee table", 88, 45, coffeeTable, [.05, .10, .93, .88]],
    ["television", "TV and media cabinet", 156, 45, television, [.02, .19, .98, .89]],
    ["bookcase", "Bookcase", 96, 40, bookcase, [.03, .05, .95, .88]],
    ["supply-shelf", "Supply cabinet", 94, 49, supplyShelf, [.03, .10, .95, .92]],
    ["bathtub", "Bathtub", 52, 107, bathtub, [.04, .03, .92, .96]],
    ["vanity", "Bathroom vanity", 58, 47, vanity, [.04, .10, .95, .90]],
    ["toilet", "Toilet", 38, 46, toilet, [.12, .07, .86, .93]],
    ["washer", "Washing machine", 60, 63, washer, [.04, .04, .93, .92]],
    ["dryer", "Tumble dryer", 60, 63, ctx => washer(ctx, true), [.04, .04, .93, .92]],
    ["laundry-basket", "Laundry basket", 49, 42, laundryBasket, [.08, .21, .91, .89]]
  ];

  function createAssets() {
    return furniture.map(([id, name, width, height, draw, footprint]) => {
      const canvas = drawCanvas(width, height, draw);
      const [left, top, right, bottom] = footprint || [];
      return {
        id: `house-${id}`, name, canvas, width: canvas.width, height: canvas.height,
        defaultSize: { width, height }, collidable: Boolean(footprint),
        carryable: id === "plant",
        collider: footprint && { type: "polygon", points: [[left, top], [right, top], [right, bottom], [left, bottom]] }
      };
    });
  }

  function createPottyTexture() {
    return drawCanvas(36, 29, ctx => {
      disc(ctx, 18, 24, 16, 4, shade, null);
      disc(ctx, 18, 20, 14, 7, "#915939");
      disc(ctx, 19, 15, 10.5, 6, "#ad6e46");
      disc(ctx, 20, 9, 6.5, 4.8, "#c78a5b");
      line(ctx, 18, 6, 21, 5, "#e6b888", 1.8);
    });
  }

  function createStinkTexture() {
    return drawCanvas(24, 25, ctx => {
      ctx.strokeStyle = "#88a94f";
      ctx.lineWidth = 2.5;
      for (const [x, y] of [[6, 8], [15, 3]]) {
        ctx.beginPath();
        ctx.moveTo(x, y + 15);
        ctx.bezierCurveTo(x - 7, y + 9, x + 6, y + 6, x, y);
        ctx.stroke();
      }
    });
  }

  return { createAssets, createPottyTexture, createStinkTexture };
})();
