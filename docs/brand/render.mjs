// Renders the mark to the PNGs Home Assistant and the README use, with a Chrome that is already on the
// machine. icon.svg is the full icon (256 px and up, and anything shown at 40 px or more); icon-small.svg is the
// flat cut for 16–32 px, which the demo serves as its favicon and top-bar glyph; icon-mono.svg is one colour.
//
//   node docs/brand/render.mjs
//
// CHROME names another browser; any Chromium takes the same flags.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const svg = readFileSync(join(here, "icon.svg"), "utf8");

// The demo shows the mark at 16 and 26 px only, so it serves the small cut
copyFileSync(join(here, "icon-small.svg"), join(root, "demo/public/icon.svg"));

const OUT = [
  ["custom_components/host_pulse/brand/icon.png", 256],
  ["custom_components/host_pulse/brand/icon@2x.png", 512],
  ["docs/images/icon.png", 192],
];

const work = mkdtempSync(join(tmpdir(), "host-pulse-mark-"));
try {
  for (const [file, size] of OUT) {
    const page = join(work, `${size}.html`);
    writeFileSync(
      page,
      `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
    );
    execFileSync(
      chrome,
      [
        "--headless=new",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        "--default-background-color=00000000",
        `--window-size=${size},${size}`,
        `--screenshot=${join(root, file)}`,
        pathToFileURL(page).href,
      ],
      { stdio: "ignore" },
    );
    console.log(`${file} (${size} px)`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
