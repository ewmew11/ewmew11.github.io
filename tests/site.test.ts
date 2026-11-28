// Integrity checks for the static site. Run with `bun test`.
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const pages = ["index.html", "404.html"];

/** Attribute values from simple HTML, e.g. all href="…" values. */
const attrs = (html: string, name: string) =>
  [...html.matchAll(new RegExp(`\\s${name}="([^"]+)"`, "g"))].map((m) => m[1]!);

const isLocal = (u: string) =>
  !/^(https?:|mailto:|data:|#|javascript:)/.test(u) && !u.startsWith("//");

describe.each(pages)("%s", (page) => {
  const html = read(page);

  test("every local file it references exists", () => {
    const refs = [...attrs(html, "href"), ...attrs(html, "src")].filter(isLocal);
    const missing = refs
      .map((u) => u.split(/[?#]/)[0]!.replace(/^\//, ""))
      .filter((u) => u && !existsSync(join(root, u)));
    expect(missing).toEqual([]);
  });

  test("has a title, a viewport and a language", () => {
    expect(html).toMatch(/<title>[^<]{5,}<\/title>/);
    expect(html).toContain('name="viewport"');
    expect(html).toMatch(/<html lang="en">/);
  });

  test("has no leftover placeholders", () => {
    expect(html).not.toMatch(/TODO|you@example\.com|class="todo/);
  });
});

describe("index.html", () => {
  const html = read("index.html");

  test("every in-page link has a target", () => {
    const ids = new Set(attrs(html, "id"));
    const targets = attrs(html, "href").filter((h) => h.startsWith("#") && h.length > 1);
    expect(targets.filter((t) => !ids.has(t.slice(1)))).toEqual([]);
  });

  test("every icon reference points at a defined symbol", () => {
    const symbols = new Set([...html.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
    const uses = attrs(html, "href").filter((h) => h.startsWith("#i-"));
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter((u) => !symbols.has(u.slice(1)))).toEqual([]);
  });

  test("ids are unique", () => {
    const ids = attrs(html, "id");
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  test("images have alt text and dimensions", () => {
    const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    for (const img of imgs) {
      expect(img).toMatch(/\salt="[^"]+"/);
      expect(img).toMatch(/\swidth="\d+"/);
      expect(img).toMatch(/\sheight="\d+"/);
    }
  });

  test("structured data is valid JSON describing a person", () => {
    const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    const data = JSON.parse(block!);
    expect(data["@type"]).toBe("ProfilePage");
    expect(data.mainEntity["@type"]).toBe("Person");
    expect(data.mainEntity.sameAs.length).toBeGreaterThan(0);
  });

  test("share preview points at a 1200×630 image that exists", () => {
    const og = html.match(/property="og:image" content="([^"]+)"/)?.[1];
    expect(og).toBe("https://ewmew11.github.io/og.png");
    const png = readFileSync(join(root, "og.png"));
    // PNG IHDR: width and height are big-endian u32 at bytes 16 and 20.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  test("copy blocks carry the documented run commands", () => {
    expect(html).toContain("docker compose up -d --build && ./scripts/demo.sh");
    expect(html).toContain("claude mcp add --transport http shipkit http://localhost:3000/mcp");
  });
});

describe("resilience", () => {
  test("every inline svg has an explicit size, so it can't balloon without CSS", () => {
    for (const page of pages) {
      const svgs = [...read(page).matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]);
      const unsized = svgs.filter((t) => !/\swidth="/.test(t) && !/style="[^"]*position:absolute/.test(t) && !/width="0"/.test(t));
      expect(unsized).toEqual([]);
    }
  });

  test("the build stamps CSS and JS with content hashes", () => {
    const out = Bun.spawnSync(["./scripts/build.sh"], { cwd: root });
    expect(out.exitCode).toBe(0);
    const built = readFileSync(join(root, "_site/index.html"), "utf8");
    for (const f of ["tokens.css", "styles.css", "main.js", "fonts/fonts.css"]) {
      expect(built).toMatch(new RegExp(`"${f.replace(".", "\\.")}\\?v=[0-9a-f]{10}"`));
    }
  });
});

describe("brand", () => {
  test("the logo symbol exists and the nav and footer use it", () => {
    const html = read("index.html");
    expect(html).toContain('<symbol id="logo"');
    expect([...html.matchAll(/<use href="#logo"\/>/g)].length).toBeGreaterThanOrEqual(2);
    expect(read("logo.svg")).toContain("<title>Mew</title>");
    expect(read("favicon.svg")).toContain("<svg");
  });
});

describe("site files", () => {
  test("web manifest is valid and its icons exist", () => {
    const manifest = JSON.parse(read("site.webmanifest"));
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) expect(existsSync(join(root, icon.src))).toBe(true);
  });

  test("robots.txt points at the sitemap, and the sitemap lists the home page", () => {
    expect(read("robots.txt")).toContain("Sitemap: https://ewmew11.github.io/sitemap.xml");
    expect(read("sitemap.xml")).toContain("<loc>https://ewmew11.github.io/</loc>");
  });

  test("fonts are self-hosted and every font file exists", () => {
    const css = read("fonts/fonts.css");
    const files = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]!);
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(existsSync(join(root, "fonts", f))).toBe(true);
    expect(read("index.html")).not.toContain("fonts.googleapis.com");
  });
});
