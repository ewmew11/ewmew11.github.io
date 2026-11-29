/* A tiny pixel critter in Claude orange that paces the bottom-right corner.
 * Frames are drawn as SVG rects from the ASCII rows below. It walks a few
 * steps, idles (breathes and blinks), sometimes turns, and hops on click.
 * Ticks at 8 fps on purpose: the stepped motion is the pixel-art look.
 * Reduced motion: it just sits there, idle.
 */
(() => {
  const TOP = [
    "........O........",
    "..O.....O.....O..",
    "...O...OOO...O...",
    "....OOOOOOOOO....",
    "...OOOOOOOOOOO...",
  ];
  const EYES_OPEN = ["OOOOOODOOODOOOOOO", "...OOODOOODOOO..."];
  const EYES_SHUT = ["OOOOOOOOOOOOOOOOO", "...OOODOOODOOO..."];
  const BODY = ["...OOOOOOOOOOO...", "....OOOOOOOOO...."];
  const LEGS = {
    stand: [".....O.O.O.O.....", ".....O.O.O.O....."],
    a: [".....O.O.O.O.....", ".....O...O......."],
    b: [".....O.O.O.O.....", ".......O...O....."],
  };
  const W = 17, H = 11, PX = 3;
  const COLOR = { O: "#D97757", D: "#1f1a17" };

  const rows = (eyes, legs) => [...TOP, ...eyes, ...BODY, ...legs];
  const FRAMES = {
    stand: rows(EYES_OPEN, LEGS.stand),
    blink: rows(EYES_SHUT, LEGS.stand),
    a: rows(EYES_OPEN, LEGS.a),
    b: rows(EYES_OPEN, LEGS.b),
  };

  // One <g> per frame; runs of the same colour merge into one rect.
  const draw = (grid) => {
    let out = "";
    grid.forEach((row, y) => {
      for (let x = 0; x < row.length; ) {
        const c = row[x];
        let n = 1;
        while (row[x + n] === c) n++;
        if (COLOR[c]) out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${COLOR[c]}"/>`;
        x += n;
      }
    });
    return out;
  };

  const el = document.createElement("button");
  el.type = "button";
  el.className = "buddy";
  el.setAttribute("aria-label", "Pixel Claude critter. Click to make it hop");
  el.innerHTML =
    `<svg width="${W * PX}" height="${H * PX}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" aria-hidden="true">` +
    Object.entries(FRAMES).map(([k, g]) => `<g data-f="${k}">${draw(g)}</g>`).join("") +
    `</svg>`;
  document.body.append(el);

  const sprite = el.firstElementChild;
  const show = (f) => { if (sprite.dataset.on !== f) sprite.dataset.on = f; };
  show("stand");

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const RANGE = () => Math.min(160, innerWidth * 0.3); // px of track, leftward from the right edge
  let x = 0, dir = -1, steps = 0, idle = 10, hop = 0, t = 0;
  let mode = "idle";

  const place = () => {
    const y = hop > 0 ? -PX * (hop > 2 ? 3 : 2) : 0;
    el.style.transform = `translate(${x}px, ${y}px) scaleX(${dir < 0 ? 1 : -1})`;
  };

  const tick = () => {
    t++;
    if (hop > 0) hop--;
    if (mode === "walk") {
      x += dir * PX;
      const lim = -RANGE();
      if (x <= lim) { x = lim; dir = 1; }
      if (x >= 0) { x = 0; dir = -1; }
      show(t % 2 ? "a" : "b");
      if (--steps <= 0) { mode = "idle"; idle = 16 + Math.floor(Math.random() * 32); }
    } else {
      // Breathe: stand, with a blink now and then.
      show(idle % 13 === 0 ? "blink" : "stand");
      if (--idle <= 0) {
        mode = "walk";
        steps = 8 + Math.floor(Math.random() * 24);
        if (Math.random() < 0.4) dir = -dir;
      }
    }
    place();
  };

  let timer = 0;
  const run = () => { clearInterval(timer); if (!document.hidden) timer = setInterval(tick, 125); };
  document.addEventListener("visibilitychange", run);
  el.addEventListener("click", () => { hop = 4; show("stand"); place(); });
  run();
})();
