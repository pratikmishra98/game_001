const RoomscapeKitchen = (() => {
  const { ink, block, line, disc, drawCanvas } = RoomscapePropArt;
  const shadow = "#2a25323c";
  const cabinet = "#67897e";
  const cabinetSide = "#4a6961";
  const enamel = "#f3e3c6";
  const metal = "#a9bfbd";
  const metalShade = "#698489";
  const brass = "#f0c176";

  function fridge(ctx) {
    block(ctx, 5, 8, 60, 74, 8, shadow, null);
    block(ctx, 3, 5, 59, 74, 8, "#98605b");
    block(ctx, 3, 3, 59, 69, 8, "#d58876");
    block(ctx, 7, 8, 50, 18, 5, "#ecaf95", null);
    line(ctx, 5, 28, 60, 28, "#805452", 2.5);
    block(ctx, 12, 16, 5, 8, 2, enamel);
    block(ctx, 12, 35, 5, 21, 2, enamel);
    block(ctx, 35, 40, 14, 11, 1.5, "#fae3af");
    disc(ctx, 42, 40, 2.8, 2.4, "#729290");
    line(ctx, 38, 45, 46, 45, "#b38666");
    line(ctx, 38, 48, 43, 48, "#b38666");
  }

  function openFridge(ctx) {
    fridge(ctx);
    block(ctx, 8, 30, 49, 40, 3, "#5e7e81");
    block(ctx, 11, 33, 43, 34, 2, "#d3e9dc", null);
    line(ctx, 12, 50, 54, 50, "#91aeb1", 2.3);
    block(ctx, 12, 58, 42, 8, 2, "#a9c6bf", null);
    block(ctx, 51, 29, 12, 45, 3, "#bf7769");
    line(ctx, 57, 35, 57, 65, "#f5b69a", 2.8);
  }

  function stove(ctx, open = false) {
    block(ctx, 3, 7, 76, 59, 5, shadow, null);
    block(ctx, 1, 4, 77, 59, 5, "#96948b");
    block(ctx, 1, 3, 77, 43, 5, enamel);
    block(ctx, 8, 8, 63, 32, 4, "#35454e");
    for (const [x, y, radius] of [[23, 18, 8], [25, 32, 5], [56, 18, 6], [55, 31, 7]]) {
      disc(ctx, x, y, radius, radius * .68, "#26353c", "#7c9596");
      disc(ctx, x, y, radius * .52, radius * .31, "#35454e", "#62797d");
    }
    // The cooker lid sits beside the pot when opened.
    line(ctx, 12, 19, 38, 19, ink, 4);
    disc(ctx, 25, 20, 11, 8, "#b08246");
    disc(ctx, 25, 15, 11, 7, open ? "#744736" : brass);
    if (open) {
      disc(ctx, 45, 22, 9, 5.5, brass);
      disc(ctx, 25, 15, 7, 3.5, "#d69b59", null);
      line(ctx, 43, 20, 47, 20, ink, 2.3);
    } else {
      line(ctx, 22, 11, 28, 11, ink, 2.3);
    }
    block(ctx, 6, 49, 66, 11, 2, "#3a484d");
    line(ctx, 16, 51, 63, 51, "#cad0c6", 2);
    for (const x of [27, 35, 43, 51]) disc(ctx, x, 43, 2.3, 2, "#a1846c");
  }

  function sink(ctx) {
    block(ctx, 3, 7, 96, 58, 5, shadow, null);
    block(ctx, 1, 4, 97, 58, 5, cabinetSide);
    block(ctx, 2, 7, 95, 37, 4, "#ece2cc");
    line(ctx, 8, 40, 91, 40, "#bfad95");
    block(ctx, 15, 12, 39, 25, 6, metalShade);
    block(ctx, 20, 15, 29, 17, 5, metal, null);
    disc(ctx, 34, 25, 2.5, 2, "#516f75", null);
    line(ctx, 34, 8, 34, 16, "#547781", 5.4);
    line(ctx, 34, 8, 34, 16, "#c9dedd", 2.6);
    block(ctx, 65, 12, 23, 24, 3, "#b9c8bb", "#6d8988");
    for (const x of [69, 73, 77, 81, 85]) line(ctx, x, 16, x, 32, "#829e97");
    block(ctx, 55, 13, 6, 10, 2, "#d78d72");
    line(ctx, 58, 13, 58, 10, enamel, 2.2);
    for (const x of [7, 51]) {
      block(ctx, x, 46, 40, 12, 2, cabinet, null);
      line(ctx, x + 14, 49, x + 26, 49, "#f2d19e", 2);
    }
  }

  function prepIsland(ctx) {
    block(ctx, 7, 9, 118, 51, 8, shadow, null);
    block(ctx, 5, 8, 116, 48, 7, cabinetSide);
    block(ctx, 2, 3, 121, 41, 7, "#d8a46d");
    block(ctx, 6, 7, 113, 30, 5, "#eac08e", null);
    line(ctx, 9, 11, 114, 11, "#f3d8ab");
    line(ctx, 10, 39, 115, 39, "#ae7f58");
    for (const x of [12, 50, 88]) {
      block(ctx, x, 46, 26, 7, 2, cabinet, null);
      line(ctx, x + 8, 48, x + 18, 48, brass, 1.8);
    }
    block(ctx, 33, 15, 37, 19, 4, "#ac7e57");
    disc(ctx, 38, 20, 1.5, 1.5, "#e4b480", null);
  }

  function runner(ctx) {
    block(ctx, 1, 2, 56, 19, 5, "#a5635e", "#884f51");
    block(ctx, 4, 5, 50, 13, 3, "#bf8478", null);
    line(ctx, 8, 8, 50, 8, "#edba9b", 1);
    line(ctx, 8, 15, 50, 15, "#edba9b", 1);
  }

  const fixtures = [
    { id: "kitchen-fridge", name: "Fridge", width: 66, height: 83, draw: fridge, open: openFridge, footprint: [.05, .06, .93, .95] },
    { id: "kitchen-stove", name: "Stove", width: 80, height: 67, draw: stove, open: (ctx) => stove(ctx, true), footprint: [.02, .05, .97, .94] },
    { id: "kitchen-sink", name: "Sink and cabinets", width: 100, height: 67, draw: sink, footprint: [.02, .06, .98, .93] },
    { id: "kitchen-island", name: "Prep island", width: 126, height: 61, draw: prepIsland, footprint: [.03, .06, .97, .91] },
    { id: "kitchen-runner", name: "Kitchen mat", width: 58, height: 23, draw: runner }
  ];

  function createAssets() {
    return fixtures.map(({ id, name, width, height, draw, open, footprint }) => {
      const canvas = drawCanvas(width, height, draw);
      const [left, top, right, bottom] = footprint || [];
      return {
        id, name, canvas, width: canvas.width, height: canvas.height,
        inUseCanvas: open && drawCanvas(width, height, open),
        defaultSize: { width, height },
        collidable: Boolean(footprint),
        collider: footprint && {
          type: "polygon", points: [[left, top], [right, top], [right, bottom], [left, bottom]]
        }
      };
    });
  }

  const foods = {
    apple: "Apple",
    sandwich: "Sandwich",
    bread: "Bread roll",
    stew: "Hot stew",
    chicken: "Roast chicken leg",
    banana: "Banana",
    orange: "Orange wedges",
    cupcake: "Berry cupcake",
    milk: "Milk"
  };

  const snacks = ["apple", "sandwich", "bread", "orange", "cupcake"];

  function drawFood(ctx, kind, portion = 1) {
    switch (kind) {
      case "apple":
        disc(ctx, -2, 1, 5, 5.7, "#c75856");
        disc(ctx, 2.6, 1, 3.8 * portion, 5.5, "#e57d67");
        line(ctx, 0, -3, 1, -7, "#684532", 1.6);
        disc(ctx, 3.5, -6, 3.1, 1.6, "#87a65d", "#536943");
        break;
      case "sandwich":
        block(ctx, -8, -2, 16 * portion, 8, 2.2, "#ac703d");
        block(ctx, -8, -1, 16 * portion, 4, 1, "#81a55a", null);
        block(ctx, -8, -6, 16 * portion, 7, 3, "#f1c88c");
        line(ctx, -5, -4, -2, -4, "#ad764a");
        break;
      case "bread":
        disc(ctx, 0, 0, 8 * portion, 5.7, "#ca8f50");
        disc(ctx, -1, -1, 5 * portion, 3.6, "#eab575", null);
        line(ctx, -3, 0, -1, -3, "#a86b43");
        break;
      case "stew":
        disc(ctx, 0, 1, 9, 6, "#d6a586");
        disc(ctx, 0, -1, 8, 4.7, "#f3d9a9");
        disc(ctx, 0, -1, 5.8 * portion, 3, "#b96944", null);
        if (portion > .5) disc(ctx, -1.8, -1.8, 2.2, 1.3, "#e4b357", null);
        break;
      case "chicken":
        line(ctx, 2, -1, 7, 5, "#f6e4c2", 3.6);
        disc(ctx, 8, 4, 2.2, 2.3, "#f6e4c2", "#9e7659");
        disc(ctx, 6.7, 6, 2.2, 2.2, "#f6e4c2", "#9e7659");
        disc(ctx, -2, -2, 6.4 * portion, 5.6, "#a85b40");
        disc(ctx, -3, -3, 4.4 * portion, 3.8, "#d48755", null);
        line(ctx, -4, -5, -1.5, -4.5, "#efab76", 1.2);
        break;
      case "banana":
        ctx.save();
        ctx.scale(.63 + .37 * portion, 1);
        ctx.beginPath();
        ctx.moveTo(-8, -5);
        ctx.quadraticCurveTo(-3, 2, 4, 0);
        ctx.quadraticCurveTo(8, -1, 8, -5);
        ctx.lineTo(10, -3);
        ctx.quadraticCurveTo(10, 4, 4, 6);
        ctx.quadraticCurveTo(-3, 8, -9, 0);
        ctx.closePath();
        ctx.fillStyle = "#f1c353";
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        line(ctx, -8, -5, -8.5, -6.5, "#796344", 1.8);
        line(ctx, -3, 3, 2, 4, "#fff0a1", 1.3);
        ctx.restore();
        break;
      case "orange":
        disc(ctx, 2, 1, 7, 5, "#e58f43");
        disc(ctx, 2, .3, 5.5, 3.5, "#ffd18a", null);
        if (portion > .5) {
          disc(ctx, -3, -1.7, 5.3, 4.2, "#e58f43");
          disc(ctx, -3, -2, 4, 3, "#ffc56a", null);
          line(ctx, -3, -2, -6, -3, "#fff1c0", 1);
          line(ctx, -3, -2, -1.7, -4, "#fff1c0", 1);
        }
        break;
      case "cupcake":
        block(ctx, -6 * portion, 0, 12 * portion, 7, 2.5, "#a9694e");
        disc(ctx, 0, -1, 7 * portion, 3.5, "#e29ca9");
        disc(ctx, 0, -3.5, 5 * portion, 2.8, "#ffc6c5", null);
        if (portion > .5) disc(ctx, 1, -6, 2.3, 2.3, "#a64868");
        break;
      case "milk":
        block(ctx, -4.8, -5, 9.6, 13, 2.7, "#e1edf3");
        block(ctx, -3, -8, 6, 4, 1.6, "#f9f1dc");
        block(ctx, -3.1, -9, 6.2, 2.7, 1, "#79b4cc");
        block(ctx, -3.8, 0, 7.6, 4, 1, "#7aaec8", null);
        break;
    }
  }

  function createFoodTexture(kind) {
    return drawCanvas(22, 24, (ctx) => {
      ctx.translate(11, 13);
      drawFood(ctx, kind);
    });
  }

  function shuffle(values) {
    const shuffled = [...values];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function stock(fixtures) {
    const spots = [], milkSpots = [];
    const cookerMeal = Math.random() < .5 ? "stew" : "chicken";
    const islandMeal = cookerMeal === "stew" ? "chicken" : "stew";
    for (const fixture of fixtures) {
      const add = (kind, point, approaches, openLabel) => spots.push({ kind, point, approaches, fixture, openLabel });
      switch (fixture.assetId) {
        case "kitchen-fridge":
          add(shuffle(snacks)[0], [.44, .52], [[.5, 1.21]], "Open fridge");
          break;
        case "kitchen-stove":
          add(cookerMeal, [.31, .22], [[.37, 1.32]], "Open cooker");
          break;
        case "kitchen-island": {
          const dishes = shuffle(["banana", islandMeal, ...shuffle(snacks).slice(0, 3)]);
          add(dishes[0], [.12, .24], [[.12, -.08]]);
          add(dishes[1], [.14, .56], [[.14, 1.27]]);
          for (const [i, x] of [.34, .52, .83].entries()) {
            add(dishes[i + 2], [x, .36], [[x, -.08], [x, 1.27]]);
          }
          milkSpots.push({ fixture, point: [.93, .57], approaches: [[1.15, .85], [.93, 1.27]] });
          break;
        }
        case "kitchen-sink":
          for (const x of [.60, .76, .91]) {
            milkSpots.push({ fixture, point: [x, .43], approaches: [[x, 1.31]] });
          }
          break;
      }
    }
    for (const spot of shuffle(milkSpots).slice(0, 3)) spots.push({ ...spot, kind: "milk" });
    return spots;
  }

  return { createAssets, stock, foods, drawFood, createFoodTexture };
})();
