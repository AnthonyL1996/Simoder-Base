/** @summary Verify Custom.* reconciler components, 1:1 baseline fidelity, 9-slice scaling, AppBar, ComboBox portal, Slider, TreeTable, and Accordion. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";

const bundle = fs.readFileSync(new URL("../ui/applicator.js", import.meta.url), "utf8");

function createMockEnv() {
    const events = [];
    const docListeners = {};
    const makeEl = (tag) => {
        const el = {
            tagName: String(tag).toUpperCase(),
            id: "",
            className: "",
            textContent: "",
            src: "",
            style: {},
            attributes: {},
            children: [],
            childNodes: [],
            parentNode: null,
            offsetHeight: 0,
            clientHeight: 0,
            scrollTop: 0,
            setAttribute(k, v) { this.attributes[k] = String(v); },
            getAttribute(k) { return this.attributes[k] !== undefined ? this.attributes[k] : null; },
            removeAttribute(k) { delete this.attributes[k]; },
            appendChild(c) {
                if (c.parentNode) c.parentNode.removeChild(c);
                c.parentNode = this;
                this.children.push(c);
                this.childNodes.push(c);
                return c;
            },
            insertBefore(c, ref) {
                if (c.parentNode) c.parentNode.removeChild(c);
                c.parentNode = this;
                const idx = ref ? this.children.indexOf(ref) : -1;
                if (idx === -1) {
                    this.children.push(c);
                    this.childNodes.push(c);
                } else {
                    this.children.splice(idx, 0, c);
                    this.childNodes.splice(idx, 0, c);
                }
                return c;
            },
            removeChild(c) {
                const idx = this.children.indexOf(c);
                if (idx !== -1) {
                    this.children.splice(idx, 1);
                    this.childNodes.splice(idx, 1);
                }
                c.parentNode = null;
                return c;
            },
            contains(other) {
                let cur = other;
                while (cur) {
                    if (cur === this) return true;
                    cur = cur.parentNode;
                }
                return false;
            },
            getBoundingClientRect() {
                return { left: 20, top: 40, right: 215, bottom: 68, width: 195, height: 28 };
            },
            querySelectorAll(sel) {
                const res = [];
                const walk = (n) => {
                    if (sel === "[data-simoder-slice-piece]" && n.getAttribute("data-simoder-slice-piece") !== null) res.push(n);
                    if (sel === ".simoder-launcher-shell" && String(n.className).indexOf("simoder-launcher-shell") !== -1) res.push(n);
                    for (const ch of n.children) walk(ch);
                };
                walk(this);
                return res;
            },
        };
        return el;
    };

    const doc = {
        head: makeEl("head"),
        body: makeEl("body"),
        documentElement: { clientWidth: 1280, clientHeight: 720 },
        createElement: makeEl,
        getElementById(id) {
            const walk = (n) => {
                if (n.id === id) return n;
                for (const ch of n.children) {
                    const found = walk(ch);
                    if (found) return found;
                }
                return null;
            };
            return walk(doc.body) || walk(doc.head);
        },
        querySelectorAll: (sel) => doc.body.querySelectorAll(sel),
        addEventListener(ev, fn) {
            docListeners[ev] = docListeners[ev] || [];
            docListeners[ev].push(fn);
        },
        removeEventListener(ev, fn) {
            if (!docListeners[ev]) return;
            docListeners[ev] = docListeners[ev].filter((f) => f !== fn);
        },
    };

    let maximizeToggles = 0;
    let dragCalls = 0;
    const win = {
        document: doc,
        innerWidth: 1280,
        innerHeight: 720,
        __simoderMockPhase: "app.window",
        __simoderWindowHost: {
            maximized: false,
            dragWindow() { dragCalls += 1; },
            toggleMaximize() {
                maximizeToggles += 1;
                win.__simoderWindowHost.maximized = !win.__simoderWindowHost.maximized;
            },
        },
    };

    const loadModule = vm.runInNewContext(
        bundle.replace(
            'var __entry = __require("./__root__", "./index");\n  return __entry.default(packetText);',
            'return __require("./__root__", packetText);'
        ),
        { window: win, document: doc }
    );
    const { renderDeclarativeNode } = loadModule("./reconciler/widgets");
    const host = { events: [] };
    const pushEvent = (_h, patchId, action, targetId, value) => {
        events.push({ patchId, action, targetId, value });
    };

    return {
        doc,
        win,
        host,
        events,
        getStats: () => ({ maximizeToggles, dragCalls }),
        render: (node) => renderDeclarativeNode(host, doc, "test.patch", node, pushEvent),
    };
}

function findAll(root, pred, out = []) {
    if (pred(root)) out.push(root);
    for (const ch of root.children || []) findAll(ch, pred, out);
    return out;
}

test("Custom.Button preserves 1:1 baseline dimensions and switches to 9slice when scaled", () => {
    const env = createMockEnv();
    const std = env.render({ kind: "custom_button", id: "b1", label: "OK", variant: "standard" });
    assert.equal(std.getAttribute("data-simoder-slice-mode"), "1to1");
    assert.equal(std.style.width, "130px");
    assert.equal(std.style.height, "28px");

    const conf = env.render({ kind: "custom_button", id: "b2", label: "YES", variant: "confirm" });
    assert.equal(conf.getAttribute("data-simoder-slice-mode"), "1to1");
    assert.equal(conf.style.width, "110px");
    assert.equal(conf.style.height, "25px");

    const play = env.render({ kind: "custom_button", id: "b3", label: "PLAY", variant: "play" });
    assert.equal(play.getAttribute("data-simoder-slice-mode"), "1to1");
    assert.equal(play.style.width, "300px");
    assert.equal(play.style.height, "74px");

    const scaled = env.render({ kind: "custom_button", id: "b4", label: "SCALED", variant: "standard", width: 240, height: 40 });
    assert.equal(scaled.getAttribute("data-simoder-slice-mode"), "9slice");
    assert.equal(scaled.style.width, "240px");
    assert.equal(scaled.style.height, "40px");
    assert.equal(scaled.querySelectorAll("[data-simoder-slice-piece]").length, 9);
});

test("Custom.RoundButton omits X when icon is nil, supports maximize/restore, and scales cleanly", () => {
    const env = createMockEnv();
    const blank = env.render({ kind: "custom_round_button", id: "r_blank", action: "ping" });
    assert.equal(blank.getAttribute("data-simoder-slice-mode"), "1to1");
    assert.equal(blank.style.width, "22px");
    assert.equal(blank.children.length, 0);
    assert.equal(blank.textContent, "");
    blank.onclick();
    assert.equal(env.events[0].action, "ping");

    const maxBtn = env.render({ kind: "custom_round_button", id: "r_max", icon: "maximize", width: 36, height: 36 });
    assert.equal(maxBtn.getAttribute("data-simoder-slice-mode"), "scaled");
    assert.equal(maxBtn.getAttribute("data-simoder-icon"), "maximize");
    assert.equal(maxBtn.style.width, "36px");
});

test("Custom.WindowControls is 106x33 (1to1) for 2 buttons and 133x33 (9slice) for 3 buttons, with AppBar dblclick", () => {
    const env = createMockEnv();
    const two = env.render({ kind: "custom_window_controls", minimizable: true, closable: true });
    assert.equal(two.getAttribute("data-simoder-slice-mode"), "1to1");
    assert.equal(two.style.width, "106px");
    assert.equal(two.style.height, "33px");

    const three = env.render({ kind: "custom_window_controls", minimizable: true, maximizable: true, closable: true });
    assert.equal(three.getAttribute("data-simoder-slice-mode"), "9slice");
    assert.equal(three.style.width, "133px");
    assert.equal(three.style.height, "33px");
    const icons = findAll(three, (n) => n.getAttribute && n.getAttribute("data-simoder-icon") !== null).map((n) => n.getAttribute("data-simoder-icon"));
    assert.ok(icons.indexOf("minimize") !== -1);
    assert.ok(icons.indexOf("maximize") !== -1);
    assert.ok(icons.indexOf("close") !== -1);

    const bar = env.render({
        kind: "custom_app_bar",
        id: "main_bar",
        dragTarget: "gallery_drag",
        title: "Simoder UI Gallery",
        minimizable: true,
        maximizable: true,
        closable: true,
    });
    const dragEl = findAll(bar, (n) => n.id === "gallery_drag")[0];
    assert.ok(dragEl);
    dragEl.onmousedown({ target: dragEl });
    dragEl.ondblclick({ target: dragEl });
    assert.equal(env.getStats().dragCalls, 1);
    assert.equal(env.getStats().maximizeToggles, 1);
});

test("Custom.ComboBox mounts floating portal on document.body and supports keyboard selection", () => {
    const env = createMockEnv();
    const combo = env.render({
        kind: "custom_combo_box",
        id: "lang_combo",
        value: "luau",
        options: [
            { value: "luau", label: "Luau" },
            { value: "tsx", label: "TSX" },
            { value: "jsx", label: "JSX" },
        ],
        action: "select_lang",
    });
    const trigger = findAll(combo, (n) => n.getAttribute && n.getAttribute("role") === "combobox")[0];
    assert.ok(trigger);
    trigger.onclick();
    const portal = env.doc.getElementById("simoder-combobox-portal");
    assert.ok(portal, "portal must mount directly in document.body");
    assert.equal(portal.style.position, "fixed");
    assert.equal(portal.children.length, 3);

    trigger.onkeydown({ keyCode: 40, preventDefault() {} });
    trigger.onkeydown({ keyCode: 13, preventDefault() {} });
    assert.equal(env.doc.getElementById("simoder-combobox-portal"), null);
    assert.equal(env.events.length, 1);
    assert.equal(env.events[0].action, "select_lang");
    assert.equal(env.events[0].value, "tsx");
});

test("Custom.Slider handles keyboard stepping and clamps to bounds", () => {
    const env = createMockEnv();
    const slider = env.render({
        kind: "custom_slider",
        id: "w_slider",
        label: "Width",
        min: 100,
        max: 200,
        step: 10,
        value: 130,
        action: "slide_w",
    });
    const box = findAll(slider, (n) => n.getAttribute && n.getAttribute("role") === "slider")[0];
    assert.ok(box);
    box.onkeydown({ keyCode: 39, preventDefault() {} });
    assert.equal(env.events[0].action, "slide_w");
    assert.equal(env.events[0].value, "140");
    box.onkeydown({ keyCode: 35, preventDefault() {} });
    assert.equal(env.events[1].value, "200");
});

test("Custom.TreeTable renders sticky header, grid cells, indentation, and separates chevron expand from row select", () => {
    const env = createMockEnv();
    const tt = env.render({
        kind: "tree_table",
        id: "nav_tt",
        selectedId: "btn",
        columns: [
            { key: "name", label: "Component", width: 180 },
            { key: "origin", label: "Origin", width: 80 },
        ],
        rows: [
            {
                id: "cat_btn",
                label: "Buttons",
                expanded: true,
                selectable: false,
                cells: ["Folder"],
                children: [
                    { id: "btn", label: "StandardButton", cells: ["Vanilla"] },
                ],
            },
        ],
    });
    const headers = findAll(tt, (n) => n.tagName === "TH").map((n) => n.textContent);
    assert.deepEqual(headers, ["Component", "Origin"]);
    const bodyRows = findAll(tt, (n) => n.tagName === "TR" && n.getAttribute("role") === "row");
    assert.equal(bodyRows.length, 2);

    const chevron = findAll(bodyRows[0], (n) => n.getAttribute && n.getAttribute("role") === "button")[0];
    let stopped = false;
    chevron.onclick({ stopPropagation() { stopped = true; } });
    assert.equal(stopped, true);
    assert.equal(env.events[0].action, "tree_toggle");
    assert.equal(env.events[0].value, "false");

    bodyRows[1].onclick();
    assert.equal(env.events[1].action, "tree_select");
    assert.equal(env.events[1].targetId, "btn");
});

test("Custom.Accordion supports single and multiple expand modes plus nesting", () => {
    const env = createMockEnv();
    const acc = env.render({
        kind: "accordion",
        id: "docs_acc",
        multiple: false,
        items: [
            { id: "s1", label: "Props", defaultExpanded: true, children: [{ kind: "text", text: "Prop A" }] },
            {
                id: "s2",
                label: "Notes",
                children: [
                    {
                        kind: "accordion",
                        id: "nested_acc",
                        items: [{ id: "n1", label: "Nested", children: [{ kind: "text", text: "Inner" }] }],
                    },
                ],
            },
        ],
    });
    const headers = findAll(acc, (n) => n.getAttribute && n.getAttribute("data-simoder-accordion-id") !== null);
    assert.equal(headers.length, 3);
    assert.equal(headers[0].getAttribute("aria-expanded"), "true");
    assert.equal(headers[1].getAttribute("aria-expanded"), "false");

    headers[1].onclick();
    assert.equal(headers[0].getAttribute("aria-expanded"), "false");
    assert.equal(headers[1].getAttribute("aria-expanded"), "true");
    assert.equal(env.events[0].action, "accordion_toggle");
    assert.equal(env.events[0].targetId, "s2");
    assert.equal(env.events[0].value, "true");
});

test("jsx-runtime Custom.* factories emit valid nodes and applicator.js omits simoder-ui-v1 header", async () => {
    assert.equal(bundle.startsWith("/* simoder-ui-v1"), false, "applicator.js must be headerless");
    const { Custom, Icons } = await import("../ui/jsx-runtime.js");
    const env = createMockEnv();
    const shell = Custom.LauncherShell({
        id: "shell",
        appBar: Custom.AppBar({
            id: "bar",
            title: "JSX Test",
            minimizable: true,
            maximizable: true,
            closable: true,
        }),
        children: [
            Custom.ComboBox({ id: "cb", value: "a", options: [{ value: "a", label: "Alpha" }] }),
            Custom.RoundButton({ id: "rb", icon: Icons.Maximize }),
            Custom.TreeTable({
                id: "tt",
                columns: [{ key: "name", label: "Name" }],
                rows: [Custom.TreeTableRow({ id: "r1", label: "Row 1" })],
            }),
            Custom.Accordion({
                id: "acc",
                items: [Custom.AccordionItem({ id: "i1", label: "Item 1" })],
            }),
        ],
    });
    const rendered = env.render(shell);
    assert.ok(String(rendered.className).indexOf("simoder-launcher-shell") !== -1);
});
