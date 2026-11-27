import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "file:///C:/Projects/SimCity/Simoder-DevTools-Authoring/tools/scripts/typescript/build.mjs";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = fs.realpathSync(path.resolve(THIS_DIR, ".."));
const ENTRY = "ui/src/applicator/index.ts";
const OUTPUT = path.join(BASE_DIR, "ui", "applicator.js");

function validateEaWebKitCss(cssPath) {
    const css = fs.readFileSync(cssPath, "utf8");
    const checks = [
        { name: "display: flex/grid", re: /display\s*:\s*(?:inline-)?(?:flex|grid)\b/i },
        { name: "CSS calc()", re: /\bcalc\s*\(/i },
        { name: ":focus-visible", re: /:focus-visible\b/i },
    ];
    for (const c of checks) {
        if (c.re.test(css)) {
            throw new Error(`[build-ui] Forbidden EAWebKit-2011-incompatible CSS (${c.name}) in ${cssPath}`);
        }
    }
}

function compileOnce() {
    validateEaWebKitCss(path.join(BASE_DIR, "ui", "src", "applicator", "styles.css"));
    build(BASE_DIR, ENTRY, OUTPUT, {
        sourceRoot: "ui/src/applicator",
        es5Iife: true,
    });
    console.log(`[build-ui] Compiled ${ENTRY} -> ${OUTPUT}`);
}

compileOnce();

if (process.argv.includes("--watch")) {
    const watchRoot = path.join(BASE_DIR, "ui", "src", "applicator");
    let timer = null;
    console.log(`[build-ui] Watching ${watchRoot} ...`);
    fs.watch(watchRoot, { recursive: true }, () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
            try {
                compileOnce();
            } catch (err) {
                console.error("[build-ui] Build failed:", err && err.message ? err.message : err);
            }
        }, 120);
    });
}
