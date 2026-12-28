/** @summary Verify native scrui palette/drawer integration reusing Parks layout (0xE99FFF56), PaletteSubCategoryButton.js, and BuildingItemUI.js. */
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

function makeFakeElement(tag) {
    const attrs = {};
    return {
        tagName: String(tag || "div").toUpperCase(),
        className: "",
        style: {},
        children: [],
        parentNode: null,
        get firstChild() { return this.children.length > 0 ? this.children[0] : null; },
        setAttribute(k, v) { attrs[k] = String(v); },
        getAttribute(k) { return attrs[k] || null; },
        appendChild(child) {
            if (child.parentNode && child.parentNode.removeChild) {
                child.parentNode.removeChild(child);
            }
            child.parentNode = this;
            this.children.push(child);
            return child;
        },
        removeChild(child) {
            const idx = this.children.indexOf(child);
            if (idx !== -1) {
                this.children.splice(idx, 1);
                child.parentNode = null;
            }
            return child;
        },
    };
}

function makeFakeDoc() {
    return {
        createElement(tag) { return makeFakeElement(tag); },
    };
}

function makeFakeCategoryLayout(parent) {
    const divider = { visible: false, SetVisibility(v) { this.visible = !!v; } };
    const makeIcon = () => ({ image: null, SetWindowImage(url) { this.image = url; } });
    const btn = {
        mUserData: null,
        visible: true,
        tooltip: null,
        selected: false,
        buttonIconNormal: makeIcon(),
        buttonIconNormalOn: makeIcon(),
        buttonIconCaution: makeIcon(),
        buttonIconCritical: makeIcon(),
        SetVisibility(v) { this.visible = !!v; },
        SetTooltipText(t) { this.tooltip = t; },
        SetSelected(v) { this.selected = !!v; },
    };
    const btnOn = {
        mUserData: null,
        visible: false,
        tooltip: null,
        SetVisibility(v) { this.visible = !!v; },
        SetTooltipText(t) { this.tooltip = t; },
    };
    const ctrl = {
        mLeft: 0, mTop: 0, mWidth: 38, mHeight: 38,
        visible: true, destroyed: false, mParentControl: parent,
        divider, btn, btnOn,
        SetPosition(x, y, w, h) {
            this.mLeft = x; this.mTop = y;
            if (typeof w === "number") { this.mWidth = w; }
            if (typeof h === "number") { this.mHeight = h; }
        },
        SetVisibility(v) { this.visible = !!v; },
        FindControlByID(id) {
            if (id === 244289442) { return divider; }
            if (id === 161711552) { return btn; }
            if (id === 228930836) { return btnOn; }
            return null;
        },
        DestroyControl() {
            this.destroyed = true;
            if (parent && Array.isArray(parent.mChildren)) {
                const idx = parent.mChildren.indexOf(this);
                if (idx !== -1) { parent.mChildren.splice(idx, 1); }
            }
        },
    };
    if (parent && Array.isArray(parent.mChildren)) { parent.mChildren.push(ctrl); }
    return ctrl;
}

function makeFakeSubCategoryLayout(parent) {
    const textOn = { text: "", SetRawText(t) { this.text = t; } };
    const textOff = { text: "", SetRawText(t) { this.text = t; } };
    const unlock = { visible: true, SetVisibility(v) { this.visible = !!v; } };
    const btn = {
        mUserData: null,
        selected: false,
        SetSelected(v) { this.selected = !!v; },
    };
    const tab = {
        mLeft: 0, mTop: 0, mWidth: 96, mHeight: 21,
        btn, textOn, textOff, unlock,
        SetPosition(x, y, w, h) {
            this.mLeft = x; this.mTop = y;
            if (typeof w === "number") { this.mWidth = w; }
            if (typeof h === "number") { this.mHeight = h; }
        },
        FindControlByID(id) {
            if (id === 204051110) { return btn; }
            if (id === 230397837) { return textOn; }
            if (id === 230397836) { return textOff; }
            if (id === 219781060) { return unlock; }
            return null;
        },
    };
    if (parent && Array.isArray(parent.mChildren)) { parent.mChildren.push(tab); }
    return tab;
}

function makeFakeToolCardLayout(parent) {
    const icon = { image: null, SetWindowImage(url) { this.image = url; } };
    const unlock = { visible: true, SetVisibility(v) { this.visible = !!v; } };
    const dlcUnlock = { visible: true, SetVisibility(v) { this.visible = !!v; } };
    const lock = { visible: true, SetVisibility(v) { this.visible = !!v; } };
    const upgradeOverlay = { visible: true, SetVisibility(v) { this.visible = !!v; } };
    const btn = {
        mUserData: null,
        selected: false,
        enabled: true,
        ignoreMouse: true,
        opacity: 0,
        SetSelected(v) { this.selected = !!v; },
        SetEnabled(v) { this.enabled = !!v; },
        SetIgnoreMouse(v) { this.ignoreMouse = !!v; },
        SetOpacity(v) { this.opacity = v; },
        FindControlByID(id) { return id === 158840632 ? icon : null; },
    };
    const card = {
        mLeft: 0, mTop: 0, mWidth: 96, mHeight: 92, visible: true,
        ignoreMouse: true,
        btn, icon, unlock, dlcUnlock, lock, upgradeOverlay,
        SetPosition(x, y, w, h) {
            this.mLeft = x; this.mTop = y;
            if (typeof w === "number") { this.mWidth = w; }
            if (typeof h === "number") { this.mHeight = h; }
        },
        SetVisibility(v) { this.visible = !!v; },
        SetIgnoreMouse(v) { this.ignoreMouse = !!v; },
        FindControlByID(id) {
            if (id === 158753137) { return btn; }
            if (id === 158840632) { return icon; }
            if (id === 219781060) { return unlock; }
            if (id === 263666682) { return dlcUnlock; }
            if (id === 200667583) { return lock; }
            if (id === 247609078) { return upgradeOverlay; }
            return null;
        },
        FindAnimationByID(id) { return id === 245429366 ? { id } : null; },
    };
    if (parent && Array.isArray(parent.mChildren)) { parent.mChildren.push(card); }
    return card;
}

function makeFakeRegionLayerLayout(parent) {
    const iconNormal = { image: null, SetWindowImage(u) { this.image = u; } };
    const iconOn = { image: null, SetWindowImage(u) { this.image = u; } };
    const iconCrit = { image: null, SetWindowImage(u) { this.image = u; } };
    const btn = {
        mUserData: null, tooltip: null, callbacks: {},
        SetTooltipText(t) { this.tooltip = t; },
        RegisterEventCallback(evt, cb) { this.callbacks[evt] = cb; },
    };
    const ctrl = {
        mLeft: 0, mTop: 0, mWidth: 38, mHeight: 38, destroyed: false,
        btn, iconNormal, iconOn,
        SetPosition(x, y, w, h) {
            this.mLeft = x; this.mTop = y;
            if (typeof w === "number") { this.mWidth = w; }
            if (typeof h === "number") { this.mHeight = h; }
        },
        FindControlByID(id) {
            if (id === 235173108) { return btn; }
            if (id === 235173109) { return iconNormal; }
            if (id === 235173110) { return iconOn; }
            if (id === 235173111) { return iconCrit; }
            return null;
        },
        DestroyControl() {
            this.destroyed = true;
            if (parent && Array.isArray(parent.mChildren)) {
                const idx = parent.mChildren.indexOf(this);
                if (idx !== -1) { parent.mChildren.splice(idx, 1); }
            }
        },
    };
    if (parent && Array.isArray(parent.mChildren)) { parent.mChildren.push(ctrl); }
    return ctrl;
}

function loadDrawerModule(windowObj) {
    const bundle = fs.readFileSync(new URL("../ui/applicator.js", import.meta.url), "utf8");
    const loader = vm.runInNewContext(bundle.replace(
        'var __entry = __require("./__root__", "./index");\n  return __entry.default(packetText);',
        'return __require("./__root__", packetText);',
    ), { window: windowObj });
    return loader("./anchors/drawer");
}

function makeCityEnv() {
    const loadedLayouts = [];
    const loadedPanelKeys = [];
    const revealCalls = [];
    const vanillaOpened = [];
    let vanillaClosed = 0;
    let vanillaSelectCalls = 0;
    let vanillaLoadToolsCalls = 0;
    let clearPanelCalls = 0;
    let updateScrollCalls = 0;

    const makeToggleCtrl = () => ({
        mIsVisible: true,
        SetVisibility(v) { this.mIsVisible = !!v; },
    });
    const simIconCtrl = {
        mIsVisible: false,
        image: null,
        SetVisibility(v) { this.mIsVisible = !!v; },
        SetWindowImage(u) { this.image = u; },
    };
    const closeBtnLayout = {
        mLeft: 897, mTop: -94, mWidth: 28, mHeight: 28,
        SetPosition(x, y, w, h) { this.mLeft = x; this.mTop = y; this.mWidth = w; this.mHeight = h; },
        FindControlByID(id) { return id === 240419369 ? {} : null; },
    };
    const closeBackingCtrl = {
        mLeft: 896, mTop: -95, mWidth: 52, mHeight: 98,
        SetPosition(x, y, w, h) { this.mLeft = x; this.mTop = y; this.mWidth = w; this.mHeight = h; },
    };
    const subPanelMiddleCtrl = {
        mChildren: [closeBackingCtrl, closeBtnLayout],
    };
    const panelBgCtrl = {
        mLeft: 13, mTop: 4, mWidth: 358, mHeight: 122, mIsVisible: true,
        SetPosition(x, y, w, h) { this.mLeft = x; this.mTop = y; this.mWidth = w; this.mHeight = h; },
        SetVisibility(v) { this.mIsVisible = !!v; },
    };
    const recessedBarCtrl = {
        mLeft: 285, mTop: 7, mWidth: 56, mHeight: 114, mIsVisible: true,
        SetVisibility(v) { this.mIsVisible = !!v; },
    };
    const infoContainerCtrl = {
        mIsVisible: true,
        mRootElement: makeFakeElement("div"),
        mChildren: [panelBgCtrl, recessedBarCtrl],
        SetVisibility(v) { this.mIsVisible = !!v; },
    };
    const layerToggleCtrl = {
        mIsVisible: true,
        SetVisibility(v) { this.mIsVisible = !!v; },
    };
    const chromeCtrls = {
        185017193: infoContainerCtrl,
        186757736: layerToggleCtrl,
        247683512: simIconCtrl,
        248042660: makeToggleCtrl(),
        245272264: makeToggleCtrl(),
        230828025: makeToggleCtrl(),
        239812222: subPanelMiddleCtrl,
    };
    const titleCtrl = { text: "", mIsVisible: false, SetRawText(t) { this.text = t; }, SetVisibility(v) { this.mIsVisible = !!v; } };
    const subWrapCtrl = { mIsVisible: false, SetVisibility(v) { this.mIsVisible = !!v; } };
    const pagingCtrl = { mIsVisible: false, SetVisibility(v) { this.mIsVisible = !!v; } };
    const subCatParent = { mWidth: 260, SetWidth(w) { this.mWidth = w; } };
    const subCatBtnsContainer = {
        mParentControl: subCatParent,
        mChildren: [],
        DestroyChildren() { this.mChildren = []; },
    };
    const palettePanel = {
        mWidth: 390, mHeight: 92, mLeft: 0, mTop: 0,
        mParentControl: { mWidth: 390 },
        mChildren: [],
        SetPosition(x, y, w, h) { this.mLeft = x; this.mTop = y; this.mWidth = w; this.mHeight = h; },
        DestroyChildren() { this.mChildren = []; },
    };
    const paletteLayout = {
        mIsVisible: false,
        SetVisibility(v) { this.mIsVisible = !!v; },
        FindControlByID(id) {
            if (id === 161793066) { return palettePanel; }
            if (id === 215780043) { return subWrapCtrl; }
            if (id === 213112837) { return pagingCtrl; }
            if (id === 250208043) { return titleCtrl; }
            return chromeCtrls[id] || null;
        },
    };
    const categoryContainer = {
        mLeft: 100, mTop: 0, mWidth: 100, mHeight: 40,
        mChildren: [
            { mLeft: 0, mWidth: 38 },
            { mLeft: 52, mWidth: 38 }, // Disasters after 14px gap
        ],
        SetPosition(x, y, w, h) {
            this.mLeft = x; this.mTop = y; this.mWidth = w; this.mHeight = h;
        },
    };
    const rolloverLayout = { mIsVisible: true, SetVisibility(v) { this.mIsVisible = !!v; } };
    const handler = {
        mIsPaletteLoaded: true,
        mCategoryContainer: categoryContainer,
        mPanelContainer: { mRootElement: makeFakeElement("div") },
        mPanelLayout: paletteLayout,
        mSubCategoryBtnsContainer: subCatBtnsContainer,
        mRolloverLayout: rolloverLayout,
        mRolloverButton: null,
        mRevealAnim: { Start(dir) { revealCalls.push(dir); } },
        mCategoryData: {},
        mCategoryButtonsMap: {},
        mSelectedCategoryButton: null,
        mSelectedSubCategoryButton: null,
        mSelectedToolButton: null,
        mToolButtons: [],
        mToolUnlockInfoArray: {},
        mToolPanelOpen: false,
        mLastSelectedMainCategoryID: 0,
        SetCategoryButtonsState(btn) {
            if (this.mSelectedCategoryButton && this.mSelectedCategoryButton.SetSelected) {
                this.mSelectedCategoryButton.SetSelected(false);
            }
            this.mSelectedCategoryButton = btn;
            if (btn && btn.SetSelected) { btn.SetSelected(true); }
        },
        SetActiveToolButton(btn) {
            if (this.mSelectedToolButton && this.mSelectedToolButton.SetSelected) {
                this.mSelectedToolButton.SetSelected(false);
            }
            this.mSelectedToolButton = btn;
            if (btn && btn.SetSelected) { btn.SetSelected(true); }
        },
        LoadPalettePanelHelper(key) {
            loadedPanelKeys.push(key);
            this.mPanelLayout = paletteLayout;
            paletteLayout.SetVisibility(true);
        },
        ClearPanel() {
            clearPanelCalls += 1;
            palettePanel.DestroyChildren();
            this.mToolButtons = [];
            this.mToolUnlockInfoArray = {};
            this.mSelectedToolButton = null;
        },
        UpdateScrollButtons() { updateScrollCalls += 1; },
        OpenToolPanelFromID(id) { vanillaOpened.push(id); },
        CloseToolPanel() { vanillaClosed += 1; },
        LoadTools() { vanillaLoadToolsCalls += 1; },
        SelectTool() { vanillaSelectCalls += 1; },
        UpdateRollover() {},
    };

    const gUIManager = {
        LoadAndCacheLayout(path, parent) {
            loadedLayouts.push({ path, parent });
            if (path === "Layouts/Palette/CategoryButtonWithIcon2.js") { return makeFakeCategoryLayout(parent); }
            if (path === "Layouts/Palette/PaletteSubCategoryButton.js") { return makeFakeSubCategoryLayout(parent); }
            if (path === "Layouts/Palette/BuildingItemUI.js") { return makeFakeToolCardLayout(parent); }
            if (path === "Layouts/Region/DataLayerbutton2.js") { return makeFakeRegionLayerLayout(parent); }
            return null;
        },
        FindControlByID() { return null; },
    };

    const win = {
        gUIManager,
        scrui: {
            cAnimation: { kPlayForward: 1, kPlayReverse: -1 },
            kMsgTypeButtonClicked: 42,
        },
        simcity: {
            cKey: function (group, instance, type) {
                this.group = group || 0; this.instance = instance || 0; this.type = type || 0;
            },
            cToolPaletteUIHandler: {
                kBtnIDCategoryButton: 161711552,
                kBtnIDCategoryButtonOn: 228930836,
                kBtnSubCategory: 204051110,
                kTxtCategoryTextOn: 230397837,
                kTxtCategoryTextOff: 230397836,
                kWinIDPagingSystemContainer: 213112837,
                kWinIDPalettePanel: 161793066,
                kBtnIDSelectTool: 158753137,
                kWinIDToolIcon: 158840632,
                kWinUnlockContainer: 219781060,
                kTxtCategoryName: 250208043,
            },
            SetupCategoryButton(btn, layout) {
                btn.buttonIconNormal = layout.btn.buttonIconNormal;
                btn.buttonIconNormalOn = layout.btn.buttonIconNormalOn;
                btn.buttonIconCaution = layout.btn.buttonIconCaution;
                btn.buttonIconCritical = layout.btn.buttonIconCritical;
            },
            gGlobalUIHandler: {
                mHasEp: -1,
                mToolPaletteUIHandler: handler,
                mRegionViewUIHandler: null,
            },
        },
    };
    return {
        win, handler, categoryContainer, subCatBtnsContainer, subWrapCtrl, palettePanel, titleCtrl, chromeCtrls,
        simIconCtrl, closeBtnLayout, closeBackingCtrl, panelBgCtrl, recessedBarCtrl,
        rolloverLayout, loadedLayouts, loadedPanelKeys, revealCalls, vanillaOpened,
        getClearPanelCalls: () => clearPanelCalls,
        getUpdateScrollCalls: () => updateScrollCalls,
        getVanillaClosed: () => vanillaClosed,
        getVanillaSelectCalls: () => vanillaSelectCalls,
        getVanillaLoadToolsCalls: () => vanillaLoadToolsCalls,
    };
}

function makeTerraformPatches(expanded = false) {
    return [
        {
            patchId: "drawer-cat-city-terraform",
            ownerGeneration: 1,
            slot: "city.drawer",
            priority: 100,
            node: {
                kind: "custom_round_button",
                id: "drawer-cat-city-terraform",
                icon: "data:image/png;base64,ICON_NORMAL",
                source: "data:image/png;base64,ICON_ACTIVE",
                value: "data:image/png;base64,ADVISOR_PORTRAIT",
                tooltip: "Terraform",
                label: "Terraform",
                visible: true,
            },
        },
        {
            patchId: "drawer-submenu-city-terraform",
            ownerGeneration: 1,
            slot: "city.drawer",
            priority: 101,
            node: {
                kind: "tabs",
                id: "drawer-submenu-city-terraform",
                label: "Terraform",
                value: "terrain",
                visible: expanded,
                tabs: [
                    {
                        kind: "tab",
                        id: "terrain",
                        label: "Terrain",
                        items: [
                            { kind: "button", id: "mode_raise", label: "Raise", icon: "+", active: true, tone: "toggle", action: "terraform:mode:raise" },
                            { kind: "button", id: "mode_lower", label: "Lower", icon: "-", active: false, tone: "toggle", action: "terraform:mode:lower" },
                            { kind: "button", id: "undo", label: "Undo", icon: "<", tone: "action", action: "terraform:undo" },
                        ],
                    },
                    {
                        kind: "tab",
                        id: "water",
                        label: "Water",
                        items: [
                            { kind: "button", id: "water_raise", label: "Sea +2m", text: "Raise", icon: "W+", tone: "action", action: "terraform:water:raise" },
                            { kind: "button", id: "water_lower", label: "Sea -2m", text: "Lower", icon: "W-", tone: "action", action: "terraform:water:lower" },
                        ],
                    },
                ],
                items: [],
            },
        },
    ];
}

test("city drawer loads native CategoryButtonWithIcon2.js once per group with built-in divider and centers row", () => {
    const env = makeCityEnv();
    const drawer = loadDrawerModule(env.win);
    const doc = makeFakeDoc();
    const host = { events: [] };

    const oneGroup = makeTerraformPatches(false);
    drawer.syncNativeDrawerSlots(host, doc, oneGroup, () => makeFakeElement("div"));
    drawer.syncNativeDrawerSlots(host, doc, oneGroup, () => makeFakeElement("div"));

    assert.equal(env.loadedLayouts.length, 1);
    assert.equal(env.loadedLayouts[0].path, "Layouts/Palette/CategoryButtonWithIcon2.js");
    const tfEntry = host.nativeDrawerCity.groups.terraform;
    assert.equal(tfEntry.layoutCtrl.divider.visible, true);
    assert.equal(tfEntry.layoutCtrl.mLeft, 104);
    assert.equal(env.categoryContainer.mWidth, 142);
    assert.equal(env.categoryContainer.mLeft, 79);

    drawer.syncNativeDrawerSlots(host, doc, [], () => makeFakeElement("div"));
    assert.equal(tfEntry.layoutCtrl.destroyed, true);
    assert.equal(env.categoryContainer.mLeft, 100);
    assert.equal(env.categoryContainer.mWidth, 100);
});

test("opening TF loads native Parks palette 0xE99FFF56 with PaletteSubCategoryButton.js tabs and BuildingItemUI.js cards", () => {
    const env = makeCityEnv();
    const drawer = loadDrawerModule(env.win);
    const doc = makeFakeDoc();
    const host = { events: [] };

    drawer.syncNativeDrawerSlots(host, doc, makeTerraformPatches(false), () => makeFakeElement("div"));
    const tfEntry = host.nativeDrawerCity.groups.terraform;
    env.handler.OpenToolPanelFromID(tfEntry.catId);

    // Loaded real Parks layout 0xE99FFF56.
    assert.equal(env.loadedPanelKeys.length, 1);
    assert.equal(env.loadedPanelKeys[0].group, 0x0b074e5a);
    assert.equal(env.loadedPanelKeys[0].instance, 0xE99FFF56);
    assert.equal(env.loadedPanelKeys[0].type, 0x67771f5c);
    assert.equal(env.titleCtrl.text, "Terraform");
    assert.equal(env.subWrapCtrl.mIsVisible, true);
    assert.equal(env.chromeCtrls[185017193].mIsVisible, false, "Parks info box hidden for mod category");
    assert.equal(env.chromeCtrls[248042660].mIsVisible, false, "search button hidden for mod category");
    assert.equal(env.simIconCtrl.mIsVisible, true, "advisor portrait visible when supplied");
    assert.equal(env.simIconCtrl.image, "data:image/png;base64,ADVISOR_PORTRAIT");
    assert.equal(tfEntry.btn.buttonIconNormal.image, "data:image/png;base64,ICON_NORMAL");
    assert.equal(tfEntry.btn.buttonIconNormalOn.image, "data:image/png;base64,ICON_ACTIVE");
    assert.equal(env.closeBtnLayout.mTop, -31, "close button lowered to Disasters height");
    assert.equal(env.closeBackingCtrl.mTop, -34, "close tab backing shortened to Disasters height");
    assert.equal(env.closeBackingCtrl.mHeight, 34);
    assert.equal(env.revealCalls[0], 1);

    // Native subcategory pills created.
    assert.equal(env.subCatBtnsContainer.mChildren.length, 2);
    assert.equal(env.subCatBtnsContainer.mChildren[0].textOn.text, "Terrain");
    assert.equal(env.subCatBtnsContainer.mChildren[1].textOn.text, "Water");
    assert.equal(env.subCatBtnsContainer.mChildren[0].btn.selected, true);
    assert.equal(env.subCatBtnsContainer.mChildren[1].btn.selected, false);

    // Native BuildingItemUI.js cards created inside kWinIDPalettePanel (161793066).
    assert.equal(env.palettePanel.mChildren.length, 3);
    assert.equal(env.palettePanel.mChildren[0].icon.image.indexOf("data:image/svg+xml,"), 0);
    assert.equal(env.palettePanel.mChildren[0].btn.selected, true);
    assert.equal(env.palettePanel.mChildren[0].btn.ignoreMouse, false, "tool button must accept mouse clicks");
    assert.equal(env.palettePanel.mChildren[0].btn.opacity, 1);
    assert.equal(env.palettePanel.mChildren[0].card === undefined ? env.palettePanel.mChildren[0].ignoreMouse : false, false);
    assert.equal(env.palettePanel.mChildren[0].upgradeOverlay.visible, false, "upgrade overlay hidden so it cannot intercept clicks");
    assert.equal(env.palettePanel.mChildren[0].lock.visible, false);

    // Click a tool card via native SelectTool.
    env.handler.SelectTool(env.palettePanel.mChildren[1].btn);
    assert.equal(env.getVanillaSelectCalls(), 0, "mod tool must NOT call vanilla SelectTool");
    assert.equal(host.events[1].action, "terraform:mode:lower");

    // Hovering a mod tool populates the native PaletteRolloverPreview layout instead of querying EA.
    env.handler.mRolloverButton = env.palettePanel.mChildren[0].btn;
    env.handler.UpdateRollover(false);
    assert.equal(env.rolloverLayout.mIsVisible, true);

    // Switch subcategory tab to Water via native LoadTools.
    const waterSubBtn = env.subCatBtnsContainer.mChildren[1].btn;
    env.handler.LoadTools({ group: 0x7F000001, instance: waterSubBtn.mUserData });
    assert.equal(env.getVanillaLoadToolsCalls(), 0);
    assert.equal(env.palettePanel.mChildren.length, 2);
    assert.equal(host.events[2].action, "drawer:subcat:city:terraform:water");

    // Switching back to vanilla category restores Parks chrome.
    env.handler.OpenToolPanelFromID(999);
    assert.equal(env.vanillaOpened[0], 999);
    assert.equal(env.chromeCtrls[185017193].mIsVisible, true, "Parks info box restored");
    assert.equal(env.chromeCtrls[248042660].mIsVisible, true, "search button restored");
    assert.equal(env.closeBtnLayout.mTop, -94, "close button restored to Parks height");
    assert.equal(env.closeBackingCtrl.mTop, -95, "close tab backing restored to Parks height");
    assert.equal(env.closeBackingCtrl.mHeight, 98);
    assert.equal(env.subCatBtnsContainer.mChildren.length, 0);
    // Re-run with a sidePanel patch: 185017193 stays visible, Close tab stays tall, sidePanel mounts inside 185017193.
    const patchesWithSide = makeTerraformPatches(false).concat([
        {
            patchId: "drawer-side-city-terraform",
            ownerGeneration: 1,
            slot: "city.drawer",
            priority: 102,
            node: { kind: "panel", id: "brush-side", children: [] },
        },
    ]);
    drawer.syncNativeDrawerSlots(host, doc, patchesWithSide, () => makeFakeElement("div"));
    env.handler.OpenToolPanelFromID(tfEntry.catId);
    assert.equal(env.chromeCtrls[185017193].mIsVisible, true, "SidePanel container stays visible when mod provides sidePanel");
    assert.equal(env.chromeCtrls[186757736].mIsVisible, false, "vanilla layer toggle sidebar hidden behind mod sidePanel");
    assert.equal(env.panelBgCtrl.mTop, -48, "Panel_Background_AllRounded expanded upward by 52px");
    assert.equal(env.panelBgCtrl.mHeight, 174, "Panel_Background_AllRounded height grown by 52px");
    assert.equal(env.recessedBarCtrl.mIsVisible, false, "dark recessed layer sidebar hidden");
    assert.equal(env.closeBtnLayout.mTop, -146, "Close button lifted above taller SidePanel");
    assert.equal(env.closeBackingCtrl.mTop, -147, "Close tab backing lifted above taller SidePanel");
    assert.equal(env.closeBackingCtrl.mHeight, 150, "Close tab backing grown by 52px");
    assert.equal(host.nativeDrawerCity.sidePanelHostEl.parentNode, env.chromeCtrls[185017193].mRootElement);
    env.handler.OpenToolPanelFromID(1000);
    assert.equal(host.nativeDrawerCity.sidePanelHostEl.parentNode, null, "sidePanel detached on switch to vanilla");
    assert.equal(env.chromeCtrls[186757736].mIsVisible, true, "vanilla layer toggle sidebar restored");
    assert.equal(env.panelBgCtrl.mTop, 4, "Panel_Background_AllRounded top restored");
    assert.equal(env.panelBgCtrl.mHeight, 122, "Panel_Background_AllRounded height restored");
    assert.equal(env.recessedBarCtrl.mIsVisible, true, "dark recessed layer sidebar restored");
    assert.equal(env.closeBtnLayout.mTop, -94, "Close button restored");
    assert.equal(env.closeBackingCtrl.mTop, -95, "Close tab backing top restored");
    assert.equal(env.closeBackingCtrl.mHeight, 98, "Close tab backing height restored");
});

test("HotReload replaces drawer delegate on already-hooked handler without stale closures", () => {
    const env = makeCityEnv();
    const doc = makeFakeDoc();
    const host1 = { events: [] };
    const host2 = { events: [] };

    const drawer1 = loadDrawerModule(env.win);
    drawer1.syncNativeDrawerSlots(host1, doc, makeTerraformPatches(false), () => makeFakeElement("div"));
    const catId = host1.nativeDrawerCity.groups.terraform.catId;

    // Simulate HotReload loading a fresh applicator instance against the same handler.
    const drawer2 = loadDrawerModule(env.win);
    drawer2.syncNativeDrawerSlots(host2, doc, makeTerraformPatches(false), () => makeFakeElement("div"));

    env.handler.OpenToolPanelFromID(catId);
    assert.equal(host1.events.length, 0, "old HotReload host must not receive events");
    assert.equal(host2.events.length, 1, "new HotReload delegate must handle clicks");
    assert.equal(host2.events[0].action, "drawer:open:city:terraform");
});

test("region drawer instantiates native DataLayerbutton2.js layout", () => {
    const env = makeCityEnv();
    const regionBar = {
        mLeft: 20, mTop: 0, mWidth: 80, mHeight: 40,
        mChildren: [{ mLeft: 0, mWidth: 38 }],
        SetPosition(x, y, w, h) {
            this.mLeft = x; this.mTop = y; this.mWidth = w; this.mHeight = h;
        },
    };
    const contextAnimCalls = [];
    env.win.simcity.kRegionDataLayers = { greatwork: { targetControl: 999001 } };
    env.win.simcity.gGlobalUIHandler.mRegionViewUIHandler = {
        mRootWindow: { FindControlByID(id) { return id === 999001 ? regionBar : null; } },
        mContextPanelContainer: { mRootElement: makeFakeElement("div") },
        mContextPanelAnim: { Start(dir) { contextAnimCalls.push(dir); } },
    };
    env.win.simcity.kRegionView_DataLayerButton = 235173108;
    env.win.simcity.kRegionView_DataLayerButtonIconNormal = 235173109;
    env.win.simcity.kRegionView_DataLayerButtonIconNormalOn = 235173110;
    env.win.simcity.kRegionView_DataLayerButtonIconCritical = 235173111;

    const drawer = loadDrawerModule(env.win);
    const doc = makeFakeDoc();
    const host = { events: [] };
    const patches = [
        {
            patchId: "drawer-cat-region-regtools",
            ownerGeneration: 1,
            slot: "region.drawer",
            priority: 100,
            node: { kind: "custom_round_button", id: "drawer-cat-region-regtools", groupId: "regtools", drawerRole: "category", icon: "RT", tooltip: "Region Tools", visible: true },
        },
        {
            patchId: "drawer-submenu-region-regtools",
            ownerGeneration: 1,
            slot: "region.drawer",
            priority: 101,
            node: { kind: "drawer_palette", id: "drawer-submenu-region-regtools", groupId: "regtools", drawerRole: "submenu", visible: false, subcategories: [], items: [] },
        },
    ];
    drawer.syncNativeDrawerSlots(host, doc, patches, () => makeFakeElement("div"));

    assert.equal(env.loadedLayouts.length, 1);
    assert.equal(env.loadedLayouts[0].path, "Layouts/Region/DataLayerbutton2.js");
    const entry = host.nativeDrawerRegion.groups.regtools;
    entry.layoutCtrl.btn.callbacks[42]();
    assert.equal(host.nativeDrawerRegion.openGroupId, "regtools");
    assert.equal(contextAnimCalls[0], 1);
    assert.equal(host.events[0].action, "drawer:open:region:regtools");
});

test("city drawer clamps centered left edge clear of the City/Region ribbon", () => {
    const env = makeCityEnv();
    env.categoryContainer.mLeft = 225;
    env.categoryContainer.mWidth = 100;
    env.categoryContainer.mParentControl = {
        mRootElement: {
            getBoundingClientRect: () => ({ left: 4, top: 0, width: 1024, height: 768 }),
        },
    };
    const drawer = loadDrawerModule(env.win);
    const doc = makeFakeDoc();
    doc.querySelectorAll = (sel) => {
        if (sel === ".cWindow") {
            return [{
                textContent: "City SpecializationCityRegion",
                getBoundingClientRect: () => ({ left: 2, top: 595, width: 215, height: 132 }),
            }];
        }
        return [];
    };
    const host = { events: [] };
    drawer.syncNativeDrawerSlots(host, doc, [
        {
            patchId: "drawer-cat-city-tf",
            ownerGeneration: 1,
            slot: "city.drawer",
            priority: 100,
            node: { kind: "custom_round_button", id: "drawer-cat-city-tf", groupId: "tf", drawerRole: "category", icon: "TF", tooltip: "Terraform", visible: true },
        },
    ], () => makeFakeElement("div"));

    // Centered left would be 225 - (142 - 100)/2 = 204 (208 on screen, under ribbon right=217).
    // Clamped to (217 + 4) - 4 = 217 so Roads clears the City ribbon.
    assert.equal(env.categoryContainer.mLeft, 217);
});
