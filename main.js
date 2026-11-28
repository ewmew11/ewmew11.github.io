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

/* ───── Hero: type the command in once, then stay static ───── */
const typein = document.querySelector("[data-typein]");
if (typein && !reduceMotion) {
  const text = typein.textContent;
  typein.textContent = "";
  typein.classList.add("is-typing");
  let i = 0;
  const tick = () => {
    typein.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(tick, 55);
    else setTimeout(() => typein.classList.remove("is-typing"), 900);
  };
  setTimeout(tick, 400);
}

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
const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
const COMMANDS = [
  { label: "paystream", hint: "Section", href: "#paystream" },
  { label: "shipkit-mcp", hint: "Section", href: "#shipkit" },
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

/* ───── Highlight the nav link for the section in view ───── */
const navLinks = [...document.querySelectorAll(".nav__links a")];
if ("IntersectionObserver" in window) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        navLinks.forEach((a) => a.setAttribute("aria-current", String(a.hash === `#${e.target.id}`)));
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  ["paystream", "shipkit", "about"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
}
