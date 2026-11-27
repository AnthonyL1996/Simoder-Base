/** @summary Verify localized tab labels grow and remain inside the available row. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const compilerPath = process.env.SIMODER_TYPESCRIPT_PATH;
if (!compilerPath) throw new Error("Set SIMODER_TYPESCRIPT_PATH to the prepared TypeScript compiler");
const ts = (await import(pathToFileURL(compilerPath).href)).default;
const source = fs.readFileSync(new URL("../ui/src/applicator/reconciler/native-tab-sizing.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES5 } }).outputText;
const context = { exports: {} };
vm.runInNewContext(js, context);
const width = context.exports.nativeTabMinWidth;
assert.equal(width(50, 600), 70);
assert.equal(width(220, 600), 240);
assert.equal(width(700, 600), 600);
assert.equal(width(20, 0), 0);
console.log("native tab localization sizing passed");
