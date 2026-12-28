/**
 * Native `scrui` palette/drawer integration for `city.drawer` and `region.drawer`.
 *
 * Zero DOM workarounds:
 * - City view reuses SimCity's actual category buttons (`Layouts/Palette/CategoryButtonWithIcon2.js`
 *   with built-in vertical divider `244289442`), actual tabbed Parks palette layout
 *   (`0x0b074e5a!0xe99fff56.0x67771f5c`), actual subcategory pill tabs
 *   (`Layouts/Palette/PaletteSubCategoryButton.js` inside `mSubCategoryBtnsContainer` `204052135`),
 *   and actual tool cards (`Layouts/Palette/BuildingItemUI.js` inside `kWinIDPalettePanel` `161793066`).
 * - Hooks on `cToolPaletteUIHandler` dispatch through a mutable `__simoderDrawerDelegate` so
 *   HotReload always upgrades handlers cleanly without stale closures.
 * - Region view reuses `Layouts/Region/DataLayerbutton2.js` and `mContextPanelContainer`.
 */

import { syncCustomLayouts } from "../custom/index";
import { eventsForGeneration } from "../patch-events";
import { getUiManager } from "../scrui-adapter";
import { getScrui } from "../scrui-utils";

const CITY_CATEGORY_LAYOUT = "Layouts/Palette/CategoryButtonWithIcon2.js";
const CITY_SUBCATEGORY_LAYOUT = "Layouts/Palette/PaletteSubCategoryButton.js";
const CITY_TOOL_CARD_LAYOUT = "Layouts/Palette/BuildingItemUI.js";

const CITY_DIVIDER_CONTROL_ID = 244289442;
const CITY_BTN_CATEGORY_DEFAULT = 161711552;
const CITY_BTN_CATEGORY_ON_DEFAULT = 228930836;
const CITY_BTN_SUBCATEGORY_DEFAULT = 204051110;
const CITY_TXT_SUBCAT_ON_DEFAULT = 230397837;
const CITY_TXT_SUBCAT_OFF_DEFAULT = 230397836;
const CITY_SUBCAT_CONTAINER_WRAP_ID = 215780043;
const CITY_PAGING_CONTAINER_DEFAULT = 213112837;
const CITY_PALETTE_PANEL_STRIP_DEFAULT = 161793066;
const CITY_BTN_SELECT_TOOL_DEFAULT = 158753137;
const CITY_WIN_TOOL_ICON_DEFAULT = 158840632;
const CITY_WIN_UNLOCK_DEFAULT = 219781060;
const CITY_WIN_DLC_UNLOCK_ID = 263666682;
const CITY_ANIM_MOUSEOVER_ID = 245429366;
const CITY_TXT_CATEGORY_NAME_DEFAULT = 250208043;
const CITY_ROLLOVER_LAYOUT = "Layouts/PaletteRolloverPreview.js";
const CITY_ROLLOVER_NAME_ID = 173289992;
const CITY_ROLLOVER_DESC_ID = 173349051;
const CITY_ROLLOVER_DESC_WRAP_ID = 238865488;
const CITY_ROLLOVER_MARQUEE_ID = 232538146;
const CITY_ROLLOVER_MORE_INFO_ID = 245866218;
const CITY_ROLLOVER_MORE_INFO_ROW_BASE = 246544000;
const CITY_ROLLOVER_MORE_INFO_TXT_BASE = 246546704;
const CITY_ROLLOVER_LOCKED_BG_ID = 230914691;
const CITY_ROLLOVER_LOCKED_ICON_ID = 232453066;
const CITY_ROLLOVER_LOCKED_TEXT_ID = 232453067;
const CITY_ROLLOVER_REGIONAL_ID = 243440736;
const CITY_ROLLOVER_COST_ID = 173348034;
const CITY_ROLLOVER_UPKEEP_ID = 173348037;
const CITY_ROLLOVER_UPKEEP_SEP_ID = 238175217;
const CITY_ROLLOVER_ARROW_ID = 231594633;
const CITY_INFO_CONTAINER_ID = 185017193;
const CITY_LAYER_TOGGLE_CONTAINER_ID = 186757736;
const CITY_SIM_ICON_WINDOW_ID = 247683512;
const CITY_SUBPANEL_MIDDLE_ID = 239812222;
const CITY_CLOSE_BUTTON_ID = 240419369;
const SIDE_PANEL_EXTRA_H = 52;
const CITY_DEFAULT_GROUP_GAP = 14;
const CITY_RIBBON_CLEARANCE_PX = 4;

const CITY_MOD_CATEGORY_ID_BASE = 0x7F000000;
const MOD_SUBCATEGORY_GROUP_ID = 0x7F000001;
const MOD_TOOL_ID_BASE = 0x7E000000;

// Native tabbed Parks palette layout (`0x0b074e5a!0xe99fff56.0x67771f5c`).
const PARKS_PALETTE_GROUP = 0x0b074e5a;
const PARKS_PALETTE_INSTANCE = 0xE99FFF56;
const PARKS_PALETTE_TYPE = 0x67771f5c;

// Vanilla-only Parks chrome hidden while a mod category is active and restored on close/switch.
const VANILLA_CHROME_IDS = [
    185017193, // kWinInfoContainer ("Visitors per day" box)
    248042660, // kBtnSearch (magnifying glass)
    245272264, // InfoButton
    230828025, // PaletteContextualInfo
    250344888, // kWinIDRoadToolContainer
    239814192, // kWinRoadButtonContainer
];

// Lock/upgrade/region badges hidden on custom tool cards (`BuildingItemUI.js`).
const TOOL_CARD_BADGE_IDS = [
    200667583, // kWinToolLockIcon
    253379202, // kWinToolBetaLockIcon
    266062463, // kWinIDToolUnlockInRegionIcon
    247609078, // upgrade button overlay (blocks clicks if visible)
    247609107, // upgrade available
    246486429, // kWinUpgradeProgressGroup
    250188623, // kWinPaletteRolloverPlacedText
    270927864, // kCtrlFututreItemBG
];

const REGION_LAYER_LAYOUT = "Layouts/Region/DataLayerbutton2.js";
const REGION_EP_CONTAINER_ID = 271437545;
const REGION_BTN_DEFAULT = 235173108;
const REGION_ICON_NORMAL_DEFAULT = 235173109;
const REGION_ICON_NORMAL_ON_DEFAULT = 235173110;
const REGION_ICON_CRITICAL_DEFAULT = 235173111;
const REGION_DEFAULT_GROUP_GAP = 12;

interface DrawerGroupPair {
    groupId: string;
    priority: number;
    categoryPatch: any | null;
    submenuPatch: any | null;
    sidePanelPatch: any | null;
}

interface CityModEntry {
    groupId: string;
    catId: number;
    layoutCtrl: any;
    btn: any;
    btnOn: any;
    lastIcon: string;
    lastIconOn: string;
    lastLabel: string;
    lastSubmenuVisible: boolean | null;
    emit: any;
    categoryPatchId: string;
}

interface RegionModEntry {
    groupId: string;
    catId: number;
    layoutCtrl: any;
    btn: any;
    lastIcon: string;
    lastLabel: string;
    emit: any;
    categoryPatchId: string;
}

interface SubcategorySpec {
    id: string;
    label: string;
    items: any[];
}

function fnv1aHash(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
        h ^= text.charCodeAt(i);
        h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
}

function syntheticCategoryId(groupId: string): number {
    return (CITY_MOD_CATEGORY_ID_BASE + (fnv1aHash("cat:" + groupId) & 0x00FFFFFF)) >>> 0;
}

function syntheticSubCategoryId(groupId: string, subId: string): number {
    return (MOD_TOOL_ID_BASE + (fnv1aHash("sub:" + groupId + ":" + subId) & 0x00FFFFFF)) >>> 0;
}

function syntheticToolId(groupId: string, subId: string, itemId: string): number {
    return (MOD_TOOL_ID_BASE + (fnv1aHash("tool:" + groupId + ":" + subId + ":" + itemId) & 0x00FFFFFF)) >>> 0;
}

function escapeXml(value: string): string {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function isImagePath(icon: string): boolean {
    if (!icon) {
        return false;
    }
    const lower = icon.toLowerCase();
    return lower.indexOf(".png") !== -1
        || lower.indexOf(".svg") !== -1
        || lower.indexOf("/") !== -1
        || lower.indexOf("data:") === 0;
}

function buildTextIconDataUri(text: string, color: string): string {
    const label = escapeXml(String(text || "M").slice(0, 3));
    const fontSize = label.length >= 3 ? 11 : (label.length === 2 ? 13 : 15);
    const svg =
        "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>"
        + "<text x='16' y='21' text-anchor='middle' font-family='Arial,Helvetica,sans-serif' "
        + "font-size='" + fontSize + "' font-weight='bold' fill='" + color + "'>"
        + label
        + "</text></svg>";
    return "data:image/svg+xml," + encodeURIComponent(svg);
}

function resolveIconUrls(icon: string): { normal: string; active: string } {
    if (isImagePath(icon)) {
        return { normal: icon, active: icon };
    }
    return {
        normal: buildTextIconDataUri(icon, "#2c4e72"),
        active: buildTextIconDataUri(icon, "#ffffff"),
    };
}

function resolveToolCardImage(item: any): string {
    const icon = item && typeof item.icon === "string" ? item.icon : "";
    if (isImagePath(icon)) {
        return icon;
    }
    const title = escapeXml(String((item && item.label) || (item && item.id) || "Tool").slice(0, 12));
    const sublabelRaw = (item && typeof item.text === "string" && item.text.length > 0)
        ? item.text
        : (item && item.sublabel ? String(item.sublabel) : "");
    const sublabel = sublabelRaw ? escapeXml(sublabelRaw.slice(0, 12)) : "";
    const accent = item && item.active === true ? "#1ebcff" : "#3a6ea5";
    const bgTop = item && item.active === true ? "#eaf8ff" : "#f6f9fc";
    const bgBot = item && item.active === true ? "#cdeeff" : "#dfe8f2";
    const glyph = icon ? escapeXml(icon.slice(0, 3)) : "";
    const svg =
        "<svg xmlns='http://www.w3.org/2000/svg' width='96' height='72' viewBox='0 0 96 72'>"
        + "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'>"
        + "<stop offset='0%' stop-color='" + bgTop + "'/>"
        + "<stop offset='100%' stop-color='" + bgBot + "'/>"
        + "</linearGradient></defs>"
        + "<rect x='4' y='6' width='88' height='60' rx='6' fill='url(#g)' stroke='" + accent + "' stroke-width='2'/>"
        + (glyph
            ? "<text x='48' y='30' text-anchor='middle' font-family='Arial,Helvetica,sans-serif' font-size='15' font-weight='bold' fill='" + accent + "'>" + glyph + "</text>"
            : "")
        + "<text x='48' y='" + (glyph ? (sublabel ? 46 : 50) : (sublabel ? 33 : 41)) + "' text-anchor='middle' font-family='Arial,Helvetica,sans-serif' font-size='12' font-weight='bold' fill='#1e3d5c'>" + title + "</text>"
        + (sublabel
            ? "<text x='48' y='" + (glyph ? 60 : 51) + "' text-anchor='middle' font-family='Arial,Helvetica,sans-serif' font-size='11' fill='#4a6d8c'>" + sublabel + "</text>"
            : "")
        + "</svg>";
    return "data:image/svg+xml," + encodeURIComponent(svg);
}

function stripBaseNamespace(raw: string): string {
    const prefix = "simoder.base.";
    return raw.indexOf(prefix) === 0 ? raw.slice(prefix.length) : raw;
}

function parseGroupIdFromPatch(patch: any, viewPrefix: string): string {
    const node = patch && patch.node;
    if (node && typeof node.groupId === "string" && node.groupId.length > 0) {
        return node.groupId;
    }
    const candidates = [
        stripBaseNamespace(String((patch && patch.patchId) || "")),
        String((node && node.id) || ""),
    ];
    const catPrefix = "drawer-cat-" + viewPrefix + "-";
    const subPrefix = "drawer-submenu-" + viewPrefix + "-";
    const sidePrefix = "drawer-side-" + viewPrefix + "-";
    for (let i = 0; i < candidates.length; i += 1) {
        const rawId = candidates[i];
        if (rawId.indexOf(catPrefix) === 0) { return rawId.slice(catPrefix.length); }
        if (rawId.indexOf(subPrefix) === 0) { return rawId.slice(subPrefix.length); }
        if (rawId.indexOf(sidePrefix) === 0) { return rawId.slice(sidePrefix.length); }
    }
    return candidates[0] || candidates[1];
}

function getPatchRole(patch: any, viewPrefix: string): "category" | "submenu" | "side" {
    const node = patch && patch.node;
    if (node && node.drawerRole === "category") { return "category"; }
    if (node && node.drawerRole === "submenu") { return "submenu"; }
    if (node && node.drawerRole === "side") { return "side"; }
    const candidates = [
        stripBaseNamespace(String((patch && patch.patchId) || "")),
        String((node && node.id) || ""),
    ];
    for (let i = 0; i < candidates.length; i += 1) {
        const rawId = candidates[i];
        if (rawId.indexOf("drawer-cat-" + viewPrefix + "-") === 0) { return "category"; }
        if (rawId.indexOf("drawer-side-" + viewPrefix + "-") === 0) { return "side"; }
        if (rawId.indexOf("drawer-submenu-" + viewPrefix + "-") === 0) { return "submenu"; }
    }
    return "submenu";
}

function collectGroupPairs(activePatches: any[], slotName: string, viewPrefix: string): DrawerGroupPair[] {
    const map: { [key: string]: DrawerGroupPair } = Object.create(null);
    const list: DrawerGroupPair[] = [];
    for (let i = 0; i < activePatches.length; i += 1) {
        const p = activePatches[i];
        if (!p || p.slot !== slotName) {
            continue;
        }
        const groupId = parseGroupIdFromPatch(p, viewPrefix);
        if (!groupId) {
            continue;
        }
        let pair = map[groupId];
        if (!pair) {
            pair = {
                groupId: groupId,
                priority: typeof p.priority === "number" ? p.priority : 100,
                categoryPatch: null,
                submenuPatch: null,
                sidePanelPatch: null,
            };
            map[groupId] = pair;
            list.push(pair);
        }
        const role = getPatchRole(p, viewPrefix);
        if (role === "category") {
            pair.categoryPatch = p;
            if (typeof p.priority === "number") {
                pair.priority = p.priority;
            }
        } else if (role === "side") {
            pair.sidePanelPatch = p;
        } else {
            pair.submenuPatch = p;
        }
    }
    list.sort(function (a, b) {
        if (a.priority !== b.priority) {
            return a.priority - b.priority;
        }
        return a.groupId < b.groupId ? -1 : (a.groupId > b.groupId ? 1 : 0);
    });
    return list;
}

function getSimcityGlobal(): any {
    return typeof window !== "undefined" ? (window as any).simcity : null;
}

function getPlayForwardAnimConst(): number {
    const scrui = getScrui();
    if (scrui && scrui.cAnimation && typeof scrui.cAnimation.kPlayForward === "number") {
        return scrui.cAnimation.kPlayForward;
    }
    return 1;
}

function getPlayReverseAnimConst(): number {
    const scrui = getScrui();
    if (scrui && scrui.cAnimation && typeof scrui.cAnimation.kPlayReverse === "number") {
        return scrui.cAnimation.kPlayReverse;
    }
    return -1;
}

function emitDrawerAction(host: any, entry: { emit: any; categoryPatchId: string; groupId: string }, action: string): void {
    if (typeof entry.emit === "function") {
        entry.emit(host, entry.categoryPatchId, action, entry.groupId, null);
    }
}

function saveOriginalGeometry(ctrl: any): void {
    if (!ctrl) {
        return;
    }
    if (typeof ctrl.__simoderOrigWidth !== "number") {
        ctrl.__simoderOrigWidth = typeof ctrl.mWidth === "number" ? ctrl.mWidth : 0;
    }
    if (typeof ctrl.__simoderOrigLeft !== "number") {
        ctrl.__simoderOrigLeft = typeof ctrl.mLeft === "number" ? ctrl.mLeft : 0;
    }
    if (typeof ctrl.__simoderOrigTop !== "number") {
        ctrl.__simoderOrigTop = typeof ctrl.mTop === "number" ? ctrl.mTop : 0;
    }
    if (typeof ctrl.__simoderOrigHeight !== "number") {
        ctrl.__simoderOrigHeight = typeof ctrl.mHeight === "number" ? ctrl.mHeight : 0;
    }
}

function restoreOriginalGeometry(ctrl: any): void {
    if (!ctrl || typeof ctrl.__simoderOrigWidth !== "number" || typeof ctrl.SetPosition !== "function") {
        return;
    }
    ctrl.SetPosition(ctrl.__simoderOrigLeft, ctrl.__simoderOrigTop, ctrl.__simoderOrigWidth, ctrl.__simoderOrigHeight);
}

function measureCityViewRibbonRightEdge(doc: Document | null): number | null {
    if (!doc || typeof doc.querySelectorAll !== "function") {
        return null;
    }
    const candidates = doc.querySelectorAll(".cWindow");
    for (let i = 0; i < candidates.length; i += 1) {
        const el = candidates[i] as HTMLElement;
        if (!el || typeof el.getBoundingClientRect !== "function") {
            continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.left > 24 || rect.width < 150 || rect.width > 260 || rect.height < 90 || rect.height > 180) {
            continue;
        }
        const text = typeof el.textContent === "string" ? el.textContent : "";
        if (text.indexOf("City") !== -1 && text.indexOf("Region") !== -1) {
            return Math.round(rect.left + rect.width);
        }
    }
    return null;
}

function measureVanillaRow(container: any, defaultGap: number): { lastRight: number; groupGap: number } {
    const children = container && Array.isArray(container.mChildren) ? container.mChildren : [];
    const vanilla: { left: number; right: number; width: number }[] = [];
    for (let i = 0; i < children.length; i += 1) {
        const c = children[i];
        if (!c || c.__simoderModCategory === true) {
            continue;
        }
        const left = typeof c.mLeft === "number" ? c.mLeft : 0;
        const width = typeof c.mWidth === "number" ? c.mWidth : 0;
        if (width <= 0) {
            continue;
        }
        vanilla.push({ left: left, right: left + width, width: width });
    }
    if (vanilla.length === 0) {
        return {
            lastRight: typeof container.__simoderOrigWidth === "number" ? container.__simoderOrigWidth : 0,
            groupGap: defaultGap,
        };
    }
    vanilla.sort(function (a, b) {
        return a.left - b.left;
    });
    const last = vanilla[vanilla.length - 1];
    let groupGap = defaultGap;
    if (vanilla.length >= 2) {
        const prev = vanilla[vanilla.length - 2];
        const diff = Math.round(last.left - prev.right);
        if (diff > 2 && diff < 64) {
            groupGap = diff;
        }
    }
    return { lastRight: last.right, groupGap: groupGap };
}

function setCityCategoryButtonVisibility(entry: CityModEntry, active: boolean): void {
    if (entry.btnOn && typeof entry.btnOn.SetVisibility === "function") {
        entry.btnOn.SetVisibility(active);
    }
    if (entry.btn && typeof entry.btn.SetVisibility === "function") {
        entry.btn.SetVisibility(!active);
    }
}

function getSubcategoriesForPair(pair: DrawerGroupPair | null): SubcategorySpec[] {
    const subNode = pair && pair.submenuPatch && pair.submenuPatch.node;
    if (!subNode) {
        return [];
    }
    if (Array.isArray(subNode.tabs) && subNode.tabs.length > 0) {
        return subNode.tabs;
    }
    if (Array.isArray(subNode.subcategories) && subNode.subcategories.length > 0) {
        return subNode.subcategories;
    }
    return [];
}

function getActiveSubcategoryId(state: any, pair: DrawerGroupPair): string | null {
    const subs = getSubcategoriesForPair(pair);
    if (subs.length === 0) {
        return null;
    }
    const remembered = state.activeSubByGroupId[pair.groupId];
    if (remembered) {
        for (let i = 0; i < subs.length; i += 1) {
            if (String(subs[i].id) === String(remembered)) {
                return String(subs[i].id);
            }
        }
    }
    const subNode = pair.submenuPatch && pair.submenuPatch.node;
    const preferred = subNode && (subNode.value || subNode.activeSubcategoryId);
    if (preferred) {
        for (let i = 0; i < subs.length; i += 1) {
            if (String(subs[i].id) === String(preferred)) {
                return String(subs[i].id);
            }
        }
    }
    return String(subs[0].id);
}

function getItemsForActiveSubcategory(pair: DrawerGroupPair, activeSubId: string | null): any[] {
    const subs = getSubcategoriesForPair(pair);
    if (subs.length > 0) {
        for (let i = 0; i < subs.length; i += 1) {
            if (String(subs[i].id) === String(activeSubId)) {
                return Array.isArray(subs[i].items) ? subs[i].items : [];
            }
        }
        return Array.isArray(subs[0].items) ? subs[0].items : [];
    }
    const subNode = pair.submenuPatch && pair.submenuPatch.node;
    return (subNode && Array.isArray(subNode.items)) ? subNode.items : [];
}

function trackHiddenCtrl(state: any, ctrl: any): void {
    if (!ctrl || typeof ctrl.SetVisibility !== "function") {
        return;
    }
    if (!Array.isArray(state.hiddenChrome)) {
        state.hiddenChrome = [];
    }
    for (let j = 0; j < state.hiddenChrome.length; j += 1) {
        if (state.hiddenChrome[j].ctrl === ctrl) {
            return;
        }
    }
    state.hiddenChrome.push({ ctrl: ctrl, prevVisible: ctrl.mIsVisible !== false });
}

function trackAdjustedGeometry(state: any, ctrl: any): void {
    if (!ctrl || typeof ctrl.SetPosition !== "function") {
        return;
    }
    if (!Array.isArray(state.adjustedChrome)) {
        state.adjustedChrome = [];
    }
    for (let j = 0; j < state.adjustedChrome.length; j += 1) {
        if (state.adjustedChrome[j].ctrl === ctrl) {
            return;
        }
    }
    state.adjustedChrome.push({
        ctrl: ctrl,
        left: typeof ctrl.mLeft === "number" ? ctrl.mLeft : 0,
        top: typeof ctrl.mTop === "number" ? ctrl.mTop : 0,
        width: typeof ctrl.mWidth === "number" ? ctrl.mWidth : 0,
        height: typeof ctrl.mHeight === "number" ? ctrl.mHeight : 0,
    });
}

function hideVanillaPaletteChrome(state: any, panelLayout: any, advisorIcon: string, hasSidePanel: boolean): void {
    if (!panelLayout || typeof panelLayout.FindControlByID !== "function") {
        return;
    }
    for (let i = 0; i < VANILLA_CHROME_IDS.length; i += 1) {
        const id = VANILLA_CHROME_IDS[i];
        if (hasSidePanel && id === CITY_INFO_CONTAINER_ID) {
            continue;
        }
        const ctrl = panelLayout.FindControlByID(id);
        if (ctrl && typeof ctrl.SetVisibility === "function") {
            trackHiddenCtrl(state, ctrl);
            ctrl.SetVisibility(false);
        }
    }
    if (hasSidePanel) {
        const infoCtrl = panelLayout.FindControlByID(CITY_INFO_CONTAINER_ID);
        if (infoCtrl && typeof infoCtrl.SetVisibility === "function") {
            infoCtrl.SetVisibility(true);
        }
        const layerCtrl = panelLayout.FindControlByID(CITY_LAYER_TOGGLE_CONTAINER_ID);
        if (layerCtrl && typeof layerCtrl.SetVisibility === "function") {
            trackHiddenCtrl(state, layerCtrl);
            layerCtrl.SetVisibility(false);
        }
    }
    const simIcon = panelLayout.FindControlByID(CITY_SIM_ICON_WINDOW_ID);
    if (simIcon) {
        trackHiddenCtrl(state, simIcon);
        if (advisorIcon && isImagePath(advisorIcon)) {
            if (typeof simIcon.SetWindowImage === "function") {
                simIcon.SetWindowImage(advisorIcon);
            }
            if (typeof simIcon.SetVisibility === "function") {
                simIcon.SetVisibility(true);
            }
        } else if (typeof simIcon.SetVisibility === "function") {
            simIcon.SetVisibility(false);
        }
    }
}

function detachSidePanelHost(state: any): void {
    if (!state || !state.sidePanelHostEl) {
        return;
    }
    const el = state.sidePanelHostEl as HTMLElement;
    if (el.parentNode && typeof el.parentNode.removeChild === "function") {
        el.parentNode.removeChild(el);
    }
    (el as any).__simoderSideSig = "";
}

function mountOrUpdateSidePanel(host: any, doc: Document, handler: any, state: any, pair: DrawerGroupPair | null): void {
    const sidePatch = pair && pair.sidePanelPatch;
    if (!sidePatch || !sidePatch.node || typeof state.renderChild !== "function") {
        detachSidePanelHost(state);
        return;
    }
    const panelLayout = handler && handler.mPanelLayout;
    const infoCtrl = panelLayout && typeof panelLayout.FindControlByID === "function"
        ? panelLayout.FindControlByID(CITY_INFO_CONTAINER_ID)
        : null;
    const parentEl = infoCtrl && infoCtrl.mRootElement ? (infoCtrl.mRootElement as HTMLElement) : null;
    if (!parentEl) {
        return;
    }
    if (!state.sidePanelHostEl) {
        const el = doc.createElement("div");
        el.className = "simoder-drawer-sidepanel";
        el.setAttribute("data-simoder-drawer-sidepanel", "1");
        state.sidePanelHostEl = el;
    }
    const hostEl = state.sidePanelHostEl as HTMLElement;
    if (hostEl.parentNode !== parentEl) {
        parentEl.appendChild(hostEl);
    }
    const sig = String(sidePatch.patchId) + ":" + JSON.stringify(sidePatch.node);
    if ((hostEl as any).__simoderSideSig === sig) {
        return;
    }
    while (hostEl.firstChild) {
        hostEl.removeChild(hostEl.firstChild);
    }
    const rendered = state.renderChild(sidePatch.patchId, sidePatch.node, eventsForGeneration(sidePatch.ownerGeneration));
    if (rendered) {
        hostEl.appendChild(rendered);
    }
    (hostEl as any).__simoderSideSig = sig;
    if (typeof syncCustomLayouts === "function") {
        syncCustomLayouts(host, doc);
    }
}

function expandSidePanelAndHideRecessedBar(state: any, panelLayout: any): void {
    if (!panelLayout || typeof panelLayout.FindControlByID !== "function") {
        return;
    }
    const infoCtrl = panelLayout.FindControlByID(CITY_INFO_CONTAINER_ID);
    if (infoCtrl) {
        const stack: any[] = [infoCtrl];
        while (stack.length > 0) {
            const node = stack.pop();
            if (!node) { continue; }
            const w = typeof node.mWidth === "number" ? node.mWidth : 0;
            const h = typeof node.mHeight === "number" ? node.mHeight : 0;
            if (node !== infoCtrl) {
                if (w >= 280 && h >= 100 && h <= 140 && typeof node.SetPosition === "function") {
                    trackAdjustedGeometry(state, node);
                    node.SetPosition(node.mLeft, node.mTop - SIDE_PANEL_EXTRA_H, w, h + SIDE_PANEL_EXTRA_H);
                } else if (w >= 40 && w <= 80 && h >= 90 && h <= 130 && typeof node.SetVisibility === "function") {
                    trackHiddenCtrl(state, node);
                    node.SetVisibility(false);
                }
            }
            if (Array.isArray(node.mChildren)) {
                for (let i = 0; i < node.mChildren.length; i += 1) {
                    stack.push(node.mChildren[i]);
                }
            }
        }
    }
    const subPanelMiddle = panelLayout.FindControlByID(CITY_SUBPANEL_MIDDLE_ID);
    if (subPanelMiddle && Array.isArray(subPanelMiddle.mChildren)) {
        for (let i = 0; i < subPanelMiddle.mChildren.length; i += 1) {
            const child = subPanelMiddle.mChildren[i];
            if (!child || typeof child.SetPosition !== "function") { continue; }
            const hasClose = child.FindControlByID && child.FindControlByID(CITY_CLOSE_BUTTON_ID);
            if (hasClose) {
                trackAdjustedGeometry(state, child);
                child.SetPosition(child.mLeft, child.mTop - SIDE_PANEL_EXTRA_H, child.mWidth, child.mHeight);
            } else if (typeof child.mTop === "number" && typeof child.mHeight === "number" && child.mTop < -40 && child.mHeight > 50) {
                trackAdjustedGeometry(state, child);
                child.SetPosition(child.mLeft, child.mTop - SIDE_PANEL_EXTRA_H, child.mWidth, child.mHeight + SIDE_PANEL_EXTRA_H);
            }
        }
    }
}

function adjustCloseTabToCompactHeight(state: any, panelLayout: any): void {
    if (!panelLayout || typeof panelLayout.FindControlByID !== "function") {
        return;
    }
    const subPanelMiddle = panelLayout.FindControlByID(CITY_SUBPANEL_MIDDLE_ID);
    if (!subPanelMiddle || !Array.isArray(subPanelMiddle.mChildren)) {
        return;
    }
    for (let i = 0; i < subPanelMiddle.mChildren.length; i += 1) {
        const child = subPanelMiddle.mChildren[i];
        if (!child || typeof child.SetPosition !== "function") {
            continue;
        }
        const hasClose = child.FindControlByID && child.FindControlByID(CITY_CLOSE_BUTTON_ID);
        if (hasClose) {
            trackAdjustedGeometry(state, child);
            child.SetPosition(child.mLeft, -31, child.mWidth, child.mHeight);
        } else if (typeof child.mTop === "number" && typeof child.mHeight === "number" && child.mTop < -40 && child.mHeight > 50) {
            trackAdjustedGeometry(state, child);
            child.SetPosition(child.mLeft, -34, child.mWidth, 34);
        }
    }
}

function restoreVanillaPaletteChrome(state: any): void {
    if (!state) {
        return;
    }
    if (Array.isArray(state.hiddenChrome)) {
        for (let i = 0; i < state.hiddenChrome.length; i += 1) {
            const rec = state.hiddenChrome[i];
            if (rec && rec.ctrl && typeof rec.ctrl.SetVisibility === "function") {
                rec.ctrl.SetVisibility(rec.prevVisible);
            }
        }
        state.hiddenChrome = [];
    }
    if (Array.isArray(state.adjustedChrome)) {
        for (let i = 0; i < state.adjustedChrome.length; i += 1) {
            const rec = state.adjustedChrome[i];
            if (rec && rec.ctrl && typeof rec.ctrl.SetPosition === "function") {
                rec.ctrl.SetPosition(rec.left, rec.top, rec.width, rec.height);
            }
        }
        state.adjustedChrome = [];
    }
}

function populateNativeSubcategories(
    state: any,
    handler: any,
    mgr: any,
    simcity: any,
    pair: DrawerGroupPair,
    activeSubId: string | null,
): void {
    state.subCatById = Object.create(null);
    const panelLayout = handler.mPanelLayout;
    const subWrap = panelLayout && typeof panelLayout.FindControlByID === "function"
        ? panelLayout.FindControlByID(CITY_SUBCAT_CONTAINER_WRAP_ID)
        : null;
    const container = handler.mSubCategoryBtnsContainer;
    if (!container) {
        return;
    }
    if (typeof container.DestroyChildren === "function") {
        container.DestroyChildren();
    }
    const subs = getSubcategoriesForPair(pair);
    if (subWrap && typeof subWrap.SetVisibility === "function") {
        subWrap.SetVisibility(subs.length > 0);
    }
    if (subs.length === 0) {
        handler.mSelectedSubCategoryButton = null;
        return;
    }

    const btnSubId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kBtnSubCategory)
        || CITY_BTN_SUBCATEGORY_DEFAULT;
    const txtOnId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kTxtCategoryTextOn)
        || CITY_TXT_SUBCAT_ON_DEFAULT;
    const txtOffId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kTxtCategoryTextOff)
        || CITY_TXT_SUBCAT_OFF_DEFAULT;
    const unlockId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kWinUnlockContainer)
        || CITY_WIN_UNLOCK_DEFAULT;

    const parentCtrl = container.mParentControl;
    for (let i = 0; i < subs.length; i += 1) {
        const sub = subs[i];
        const tab = mgr.LoadAndCacheLayout(CITY_SUBCATEGORY_LAYOUT, container);
        if (!tab) {
            continue;
        }
        const tabW = typeof tab.mWidth === "number" ? tab.mWidth : 90;
        const tabH = typeof tab.mHeight === "number" ? tab.mHeight : 21;
        if (parentCtrl && typeof parentCtrl.SetWidth === "function") {
            parentCtrl.SetWidth(tabW * subs.length - 2);
        }
        if (typeof tab.SetPosition === "function") {
            tab.SetPosition(i * tabW, 0, tabW, tabH);
        }
        const subBtn = tab.FindControlByID ? tab.FindControlByID(btnSubId) : null;
        const subCatId = syntheticSubCategoryId(pair.groupId, String(sub.id));
        if (subBtn) {
            subBtn.mUserData = subCatId;
            tab.button = subBtn;
            const isActive = String(sub.id) === String(activeSubId);
            if (typeof subBtn.SetSelected === "function") {
                subBtn.SetSelected(isActive);
            }
            if (isActive) {
                handler.mSelectedSubCategoryButton = subBtn;
            }
            const unlockWin = tab.FindControlByID ? tab.FindControlByID(unlockId) : null;
            subBtn.mUnlockWindowContainer = unlockWin;
            if (unlockWin && typeof unlockWin.SetVisibility === "function") {
                unlockWin.SetVisibility(false);
            }
            const textOn = tab.FindControlByID ? tab.FindControlByID(txtOnId) : null;
            const textOff = tab.FindControlByID ? tab.FindControlByID(txtOffId) : null;
            subBtn.buttonTextOn = textOn;
            subBtn.buttonTextOff = textOff;
            if (textOn && typeof textOn.SetRawText === "function") { textOn.SetRawText(String(sub.label || sub.id)); }
            if (textOff && typeof textOff.SetRawText === "function") { textOff.SetRawText(String(sub.label || sub.id)); }
            state.subCatById[subCatId] = { groupId: pair.groupId, subId: String(sub.id), btn: subBtn };
        }
    }
}

function itemsContentSignature(groupId: string, activeSubId: string | null, items: any[]): string {
    const stripped: any[] = [];
    for (let i = 0; i < items.length; i += 1) {
        const it = items[i] || {};
        stripped.push({
            id: it.id,
            label: it.label,
            text: it.text,
            sublabel: it.sublabel,
            tooltip: it.tooltip,
            icon: it.icon,
            source: it.source,
            disabled: it.disabled === true,
            tone: it.tone,
            toggle: it.toggle,
            action: it.action,
            meta: it.meta,
        });
    }
    return groupId + ":" + String(activeSubId || "") + ":" + JSON.stringify(stripped);
}

function syncToolCardSelectionInPlace(
    state: any,
    handler: any,
    pair: DrawerGroupPair,
    activeSubId: string | null,
    items: any[],
): boolean {
    if (!handler || !Array.isArray(handler.mToolButtons) || handler.mToolButtons.length !== items.length) {
        return false;
    }
    let nextSelected: any = null;
    for (let r = 0; r < items.length; r += 1) {
        const btn = handler.mToolButtons[r];
        const item = items[r];
        if (!btn || !item) {
            return false;
        }
        const toolId = syntheticToolId(pair.groupId, String(activeSubId || "default"), String(item.id || r));
        if (btn.mUserData !== toolId) {
            return false;
        }
        const isActive = item.active === true;
        if (typeof btn.SetSelected === "function") {
            btn.SetSelected(isActive);
        }
        if (isActive) {
            nextSelected = btn;
        }
        if (state.toolById && state.toolById[toolId]) {
            state.toolById[toolId].item = item;
        }
    }
    handler.mSelectedToolButton = nextSelected;
    return true;
}

function populateNativeToolCards(
    state: any,
    handler: any,
    mgr: any,
    simcity: any,
    pair: DrawerGroupPair,
    activeSubId: string | null,
): void {
    state.toolById = Object.create(null);
    if (typeof handler.ClearPanel === "function") {
        handler.ClearPanel();
    }
    const panelLayout = handler.mPanelLayout;
    if (!panelLayout || typeof panelLayout.FindControlByID !== "function") {
        return;
    }

    const pagingId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kWinIDPagingSystemContainer)
        || CITY_PAGING_CONTAINER_DEFAULT;
    const pagingCtrl = panelLayout.FindControlByID(pagingId);
    if (pagingCtrl && typeof pagingCtrl.SetVisibility === "function") {
        pagingCtrl.SetVisibility(true);
    }

    const stripId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kWinIDPalettePanel)
        || CITY_PALETTE_PANEL_STRIP_DEFAULT;
    const palettePanel = panelLayout.FindControlByID(stripId);
    if (!palettePanel) {
        return;
    }
    const scrollParent = palettePanel.mParentControl || palettePanel;
    const items = getItemsForActiveSubcategory(pair, activeSubId);
    const subKey = pair.groupId + ":" + String(activeSubId || "");
    const sameSub = state.lastSubKey === subKey;
    state.lastSubKey = subKey;
    const prevPageIndex = sameSub && typeof handler.mPageIndex === "number" ? handler.mPageIndex : 0;
    const selectBtnId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kBtnIDSelectTool)
        || CITY_BTN_SELECT_TOOL_DEFAULT;
    const iconId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kWinIDToolIcon)
        || CITY_WIN_TOOL_ICON_DEFAULT;
    const unlockId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kWinUnlockContainer)
        || CITY_WIN_UNLOCK_DEFAULT;

    handler.mToolButtons = [];
    handler.mToolUnlockInfoArray = {};
    handler.mSelectedToolButton = null;

    let perPage = 4;
    let totalPages = 1;
    const subPatch = pair.submenuPatch;
    const subPatchId = subPatch ? String(subPatch.patchId) : pair.groupId;
    const ownerGen = subPatch ? subPatch.ownerGeneration : 1;

    for (let r = 0; r < items.length; r += 1) {
        const item = items[r];
        const card = mgr.LoadAndCacheLayout(CITY_TOOL_CARD_LAYOUT, palettePanel);
        if (!card) {
            continue;
        }
        const cardW = typeof card.mWidth === "number" && card.mWidth > 0 ? card.mWidth : 96;
        const cardH = typeof card.mHeight === "number" && card.mHeight > 0 ? card.mHeight : 92;
        const parentW = typeof scrollParent.mWidth === "number" && scrollParent.mWidth > 0 ? scrollParent.mWidth : 390;
        const panelH = typeof palettePanel.mHeight === "number" && palettePanel.mHeight > 0 ? palettePanel.mHeight : 92;

        perPage = Math.max(1, Math.floor(parentW / cardW));
        const page = Math.floor(r / perPage);
        if (typeof card.SetPosition === "function") {
            card.SetPosition((r % perPage) * cardW + page * parentW, panelH - cardH, cardW, cardH);
        }
        totalPages = Math.max(totalPages, page + 1);

        if (typeof card.FindControlByID === "function") {
            for (let b = 0; b < TOOL_CARD_BADGE_IDS.length; b += 1) {
                const badge = card.FindControlByID(TOOL_CARD_BADGE_IDS[b]);
                if (badge && typeof badge.SetVisibility === "function") {
                    badge.SetVisibility(false);
                }
            }
        }

        const toolBtn = card.FindControlByID ? card.FindControlByID(selectBtnId) : null;
        if (!toolBtn) {
            continue;
        }
        const toolId = syntheticToolId(pair.groupId, String(activeSubId || "default"), String(item.id || r));
        toolBtn.mUserData = toolId;
        toolBtn.mUnlockWindowContainer = card.FindControlByID ? card.FindControlByID(unlockId) : null;
        if (toolBtn.mUnlockWindowContainer && typeof toolBtn.mUnlockWindowContainer.SetVisibility === "function") {
            toolBtn.mUnlockWindowContainer.SetVisibility(false);
        }
        toolBtn.mDLCUnlockWindowContainer = card.FindControlByID ? card.FindControlByID(CITY_WIN_DLC_UNLOCK_ID) : null;
        if (toolBtn.mDLCUnlockWindowContainer && typeof toolBtn.mDLCUnlockWindowContainer.SetVisibility === "function") {
            toolBtn.mDLCUnlockWindowContainer.SetVisibility(false);
        }
        toolBtn.mMouseOverAnim = card.FindAnimationByID ? card.FindAnimationByID(CITY_ANIM_MOUSEOVER_ID) : null;

        const iconCtrl = (toolBtn.FindControlByID && toolBtn.FindControlByID(iconId))
            || (card.FindControlByID && card.FindControlByID(iconId));
        if (iconCtrl && typeof iconCtrl.SetWindowImage === "function") {
            iconCtrl.SetWindowImage(resolveToolCardImage(item));
        }

        const disabled = item.disabled === true;
        if (typeof card.SetIgnoreMouse === "function") {
            card.SetIgnoreMouse(false);
        }
        if (typeof toolBtn.SetIgnoreMouse === "function") {
            toolBtn.SetIgnoreMouse(false);
        }
        if (typeof toolBtn.SetOpacity === "function") {
            toolBtn.SetOpacity(disabled ? 0.5 : 1);
        }
        if (typeof toolBtn.SetEnabled === "function") {
            toolBtn.SetEnabled(!disabled);
        }
        if (item.active === true) {
            if (typeof toolBtn.SetSelected === "function") {
                toolBtn.SetSelected(true);
            }
            handler.mSelectedToolButton = toolBtn;
        } else if (typeof toolBtn.SetSelected === "function") {
            toolBtn.SetSelected(false);
        }

        handler.mToolButtons[r] = toolBtn;
        handler.mToolUnlockInfoArray[toolId] = { isLocked: disabled, achievementLock: null };
        state.toolById[toolId] = {
            groupId: pair.groupId,
            subId: String(activeSubId || "default"),
            item: item,
            btn: toolBtn,
            subPatchId: subPatchId,
            ownerGeneration: ownerGen,
        };
    }

    const targetPage = Math.max(0, Math.min(totalPages - 1, prevPageIndex));
    for (let r = 0; r < handler.mToolButtons.length; r += 1) {
        const btn = handler.mToolButtons[r];
        const card = btn && typeof btn.GetParentLayout === "function" ? btn.GetParentLayout() : null;
        if (card && typeof card.SetVisibility === "function") {
            card.SetVisibility(Math.floor(r / perPage) === targetPage);
        }
    }

    handler.mNumItemsPerPage = perPage;
    handler.mPageIndex = targetPage;
    handler.mNumTotalPages = totalPages;
    if (typeof palettePanel.SetPosition === "function") {
        const parentW = typeof scrollParent.mWidth === "number" && scrollParent.mWidth > 0 ? scrollParent.mWidth : 390;
        const panelH = typeof palettePanel.mHeight === "number" && palettePanel.mHeight > 0 ? palettePanel.mHeight : 92;
        palettePanel.SetPosition(-targetPage * parentW, 0, parentW * totalPages, panelH);
    }
    if (typeof handler.UpdateScrollButtons === "function") {
        handler.UpdateScrollButtons();
    }
    state.lastItemsSig = pair.groupId + ":" + String(activeSubId || "") + ":" + JSON.stringify(items);
    state.lastItemsContentSig = itemsContentSignature(pair.groupId, activeSubId, items);
}

function openModCityPalette(host: any, handler: any, state: any, modGroupId: string, catId: number): void {
    const simcity = getSimcityGlobal();
    const mgr = getUiManager();
    const pair = state.pairsByGroupId ? state.pairsByGroupId[modGroupId] : null;
    if (!pair || !mgr || typeof mgr.LoadAndCacheLayout !== "function") {
        return;
    }

    const prevOpenId = state.openGroupId;
    if (prevOpenId && prevOpenId !== modGroupId && state.groups && state.groups[prevOpenId]) {
        setCityCategoryButtonVisibility(state.groups[prevOpenId], false);
        emitDrawerAction(host, state.groups[prevOpenId], "drawer:close:city:" + prevOpenId);
    }
    if (prevOpenId !== modGroupId) {
        state.lastSubKey = "";
    }

    const entry: CityModEntry = state.groups[modGroupId];
    // Discard any active vanilla tool (e.g. Plant Forest / Roads) when entering a mod category.
    if (typeof handler.SetActiveToolButton === "function") {
        handler.SetActiveToolButton(null);
    }
    const scrui = getScrui();
    if (scrui && typeof scrui.PostGameCommand === "function") {
        scrui.PostGameCommand("deselecttool");
    }
    if (typeof handler.SetCategoryButtonsState === "function") {
        handler.SetCategoryButtonsState(entry.btn);
    }
    setCityCategoryButtonVisibility(entry, true);

    const subs = getSubcategoriesForPair(pair);
    const hasSubcats = subs.length > 0;
    handler.mSubCategoryGroupID = hasSubcats ? MOD_SUBCATEGORY_GROUP_ID : 0;
    handler.mHasRoadTool = false;
    handler.mIsSubPanel = hasSubcats;

    const layoutKey = simcity && typeof simcity.cKey === "function"
        ? new simcity.cKey(PARKS_PALETTE_GROUP, PARKS_PALETTE_INSTANCE, PARKS_PALETTE_TYPE)
        : { group: PARKS_PALETTE_GROUP, instance: PARKS_PALETTE_INSTANCE, type: PARKS_PALETTE_TYPE };
    if (typeof handler.LoadPalettePanelHelper === "function") {
        handler.LoadPalettePanelHelper(layoutKey);
    }

    const catNode = (pair.categoryPatch && pair.categoryPatch.node) || {};
    const advisorIcon = typeof catNode.value === "string" ? catNode.value : "";
    const hasSidePanel = !!(pair.sidePanelPatch && pair.sidePanelPatch.node);
    if (hasSidePanel && typeof handler.ClearInfoPanel === "function") {
        handler.ClearInfoPanel();
    }
    hideVanillaPaletteChrome(state, handler.mPanelLayout, advisorIcon, hasSidePanel);
    if (hasSidePanel) {
        expandSidePanelAndHideRecessedBar(state, handler.mPanelLayout);
    } else {
        adjustCloseTabToCompactHeight(state, handler.mPanelLayout);
    }

    const titleId = (simcity && simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kTxtCategoryName)
        || CITY_TXT_CATEGORY_NAME_DEFAULT;
    const titleCtrl = handler.mPanelLayout && handler.mPanelLayout.FindControlByID
        ? handler.mPanelLayout.FindControlByID(titleId)
        : null;
    if (titleCtrl) {
        const label = String((pair.categoryPatch && pair.categoryPatch.node && (pair.categoryPatch.node.label || pair.categoryPatch.node.tooltip)) || pair.groupId);
        if (typeof titleCtrl.SetRawText === "function") { titleCtrl.SetRawText(label); }
        if (typeof titleCtrl.SetVisibility === "function") { titleCtrl.SetVisibility(true); }
    }

    const activeSubId = getActiveSubcategoryId(state, pair);
    if (activeSubId) {
        state.activeSubByGroupId[pair.groupId] = activeSubId;
    }
    populateNativeSubcategories(state, handler, mgr, simcity, pair, activeSubId);
    populateNativeToolCards(state, handler, mgr, simcity, pair, activeSubId);
    if (state.doc) {
        mountOrUpdateSidePanel(host, state.doc, handler, state, pair);
    }

    handler.mToolPanelOpen = true;
    handler.mLastSelectedMainCategoryID = catId;
    handler.mNeedsUpdated = false;
    state.openGroupId = modGroupId;

    if (handler.mRevealAnim && typeof handler.mRevealAnim.Start === "function") {
        handler.mRevealAnim.Start(getPlayForwardAnimConst());
    }
    emitDrawerAction(host, entry, "drawer:open:city:" + modGroupId);
}

function closeModCityPalette(host: any, handler: any, state: any): void {
    if (!state) {
        return;
    }
    const prevId = state.openGroupId;
    const prevEntry: CityModEntry | null = (prevId && state.groups && state.groups[prevId]) ? state.groups[prevId] : null;
    state.openGroupId = null;
    state.subCatById = Object.create(null);
    state.toolById = Object.create(null);
    state.lastItemsSig = "";

    if (handler && handler.mSubCategoryBtnsContainer && typeof handler.mSubCategoryBtnsContainer.DestroyChildren === "function") {
        handler.mSubCategoryBtnsContainer.DestroyChildren();
    }
    detachSidePanelHost(state);
    restoreVanillaPaletteChrome(state);
    if (prevEntry) {
        setCityCategoryButtonVisibility(prevEntry, false);
        emitDrawerAction(host, prevEntry, "drawer:close:city:" + prevId);
    }
    if (handler && handler.mRolloverLayout) {
        handler.mRolloverLayout.__simoderToolId = null;
        if (typeof handler.mRolloverLayout.SetVisibility === "function") {
            handler.mRolloverLayout.SetVisibility(false);
        }
    }
}

function showModToolRollover(handler: any, info: any): void {
    const mgr = getUiManager();
    const scrui = getScrui();
    const btn = handler && handler.mRolloverButton;
    if (!mgr || typeof mgr.LoadAndCacheLayout !== "function" || !btn || !info || !info.item) {
        console.warn("[Simoder Drawer] rollover skipped: mgr/btn/item missing", !!mgr, !!btn, !!(info && info.item));
        return;
    }
    const toolId = btn.mUserData;
    if (
        handler.mRolloverLayout
        && handler.mRolloverLayout.mIsVisible
        && handler.mRolloverLayout.__simoderToolId === toolId
    ) {
        return;
    }
    const item = info.item;
    const parent = (handler.mRolloverLayout && handler.mRolloverLayout.mParentControl)
        || (handler.mPanelLayout && handler.mPanelLayout.mParentControl)
        || null;
    if (!parent) {
        console.warn("[Simoder Drawer] rollover skipped: no parent control");
        return;
    }
    if (handler.mRolloverLayout && typeof handler.mRolloverLayout.DestroyControl === "function") {
        handler.mRolloverLayout.DestroyControl();
    }
    const layout = mgr.LoadAndCacheLayout(CITY_ROLLOVER_LAYOUT, parent);
    if (!layout || typeof layout.FindControlByID !== "function") {
        console.warn("[Simoder Drawer] rollover skipped: layout load failed");
        return;
    }
    handler.mRolloverLayout = layout;
    layout.__simoderToolId = toolId;
    if (typeof layout.Reparent === "function") {
        layout.Reparent(parent);
    }
    if (typeof layout.SetVisibility === "function") {
        layout.SetVisibility(false);
        layout.SetVisibility(true);
    }

    const nameCtrl = layout.FindControlByID(CITY_ROLLOVER_NAME_ID);
    if (nameCtrl && typeof nameCtrl.SetRawText === "function") {
        nameCtrl.SetRawText(String(item.label || item.id || ""));
    }
    const descText = String(item.tooltip || item.text || "");
    const descCtrl = layout.FindControlByID(CITY_ROLLOVER_DESC_ID);
    const descWrap = layout.FindControlByID(CITY_ROLLOVER_DESC_WRAP_ID);
    if (descCtrl && typeof descCtrl.SetRawText === "function") {
        descCtrl.SetRawText(descText);
    }
    if (descCtrl && typeof descCtrl.GetTextHeight === "function" && typeof descCtrl.SetHeight === "function") {
        const h = descText.length > 0 ? Math.max(18, descCtrl.GetTextHeight()) : 0;
        descCtrl.SetHeight(h);
        if (descWrap && typeof descWrap.SetHeight === "function") {
            descWrap.SetHeight(h);
        }
    }

    const marquee = layout.FindControlByID(CITY_ROLLOVER_MARQUEE_ID);
    const imgSrc = String(item.source || item.icon || "");
    if (marquee) {
        if (isImagePath(imgSrc) && typeof marquee.SetWindowImage === "function") {
            marquee.SetWindowImage(imgSrc);
            if (typeof marquee.SetVisibility === "function") { marquee.SetVisibility(true); }
        } else if (typeof marquee.SetVisibility === "function") {
            marquee.SetVisibility(false);
        }
    }

    // Hide vanilla-only locked / regional / badge rows.
    const lockedBg = layout.FindControlByID(CITY_ROLLOVER_LOCKED_BG_ID);
    if (lockedBg && typeof lockedBg.SetVisibility === "function") { lockedBg.SetVisibility(false); }
    const lockedIcon = layout.FindControlByID(CITY_ROLLOVER_LOCKED_ICON_ID);
    if (lockedIcon && typeof lockedIcon.SetVisibility === "function") { lockedIcon.SetVisibility(false); }
    const lockedText = layout.FindControlByID(CITY_ROLLOVER_LOCKED_TEXT_ID);
    if (lockedText && typeof lockedText.SetVisibility === "function") { lockedText.SetVisibility(false); }
    const regional = layout.FindControlByID(CITY_ROLLOVER_REGIONAL_ID);
    if (regional && typeof regional.SetVisibility === "function") { regional.SetVisibility(false); }

    const meta = item.meta && typeof item.meta === "object" ? item.meta : {};
    const stats = Array.isArray(meta.stats) ? meta.stats : [];
    const moreInfo = layout.FindControlByID(CITY_ROLLOVER_MORE_INFO_ID);
    if (moreInfo && typeof moreInfo.SetVisibility === "function") {
        moreInfo.SetVisibility(stats.length > 0);
        if (stats.length > 0) {
            const firstRow = layout.FindControlByID(CITY_ROLLOVER_MORE_INFO_ROW_BASE);
            const rowH = firstRow && typeof firstRow.mHeight === "number" ? firstRow.mHeight : 20;
            if (typeof moreInfo.SetHeight === "function") {
                moreInfo.SetHeight(rowH * stats.length);
            }
            const children = Array.isArray(moreInfo.mChildren) ? moreInfo.mChildren : [];
            for (let i = 0; i < Math.max(children.length, stats.length); i += 1) {
                const row = layout.FindControlByID(CITY_ROLLOVER_MORE_INFO_ROW_BASE + i);
                if (!row) { continue; }
                const show = i < stats.length;
                if (typeof row.SetVisibility === "function") { row.SetVisibility(show); }
                if (show && typeof row.FindControlByID === "function") {
                    const txt = row.FindControlByID(CITY_ROLLOVER_MORE_INFO_TXT_BASE + i);
                    if (txt && typeof txt.SetRawText === "function") {
                        txt.SetRawText(String(stats[i]));
                    }
                }
            }
        }
    }

    const costCtrl = layout.FindControlByID(CITY_ROLLOVER_COST_ID);
    if (costCtrl && typeof costCtrl.SetRawText === "function") {
        const hasCost = meta.cost !== undefined && meta.cost !== null;
        if (hasCost) {
            costCtrl.SetRawText(String(meta.cost));
            if (typeof costCtrl.SetVisibility === "function") { costCtrl.SetVisibility(true); }
        } else if (typeof costCtrl.SetVisibility === "function") {
            costCtrl.SetVisibility(false);
        }
    }
    const upkeepCtrl = layout.FindControlByID(CITY_ROLLOVER_UPKEEP_ID);
    const upkeepSep = layout.FindControlByID(CITY_ROLLOVER_UPKEEP_SEP_ID);
    const hasUpkeep = meta.upkeep !== undefined && meta.upkeep !== null;
    if (upkeepCtrl) {
        if (hasUpkeep && typeof upkeepCtrl.SetRawText === "function") {
            upkeepCtrl.SetRawText(String(meta.upkeep));
            if (typeof upkeepCtrl.SetVisibility === "function") { upkeepCtrl.SetVisibility(true); }
            if (upkeepCtrl.mParentControl && typeof upkeepCtrl.mParentControl.SetVisibility === "function") {
                upkeepCtrl.mParentControl.SetVisibility(true);
            }
            if (upkeepSep && typeof upkeepSep.SetVisibility === "function") { upkeepSep.SetVisibility(true); }
        } else {
            if (typeof upkeepCtrl.SetVisibility === "function") { upkeepCtrl.SetVisibility(false); }
            if (upkeepSep && typeof upkeepSep.SetVisibility === "function") { upkeepSep.SetVisibility(false); }
        }
    }

    // Reposition layout directly above hovered card, clamped to client width.
    const pos = typeof btn.GetAbsolutePosition === "function" ? btn.GetAbsolutePosition() : null;
    if (pos && typeof layout.SetPosition === "function") {
        const w = typeof layout.mWidth === "number" && layout.mWidth > 0 ? layout.mWidth : 280;
        const h = typeof layout.mHeight === "number" && layout.mHeight > 40 ? layout.mHeight : 220;
        const clientW = (scrui && typeof scrui.GetClientWidth === "function") ? scrui.GetClientWidth() : 1024;
        let x = pos[0];
        if (x + w > clientW) {
            const shift = x + w - clientW;
            x -= shift;
            const arrow = layout.FindControlByID(CITY_ROLLOVER_ARROW_ID);
            if (arrow && typeof arrow.SetPosition === "function") {
                arrow.SetPosition((arrow.mLeft || 0) + shift, arrow.mTop || 0);
            }
        }
        if (x < 4) { x = 4; }
        layout.SetPosition(x, pos[1] - h - 5, w, h);
    }
}

function ensureCityHandlerHooks(host: any, handler: any): void {
    if (!handler) {
        return;
    }
    // Always refresh the mutable delegate so HotReload upgrades handlers cleanly.
    handler.__simoderDrawerDelegate = {
        openToolPanelFromID: function (self: any, id: number, b: any) {
            const state = host.nativeDrawerCity;
            const data = self.mCategoryData && self.mCategoryData[id];
            const modGroupId = data && typeof data.__simoderModGroupId === "string" ? data.__simoderModGroupId : null;
            if (modGroupId && state && state.groups && state.groups[modGroupId]) {
                openModCityPalette(host, self, state, modGroupId, id);
                return;
            }
            if (state && state.openGroupId) {
                closeModCityPalette(host, self, state);
            }
            if (typeof handler.__simoderOrigOpenToolPanelFromID === "function") {
                return handler.__simoderOrigOpenToolPanelFromID.call(self, id, b);
            }
        },
        closeToolPanel: function (self: any, a: any, b: any) {
            const state = host.nativeDrawerCity;
            if (state && state.openGroupId) {
                closeModCityPalette(host, self, state);
            }
            if (typeof handler.__simoderOrigCloseToolPanel === "function") {
                return handler.__simoderOrigCloseToolPanel.call(self, a, b);
            }
        },
        loadTools: function (self: any, key: any) {
            const state = host.nativeDrawerCity;
            if (key && key.group === MOD_SUBCATEGORY_GROUP_ID && state && state.subCatById && state.subCatById[key.instance]) {
                const info = state.subCatById[key.instance];
                state.activeSubByGroupId[info.groupId] = info.subId;
                const pair = state.pairsByGroupId ? state.pairsByGroupId[info.groupId] : null;
                const entry = state.groups ? state.groups[info.groupId] : null;
                if (pair) {
                    populateNativeToolCards(state, self, getUiManager(), getSimcityGlobal(), pair, info.subId);
                }
                if (entry) {
                    emitDrawerAction(host, entry, "drawer:subcat:city:" + info.groupId + ":" + info.subId);
                }
                return;
            }
            if (typeof handler.__simoderOrigLoadTools === "function") {
                return handler.__simoderOrigLoadTools.call(self, key);
            }
        },
        selectTool: function (self: any, toolBtn: any) {
            const state = host.nativeDrawerCity;
            const toolId = toolBtn ? toolBtn.mUserData : null;
            const info = (toolId !== null && state && state.toolById) ? state.toolById[toolId] : null;
            if (info) {
                if (info.item.disabled === true) {
                    if (typeof toolBtn.SetSelected === "function") { toolBtn.SetSelected(false); }
                    return;
                }
                const isToggle = info.item.tone === "toggle"
                    || (info.item.tone !== "action" && info.item.toggle !== false && info.item.active !== undefined);
                if (isToggle) {
                    if (typeof self.SetActiveToolButton === "function") {
                        self.SetActiveToolButton(toolBtn);
                    }
                } else if (typeof toolBtn.SetSelected === "function") {
                    toolBtn.SetSelected(false);
                }
                if (info.item.action) {
                    const emit = eventsForGeneration(info.ownerGeneration);
                    emit(host, info.subPatchId, info.item.action, info.item.id || null, null);
                }
                return;
            }
            if (typeof handler.__simoderOrigSelectTool === "function") {
                return handler.__simoderOrigSelectTool.call(self, toolBtn);
            }
        },
        updateRollover: function (self: any, a: any) {
            const state = host.nativeDrawerCity;
            const rolloverBtn = self.mRolloverButton;
            const toolId = rolloverBtn ? rolloverBtn.mUserData : null;
            const info = (toolId !== null && state && state.toolById) ? state.toolById[toolId] : null;
            if (info) {
                showModToolRollover(self, info);
                return;
            }
            if (typeof handler.__simoderOrigUpdateRollover === "function") {
                return handler.__simoderOrigUpdateRollover.call(self, a);
            }
        },
    };

    if (handler.__simoderDrawerHooked) {
        return;
    }
    handler.__simoderDrawerHooked = true;
    handler.__simoderOrigOpenToolPanelFromID = handler.OpenToolPanelFromID;
    handler.__simoderOrigCloseToolPanel = handler.CloseToolPanel;
    handler.__simoderOrigLoadTools = handler.LoadTools;
    handler.__simoderOrigSelectTool = handler.SelectTool;
    handler.__simoderOrigUpdateRollover = handler.UpdateRollover;

    handler.OpenToolPanelFromID = function (id: number, b: any) {
        return this.__simoderDrawerDelegate.openToolPanelFromID(this, id, b);
    };
    handler.CloseToolPanel = function (a: any, b: any) {
        return this.__simoderDrawerDelegate.closeToolPanel(this, a, b);
    };
    handler.LoadTools = function (key: any) {
        return this.__simoderDrawerDelegate.loadTools(this, key);
    };
    handler.SelectTool = function (toolBtn: any) {
        return this.__simoderDrawerDelegate.selectTool(this, toolBtn);
    };
    handler.UpdateRollover = function (a: any) {
        return this.__simoderDrawerDelegate.updateRollover(this, a);
    };
}

function applyCityButtonVisuals(entry: CityModEntry, icon: string, iconOn: string, label: string): void {
    if (entry.lastIcon !== icon || entry.lastIconOn !== iconOn) {
        const urls = resolveIconUrls(icon);
        const activeUrl = iconOn && isImagePath(iconOn) ? iconOn : urls.active;
        if (entry.btn && entry.btn.buttonIconNormal && typeof entry.btn.buttonIconNormal.SetWindowImage === "function") {
            entry.btn.buttonIconNormal.SetWindowImage(urls.normal);
        }
        if (entry.btn && entry.btn.buttonIconNormalOn && typeof entry.btn.buttonIconNormalOn.SetWindowImage === "function") {
            entry.btn.buttonIconNormalOn.SetWindowImage(activeUrl);
        }
        entry.lastIcon = icon;
        entry.lastIconOn = iconOn;
    }
    if (entry.lastLabel !== label) {
        if (entry.btn && typeof entry.btn.SetTooltipText === "function") {
            entry.btn.SetTooltipText(label);
        }
        if (entry.btnOn && typeof entry.btnOn.SetTooltipText === "function") {
            entry.btnOn.SetTooltipText(label);
        }
        entry.lastLabel = label;
    }
}

function destroyCityEntry(handler: any, entry: CityModEntry): void {
    if (entry.layoutCtrl && typeof entry.layoutCtrl.DestroyControl === "function") {
        entry.layoutCtrl.DestroyControl();
    }
    if (handler && handler.mCategoryButtonsMap) {
        delete handler.mCategoryButtonsMap[entry.catId];
    }
    if (handler && handler.mCategoryData) {
        delete handler.mCategoryData[entry.catId];
    }
}

function syncCityDrawer(
    host: any,
    doc: Document,
    pairs: DrawerGroupPair[],
    _renderChild: (patchId: string, node: any, emit: any) => HTMLElement,
): void {
    const simcity = getSimcityGlobal();
    const mgr = getUiManager();
    const handler = simcity && simcity.gGlobalUIHandler ? simcity.gGlobalUIHandler.mToolPaletteUIHandler : null;
    if (!handler || !handler.mIsPaletteLoaded || !handler.mCategoryContainer || !mgr || typeof mgr.LoadAndCacheLayout !== "function") {
        return;
    }

    const container = handler.mCategoryContainer;
    saveOriginalGeometry(container);
    ensureCityHandlerHooks(host, handler);

    if (!host.nativeDrawerCity || host.nativeDrawerCity.container !== container) {
        host.nativeDrawerCity = {
            handler: handler,
            container: container,
            groups: Object.create(null),
            openGroupId: null,
            pairsByGroupId: Object.create(null),
            activeSubByGroupId: Object.create(null),
            subCatById: Object.create(null),
            toolById: Object.create(null),
            hiddenChrome: [],
            adjustedChrome: [],
            sidePanelHostEl: null,
            renderChild: _renderChild,
            lastItemsSig: "",
            doc: doc,
        };
    }
    const state = host.nativeDrawerCity;
    const activeMap: { [key: string]: DrawerGroupPair } = Object.create(null);
    const visiblePairs: DrawerGroupPair[] = [];
    for (let i = 0; i < pairs.length; i += 1) {
        const pair = pairs[i];
        const catNode = pair.categoryPatch && pair.categoryPatch.node;
        if (catNode && catNode.visible === false) {
            continue;
        }
        activeMap[pair.groupId] = pair;
        visiblePairs.push(pair);
    }
    state.pairsByGroupId = activeMap;
    state.renderChild = _renderChild;
    state.doc = doc;

    const existingIds = Object.keys(state.groups);
    for (let i = 0; i < existingIds.length; i += 1) {
        const id = existingIds[i];
        if (!activeMap[id]) {
            if (state.openGroupId === id) {
                closeModCityPalette(host, handler, state);
            }
            destroyCityEntry(handler, state.groups[id]);
            delete state.groups[id];
        }
    }

    const btnCatId = (simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kBtnIDCategoryButton) || CITY_BTN_CATEGORY_DEFAULT;
    const btnCatOnId = (simcity.cToolPaletteUIHandler && simcity.cToolPaletteUIHandler.kBtnIDCategoryButtonOn) || CITY_BTN_CATEGORY_ON_DEFAULT;
    const metrics = measureVanillaRow(container, CITY_DEFAULT_GROUP_GAP);
    let cursorX = metrics.lastRight + metrics.groupGap;
    let lastCtrl: any = null;

    for (let i = 0; i < visiblePairs.length; i += 1) {
        const pair = visiblePairs[i];
        const catPatch = pair.categoryPatch;
        const catNode = (catPatch && catPatch.node) || {};
        let entry: CityModEntry = state.groups[pair.groupId];

        if (!entry) {
            const layoutCtrl = mgr.LoadAndCacheLayout(CITY_CATEGORY_LAYOUT, container);
            if (!layoutCtrl) {
                continue;
            }
            layoutCtrl.__simoderModCategory = true;
            layoutCtrl.__simoderGroupId = pair.groupId;
            const btn = layoutCtrl.FindControlByID ? layoutCtrl.FindControlByID(btnCatId) : null;
            const btnOn = layoutCtrl.FindControlByID ? layoutCtrl.FindControlByID(btnCatOnId) : null;
            const catId = syntheticCategoryId(pair.groupId);
            if (btn) {
                btn.mUserData = catId;
                if (typeof simcity.SetupCategoryButton === "function") {
                    simcity.SetupCategoryButton(btn, layoutCtrl);
                }
            }
            if (btnOn) {
                btnOn.mUserData = catId;
                if (typeof btnOn.SetVisibility === "function") {
                    btnOn.SetVisibility(false);
                }
            }
            if (!handler.mCategoryData) {
                handler.mCategoryData = {};
            }
            if (!handler.mCategoryButtonsMap) {
                handler.mCategoryButtonsMap = {};
            }
            handler.mCategoryData[catId] = {
                layer: null,
                lastSubCategorySelected: 0,
                __simoderModGroupId: pair.groupId,
            };
            if (btn) {
                handler.mCategoryButtonsMap[catId] = btn;
            }
            entry = {
                groupId: pair.groupId,
                catId: catId,
                layoutCtrl: layoutCtrl,
                btn: btn,
                btnOn: btnOn,
                lastIcon: "",
                lastIconOn: "",
                lastLabel: "",
                lastSubmenuVisible: null,
                emit: catPatch ? eventsForGeneration(catPatch.ownerGeneration) : null,
                categoryPatchId: catPatch ? String(catPatch.patchId) : pair.groupId,
            };
            state.groups[pair.groupId] = entry;
        } else if (catPatch) {
            entry.emit = eventsForGeneration(catPatch.ownerGeneration);
            entry.categoryPatchId = String(catPatch.patchId);
        }

        const w = typeof entry.layoutCtrl.mWidth === "number" ? entry.layoutCtrl.mWidth : 38;
        const h = typeof entry.layoutCtrl.mHeight === "number" ? entry.layoutCtrl.mHeight : 38;
        if (typeof entry.layoutCtrl.SetPosition === "function") {
            entry.layoutCtrl.SetPosition(Math.round(cursorX), 0, w, h);
        }
        if (typeof entry.layoutCtrl.SetVisibility === "function") {
            entry.layoutCtrl.SetVisibility(true);
        }
        const divCtrl = entry.layoutCtrl.FindControlByID ? entry.layoutCtrl.FindControlByID(CITY_DIVIDER_CONTROL_ID) : null;
        if (divCtrl && typeof divCtrl.SetVisibility === "function") {
            divCtrl.SetVisibility(i === 0);
        }

        const iconNormal = String(catNode.icon || "TF");
        const iconOn = typeof catNode.source === "string" ? catNode.source : "";
        applyCityButtonVisuals(entry, iconNormal, iconOn, String(catNode.tooltip || catNode.label || pair.groupId));

        cursorX += w;
        lastCtrl = entry.layoutCtrl;

        const subNode = pair.submenuPatch && pair.submenuPatch.node;
        const subVisible = !!(subNode && subNode.visible === true);
        if (subVisible && entry.lastSubmenuVisible !== true && state.openGroupId !== pair.groupId) {
            openModCityPalette(host, handler, state, pair.groupId, entry.catId);
        } else if (!subVisible && entry.lastSubmenuVisible === true && state.openGroupId === pair.groupId) {
            closeModCityPalette(host, handler, state);
            if (typeof handler.__simoderOrigCloseToolPanel === "function") {
                handler.__simoderOrigCloseToolPanel.call(handler);
            }
        }
        entry.lastSubmenuVisible = subVisible;
    }

    if (lastCtrl && typeof container.SetPosition === "function") {
        const totalWidth = Math.round(lastCtrl.mLeft + lastCtrl.mWidth);
        const centeredLeft = Math.round(container.__simoderOrigLeft - (totalWidth - container.__simoderOrigWidth) / 2);
        let newLeft = centeredLeft;
        const ribbonRight = measureCityViewRibbonRightEdge(doc);
        if (ribbonRight !== null) {
            const parentEl = container.mParentControl && container.mParentControl.mRootElement
                ? container.mParentControl.mRootElement
                : null;
            const parentLeft = parentEl && typeof parentEl.getBoundingClientRect === "function"
                ? Math.round(parentEl.getBoundingClientRect().left)
                : 0;
            const minLeft = Math.round((ribbonRight + CITY_RIBBON_CLEARANCE_PX) - parentLeft);
            if (newLeft < minLeft) {
                newLeft = minLeft;
            }
        }
        container.SetPosition(newLeft, container.__simoderOrigTop, totalWidth, container.__simoderOrigHeight);
    } else {
        restoreOriginalGeometry(container);
    }

    // Live-refresh open tool cards if items changed (e.g. Radius 64m -> 128m or active mode switch).
    if (state.openGroupId && activeMap[state.openGroupId]) {
        const openPair = activeMap[state.openGroupId];
        const activeSubId = getActiveSubcategoryId(state, openPair);
        const items = getItemsForActiveSubcategory(openPair, activeSubId);
        const sig = openPair.groupId + ":" + String(activeSubId || "") + ":" + JSON.stringify(items);
        if (sig !== state.lastItemsSig) {
            const contentSig = itemsContentSignature(openPair.groupId, activeSubId, items);
            if (
                contentSig === state.lastItemsContentSig
                && syncToolCardSelectionInPlace(state, handler, openPair, activeSubId, items)
            ) {
                state.lastItemsSig = sig;
            } else {
                populateNativeToolCards(state, handler, mgr, simcity, openPair, activeSubId);
            }
        }
        mountOrUpdateSidePanel(host, doc, handler, state, openPair);
    }
}

function findRegionBarParent(simcity: any, mgr: any, regionHandler: any): any {
    const baseRoot = (simcity.gGlobalUIHandler && simcity.gGlobalUIHandler.mHasEp >= 0 && mgr.FindControlByID)
        ? (mgr.FindControlByID(REGION_EP_CONTAINER_ID) || regionHandler.mRootWindow)
        : regionHandler.mRootWindow;
    if (!baseRoot || typeof baseRoot.FindControlByID !== "function") {
        return baseRoot;
    }
    const layers = simcity.kRegionDataLayers;
    if (layers) {
        const candidates = [layers.greatwork, layers.gifting, layers.transport, layers.services, layers.utilities, layers.commuters];
        let bestCtrl: any = null;
        let bestRight = -1;
        for (let i = 0; i < candidates.length; i += 1) {
            const c = candidates[i];
            if (!c || !c.targetControl) {
                continue;
            }
            const ctrl = baseRoot.FindControlByID(c.targetControl);
            if (!ctrl) {
                continue;
            }
            const right = (typeof ctrl.mLeft === "number" ? ctrl.mLeft : 0) + (typeof ctrl.mWidth === "number" ? ctrl.mWidth : 0);
            if (right > bestRight) {
                bestRight = right;
                bestCtrl = ctrl;
            }
        }
        if (bestCtrl) {
            return bestCtrl;
        }
    }
    return baseRoot;
}

function syncRegionDrawer(
    host: any,
    doc: Document,
    pairs: DrawerGroupPair[],
    renderChild: (patchId: string, node: any, emit: any) => HTMLElement,
): void {
    const simcity = getSimcityGlobal();
    const mgr = getUiManager();
    const regionHandler = simcity && simcity.gGlobalUIHandler ? simcity.gGlobalUIHandler.mRegionViewUIHandler : null;
    if (!regionHandler || !regionHandler.mRootWindow || !mgr || typeof mgr.LoadAndCacheLayout !== "function") {
        return;
    }
    const targetParent = findRegionBarParent(simcity, mgr, regionHandler);
    if (!targetParent) {
        return;
    }
    saveOriginalGeometry(targetParent);

    if (!host.nativeDrawerRegion || host.nativeDrawerRegion.container !== targetParent) {
        host.nativeDrawerRegion = {
            handler: regionHandler,
            container: targetParent,
            groups: Object.create(null),
            panelHostEl: null,
            openGroupId: null,
        };
    }
    const state = host.nativeDrawerRegion;
    const activeMap: { [key: string]: DrawerGroupPair } = Object.create(null);
    const visiblePairs: DrawerGroupPair[] = [];
    for (let i = 0; i < pairs.length; i += 1) {
        const pair = pairs[i];
        const catNode = pair.categoryPatch && pair.categoryPatch.node;
        if (catNode && catNode.visible === false) {
            continue;
        }
        activeMap[pair.groupId] = pair;
        visiblePairs.push(pair);
    }

    const existingIds = Object.keys(state.groups);
    for (let i = 0; i < existingIds.length; i += 1) {
        const id = existingIds[i];
        if (!activeMap[id]) {
            const old: RegionModEntry = state.groups[id];
            if (old.layoutCtrl && typeof old.layoutCtrl.DestroyControl === "function") {
                old.layoutCtrl.DestroyControl();
            }
            delete state.groups[id];
            if (state.openGroupId === id) {
                state.openGroupId = null;
            }
        }
    }

    const btnId = simcity.kRegionView_DataLayerButton || REGION_BTN_DEFAULT;
    const iconNormalId = simcity.kRegionView_DataLayerButtonIconNormal || REGION_ICON_NORMAL_DEFAULT;
    const iconNormalOnId = simcity.kRegionView_DataLayerButtonIconNormalOn || REGION_ICON_NORMAL_ON_DEFAULT;
    const iconCriticalId = simcity.kRegionView_DataLayerButtonIconCritical || REGION_ICON_CRITICAL_DEFAULT;
    const metrics = measureVanillaRow(targetParent, REGION_DEFAULT_GROUP_GAP);
    let cursorX = metrics.lastRight + (visiblePairs.length > 0 ? metrics.groupGap : 0);
    let lastCtrl: any = null;

    for (let i = 0; i < visiblePairs.length; i += 1) {
        const pair = visiblePairs[i];
        const catPatch = pair.categoryPatch;
        const catNode = (catPatch && catPatch.node) || {};
        let entry: RegionModEntry = state.groups[pair.groupId];
        if (!entry) {
            const layoutCtrl = mgr.LoadAndCacheLayout(REGION_LAYER_LAYOUT, targetParent);
            if (!layoutCtrl) {
                continue;
            }
            layoutCtrl.__simoderModCategory = true;
            layoutCtrl.__simoderGroupId = pair.groupId;
            const btn = layoutCtrl.FindControlByID ? layoutCtrl.FindControlByID(btnId) : null;
            const catId = syntheticCategoryId("region:" + pair.groupId);
            if (btn) {
                btn.mUserData = catId;
                const scrui = getScrui();
                if (typeof btn.RegisterEventCallback === "function" && scrui) {
                    const groupId = pair.groupId;
                    btn.RegisterEventCallback(scrui.kMsgTypeButtonClicked, function () {
                        const curState = host.nativeDrawerRegion;
                        const curEntry = curState && curState.groups && curState.groups[groupId];
                        if (!curState || !curEntry) {
                            return;
                        }
                        if (curState.openGroupId === groupId) {
                            curState.openGroupId = null;
                            if (curState.panelHostEl) {
                                curState.panelHostEl.style.display = "none";
                            }
                            if (regionHandler.mContextPanelAnim && typeof regionHandler.mContextPanelAnim.Start === "function") {
                                regionHandler.mContextPanelAnim.Start(getPlayReverseAnimConst());
                            }
                            emitDrawerAction(host, curEntry, "drawer:close:region:" + groupId);
                        } else {
                            if (curState.openGroupId && curState.groups[curState.openGroupId]) {
                                emitDrawerAction(host, curState.groups[curState.openGroupId], "drawer:close:region:" + curState.openGroupId);
                            }
                            curState.openGroupId = groupId;
                            if (curState.panelHostEl) {
                                curState.panelHostEl.style.display = "block";
                            }
                            if (regionHandler.mContextPanelAnim && typeof regionHandler.mContextPanelAnim.Start === "function") {
                                regionHandler.mContextPanelAnim.Start(getPlayForwardAnimConst());
                            }
                            emitDrawerAction(host, curEntry, "drawer:open:region:" + groupId);
                        }
                    });
                }
            }
            entry = {
                groupId: pair.groupId,
                catId: catId,
                layoutCtrl: layoutCtrl,
                btn: btn,
                lastIcon: "",
                lastLabel: "",
                emit: catPatch ? eventsForGeneration(catPatch.ownerGeneration) : null,
                categoryPatchId: catPatch ? String(catPatch.patchId) : pair.groupId,
            };
            state.groups[pair.groupId] = entry;
        } else if (catPatch) {
            entry.emit = eventsForGeneration(catPatch.ownerGeneration);
            entry.categoryPatchId = String(catPatch.patchId);
        }

        const w = typeof entry.layoutCtrl.mWidth === "number" ? entry.layoutCtrl.mWidth : 38;
        if (typeof entry.layoutCtrl.SetPosition === "function") {
            entry.layoutCtrl.SetPosition(Math.round(cursorX), 5, w, typeof entry.layoutCtrl.mHeight === "number" ? entry.layoutCtrl.mHeight : 38);
        }
        const icon = String(catNode.icon || "TF");
        if (entry.lastIcon !== icon) {
            const urls = resolveIconUrls(icon);
            const iconNormal = entry.layoutCtrl.FindControlByID ? entry.layoutCtrl.FindControlByID(iconNormalId) : null;
            const iconOn = entry.layoutCtrl.FindControlByID ? entry.layoutCtrl.FindControlByID(iconNormalOnId) : null;
            const iconCrit = entry.layoutCtrl.FindControlByID ? entry.layoutCtrl.FindControlByID(iconCriticalId) : null;
            if (iconNormal && typeof iconNormal.SetWindowImage === "function") { iconNormal.SetWindowImage(urls.normal); }
            if (iconOn && typeof iconOn.SetWindowImage === "function") { iconOn.SetWindowImage(urls.active); }
            if (iconCrit && typeof iconCrit.SetWindowImage === "function") { iconCrit.SetWindowImage(urls.normal); }
            entry.lastIcon = icon;
        }
        const label = String(catNode.tooltip || catNode.label || pair.groupId);
        if (entry.lastLabel !== label && entry.btn && typeof entry.btn.SetTooltipText === "function") {
            entry.btn.SetTooltipText(label);
            entry.lastLabel = label;
        }

        cursorX += w;
        lastCtrl = entry.layoutCtrl;
    }

    if (lastCtrl && typeof targetParent.SetPosition === "function") {
        const totalWidth = Math.round(lastCtrl.mLeft + lastCtrl.mWidth);
        const newLeft = Math.round(targetParent.__simoderOrigLeft - (totalWidth - targetParent.__simoderOrigWidth) / 2);
        targetParent.SetPosition(newLeft, targetParent.__simoderOrigTop, totalWidth, targetParent.__simoderOrigHeight);
    } else {
        restoreOriginalGeometry(targetParent);
    }

    const parentEl = regionHandler.mContextPanelContainer && regionHandler.mContextPanelContainer.mRootElement
        ? (regionHandler.mContextPanelContainer.mRootElement as HTMLElement)
        : null;
    if (parentEl && !state.panelHostEl) {
        state.panelHostEl = doc.createElement("div");
        state.panelHostEl.className = "simoder-native-drawer-panel simoder-native-drawer-region";
        state.panelHostEl.style.display = "none";
        parentEl.appendChild(state.panelHostEl);
    }
    if (state.panelHostEl) {
        if (state.openGroupId && activeMap[state.openGroupId] && activeMap[state.openGroupId].submenuPatch) {
            state.panelHostEl.style.display = "block";
            if (typeof renderChild === "function" && state.panelHostEl.children.length === 0) {
                const sub = activeMap[state.openGroupId].submenuPatch;
                const el = renderChild(sub.patchId, sub.node, eventsForGeneration(sub.ownerGeneration));
                if (el) { state.panelHostEl.appendChild(el); }
            }
        } else {
            state.panelHostEl.style.display = "none";
        }
    }
}

export function syncNativeDrawerSlots(
    host: any,
    doc: Document,
    activePatches: any[],
    renderChild: (patchId: string, node: any, emit: any) => HTMLElement,
): void {
    const cityPairs = collectGroupPairs(activePatches, "city.drawer", "city");
    const regionPairs = collectGroupPairs(activePatches, "region.drawer", "region");
    if (cityPairs.length > 0 || host.nativeDrawerCity) {
        syncCityDrawer(host, doc, cityPairs, renderChild);
    }
    if (regionPairs.length > 0 || host.nativeDrawerRegion) {
        syncRegionDrawer(host, doc, regionPairs, renderChild);
    }
}

export function cleanupNativeDrawerSlots(host: any): void {
    const city = host && host.nativeDrawerCity;
    if (city) {
        if (city.openGroupId) {
            closeModCityPalette(host, city.handler, city);
        }
        const ids = Object.keys(city.groups || {});
        for (let i = 0; i < ids.length; i += 1) {
            destroyCityEntry(city.handler, city.groups[ids[i]]);
        }
        restoreOriginalGeometry(city.container);
        host.nativeDrawerCity = null;
    }
    const region = host && host.nativeDrawerRegion;
    if (region) {
        const ids = Object.keys(region.groups || {});
        for (let i = 0; i < ids.length; i += 1) {
            const entry: RegionModEntry = region.groups[ids[i]];
            if (entry && entry.layoutCtrl && typeof entry.layoutCtrl.DestroyControl === "function") {
                entry.layoutCtrl.DestroyControl();
            }
        }
        restoreOriginalGeometry(region.container);
        if (region.panelHostEl && region.panelHostEl.parentNode) {
            region.panelHostEl.parentNode.removeChild(region.panelHostEl);
        }
        host.nativeDrawerRegion = null;
    }
}
