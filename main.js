// Progressive enhancement: every section is readable and every link works
// without this script. It adds the hero type-in, copy buttons and the
// ⌘K command palette.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const EMAIL = "ewmew11@gmail.com";

/* ───── Show the right shortcut for this keyboard ───── */
if (!isMac) {
  document.querySelectorAll("[data-mod-key]").forEach((k) => (k.textContent = "Ctrl K"));
}

/* ───── Motion helpers ───── */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
window.__runClaimed = true;

function busy(button, on) {
  if (!button) return;
  button.disabled = on;
  button.setAttribute("aria-busy", String(on));
}

/** Run once when the element is half in view. */
function onceInView(el, fn) {
  if (!el) return;
  if (!("IntersectionObserver" in window)) return fn();
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { threshold: 0.45 });
  io.observe(el);
}

/* ───── Focal moment: the hero terminal runs the demo ───── */
const runEl = document.querySelector("[data-run]");
const heroReplay = document.querySelector('[data-replay="hero"]');
let heroRunning = false;

async function playHero() {
  if (!runEl || heroRunning) return;
  heroRunning = true;
  busy(heroReplay, true);
  const lines = [...runEl.querySelectorAll(".ln")];
  const finalLine = runEl.querySelector("[data-final]");

  if (reduceMotion) {
    // No travel: everything is already in its final state; acknowledge with the settle tint.
    document.documentElement.classList.remove("will-run");
    finalLine.classList.remove("is-flash"); void finalLine.offsetWidth; finalLine.classList.add("is-flash");
    await wait(400);
    busy(heroReplay, false); heroRunning = false;
    return;
  }

  // Fade out the previous run's output instead of cutting it, then reset.
  if (!document.documentElement.classList.contains("will-run") && !runEl.classList.contains("is-running")) {
    runEl.classList.add("is-clearing");
    await wait(200);
  }
  runEl.classList.add("is-running");
  runEl.classList.remove("is-clearing");
  document.documentElement.classList.remove("will-run");
  lines.forEach((l) => l.classList.remove("is-shown"));
  const statuses = [...runEl.querySelectorAll(".st[data-st]")];
  statuses.forEach((st) => {
    st.dataset.cls ??= st.classList.contains("ok") ? "ok" : "bad";
    st.classList.remove("ok", "bad");
    st.dataset.pending = "";
    st.textContent = "pending";
  });
  const cmd = runEl.querySelector("[data-typein]");
  const command = (cmd.dataset.text ??= cmd.textContent);
  cmd.textContent = "";

  // Type the command.
  lines[0].classList.add("is-shown");
  cmd.classList.add("is-typing");
  await wait(250);
  for (let i = 1; i <= command.length; i++) { cmd.textContent = command.slice(0, i); await wait(48); }
  await wait(380);
  cmd.classList.remove("is-typing");

  // Print the output; each payment shows "pending", then resolves.
  for (const line of lines.slice(1)) {
    line.classList.add("is-shown");
    const st = line.querySelector(".st[data-st]");
    if (st) {
      await wait(170);
      st.textContent = st.dataset.st;
      delete st.dataset.pending;
      st.classList.add(st.dataset.cls);
      st.animate([{ opacity: 0.25, filter: "blur(3px)" }, { opacity: 1, filter: "blur(0)" }], { duration: 260, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
      await wait(90);
    } else {
      await wait(line.textContent.trim() ? 150 : 60);
    }
  }
  finalLine.classList.remove("is-flash"); void finalLine.offsetWidth; finalLine.classList.add("is-flash");
  await wait(300);
  runEl.classList.remove("is-running");
  busy(heroReplay, false);
  heroRunning = false;
}
heroReplay?.addEventListener("click", playHero);
onceInView(runEl, () => setTimeout(playHero, 250));

/* ───── Sequences driven by one class: restart = remove, reflow, add ─────
 * The sequence ends when its last animation ends (with a fallback timeout),
 * so JS never cuts the CSS short. */
function playSequence(el, button, lastSelector, fallbackMs) {
  if (!el || el.classList.contains("is-playing")) return;
  busy(button, true);
  void el.offsetWidth;
  el.classList.add("is-playing");
  const last = el.querySelector(lastSelector);
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    last?.removeEventListener("animationend", onEnd);
    el.classList.remove("is-playing");
    busy(button, false);
  };
  const onEnd = (e) => { if (e.target === last) finish(); };
  last?.addEventListener("animationend", onEnd);
  setTimeout(finish, fallbackMs);
}

/* paystream: one payment travels through the services */
const flowEl = document.querySelector("[data-flow]");
const flowReplay = document.querySelector('[data-replay="flow"]');
const playFlow = () => playSequence(flowEl, flowReplay, "li:last-child .node", 3400);
flowReplay?.addEventListener("click", playFlow);
onceInView(flowEl, playFlow);

/* shipkit-mcp: the request goes out, the response arrives */
const exEl = document.querySelector("[data-exchange]");
const exReplay = document.querySelector('[data-replay="exchange"]');
const playExchange = () => playSequence(exEl, exReplay, "[data-response] .term__body", 1400);
exReplay?.addEventListener("click", playExchange);
onceInView(exEl, playExchange);

/* ───── Nav: frost once the page scrolls ───── */
const nav = document.querySelector("[data-nav]");
const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ───── Toast: one polite live region for feedback ───── */
const toast = document.querySelector("[data-toast]");
let toastTimer;
function announce(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-on");
  toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2200);
}

/* ───── Copy to clipboard ───── */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers or contexts without the async clipboard API.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    area.remove();
    return ok;
  }
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  const label = button.querySelector("[data-copy-label]");
  const source = button.closest("[data-cmd]")?.querySelector("[data-copy-source]");
  let resetTimer;

  button.addEventListener("click", async () => {
    const text = button.dataset.copy || source?.textContent.trim() || "";
    if (!text) return;
    button.disabled = true;
    const ok = await copyText(text);
    button.disabled = false;
    button.dataset.state = ok ? "success" : "error";
    label.textContent = ok ? "Copied" : isMac ? "Press ⌘C" : "Press Ctrl+C";
    if (!ok && source) {
      // Select the text so the visitor can copy it by hand.
      const range = document.createRange();
      range.selectNodeContents(source);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
    announce(ok ? "Copied to clipboard" : "Couldn't copy. The text is selected, copy it by hand.");
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      delete button.dataset.state;
      label.textContent = "Copy";
    }, 2000);
  });
});

/* ───── ⌘K command palette ───── */
const icon = (id) => `<svg class="icon" width="16" height="16" aria-hidden="true"><use href="#${id}"/></svg>`;
const COMMANDS = [
  { label: "Projects", hint: "Section", href: "#projects" },
  { label: "Showcase: seven more projects", hint: "Section", href: "#showcase" },
  { label: "paystream", hint: "Section", href: "#paystream" },
  { label: "shipkit-mcp", hint: "Section", href: "#shipkit" },
  { label: "Work", hint: "Section", href: "#work" },
  { label: "About", hint: "Section", href: "#about" },
  { label: "Contact", hint: "Section", href: "#contact" },
  { label: "Copy email address", hint: EMAIL, run: async () => announce((await copyText(EMAIL)) ? `Copied ${EMAIL}` : `Couldn't copy. Email: ${EMAIL}`) },
  { label: "paystream on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/paystream", external: true },
  { label: "shipkit-mcp on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/shipkit-mcp", external: true },
  { label: "orderflow on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/orderflow", external: true },
  { label: "tracksmith on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/tracksmith", external: true },
  { label: "lineup on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/lineup", external: true },
  { label: "tenantkit on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/tenantkit", external: true },
  { label: "boardroom on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/boardroom", external: true },
  { label: "evalkit on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/evalkit", external: true },
  { label: "flagpole on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/flagpole", external: true },
  { label: "All repositories", hint: "GitHub", href: "https://github.com/ewmew11?tab=repositories", external: true },
  { label: "LinkedIn profile", hint: "LinkedIn", href: "https://www.linkedin.com/in/ew-mew-11-saiaungkham/", external: true },
  { label: "Print or save as PDF", hint: "Print", run: () => window.print() },
];

const root = document.querySelector("[data-cmdk]");
const input = root.querySelector(".cmdk__input");
const list = root.querySelector(".cmdk__list");
let results = COMMANDS;
let active = 0;
let lastFocus = null;

function render() {
  const q = input.value.trim().toLowerCase();
  results = COMMANDS.filter((c) => (c.label + " " + c.hint).toLowerCase().includes(q));
  active = Math.min(active, Math.max(results.length - 1, 0));
  list.innerHTML = "";
  if (results.length === 0) {
    const li = document.createElement("li");
    li.className = "cmdk__empty";
    li.textContent = "No matches. Try “github”, “email” or “print”.";
    list.append(li);
    input.removeAttribute("aria-activedescendant");
    return;
  }
  results.forEach((c, i) => {
    const li = document.createElement("li");
    li.className = "cmdk__item";
    li.id = `cmdk-opt-${i}`;
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", String(i === active));
    const label = document.createElement("span");
    label.textContent = c.label;
    const hint = document.createElement("small");
    hint.textContent = c.hint;
    if (c.external) hint.insertAdjacentHTML("beforeend", icon("i-external"));
    li.append(label, hint);
    li.addEventListener("mousemove", () => {
      if (active !== i) { active = i; render(); }
    });
    li.addEventListener("click", () => run(c));
    list.append(li);
  });
  input.setAttribute("aria-activedescendant", `cmdk-opt-${active}`);
  document.getElementById(`cmdk-opt-${active}`)?.scrollIntoView({ block: "nearest" });
}

function open() {
  lastFocus = document.activeElement;
  root.hidden = false;
  document.body.style.overflow = "hidden";
  input.value = "";
  active = 0;
  render();
  input.focus();
}

function close() {
  root.hidden = true;
  document.body.style.overflow = "";
  lastFocus?.focus?.();
}

function run(cmd) {
  close();
  if (cmd.run) return cmd.run();
  if (cmd.href.startsWith("#")) {
    const target = document.querySelector(cmd.href);
    target?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    history.replaceState(null, "", cmd.href);
  } else {
    window.open(cmd.href, "_blank", "noopener");
  }
}

document.querySelectorAll("[data-cmdk-open]").forEach((b) => b.addEventListener("click", open));
root.querySelectorAll("[data-cmdk-close]").forEach((b) => b.addEventListener("click", close));
input.addEventListener("input", () => { active = 0; render(); });

document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    root.hidden ? open() : close();
    return;
  }
  if (root.hidden) return;
  if (e.key === "Escape") { e.preventDefault(); close(); }
  else if (e.key === "ArrowDown" && results.length) { e.preventDefault(); active = (active + 1) % results.length; render(); }
  else if (e.key === "ArrowUp" && results.length) { e.preventDefault(); active = (active - 1 + results.length) % results.length; render(); }
  else if (e.key === "Enter" && results[active]) { e.preventDefault(); run(results[active]); }
  else if (e.key === "Tab") { e.preventDefault(); input.focus(); } // keep focus inside the dialog
});

/* ───── Nav: one indicator slides to the section in view ───── */
const navWrap = document.querySelector(".nav__links");
const navInd = document.querySelector(".nav__ind");
const navLinks = [...document.querySelectorAll(".nav__links a")];
let currentLink = null;

function placeIndicator() {
  if (!currentLink || !currentLink.offsetParent) { navInd?.classList.remove("is-on"); return; }
  const a = currentLink.getBoundingClientRect();
  const w = navWrap.getBoundingClientRect();
  navInd.style.setProperty("--ind-x", `${a.left - w.left}px`);
  navInd.style.setProperty("--ind-w", `${a.width}px`);
  navInd.classList.add("is-on");
}

if ("IntersectionObserver" in window && navInd) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        currentLink = navLinks.find((a) => a.hash === `#${e.target.id}`) ?? null;
        navLinks.forEach((a) => a.setAttribute("aria-current", String(a === currentLink)));
        placeIndicator();
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  ["top", "paystream", "shipkit", "work", "about", "contact"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
  window.addEventListener("resize", placeIndicator, { passive: true });
  document.fonts?.ready.then(placeIndicator);
}

/* ═════════════ Scroll-driven motion ═════════════
 * Native scrolling is never hijacked. Each frame we read where three sections
 * sit, derive a 0..1 progress for each, and ease the drawn value towards it
 * (frame-rate independent damping). CSS turns the variables into transforms.
 * Nothing runs with reduced motion; the pinned showcase only on large screens.
 */
(() => {
  const html = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const pinMQ = matchMedia("(min-width: 60rem) and (min-height: 40rem)");
  const hero = document.querySelector(".hero");
  const heroTrack = document.querySelector("[data-hero-track]");
  const cards = [...document.querySelectorAll("[data-oc]")];
  const cue = document.querySelector("[data-scroll-cue]");
  const navBar = document.querySelector(".nav");
  const band = document.querySelector("main > section.band");
  const sc = document.querySelector("[data-showcase]");
  const items = sc ? [...sc.querySelectorAll("[data-sc-item]")] : [];
  const tabs = sc ? [...sc.querySelectorAll("[data-sc-tab]")] : [];
  const count = items.length;
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  const keys = ["hero", "band", "scP", "scEnter", "scLocal"];
  const cur = Object.fromEntries(keys.map((k) => [k, 0]));
  const tgt = { ...cur };
  let active = -1;
  let raf = 0;
  let last = 0;

  function syncModes() {
    html.classList.toggle("motion", !reduce.matches);
    html.classList.toggle("sc-pin", !reduce.matches && pinMQ.matches);
    if (!html.classList.contains("sc-pin")) {
      items.forEach((el) => el.classList.remove("is-active", "is-past", "is-off"));
      tabs.forEach((t) => t.removeAttribute("aria-current"));
      active = -1;
    }
  }

  function measure() {
    const vh = innerHeight;
    if (heroTrack && html.classList.contains("sc-pin")) {
      // 0 at the top, 1 after scrolling 70% of a screen into the pinned hero.
      const top = heroTrack.getBoundingClientRect().top - (navBar?.offsetHeight || 0);
      tgt.hero = clamp(-top / (vh * 0.7));
    } else tgt.hero = 0;
    if (band) {
      const r = band.getBoundingClientRect();
      const enter = clamp((r.top - vh * 0.2) / (vh * 0.65));
      const leave = clamp((vh * 0.8 - r.bottom) / (vh * 0.65));
      tgt.band = Math.max(enter, leave);
    }
    if (sc && html.classList.contains("sc-pin")) {
      const r = sc.getBoundingClientRect();
      const run = r.height - vh;
      const p = run > 0 ? clamp(-r.top / run) : 0;
      tgt.scP = p;
      tgt.scEnter = clamp(1 - r.top / (vh * 0.9));
      const pos = Math.min(p * count, count - 0.0001);
      const idx = Math.floor(pos);
      tgt.scLocal = (pos - idx - 0.5) * 2;
      sc.classList.toggle("is-rail-in", tgt.scEnter > 0.55);
      if (idx !== active) setActive(idx);
    }
  }

  // Only the active panel and the one leaving are rendered; the rest are
  // display:none so the pinned stage stays cheap to scroll.
  // A panel that is fading out keeps rendering until its fade has finished,
  // even if the scroll has already moved past the next one.
  const offTimers = new Map();
  const FADE_MS = 950;
  function retire(el, i) {
    if (offTimers.has(el)) return; // already fading; its timer will switch it off
    offTimers.set(el, setTimeout(() => {
      offTimers.delete(el);
      if (active !== i) el.classList.add("is-off");
    }, FADE_MS));
  }
  function setActive(idx) {
    const prev = active;
    active = idx;
    items.forEach((el, i) => {
      el.classList.toggle("is-past", i < idx);
      if (i === idx) {
        clearTimeout(offTimers.get(el));
        offTimers.delete(el);
        if (el.classList.contains("is-off")) {
          el.classList.remove("is-off");
          void el.offsetWidth; // commit the hidden start state so the entrance transitions
        }
        el.classList.add("is-active");
      } else if (i === prev || offTimers.has(el)) {
        el.classList.remove("is-active");
        retire(el, i);
      } else {
        el.classList.remove("is-active");
        el.classList.add("is-off");
      }
    });
    tabs.forEach((t, i) => (i === idx ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current")));
  }

  // Each variable goes on the one element that reads it, so a frame's style
  // invalidation stays small.
  const win = sc?.querySelector(".showcase__window");
  const meter = sc?.querySelector(".showcase__meter span");
  const heroText = hero?.querySelector(".hero__text");
  const localTargets = items.map((el) => [...el.querySelectorAll(".sc__shot > img")]);
  let lastHx = "";
  function write() {
    const hx = cur.hero.toFixed(4);
    if (hx !== lastHx) {
      lastHx = hx;
      heroText?.style.setProperty("--hx", hx);
      cue?.style.setProperty("--hx", hx);
      for (const c of cards) c.style.setProperty("--hx", hx);
    }
    band?.style.setProperty("--band-k", cur.band.toFixed(4));
    if (sc && html.classList.contains("sc-pin")) {
      meter?.style.setProperty("--sc-p", cur.scP.toFixed(4));
      win?.style.setProperty("--sc-enter", cur.scEnter.toFixed(4));
      const lx = cur.scLocal.toFixed(4);
      localTargets[active]?.forEach((img) => img.style.setProperty("--sc-local", lx));
    }
  }

  function frame(now) {
    const dt = Math.min(64, now - (last || now - 16.7));
    last = now;
    measure();
    // ~0.14 per 60 Hz frame: settles in about 300 ms, smooth but never laggy.
    const a = 1 - Math.pow(1 - 0.14, dt / 16.7);
    let moving = false;
    for (const k of keys) {
      const d = tgt[k] - cur[k];
      // The local parallax snaps when the active panel changes, rather than sweeping back.
      if (k === "scLocal" && Math.abs(d) > 1) cur[k] = tgt[k];
      else if (Math.abs(d) > 0.0005) { cur[k] += d * a; moving = true; }
      else cur[k] = tgt[k];
    }
    write();
    raf = moving ? requestAnimationFrame(frame) : 0;
    if (!raf) last = 0;
  }

  function kick() {
    if (reduce.matches) return;
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function jumpTo(i, smooth) {
    const r = sc.getBoundingClientRect();
    const run = r.height - innerHeight;
    const top = scrollY + r.top + ((i + 0.5) / count) * run;
    scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
  }

  tabs.forEach((t, i) =>
    t.addEventListener("click", (e) => {
      if (!html.classList.contains("sc-pin")) return; // stacked: the anchor works natively
      e.preventDefault();
      jumpTo(i, true);
      history.replaceState(null, "", t.getAttribute("href"));
      // Land keyboard and screen-reader users on the project they picked,
      // once the smooth scroll has settled.
      let landed = false;
      const land = () => { if (!landed) { landed = true; items[i].focus({ preventScroll: true }); } };
      addEventListener("scrollend", land, { once: true });
      setTimeout(land, 1200); // no scroll needed, or no scrollend support
    }),
  );

  function onModeChange() {
    syncModes();
    if (reduce.matches) {
      cancelAnimationFrame(raf);
      raf = 0;
      for (const k of keys) cur[k] = tgt[k] = 0;
      write();
      return;
    }
    measure();
    for (const k of keys) cur[k] = tgt[k];
    write();
  }

  // Decode the showcase screenshots before the stage arrives, so a panel swap
  // never waits on a JPEG decode mid-scroll.
  if (sc && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      sc.querySelectorAll("img").forEach((img) => {
        img.loading = "eager";
        img.decode?.().catch(() => {});
      });
    }, { rootMargin: "150% 0px" });
    io.observe(sc);
  }

  // Stacked mode: reveal each panel once as it scrolls into view.
  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); reveal.unobserve(e.target); }
    }, { rootMargin: "0px 0px -12% 0px" });
    items.forEach((el) => reveal.observe(el));
  } else {
    items.forEach((el) => el.classList.add("is-in"));
  }

  // A hero card for a showcase project lands on its step, like the rail does.
  cards.forEach((c) =>
    c.addEventListener("click", (e) => {
      const tab = tabs.find((t) => t.getAttribute("href") === c.getAttribute("href"));
      if (tab && html.classList.contains("sc-pin")) { e.preventDefault(); tab.click(); }
    }),
  );

  // Intro: cards start in a small ring around the middle of the hero, the
  // orbit spins, then each card flies out to its place and the copy blurs in.
  // The head script sets html.hero-intro before first paint when it applies.
  function intro() {
    if (!html.classList.contains("hero-intro")) return;
    const done = () => html.classList.remove("hero-intro", "hero-ring", "hero-fly");
    const nav0 = performance.getEntriesByType?.("navigation")[0];
    if (scrollY > 40 || nav0?.type === "back_forward" || !html.classList.contains("sc-pin") || !cards.length) {
      done();
      return;
    }
    window.__heroIntro = true;
    const orbit = hero.querySelector("[data-orbit]");
    const o = orbit.getBoundingClientRect();
    const ox = o.left + o.width / 2, oy = o.top + o.height / 2;
    const R = Math.min(170, o.height * 0.2);
    cards.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const a = (-90 + (i * 360) / cards.length) * (Math.PI / 180);
      const rx = ox + R * Math.cos(a) - (r.left + r.width / 2);
      const ry = oy + R * Math.sin(a) - (r.top + r.height / 2);
      let rr = (a * 180) / Math.PI + 90;
      if (rr > 180) rr -= 360;
      const card = c.firstElementChild;
      card.style.setProperty("--rx", `${rx.toFixed(1)}px`);
      card.style.setProperty("--ry", `${ry.toFixed(1)}px`);
      card.style.setProperty("--rr", `${rr.toFixed(1)}deg`);
    });
    void orbit.offsetWidth;
    html.classList.add("hero-ring");
    orbit.animate([{ rotate: "-110deg" }, { rotate: "0deg" }], { duration: 1700, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    setTimeout(() => {
      html.classList.add("hero-fly");
      html.classList.remove("hero-intro", "hero-ring");
      setTimeout(() => html.classList.remove("hero-fly"), 1700);
    }, 520);
  }

  reduce.addEventListener("change", onModeChange);
  pinMQ.addEventListener("change", onModeChange);
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick, { passive: true });

  syncModes();
  if (!reduce.matches) {
    // Arriving on a deep link to a showcase panel: land on its step.
    const m = location.hash.match(/^#sc-(.+)$/);
    const i = m ? items.findIndex((el) => el.id === `sc-${m[1]}`) : -1;
    if (i >= 0 && html.classList.contains("sc-pin")) jumpTo(i, false);
    measure();
    for (const k of keys) cur[k] = tgt[k];
    write();
  }
  intro();
})();
