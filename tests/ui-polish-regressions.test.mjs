/** @summary Regression unit tests for AppBar resize sync, Drawer TreeTable width/tooltips/badges, responsive Checkbox, and chrome drag deduplication. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const bundle = fs.readFileSync(new URL("../ui/applicator.js", import.meta.url), "utf8");
const stylesCss = fs.readFileSync(new URL("../ui/src/applicator/styles.css", import.meta.url), "utf8");

function createDomEnv(opts = {}) {
    const events = [];
    const sounds = [];
    const docListeners = {};
    const byId = {};
    const makeEl = (tag) => {
        const el = {
            tagName: String(tag).toUpperCase(),
            _id: "",
            className: "",
            textContent: "",
            style: {},
            attributes: {},
            children: [],
            childNodes: [],
            parentNode: null,
            firstChild: null,
            offsetHeight: 0,
            offsetTop: 0,
            setAttribute(k, v) { this.attributes[k] = String(v); },
            getAttribute(k) { return this.attributes[k] !== undefined ? this.attributes[k] : null; },
            removeAttribute(k) { delete this.attributes[k]; },
            appendChild(c) {
                if (c.parentNode) c.parentNode.removeChild(c);
                c.parentNode = this;
                this.children.push(c);
                this.childNodes.push(c);
                this.firstChild = this.children[0] || null;
                return c;
            },
            removeChild(c) {
                const idx = this.children.indexOf(c);
                if (idx !== -1) { this.children.splice(idx, 1); this.childNodes.splice(idx, 1); }
                this.firstChild = this.children[0] || null;
                c.parentNode = null;
            },
            getBoundingClientRect() {
                return this._rect || { left: 0, top: 0, right: 200, bottom: this.offsetHeight || 28, width: 200, height: this.offsetHeight || 28 };
            },
            querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
            querySelectorAll(sel) {
                const out = [];
                const wantAttr = sel.startsWith("[") && sel.endsWith("]") ? sel.slice(1, -1) : null;
                const wantClass = sel.startsWith(".") ? sel.slice(1) : null;
                const wantTag = !wantAttr && !wantClass ? sel.toUpperCase() : null;
                const walk = (n) => {
                    for (const ch of n.children || []) {
                        const cls = String(ch.className || "").split(/\s+/);
                        if ((wantAttr && ch.getAttribute(wantAttr) !== null)
                            || (wantClass && cls.includes(wantClass))
                            || (wantTag && ch.tagName === wantTag)) {
                            out.push(ch);
                        }
                        walk(ch);
                    }
                };
                walk(this);
                return out;
            },
        };
        Object.defineProperty(el, "id", {
            get() { return this._id; },
            set(v) { this._id = String(v); if (v) byId[this._id] = this; },
        });
        return el;
    };

    const document = {
        head: makeEl("head"),
        body: makeEl("body"),
        documentElement: { clientWidth: 1040, clientHeight: 700 },
        createElement: makeEl,
        getElementById(id) { return byId[id] || null; },
        querySelector(sel) { return this.body.querySelector(sel); },
        querySelectorAll(sel) { return this.body.querySelectorAll(sel); },
        addEventListener(type, fn) {
            docListeners[type] = docListeners[type] || [];
            docListeners[type].push(fn);
        },
        removeEventListener(type, fn) {
            if (!docListeners[type]) return;
            docListeners[type] = docListeners[type].filter((f) => f !== fn);
        },
        dispatchDocEvent(type, ev) {
            for (const fn of [...(docListeners[type] || [])]) fn(ev);
        },
    };

    const windowObj = {
        document,
        innerWidth: 1040,
        innerHeight: 700,
        addEventListener() {},
        __simoderUiHost: { events },
        __simoderWindowHost: opts.windowHost || { dragCalls: 0, maxCalls: 0, drag() { this.dragCalls += 1; }, toggleMaximize() { this.maxCalls += 1; } },
        scrui: {
            IDFromName(name) {
                let h = 0x811c9dc5;
                const s = String(name || "").toLowerCase();
                for (let i = 0; i < s.length; i += 1) {
                    h = (((h * 0x01000193) >>> 0) ^ s.charCodeAt(i)) >>> 0;
                }
                return h >>> 0;
            },
            gUIManager: {
                mCachedLayouts: {},
                GetRootWindow: () => opts.rootWin || { mRootElement: makeEl("div") },
            },
            cControlBase: {
                Deserialize(tree, parent) {
                    const ctrl = {
                        mRootElement: makeEl("div"),
                        mEnabled: true,
                        mSelected: false,
                        SetPosition() {},
                        SetEnabled(v) { this.mEnabled = v; },
                        SetSelected(v) { this.mSelected = v; },
                        FindControlByID(id) { return Number(tree.controlID) === id ? this : null; },
                        DestroyControl() {},
                    };
                    if (parent && parent.mRootElement && parent.mRootElement.appendChild) {
                        parent.mRootElement.appendChild(ctrl.mRootElement);
                    }
                    return ctrl;
                },
            },
            Play2DSound(id) { sounds.push(id); },
        },
        __simoderModEvent(gen, patchId, action, targetId, value) {
            events.push({ gen, patchId, action, targetId, value });
        },
    };
    const ctx = vm.createContext({ window: windowObj, document, console, setTimeout, clearTimeout });
    const applyFn = vm.runInContext(bundle, ctx);
    return { applyFn, document, windowObj, events, sounds };
}

function syncWinNode(env, node, gameLayouts = {}, revision = 1) {
    const raw = env.applyFn(JSON.stringify({
        op: "sync",
        revision,
        reloadGen: 1,
        gameLayouts,
        patches: [{
            patchId: "appwin.gallery",
            ownerModId: "simoder.ui_gallery",
            ownerGeneration: 1,
            view: "*",
            slot: "window.root",
            op: "append",
            node,
        }],
    }));
    const res = JSON.parse(raw);
    assert.equal(res.ok, true, res.error || "applyPatch failed");
    return res;
}

test("LauncherShell syncs body top on observe when AppBar wraps to two rows", () => {
    const env = createDomEnv();
    syncWinNode(env, {
        kind: "launcher_shell",
        id: "shell1",
        children: [
            {
                kind: "custom_app_bar",
                id: "bar1",
                title: "Simoder UI Gallery",
                toolbar: [{ kind: "custom_button", id: "b1", label: "Hide Drawer", action: "toggle" }],
            },
            { kind: "panel", id: "body1", children: [] },
        ],
    });

    const bar = env.document.body.querySelectorAll(".simoder-custom-appbar")[0];
    const body = env.document.body.querySelectorAll(".simoder-launcher-shell-body")[0];
    bar.offsetHeight = 106;
    env.applyFn(JSON.stringify({ op: "observe" }));
    assert.equal(body.style.top, "106px");
});

test("Drawer TreeTable CSS sets width:auto and Drawer syncs TreeTable top offset", () => {
    assert.match(stylesCss, /\.simoder-nav-drawer>\.simoder-treetable\{[^}]*width:auto;/);
    const env = createDomEnv();
    syncWinNode(env, {
        kind: "panel",
        id: "drawer",
        className: "simoder-nav-drawer",
        children: [
            { kind: "panel", id: "search_wrap", className: "simoder-field", children: [] },
            {
                kind: "tree_table",
                id: "tt",
                columns: [{ key: "c", label: "Component", width: "72%" }, { key: "o", label: "Origin", width: "28%" }],
                rows: [{ kind: "tree_table_row", id: "r1", label: "Custom.Button", cells: ["SIMODER"] }],
            },
        ],
    });
    const field = env.document.body.querySelectorAll(".simoder-field")[0];
    const tt = env.document.body.querySelectorAll(".simoder-treetable")[0];
    field.offsetTop = 6;
    field.offsetHeight = 32;
    env.applyFn(JSON.stringify({ op: "observe" }));
    assert.equal(tt.style.top, "44px");
});

test("TreeTable adds hover tooltips and pins folder count badge without clipping", () => {
    const env = createDomEnv();
    syncWinNode(env, {
        kind: "tree_table",
        id: "tt_badge",
        columns: [{ key: "c", label: "Component", width: "72%" }, { key: "o", label: "Origin", width: "28%" }],
        rows: [
            {
                kind: "tree_table_row",
                id: "folder_cf",
                label: "Containers & Feedback",
                badge: "2",
                expanded: false,
                cells: [""],
                children: [{ kind: "tree_table_row", id: "child1", label: "ProgressBar", cells: ["VANILLA"] }],
            },
        ],
    });

    const tr = env.document.body.querySelectorAll(".simoder-treetable-row")[0];
    const line = env.document.body.querySelectorAll(".simoder-treetable-tree-line")[0];
    const lbl = env.document.body.querySelectorAll(".simoder-treetable-label")[0];
    const badge = env.document.body.querySelectorAll(".simoder-treetable-badge")[0];
    assert.equal(tr.getAttribute("title"), "Containers & Feedback (2)");
    assert.equal(lbl.getAttribute("title"), "Containers & Feedback (2)");
    assert.equal(line.style.paddingRight, "30px");
    assert.equal(lbl.style.textOverflow, "ellipsis");
    assert.equal(badge.textContent, "2");
});

test("Native Checkbox mounts responsive 25x25 SettingsCheckbox without 360px overflow", () => {
    const env = createDomEnv();
    syncWinNode(
        env,
        { kind: "checkbox", id: "pg_disabled", label: "Disabled", checked: false, action: "gallery_ctrl_change" },
        {
            "Layouts/GlobalUI/SettingsCheckbox.js": {
                controlID: 1,
                children: [
                    { controlID: 241695679, left: -110, top: 10, width: 300, height: 26 },
                    { controlID: 242995460, left: 205, top: 7, width: 25, height: 25, horizontalPinType: 2 },
                ],
            },
        }
    );

    const row = env.document.body.querySelectorAll(".simoder-checkbox-row")[0];
    assert.ok(row, "Expected responsive .simoder-checkbox-row wrapper");
    assert.equal(row.style.maxWidth, "100%");
    assert.notEqual(row.style.width, "360px");
    row.onclick({ stopPropagation() {} });
    assert.equal(env.events[0].action, "gallery_ctrl_change");
    assert.equal(env.events[0].value, "true");
    assert.ok(env.sounds.length > 0);
});

test("Custom.AppBar skips duplicate drag and maximize when defaultPrevented is set", () => {
    const env = createDomEnv();
    syncWinNode(env, {
        kind: "custom_app_bar",
        id: "bar_dedup",
        title: "Simoder UI Gallery",
        dragTarget: "gallery_window_title",
    });

    const topStrip = env.document.body.querySelectorAll(".simoder-custom-appbar-top")[0];
    topStrip.onmousedown({ defaultPrevented: true, target: topStrip });
    topStrip.ondblclick({ defaultPrevented: true, target: topStrip });
    assert.equal(env.windowObj.__simoderWindowHost.dragCalls, 0);
    assert.equal(env.windowObj.__simoderWindowHost.maxCalls, 0);

    topStrip.onmousedown({ defaultPrevented: false, target: topStrip });
    topStrip.ondblclick({ defaultPrevented: false, target: topStrip });
    assert.equal(env.windowObj.__simoderWindowHost.dragCalls, 1);
    assert.equal(env.windowObj.__simoderWindowHost.maxCalls, 1);
});

test("Native Slider strips SettingsSlider row offset so visual track and interactive hitbox match 1:1", () => {
    const mounted = [];
    const env = createDomEnv();
    env.windowObj.scrui.cControlBase.Deserialize = (tree, parent) => {
        const makeCtrl = (n) => {
            const c = {
                mRootElement: env.document.createElement("div"),
                mLeft: n.left || 0,
                mTop: n.top || 0,
                mWidth: n.width || 0,
                mHeight: n.height || 0,
                mChildren: [],
                SetPosition(x, y, w, h) {
                    this.mLeft = x; this.mTop = y; this.mWidth = w; this.mHeight = h;
                    this.mRootElement.style.left = x + "px";
                    this.mRootElement.style.top = y + "px";
                    this.mRootElement.style.width = w + "px";
                    this.mRootElement.style.height = h + "px";
                },
                SetEnabled() {},
                FindControlByID(id) {
                    if (Number(n.controlID) === id) return this;
                    for (const ch of this.mChildren) {
                        const hit = ch.FindControlByID(id);
                        if (hit) return hit;
                    }
                    return null;
                },
                DestroyControl() {},
            };
            c.mRootElement._rect = { left: 20 + c.mLeft, top: 20 + c.mTop, width: c.mWidth, height: c.mHeight };
            for (const chNode of n.children || []) {
                const childCtrl = makeCtrl(chNode);
                c.mChildren.push(childCtrl);
                c.mRootElement.appendChild(childCtrl.mRootElement);
            }
            return c;
        };
        const rootCtrl = makeCtrl(tree);
        mounted.push({ tree, rootCtrl });
        if (parent && parent.mRootElement) parent.mRootElement.appendChild(rootCtrl.mRootElement);
        return rootCtrl;
    };

    syncWinNode(
        env,
        { kind: "slider", id: "pg_slider", label: "Audio Master Volume", min: 0, max: 100, step: 1, value: 20, width: 195, action: "demo_slider" },
        {
            "Layouts/GlobalUI/SettingsSlider.js": {
                controlID: 1,
                left: 0,
                top: 0,
                width: 560,
                height: 38,
                children: [
                    { controlID: 241695679, left: 0, top: 8, width: 180, height: 22 },
                    {
                        controlID: 999,
                        left: 200,
                        top: 4,
                        width: 195,
                        height: 30,
                        horizontalPinType: 1,
                        children: [
                            { controlID: 242839779, left: 0, top: 9, width: 195, height: 11 },
                            { controlID: 242839808, left: 0, top: 1, width: 27, height: 27 },
                        ],
                    },
                ],
            },
        }
    );

    assert.equal(mounted.length, 1);
    assert.equal(mounted[0].tree.left, 0);
    assert.equal(mounted[0].tree.horizontalPinType, 0);
    const barCtrl = mounted[0].rootCtrl.FindControlByID(242839779);
    const knobCtrl = mounted[0].rootCtrl.FindControlByID(242839808);
    assert.equal(barCtrl.mRootElement.style.left, "0px");
    assert.equal(barCtrl.mRootElement.style.width, "195px");
    assert.equal(knobCtrl.mLeft, Math.round(0.2 * (195 - 27)));

    const wrap = env.document.body.querySelectorAll(".simoder-native-control")[0];
    barCtrl.mRootElement._rect = { left: 20, top: 20, width: 195, height: 11 };
    knobCtrl.mRootElement._rect = { left: 20, top: 20, width: 27, height: 27 };
    wrap.onmousedown({ clientX: 20 + 195 / 2, preventDefault() {} });
    assert.equal(env.events[0].action, "demo_slider");
    assert.equal(env.events[0].value, "50");
});

test("Custom.Slider emits live events and updates re-mounted DOM during mousemove before releasing LPM", async () => {
    const env = createDomEnv();
    syncWinNode(env, {
        kind: "custom_slider",
        id: "pg_live_slider",
        label: "Volume",
        min: 0,
        max: 100,
        step: 1,
        value: 10,
        width: 227,
        action: "demo_live_slider",
    }, 1);

    const box = env.document.body.querySelectorAll(".simoder-custom-slider-box")[0];
    box._rect = { left: 100, top: 50, width: 227, height: 28 };
    const knob = env.document.body.querySelectorAll(".simoder-custom-slider-knob")[0];
    knob._rect = { left: 100, top: 50, width: 27, height: 27 };

    box.onmousedown({ button: 0, clientX: 100 + 27 / 2 + 40, preventDefault() {} });
    assert.equal(env.events.length, 1);
    assert.equal(env.events[0].value, "20");

    // Simulate Luau live re-render replacing the DOM element mid-drag while LPM is still held
    syncWinNode(env, {
        kind: "custom_slider",
        id: "pg_live_slider",
        label: "Volume",
        min: 0,
        max: 100,
        step: 1,
        value: 20,
        width: 227,
        action: "demo_live_slider",
    }, 2);

    await new Promise((r) => setTimeout(r, 35));
    env.document.dispatchDocEvent("mousemove", { clientX: 100 + 27 / 2 + 120 });

    assert.equal(env.events.length, 1, "Expected live emit during mousemove before mouseup");
    assert.equal(env.events[0].value, "60");
    const newLabel = env.document.body.querySelectorAll(".simoder-field-label")[0];
    assert.equal(newLabel.textContent, "Volume: 60", "Newly mounted label must update live during mousemove");
});
