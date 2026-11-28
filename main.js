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
  { label: "paystream", hint: "Section", href: "#paystream" },
  { label: "shipkit-mcp", hint: "Section", href: "#shipkit" },
  { label: "Work", hint: "Section", href: "#work" },
  { label: "About", hint: "Section", href: "#about" },
  { label: "Contact", hint: "Section", href: "#contact" },
  { label: "Copy email address", hint: EMAIL, run: async () => announce((await copyText(EMAIL)) ? `Copied ${EMAIL}` : `Couldn't copy. Email: ${EMAIL}`) },
  { label: "paystream on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/paystream", external: true },
  { label: "shipkit-mcp on GitHub", hint: "GitHub", href: "https://github.com/ewmew11/shipkit-mcp", external: true },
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
