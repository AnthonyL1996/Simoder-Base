/** @summary Verify that reconciliation keeps scroll on the same drawer across updates. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const compilerPath = process.env.SIMODER_TYPESCRIPT_PATH;
if (!compilerPath) throw new Error("Set SIMODER_TYPESCRIPT_PATH to the prepared TypeScript compiler");
const ts = (await import(pathToFileURL(compilerPath).href)).default;
const source = fs.readFileSync(new URL("../ui/src/applicator/reconciler/split-stage.ts", import.meta.url), "utf8");
const javascript = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES5, module: ts.ModuleKind.CommonJS },
}).outputText;
const exports = {};
vm.runInNewContext(javascript, { exports });

let mounted = [];
const doc = {
    querySelectorAll: () => mounted,
    createElement: () => ({
        attributes: new Map(),
        children: [],
        style: {},
        scrollTop: 0,
        get clientHeight() { return this.style.display === "none" ? 0 : 240; },
        setAttribute(name, value) { this.attributes.set(name, value); },
        getAttribute(name) { return this.attributes.get(name) ?? null; },
        appendChild(child) { this.children.push(child); },
    }),
};

/** @summary Render the existing SplitView and return its scroll container. */
function drawer(patchId, checked = false) {
    return exports.renderSplitViewNode(doc, { id: "navigation", checked }, patchId).children[0];
}

/** @summary Simulate replacing mounted patch DOM during reconciliation. */
function reconcile(...drawers) {
    const restore = exports.preserveSplitDrawerScroll(doc);
    mounted = drawers;
    restore();
}

mounted = [drawer("gallery"), drawer("other")];
mounted[0].scrollTop = 180;
mounted[1].scrollTop = 96;
reconcile(drawer("other"), drawer("gallery"));
assert.deepEqual(mounted.map(element => element.scrollTop), [96, 180]);
reconcile(drawer("gallery", true));
reconcile(drawer("gallery", true));
reconcile(drawer("gallery"), drawer("other"));
assert.deepEqual(mounted.map(element => element.scrollTop), [180, 0]);
mounted[0].scrollTop = 0;
reconcile(drawer("gallery"));
assert.equal(mounted[0].scrollTop, 0);
