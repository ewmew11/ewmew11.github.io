// Progressive enhancement: the page is fully readable without this script.
document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ───── Reveal: one fade + rise per block, once ───── */
const reveals = document.querySelectorAll(".reveal");
if (!reduceMotion && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("is-in"));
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

/* ───── ⌘K command palette ───── */
const COMMANDS = [
  { label: "paystream", hint: "section", href: "#paystream" },
  { label: "shipkit-mcp", hint: "section", href: "#shipkit" },
  { label: "About", hint: "section", href: "#about" },
  { label: "Contact", hint: "section", href: "#contact" },
  { label: "paystream on GitHub", hint: "repo ↗", href: "https://github.com/ewmew11/paystream" },
  { label: "shipkit-mcp on GitHub", hint: "repo ↗", href: "https://github.com/ewmew11/shipkit-mcp" },
  { label: "All repositories", hint: "github ↗", href: "https://github.com/ewmew11?tab=repositories" },
  { label: "Page source", hint: "repo ↗", href: "https://github.com/ewmew11/ewmew11.github.io" },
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
    li.textContent = "No matches. Try “repo” or “contact”.";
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
  input.value = "";
  active = 0;
  render();
  input.focus();
}

function close() {
  root.hidden = true;
  lastFocus?.focus?.();
}

function run(cmd) {
  close();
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
