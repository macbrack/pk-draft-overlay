// Stamps a publish's version onto every script and stylesheet the pages load (`?v=<version>`), so a browser or an
// OBS Browser Source that kept the last publish's files (GitHub Pages lets them be kept 10 minutes) never runs an
// old script beside a new page: each publish's files have addresses of their own. Run by the pages workflow on the
// copy it publishes, never on the repo: `node tools/stamp.mjs <site dir> <version>`.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The pages' own references: `src`/`href` to assets/*.js|css, module imports and CSS url()s of our files.
export function stamp(text, version) {
  const v = encodeURIComponent(version);
  return text
    .replace(/((?:src|href)=")(assets\/[\w.-]+\.(?:js|css))(")/g, `$1$2?v=${v}$3`)
    .replace(/(from\s+")(\.\/[\w.-]+\.js)(")/g, `$1$2?v=${v}$3`)
    .replace(/(url\(")([\w.-]+\.woff2)("\))/g, `$1$2?v=${v}$3`);
}

function run(dir, version) {
  const files = [
    ...readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => join(dir, f)),
    ...readdirSync(join(dir, "assets")).filter((f) => /\.(js|css)$/.test(f)).map((f) => join(dir, "assets", f)),
  ];
  for (const file of files) writeFileSync(file, stamp(readFileSync(file, "utf8"), version));
  console.log(`stamped ${files.length} files with ${version}`);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const [dir, version] = process.argv.slice(2);
  if (!dir || !version) {
    console.error("usage: node tools/stamp.mjs <site dir> <version>");
    process.exit(2);
  }
  run(dir, version);
}
