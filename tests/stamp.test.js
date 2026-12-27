import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { stamp } from "../tools/stamp.mjs";

test("every script, stylesheet, import and font of ours gets the publish's version", () => {
  assert.equal(stamp('<script type="module" src="assets/overlay.js"></script>', "abc"), '<script type="module" src="assets/overlay.js?v=abc"></script>');
  assert.equal(stamp('<link rel="stylesheet" href="assets/guide.css">', "abc"), '<link rel="stylesheet" href="assets/guide.css?v=abc">');
  assert.equal(stamp('import { DEMO } from "./demo.js";', "abc"), 'import { DEMO } from "./demo.js?v=abc";');
  assert.equal(stamp('src: url("Inter.woff2") format("woff2");', "abc"), 'src: url("Inter.woff2?v=abc") format("woff2");');
  assert.equal(stamp('<a href="https://example.com/x.js">', "abc"), '<a href="https://example.com/x.js">');
});

test("the published copy of the real pages leaves no unstamped reference", () => {
  const site = mkdtempSync(join(tmpdir(), "site-"));
  for (const f of ["index.html", "party.html", "badges.html", "drafted.html", "draft.html", "box.html"]) cpSync(f, join(site, f));
  cpSync("assets", join(site, "assets"), { recursive: true });
  execFileSync("node", ["tools/stamp.mjs", site, "v1"]);
  for (const f of ["party.html", "draft.html", "index.html", "assets/overlay.js", "assets/overlay.css"]) {
    const text = readFileSync(join(site, f), "utf8");
    assert.doesNotMatch(text, /(?:src|href)="assets\/[\w.-]+\.(?:js|css)"/, f);
    assert.doesNotMatch(text, /from "\.\/[\w.-]+\.js"/, f);
    assert.doesNotMatch(text, /url\("[\w.-]+\.woff2"\)/, f);
  }
  assert.match(readFileSync(join(site, "assets/overlay.js"), "utf8"), /from "\.\/core\.js\?v=v1"/);
});
