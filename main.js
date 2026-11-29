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
  { label: "Stack and skills", hint: "Section", href: "#skills" },
  { label: "Backend APIs", hint: "Skill", href: "#s-backend" },
  { label: "Frontend", hint: "Skill", href: "#s-frontend" },
  { label: "Databases", hint: "Skill", href: "#s-data" },
  { label: "Payments", hint: "Skill", href: "#s-payments" },
  { label: "Integrations", hint: "Skill", href: "#s-integrations" },
  { label: "Realtime", hint: "Skill", href: "#s-realtime" },
  { label: "AI tooling", hint: "Skill", href: "#s-ai" },
  { label: "DevOps and CI", hint: "Skill", href: "#s-devops" },
  { label: "Python", hint: "Skill", href: "#s-python" },
  { label: "Work experience", hint: "Section", href: "#work" },
  { label: "Projects in depth", hint: "Section", href: "#depth" },
  { label: "paystream in depth", hint: "Project", href: "#paystream" },
  { label: "shipkit-mcp in depth", hint: "Project", href: "#shipkit" },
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
    if (window.__jumpToHash?.(cmd.href)) return;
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

/* ───── Nav: mark the section in view ───── */
const navLinks = [...document.querySelectorAll(".nav__links a")];
if ("IntersectionObserver" in window && navLinks.length) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        navLinks.forEach((a) => a.setAttribute("aria-current", String(a.hash === `#${e.target.dataset.spy}`)));
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  [["top", ""], ["skills", "skills"], ["problems", "skills"], ["work", "work"], ["depth", "depth"], ["contact", "about"]].forEach(([id, spyId]) => {
    const el = document.getElementById(id);
    if (el) { el.dataset.spy = spyId; spy.observe(el); }
  });
}

/* ═════════════ Scroll-driven motion ═════════════
 * Native scrolling is never hijacked. Each frame we read where the stages
 * sit, derive 0..1 progress values, and ease the drawn values towards them
 * (frame-rate independent damping). CSS turns the variables into transforms,
 * and each variable is written only on the element that reads it.
 * Nothing runs with reduced motion; stages pin only on big enough screens.
 */
(() => {
  const html = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const pinMQ = matchMedia("(min-width: 60rem) and (min-height: 40rem)");
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const pinned = () => html.classList.contains("pin");

  const heroTrack = document.querySelector("[data-hero-track]");
  const hero = document.querySelector(".hero");
  const heroText = hero?.querySelector(".hero__text");
  const cue = document.querySelector("[data-scroll-cue]");
  const cards = [...document.querySelectorAll("[data-oc]")];

  const projects = document.querySelector("[data-projects]");
  const pf = document.querySelector("[data-pf]");
  const chrome = document.querySelector("[data-pf-chrome]");
  const shell = document.querySelector("[data-pf-shell]");
  const rail = pf?.querySelector(".pf__rail");
  const items = [...document.querySelectorAll("[data-pf-item]")];
  const tabs = [...document.querySelectorAll("[data-pf-tab]")];
  const count = items.length;

  const pain = document.querySelector("[data-pain]");
  const notes = [...document.querySelectorAll("[data-note]")];

  const decks = [...document.querySelectorAll("[data-deck]")].map((el) => ({ el, both: el.dataset.deck === "both", oy: "" }));

  const keys = ["hero", "pfIn", ...decks.map((_, i) => `d${i}`)];
  const cur = Object.fromEntries(keys.map((k) => [k, 0]));
  const tgt = { ...cur };
  let active = -1;
  let notesOn = -1;
  let raf = 0;
  let last = 0;

  // The showcase opens wide and centred, then settles right as the rail comes in.
  function sizeShell() {
    if (!shell || !chrome || !pinned()) return;
    const cw = chrome.clientWidth;
    const sw = shell.offsetWidth;
    if (!sw) return;
    const grow = Math.max(0, Math.min(0.14, cw / sw - 1.04));
    const tx = (sw * (1 + grow)) / 2 - cw / 2;
    shell.style.setProperty("--pf-grow", grow.toFixed(4));
    shell.style.setProperty("--pf-tx", `${tx.toFixed(1)}px`);
  }

  function syncModes() {
    html.classList.toggle("motion", !reduce.matches);
    html.classList.toggle("pin", !reduce.matches && pinMQ.matches);
    if (!pinned()) {
      items.forEach((el) => el.classList.remove("is-active", "is-past", "is-off"));
      tabs.forEach((t) => t.removeAttribute("aria-current"));
      notes.forEach((n) => n.classList.remove("is-on"));
      projects?.classList.add("is-visible");
      active = -1;
      notesOn = -1;
    }
    sizeShell();
  }

  const pfProgress = () => {
    const r = pf.getBoundingClientRect();
    const run = r.height - innerHeight;
    return { r, run, p: run > 0 ? clamp(-r.top / run) : 0 };
  };
  const STEP0 = 0.08; // the first slice of the showcase run brings the rail in

  function measure() {
    const vh = innerHeight;
    if (!pinned()) {
      for (const k of keys) tgt[k] = 0;
      return;
    }
    if (heroTrack) tgt.hero = clamp(-heroTrack.getBoundingClientRect().top / (vh * 0.75));

    if (projects) {
      const top = projects.getBoundingClientRect().top;
      projects.classList.toggle("is-visible", tgt.hero > 0.42 || top < vh * 0.35);
    }

    if (pf && count) {
      const { p } = pfProgress();
      const pin = clamp(p / STEP0);
      tgt.pfIn = pin;
      chrome?.classList.toggle("is-rail-in", pin > 0.55);
      const q = clamp((p - STEP0) / (1 - STEP0));
      const idx = Math.min(count - 1, Math.floor(q * count));
      if (idx !== active) setActive(idx);
    }

    if (pain && notes.length) {
      const r = pain.getBoundingClientRect();
      const run = r.height - vh;
      const pp = run > 0 ? clamp(-r.top / run) : 0;
      const on = r.top <= vh * 0.02 ? Math.min(notes.length, 3 + Math.floor(clamp(pp / 0.5) * (notes.length - 3 + 0.999))) : 0;
      if (on !== notesOn) {
        notesOn = on;
        notes.forEach((n, i) => n.classList.toggle("is-on", i < on));
      }
    }

    decks.forEach((d, i) => {
      const r = d.el.getBoundingClientRect();
      const enter = d.both ? clamp(r.top / vh) : 0;
      const exit = clamp((vh - r.bottom) / vh);
      tgt[`d${i}`] = Math.max(enter, exit);
      const oy = enter >= exit ? "0%" : "100%";
      if (oy !== d.oy) { d.oy = oy; d.el.style.setProperty("--deck-oy", oy); }
    });
  }

  // Only the active panel and the one fading out are rendered; the rest are
  // display:none so the pinned stage stays cheap to scroll.
  const offTimers = new Map();
  const FADE_MS = 700;
  function retire(el, i) {
    if (offTimers.has(el)) return;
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

  let lastHx = "";
  function write() {
    const hx = cur.hero.toFixed(4);
    if (hx !== lastHx) {
      lastHx = hx;
      heroText?.style.setProperty("--hx", hx);
      cue?.style.setProperty("--hx", hx);
      for (const c of cards) c.style.setProperty("--hx", hx);
    }
    shell?.style.setProperty("--pf-in", cur.pfIn.toFixed(4));
    decks.forEach((d, i) => d.el.style.setProperty("--deck-s", cur[`d${i}`].toFixed(4)));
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
      if (Math.abs(d) > 0.0004) { cur[k] += d * a; moving = true; }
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

  // Jump to a project's step in the pinned showcase.
  function jumpTo(i, smooth) {
    const { r, run } = pfProgress();
    const q = STEP0 + ((i + 0.5) / count) * (1 - STEP0);
    scrollTo({ top: scrollY + r.top + q * run, behavior: smooth ? "smooth" : "auto" });
  }
  function landOn(i) {
    let landed = false;
    const land = () => { if (!landed) { landed = true; items[i].focus({ preventScroll: true }); } };
    addEventListener("scrollend", land, { once: true });
    setTimeout(land, 1400);
  }
  window.__jumpToHash = (hash) => {
    const i = items.findIndex((el) => `#${el.id}` === hash);
    if (i < 0 || !pinned()) return false;
    jumpTo(i, !reduce.matches);
    history.replaceState(null, "", hash);
    landOn(i);
    return true;
  };
  // Rail tabs and hero cards lead to a skill panel.
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="#s-"]');
    if (!a || !pinned()) return;
    if (window.__jumpToHash(a.getAttribute("href"))) e.preventDefault();
  });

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

  // Intro: cards start in a small ring around the middle of the hero, the
  // orbit spins, then each card flies out to its place and the copy blurs in.
  // The head script sets html.hero-intro before first paint when it applies.
  function intro() {
    if (!html.classList.contains("hero-intro")) return;
    const done = () => html.classList.remove("hero-intro", "hero-ring", "hero-fly");
    const nav0 = performance.getEntriesByType?.("navigation")[0];
    if (scrollY > 40 || nav0?.type === "back_forward" || !pinned() || !cards.length) { done(); return; }
    window.__heroIntro = true;
    const orbit = hero.querySelector("[data-orbit]");
    const o = orbit.getBoundingClientRect();
    const ox = o.left + o.width / 2, oy = o.top + o.height / 2;
    const R = Math.min(170, o.height * 0.2);
    cards.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const ang = (-90 + (i * 360) / cards.length) * (Math.PI / 180);
      let rr = (ang * 180) / Math.PI + 90;
      if (rr > 180) rr -= 360;
      const card = c.firstElementChild;
      card.style.setProperty("--rx", `${(ox + R * Math.cos(ang) - (r.left + r.width / 2)).toFixed(1)}px`);
      card.style.setProperty("--ry", `${(oy + R * Math.sin(ang) - (r.top + r.height / 2)).toFixed(1)}px`);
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

  // One-shot reveals: rows rise in, underlines draw.
  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target;
        reveal.unobserve(el);
        if (el.matches("[data-scribble]")) {
          const delay = !el.closest(".hero") ? 0 : window.__heroIntro ? 1500 : pinned() ? 0 : 1000;
          setTimeout(() => {
            el.classList.add("is-drawn");
            setTimeout(() => { el.classList.remove("is-drawn"); el.classList.add("is-idle"); }, 1100);
          }, delay);
        } else {
          el.classList.add("is-in");
        }
      }
    }, { rootMargin: "0px 0px -15% 0px" });
    document.querySelectorAll(".row, .zz__row, [data-scribble]").forEach((el) => reveal.observe(el));

    // Phones and small windows (no pinned stage): pieces rise in as they
    // enter, siblings staggered. Hidden state needs [data-rv], which only JS
    // adds, and only applies outside html.pin, so nothing sticks hidden.
    const RV = [
      ".sec-head", ".pf__crumb", ".pf__identity", ".pf__cover", ".pf__media", ".pf__tags li",
      ".pf__list--where li", ".community", ".pain .note", ".row dl > div", ".zz__stage",
      ".cigrid__list > *", ".repogrid > *", ".ticket__main", ".ticket__stub",
    ].join(",");
    const rv = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-rv");
        rv.unobserve(e.target);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(RV).forEach((el) => {
      const sib = [...el.parentElement.children].indexOf(el);
      el.style.setProperty("--rv-i", Math.min(sib, 8));
      el.setAttribute("data-rv", "");
      rv.observe(el);
    });

    // Decode the showcase screenshots before the stage arrives.
    if (pf) {
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        pf.querySelectorAll("img").forEach((img) => { img.loading = "eager"; img.decode?.().catch(() => {}); });
      }, { rootMargin: "150% 0px" });
      io.observe(pf);
    }
  } else {
    document.querySelectorAll(".row, .zz__row").forEach((el) => el.classList.add("is-in"));
  }

  reduce.addEventListener("change", onModeChange);
  pinMQ.addEventListener("change", onModeChange);
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", () => { sizeShell(); kick(); }, { passive: true });
  document.fonts?.ready.then(sizeShell);

  syncModes();
  if (!reduce.matches) {
    const m = location.hash.match(/^#s-.+$/);
    if (m) window.__jumpToHash(m[0]);
    measure();
    for (const k of keys) cur[k] = tgt[k];
    write();
  }
  intro();
})();
