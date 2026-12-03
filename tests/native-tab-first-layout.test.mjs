/** @summary Ensure native controls use their measured widths on the first layout pass. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const compilerPath = process.env.SIMODER_TYPESCRIPT_PATH;
if (!compilerPath) throw new Error("Set SIMODER_TYPESCRIPT_PATH to the prepared TypeScript compiler");
const ts = (await import(pathToFileURL(compilerPath).href)).default;
const source = fs.readFileSync(new URL("../ui/src/applicator/index.ts", import.meta.url), "utf8");
const parsed = ts.createSourceFile("index.ts", source, ts.ScriptTarget.Latest, true);
const fn = parsed.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "syncNativeModalControls");
assert.ok(fn, "native modal layout function exists");
const javascript = ts.transpileModule(fn.getText(parsed) + "\nexports.run = syncNativeModalControls;", { compilerOptions: { target: ts.ScriptTarget.ES5 } }).outputText;
const context = {
    exports: {},
    window: { getComputedStyle: () => ({ fontSize: "12px", fontFamily: "sans-serif", fontWeight: "bold", fontStyle: "normal" }) },
    nativeTabMinWidth: (textWidth, available) => Math.min(Math.ceil(textWidth + 20), available),
    nativeTabWidths: (min, available) => min.map(width => width + Math.floor((available - min.reduce((a, b) => a + b, 0) - min.length) / min.length)),
};
vm.runInNewContext(javascript, context);

const row = { clientWidth: 400, children: [] };
const parent = { getBoundingClientRect: () => ({ left: 0, top: 0 }) };
const controls = ["short", "long label"].map(label => {
    const text = { mTextElement: {}, SetTextOverflowEllipsis() {} };
    const root = { style: {}, setAttribute() {}, removeAttribute() {} };
    const control = { __simoderTabLabel: label, __simoderTabText: text, __simoderFillWidth: true, mParentControl: { mRootElement: parent }, mRootElement: root, mHeight: 30, SetPosition(_x, _y, width) { this.measuredWidth = width; } };
    const wrap = { parentNode: row, __nativeControl: control, style: { width: "200px" }, ownerDocument: { createElement: () => ({ getContext: () => ({ measureText: value => ({ width: value.length * 10 }) }) }) }, getBoundingClientRect() { return { left: 0, top: 0, width: parseFloat(this.style.width), height: 30 }; } };
    control.__simoderModalWrapper = wrap;
    row.children.push(wrap);
    return control;
});
context.exports.run({ nativeLayoutControls: controls });
assert.deepEqual(controls.map(control => control.measuredWidth), row.children.map(wrap => parseFloat(wrap.style.width)));
assert.notEqual(controls[0].measuredWidth, 200, "first tab must not use its initial provisional width");
console.log("native tabs use final widths on first layout");
