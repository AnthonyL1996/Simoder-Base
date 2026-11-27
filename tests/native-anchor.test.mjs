/** @summary Verify positioning against short and long localized labels. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const compilerPath = process.env.SIMODER_TYPESCRIPT_PATH;
if (!compilerPath) throw new Error("Set SIMODER_TYPESCRIPT_PATH to the prepared TypeScript compiler");
const ts = (await import(pathToFileURL(compilerPath).href)).default;

const source = fs.readFileSync(new URL("../ui/src/applicator/anchors/native-anchor.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES5 } }).outputText;
const context = { exports: {} };
vm.runInNewContext(js, context);
const position = context.exports.positionAfterText;
const short = position(550, 65, 9, 50, 75, 12, 81, 20, 8);
const translated = position(550, 65, 9, 50, 160, 12, 81, 20, 8);
assert.equal(short.x, 92);
assert.equal(translated.x - short.x, 85);
assert.equal(translated.y, short.y);
const narrow = position(220, 65, 9, 50, 160, 12, 81, 20, 8);
assert.equal(narrow.x, 9);
assert.ok(narrow.y + 20 <= 50);
console.log("localized anchor positioning passed");
