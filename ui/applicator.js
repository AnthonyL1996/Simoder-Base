(function(packetText) {
  "use strict";
  var __modules = {
  "./anchors/control-target": function(exports, module, require) {
"use strict";
/**
 * Tier-2 anchor resolution (`control:<id>`, `selector:<css>`, `patch:<id>`) and
 * reversible `modify_props` mutations on existing game controls.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolvePatchTarget = resolvePatchTarget;
exports.applyModifyProps = applyModifyProps;
var scrui_adapter_1 = require("../scrui-adapter");
function resolvePatchTarget(doc, targetSpec) {
    if (!targetSpec || typeof targetSpec !== "string") {
        return { element: null, control: null };
    }
    if (targetSpec.indexOf("control:") === 0) {
        var rawId = Number(targetSpec.slice(8));
        var mgr = (0, scrui_adapter_1.getUiManager)();
        if (!isNaN(rawId) && mgr && typeof mgr.FindControlByID === "function") {
            var ctrl = mgr.FindControlByID(rawId);
            if (ctrl && ctrl.mRootElement) {
                return { element: ctrl.mRootElement, control: ctrl };
            }
        }
        return { element: null, control: null };
    }
    if (targetSpec.indexOf("selector:") === 0 && doc.querySelector) {
        var sel = targetSpec.slice(9);
        try {
            var found = doc.querySelector(sel);
            return { element: found, control: found ? found.mControl || null : null };
        }
        catch (_e) {
            return { element: null, control: null };
        }
    }
    if (doc.querySelector) {
        var clean = targetSpec.replace(/[^A-Za-z0-9_.-]/g, "");
        var el = doc.querySelector("[data-simoder-target='" + clean + "']");
        return { element: el, control: null };
    }
    return { element: null, control: null };
}
function applyModifyProps(target, node) {
    var el = target.element;
    if (!el || !node) {
        return;
    }
    if (typeof node.visible === "boolean" && el.style) {
        el.style.display = node.visible ? "" : "none";
    }
    if (typeof node.disabled === "boolean") {
        el.disabled = node.disabled;
    }
    if (typeof node.label === "string" && el.textContent !== undefined) {
        el.textContent = node.label;
    }
    else if (typeof node.text === "string" && el.textContent !== undefined) {
        el.textContent = node.text;
    }
    if (typeof node.className === "string" && node.className.length > 0) {
        var safe = node.className.replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 256);
        if (safe && String(el.className || "").indexOf(safe) === -1) {
            el.className = (el.className ? el.className + " " : "") + safe;
        }
    }
}
  },
  "./anchors/escape-menu": function(exports, module, require) {
"use strict";
/**
 * In-game Escape/Options menu anchoring (`ingame.options`) cloning the native Settings button.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeVanillaEscButton = removeVanillaEscButton;
exports.findInGameEscapeMenu = findInGameEscapeMenu;
exports.mountVanillaEscButton = mountVanillaEscButton;
var scrui_adapter_1 = require("../scrui-adapter");
var vanilla_clone_1 = require("./vanilla-clone");
function removeVanillaEscButton(doc) {
    var existing = doc.getElementById("simoder-esc-vanilla-mods");
    if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
    }
}
function hasPanelStyle(ctrl) {
    if (!ctrl) {
        return false;
    }
    var cls = ctrl.mRootElement && ctrl.mRootElement.className ? String(ctrl.mRootElement.className) : "";
    if (cls.indexOf("Panel_flatFill_Bottom") !== -1) {
        return true;
    }
    if (ctrl.mStyleList && ctrl.mStyleList.length) {
        for (var si = 0; si < ctrl.mStyleList.length; si += 1) {
            if (ctrl.mStyleList[si] && String(ctrl.mStyleList[si]).indexOf("Panel_flatFill_Bottom") !== -1) {
                return true;
            }
        }
    }
    return false;
}
function findInGameEscapeMenu() {
    var sim = window.simcity;
    if (!sim) {
        return null;
    }
    var mgr = (0, scrui_adapter_1.getUiManager)();
    if (!mgr || typeof mgr.FindControlByID !== "function") {
        return null;
    }
    var menuCtrl = mgr.FindControlByID(sim.kWinIDMainMenu || 185362957);
    if (!(0, vanilla_clone_1.isCtrlVisible)(menuCtrl) || !menuCtrl.mRootElement) {
        return null;
    }
    if (typeof sim.IsOptionMenuVisible === "function" && !sim.IsOptionMenuVisible()) {
        return null;
    }
    var panelCtrl = null;
    var mc = menuCtrl.mChildren || [];
    for (var i = 0; i < mc.length; i += 1) {
        if ((0, vanilla_clone_1.isCtrlVisible)(mc[i]) &&
            mc[i].mRootElement &&
            hasPanelStyle(mc[i]) &&
            typeof mc[i].mWidth === "number" &&
            typeof mc[i].mHeight === "number" &&
            mc[i].mWidth >= 200 &&
            mc[i].mWidth <= 800 &&
            mc[i].mHeight >= 120) {
            panelCtrl = mc[i];
            break;
        }
    }
    if (!panelCtrl) {
        return null;
    }
    var buttons = [];
    var collectButtons = function (ctrl) {
        if (!ctrl || !(0, vanilla_clone_1.isCtrlVisible)(ctrl)) {
            return;
        }
        if (ctrl.mRootElement && !(0, vanilla_clone_1.isSimoderNode)(ctrl.mRootElement)) {
            var cls = ctrl.mRootElement.className ? String(ctrl.mRootElement.className) : "";
            if (cls.indexOf("cButton") !== -1 &&
                typeof ctrl.mWidth === "number" &&
                typeof ctrl.mHeight === "number" &&
                ctrl.mWidth >= 120 &&
                ctrl.mHeight >= 20 &&
                ctrl.mHeight <= 64) {
                buttons.push({ ctrl: ctrl, pos: (0, vanilla_clone_1.getCtrlLocalPos)(ctrl) });
            }
        }
        if (ctrl.mChildren && ctrl.mChildren.length) {
            for (var ci = 0; ci < ctrl.mChildren.length; ci += 1) {
                collectButtons(ctrl.mChildren[ci]);
            }
        }
    };
    collectButtons(panelCtrl);
    if (!buttons.length) {
        return null;
    }
    var settingsCtrl = mgr.FindControlByID(212665064);
    if (!settingsCtrl || !(0, vanilla_clone_1.isCtrlVisible)(settingsCtrl) || !settingsCtrl.mRootElement || !(0, vanilla_clone_1.containsCtrl)(panelCtrl, settingsCtrl)) {
        var topmost = buttons[0];
        for (var i = 1; i < buttons.length; i += 1) {
            if (buttons[i].pos[1] < topmost.pos[1]) {
                topmost = buttons[i];
            }
        }
        settingsCtrl = topmost.ctrl;
    }
    var topGroupCtrl = settingsCtrl.mParentControl || panelCtrl;
    var settingsPos = (0, vanilla_clone_1.getCtrlLocalPos)(settingsCtrl);
    var nextBelowY = null;
    for (var i = 0; i < buttons.length; i += 1) {
        if (buttons[i].ctrl === settingsCtrl) {
            continue;
        }
        if (topGroupCtrl !== panelCtrl && !(0, vanilla_clone_1.containsCtrl)(topGroupCtrl, buttons[i].ctrl)) {
            continue;
        }
        if (Math.abs(buttons[i].pos[0] - settingsPos[0]) <= 8 && buttons[i].pos[1] > settingsPos[1] + 4) {
            if (nextBelowY === null || buttons[i].pos[1] < nextBelowY) {
                nextBelowY = buttons[i].pos[1];
            }
        }
    }
    var pitch = Math.round(settingsCtrl.mHeight + 6);
    if (nextBelowY !== null) {
        var diff = Math.round(nextBelowY - settingsPos[1]);
        if (diff >= 28 && diff <= 64) {
            pitch = diff;
        }
    }
    return {
        panelCtrl: panelCtrl,
        topGroupCtrl: topGroupCtrl,
        templateBtn: settingsCtrl,
        pitch: pitch,
        width: settingsCtrl.mWidth,
        height: settingsCtrl.mHeight,
    };
}
function mountVanillaEscButton(doc, container, esc) {
    if (!container || !esc || !esc.panelCtrl || !esc.panelCtrl.mRootElement || !esc.templateBtn || !esc.templateBtn.mRootElement || !container.querySelector) {
        removeVanillaEscButton(doc);
        if (container && container.style) {
            container.style.display = "none";
        }
        return false;
    }
    var btn = container.querySelector(".simoder-btn");
    if (!btn) {
        removeVanillaEscButton(doc);
        container.style.display = "none";
        return false;
    }
    var setCtrlTop = function (ctrl, targetTop) {
        if (!ctrl) {
            return;
        }
        var curTop = Number(ctrl.mTop || 0);
        if (Math.abs(curTop - targetTop) <= 0.5) {
            return;
        }
        if (typeof ctrl.SetPosition === "function") {
            ctrl.SetPosition(ctrl.mLeft, targetTop, ctrl.mWidth, ctrl.mHeight);
        }
        else if (typeof ctrl.SetTop === "function") {
            ctrl.SetTop(targetTop);
        }
    };
    if (typeof esc.templateBtn.__simoderOrigTop !== "number") {
        esc.templateBtn.__simoderOrigTop = Number(esc.templateBtn.mTop || 0);
    }
    var settingsOrigTop = esc.templateBtn.__simoderOrigTop;
    var mountHostCtrl = esc.panelCtrl;
    var cloneLeft = Math.round(Number(esc.templateBtn.mLeft || 0) * 10) / 10;
    var cloneTop = Math.round((settingsOrigTop + esc.pitch) * 10) / 10;
    if (esc.topGroupCtrl && esc.topGroupCtrl !== esc.panelCtrl && esc.topGroupCtrl.mRootElement) {
        mountHostCtrl = esc.topGroupCtrl;
        if (typeof esc.topGroupCtrl.__simoderOrigTop !== "number") {
            esc.topGroupCtrl.__simoderOrigTop = Number(esc.topGroupCtrl.mTop || 0);
        }
        if (typeof esc.topGroupCtrl.__simoderOrigHeight !== "number") {
            esc.topGroupCtrl.__simoderOrigHeight = Number(esc.topGroupCtrl.mHeight || 0);
        }
        var topGroupOrigTop = esc.topGroupCtrl.__simoderOrigTop;
        var topGroupOrigHeight = esc.topGroupCtrl.__simoderOrigHeight;
        var gKids = esc.topGroupCtrl.mChildren || [];
        for (var gi = 0; gi < gKids.length; gi += 1) {
            var gCh = gKids[gi];
            if (!gCh || gCh === esc.templateBtn || (gCh.mRootElement && (0, vanilla_clone_1.isSimoderNode)(gCh.mRootElement))) {
                continue;
            }
            if (typeof gCh.__simoderOrigTop !== "number") {
                gCh.__simoderOrigTop = Number(gCh.mTop || 0);
            }
            var gOrigTop = gCh.__simoderOrigTop;
            if (gOrigTop > settingsOrigTop + 1) {
                setCtrlTop(gCh, gOrigTop + esc.pitch);
            }
        }
        var targetTopGroupHeight = Math.round(topGroupOrigHeight + esc.pitch);
        if (typeof esc.topGroupCtrl.SetHeight === "function" &&
            typeof esc.topGroupCtrl.mHeight === "number" &&
            Math.abs(esc.topGroupCtrl.mHeight - targetTopGroupHeight) > 1) {
            esc.topGroupCtrl.SetHeight(targetTopGroupHeight);
        }
        var thresholdY = topGroupOrigTop + topGroupOrigHeight - 4;
        var pKids = esc.panelCtrl.mChildren || [];
        var maxPanelBottom = topGroupOrigTop + targetTopGroupHeight;
        for (var pi = 0; pi < pKids.length; pi += 1) {
            var pCh = pKids[pi];
            if (!pCh || pCh === esc.topGroupCtrl || (pCh.mRootElement && (0, vanilla_clone_1.isSimoderNode)(pCh.mRootElement))) {
                continue;
            }
            if (typeof pCh.__simoderOrigTop !== "number") {
                pCh.__simoderOrigTop = Number(pCh.mTop || 0);
            }
            var pOrigTop = pCh.__simoderOrigTop;
            var pTargetTop = pOrigTop >= thresholdY ? pOrigTop + esc.pitch : pOrigTop;
            if (pOrigTop >= thresholdY) {
                setCtrlTop(pCh, pTargetTop);
            }
            if (pCh.mIsVisible !== false && typeof pCh.mHeight === "number") {
                var pBottom = pTargetTop + pCh.mHeight;
                if (pBottom > maxPanelBottom) {
                    maxPanelBottom = pBottom;
                }
            }
        }
        var targetPanelHeight = Math.round(maxPanelBottom);
        if (typeof esc.panelCtrl.SetHeight === "function" &&
            typeof esc.panelCtrl.mHeight === "number" &&
            Math.abs(esc.panelCtrl.mHeight - targetPanelHeight) > 1) {
            esc.panelCtrl.SetHeight(targetPanelHeight);
        }
    }
    var lblInfo = (0, vanilla_clone_1.extractTriggerLabelAndBadge)(btn, "Mods");
    var labelText = lblInfo.label;
    var badgeText = lblInfo.badge;
    var parentEl = mountHostCtrl.mRootElement;
    var clone = doc.getElementById("simoder-esc-vanilla-mods");
    if (!clone ||
        clone.parentNode !== parentEl ||
        clone.getAttribute("data-simoder-vanilla-label") !== labelText ||
        clone.getAttribute("data-simoder-vanilla-badge") !== badgeText) {
        removeVanillaEscButton(doc);
        clone = esc.templateBtn.mRootElement.cloneNode(true);
        (0, vanilla_clone_1.populateVanillaCloneContent)(doc, clone, labelText, badgeText);
        clone.id = "simoder-esc-vanilla-mods";
        clone.setAttribute("data-simoder-slot", "esc.vanilla.clone");
        clone.setAttribute("data-simoder-vanilla-label", labelText);
        clone.setAttribute("data-simoder-vanilla-badge", badgeText);
        parentEl.appendChild(clone);
    }
    if (clone.style) {
        var tplStyle = (esc.templateBtn.mRootElement && esc.templateBtn.mRootElement.style) || {};
        clone.__simoderBaseZIndex = "10";
        clone.style.position = "absolute";
        clone.style.left = cloneLeft + "px";
        clone.style.top = cloneTop + "px";
        clone.style.right = "auto";
        clone.style.bottom = "auto";
        clone.style.width = Math.round(esc.width) + "px";
        clone.style.height = Math.round(esc.height) + "px";
        clone.style.cursor = tplStyle.cursor || "";
        clone.style.pointerEvents = "auto";
        clone.style.visibility = "visible";
        clone.style.opacity = "1";
        if (!(clone.__simoderCurScale > 1.002)) {
            clone.style.zIndex = "10";
        }
        if (!clone.style.display || clone.style.display === "none") {
            clone.style.display = "inline";
        }
    }
    (0, vanilla_clone_1.bindVanillaButtonClone)(clone, esc.templateBtn, btn, true);
    container.style.display = "none";
    return true;
}
  },
  "./anchors/launcher": function(exports, module, require) {
"use strict";
/**
 * Anchors the `launcher.menu` slot beside the native "View Updates" footer link
 * without overlapping the green progress bar.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.positionLauncherSlot = positionLauncherSlot;
var vanilla_clone_1 = require("./vanilla-clone");
function positionLauncherSlot(doc, container) {
    if (!doc.getElementsByTagName || !container.style) {
        return;
    }
    container.style.display = "block";
    var viewH = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 720;
    var viewW = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
    var tags = ["a", "button", "div", "span"];
    var bestRect = null;
    var bestEl = null;
    for (var t = 0; t < tags.length; t += 1) {
        var els = doc.getElementsByTagName(tags[t]);
        for (var i = 0; i < els.length; i += 1) {
            var el = els[i];
            if ((0, vanilla_clone_1.isSimoderNode)(el) || typeof el.getBoundingClientRect !== "function") {
                continue;
            }
            var rect = el.getBoundingClientRect();
            if (!rect || rect.width < 40 || rect.width > 260 || rect.height < 10 || rect.height > 44) {
                continue;
            }
            if (rect.top < viewH * 0.84 || rect.left < viewW * 0.14 || rect.right > viewW * 0.55) {
                continue;
            }
            var txt = el.textContent ? String(el.textContent).replace(/^\s+|\s+$/g, "") : "";
            if (txt.length === 0 || txt.length > 48 || txt.indexOf("2013") !== -1) {
                continue;
            }
            var lower = txt.toLowerCase();
            if (lower.indexOf("update") !== -1 || lower.indexOf("aktualiz") !== -1 || el.tagName === "A") {
                bestRect = rect;
                bestEl = el;
                break;
            }
            if (!bestRect || rect.top > bestRect.top) {
                bestRect = rect;
                bestEl = el;
            }
        }
        if (bestEl && bestEl.tagName === "A") {
            break;
        }
    }
    if (bestRect) {
        var targetLeft = Math.round(bestRect.right + 18);
        var maxRight = Math.round(viewW - 265);
        if (targetLeft > maxRight) {
            targetLeft = maxRight;
        }
        if (targetLeft < 180) {
            targetLeft = 180;
        }
        var itemHeight = container.firstElementChild ? container.firstElementChild.offsetHeight : 22;
        var targetTop = itemHeight > bestRect.height
            ? Math.max(0, Math.round(bestRect.top - itemHeight - 48))
            : Math.round(bestRect.top + (bestRect.height - itemHeight) / 2);
        var hostParent = bestEl ? (bestEl.offsetParent || bestEl.parentNode) : null;
        if (hostParent && hostParent !== doc.body && hostParent !== doc.documentElement && typeof hostParent.getBoundingClientRect === "function") {
            if (container.parentNode !== hostParent) {
                hostParent.appendChild(container);
            }
            var pRect = hostParent.getBoundingClientRect();
            container.style.position = "absolute";
            container.style.zIndex = "5";
            container.style.left = Math.round(targetLeft - pRect.left) + "px";
            container.style.right = "auto";
            container.style.top = Math.round(targetTop - pRect.top) + "px";
            container.style.bottom = "auto";
        }
        else {
            container.style.position = "fixed";
            container.style.zIndex = "10";
            container.style.left = targetLeft + "px";
            container.style.right = "auto";
            container.style.top = targetTop + "px";
            container.style.bottom = "auto";
        }
    }
}
  },
  "./anchors/main-menu-hub": function(exports, module, require) {
"use strict";
/**
 * Main Menu Hub column anchoring (`MODS` below `PLAY`) and 60fps `scrui.cAnimation`
 * synchronization so injected buttons slide out smoothly with the native mode panel.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeVanillaHubButton = removeVanillaHubButton;
exports.findMainMenuHubColumn = findMainMenuHubColumn;
exports.installHubAnimationHook = installHubAnimationHook;
exports.mountVanillaHubButton = mountVanillaHubButton;
exports.positionMainMenuSlot = positionMainMenuSlot;
var scrui_adapter_1 = require("../scrui-adapter");
var vanilla_clone_1 = require("./vanilla-clone");
var HUB_ANIMATION_IDS = [241354926, 244749562, 253643031, 267879713, 267897006];
function removeVanillaHubButton(doc) {
    var existing = doc.getElementById("simoder-hub-vanilla-mods");
    if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
    }
}
function readPlayTypography(ctrl) {
    if (!ctrl || !ctrl.mRootElement || typeof window.getComputedStyle !== "function") {
        return null;
    }
    var textEl = ctrl.mTextElement || null;
    if (!textEl && ctrl.mRootElement.getElementsByTagName) {
        var kids = ctrl.mRootElement.getElementsByTagName("*");
        for (var ki = 0; ki < kids.length; ki += 1) {
            if (kids[ki] && kids[ki].textContent && String(kids[ki].textContent).replace(/^\s+|\s+$/g, "").length > 0) {
                textEl = kids[ki];
                break;
            }
        }
    }
    if (!textEl) {
        textEl = ctrl.mRootElement;
    }
    try {
        var cs = window.getComputedStyle(textEl, null);
        if (!cs) {
            return null;
        }
        return {
            fontFamily: cs.fontFamily || "",
            fontSize: cs.fontSize || "",
            fontWeight: cs.fontWeight || "",
            color: cs.color || "",
        };
    }
    catch (_e) {
        return null;
    }
}
function findMainMenuHubColumn(doc) {
    var viewH = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 720;
    var viewW = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
    var mgr = (0, scrui_adapter_1.getUiManager)();
    if (mgr && typeof mgr.FindControlByID === "function") {
        var playCtrl_1 = mgr.FindControlByID(237051648);
        if (playCtrl_1 &&
            (0, vanilla_clone_1.isCtrlVisible)(playCtrl_1) &&
            playCtrl_1.mRootElement &&
            typeof playCtrl_1.mWidth === "number" &&
            typeof playCtrl_1.mHeight === "number" &&
            playCtrl_1.mWidth >= 100 &&
            playCtrl_1.mHeight >= 20 &&
            typeof playCtrl_1.mRootElement.getBoundingClientRect === "function") {
            var playRect = playCtrl_1.mRootElement.getBoundingClientRect();
            if (playRect &&
                playRect.width >= 100 &&
                playRect.height >= 20 &&
                playRect.left >= 0 &&
                playRect.top >= 0 &&
                playRect.right <= viewW &&
                playRect.bottom <= viewH) {
                var playPos_1 = (0, vanilla_clone_1.getCtrlLocalPos)(playCtrl_1);
                var resumeCtrl_1 = mgr.FindControlByID(237051575);
                var resumePos = null;
                var localPitch = Math.round(playCtrl_1.mHeight + 8);
                if (resumeCtrl_1 && (0, vanilla_clone_1.isCtrlVisible)(resumeCtrl_1) && resumeCtrl_1.mRootElement && typeof resumeCtrl_1.mHeight === "number") {
                    resumePos = (0, vanilla_clone_1.getCtrlLocalPos)(resumeCtrl_1);
                    if (playPos_1[1] > resumePos[1]) {
                        localPitch = Math.max(24, Math.min(140, Math.round(playPos_1[1] - resumePos[1])));
                    }
                }
                var hubCtrl = mgr.FindControlByID(241896001);
                var walkRoot = hubCtrl || playCtrl_1.mParentControl;
                var panels_1 = [];
                var playCenterX_1 = playPos_1[0] + playCtrl_1.mWidth * 0.5;
                var seenCtrls_1 = [];
                var alreadySeen_1 = function (c) {
                    for (var si = 0; si < seenCtrls_1.length; si += 1) {
                        if (seenCtrls_1[si] === c) {
                            return true;
                        }
                    }
                    return false;
                };
                var collectPanels_1 = function (ctrl) {
                    if (!ctrl || !(0, vanilla_clone_1.isCtrlVisible)(ctrl) || alreadySeen_1(ctrl)) {
                        return;
                    }
                    seenCtrls_1.push(ctrl);
                    if (ctrl === playCtrl_1 || ctrl === resumeCtrl_1 || (0, vanilla_clone_1.containsCtrl)(playCtrl_1, ctrl) || (resumeCtrl_1 && (0, vanilla_clone_1.containsCtrl)(resumeCtrl_1, ctrl))) {
                        return;
                    }
                    if (ctrl.mRootElement && typeof ctrl.mWidth === "number" && typeof ctrl.mHeight === "number" && ctrl.mWidth > 0 && ctrl.mHeight > 0) {
                        var cPos = (0, vanilla_clone_1.getCtrlLocalPos)(ctrl);
                        var ctrlCenterX = cPos[0] + ctrl.mWidth * 0.5;
                        if (Math.abs(ctrlCenterX - playCenterX_1) <= 40 &&
                            ctrl.mWidth >= playCtrl_1.mWidth * 0.75 &&
                            ctrl.mWidth <= playCtrl_1.mWidth + 140 &&
                            cPos[1] <= playPos_1[1] + 20 &&
                            cPos[1] + ctrl.mHeight >= playPos_1[1] + playCtrl_1.mHeight - 20 &&
                            ctrl.mHeight >= playCtrl_1.mHeight * 1.4 &&
                            ctrl.mHeight <= playCtrl_1.mHeight * 6) {
                            panels_1.push(ctrl);
                        }
                    }
                    if (ctrl.mChildren && ctrl.mChildren.length) {
                        for (var ci = 0; ci < ctrl.mChildren.length; ci += 1) {
                            collectPanels_1(ctrl.mChildren[ci]);
                        }
                    }
                };
                collectPanels_1(walkRoot);
                if (playCtrl_1.mParentControl && playCtrl_1.mParentControl !== walkRoot) {
                    collectPanels_1(playCtrl_1.mParentControl);
                }
                return {
                    rect: playRect,
                    playPos: playPos_1,
                    resumePos: resumePos,
                    localPitch: localPitch,
                    typography: readPlayTypography(playCtrl_1),
                    playCtrl: playCtrl_1,
                    resumeCtrl: resumeCtrl_1,
                    panels: panels_1,
                    viewW: viewW,
                    viewH: viewH,
                };
            }
        }
    }
    if (!doc.getElementsByTagName) {
        return null;
    }
    var all = doc.getElementsByTagName("*");
    var bestRect = null;
    for (var i = 0; i < all.length; i += 1) {
        var el = all[i];
        if ((0, vanilla_clone_1.isSimoderNode)(el) || typeof el.getBoundingClientRect !== "function") {
            continue;
        }
        var bg = el.style && el.style.backgroundImage ? String(el.style.backgroundImage) : "";
        if (!bg && typeof window.getComputedStyle === "function") {
            try {
                bg = String(window.getComputedStyle(el, null).backgroundImage || "");
            }
            catch (_e) { }
        }
        var src = el.src ? String(el.src) : "";
        if (bg.indexOf("Button_HUB_Main") === -1 && src.indexOf("Button_HUB_Main") === -1) {
            continue;
        }
        var rect = el.getBoundingClientRect();
        if (!rect || rect.width < 140 || rect.height < 20 || rect.top < 0 || rect.bottom > viewH - 20 || rect.left > viewW * 0.5) {
            continue;
        }
        if (!bestRect || rect.bottom > bestRect.bottom) {
            bestRect = rect;
        }
    }
    return bestRect
        ? {
            rect: bestRect,
            playPos: null,
            resumePos: null,
            localPitch: Math.round(bestRect.height + 8),
            typography: null,
            playCtrl: null,
            resumeCtrl: null,
            panels: [],
            viewW: viewW,
            viewH: viewH,
        }
        : null;
}
function getActiveHubAnimation() {
    var sim = window.simcity;
    if (sim && sim.gHubUIHandler && typeof sim.gHubUIHandler.GetAnimation === "function") {
        try {
            return sim.gHubUIHandler.GetAnimation();
        }
        catch (_e) { }
    }
    return null;
}
function patchHubPanelKeyframes(hub) {
    var driven = {};
    if (!hub.panels || !hub.panels.length || !hub.playCtrl) {
        return driven;
    }
    var sim = window.simcity;
    var mgr = (0, scrui_adapter_1.getUiManager)();
    var isHubPanel = function (ctrl) {
        for (var i = 0; i < hub.panels.length; i += 1) {
            if (hub.panels[i] === ctrl) {
                return true;
            }
        }
        return false;
    };
    for (var ai = 0; ai < HUB_ANIMATION_IDS.length; ai += 1) {
        var animId = HUB_ANIMATION_IDS[ai];
        var anim = null;
        try {
            if (sim && sim.gHubUIHandler && typeof sim.gHubUIHandler.FindAnimationByID === "function") {
                anim = sim.gHubUIHandler.FindAnimationByID(animId);
            }
            else if (mgr && typeof mgr.FindAnimationByID === "function") {
                anim = mgr.FindAnimationByID(animId);
            }
        }
        catch (_e) { }
        if (!anim || !anim.mControlTimelines) {
            continue;
        }
        for (var ti = 0; ti < anim.mControlTimelines.length; ti += 1) {
            var tl = anim.mControlTimelines[ti];
            if (!tl || !tl.mPropertyTimelines) {
                continue;
            }
            for (var pi = 0; pi < tl.mPropertyTimelines.length; pi += 1) {
                var pt = tl.mPropertyTimelines[pi];
                if (!pt || !pt.mKeyFrames || !pt.mKeyFrames.length) {
                    continue;
                }
                var targetCtrl = tl.mAnimatedControl;
                if (typeof pt.IsExposedProperty === "function" && pt.IsExposedProperty() && typeof pt.GetExposedProperty === "function") {
                    try {
                        var exp = pt.GetExposedProperty();
                        if (exp && exp.mControl) {
                            targetCtrl = exp.mControl;
                        }
                    }
                    catch (_e) { }
                }
                if (!targetCtrl || !isHubPanel(targetCtrl)) {
                    continue;
                }
                var propName = pt.mPropertyData && pt.mPropertyData.mName ? String(pt.mPropertyData.mName).toLowerCase() : "";
                if (pt.mPropertyID !== "height" && propName.indexOf("height") === -1) {
                    continue;
                }
                if (typeof targetCtrl.mControlID === "number") {
                    driven[targetCtrl.mControlID] = true;
                }
                for (var ki = 0; ki < pt.mKeyFrames.length; ki += 1) {
                    var kf = pt.mKeyFrames[ki];
                    if (!kf || typeof kf.mValue !== "number") {
                        continue;
                    }
                    if (typeof kf.__simoderOrigHeight !== "number") {
                        kf.__simoderOrigHeight = kf.mValue;
                    }
                    if (kf.__simoderOrigHeight >= hub.playCtrl.mHeight * 1.4) {
                        kf.mValue = kf.__simoderOrigHeight + hub.localPitch;
                    }
                }
            }
        }
    }
    return driven;
}
function expandHubPanels(hub, animProg, isPlaying, drivenPanels) {
    if (!hub.panels || !hub.panels.length || !hub.playCtrl || !hub.playPos) {
        return;
    }
    var origPlayTop = hub.playCtrl.mTop;
    var origPlayHeight = hub.playCtrl.mHeight;
    var origResumeTop = hub.resumeCtrl ? hub.resumeCtrl.mTop : null;
    var origResumeHeight = hub.resumeCtrl ? hub.resumeCtrl.mHeight : null;
    var pitchScaled = isPlaying ? Math.round(hub.localPitch * animProg) : hub.localPitch;
    var modsBottomY = hub.playPos[1] + pitchScaled + hub.playCtrl.mHeight;
    var containsPanel = function (candidate) {
        for (var j = 0; j < hub.panels.length; j += 1) {
            if (hub.panels[j] === candidate) {
                return true;
            }
        }
        return false;
    };
    for (var pi = 0; pi < hub.panels.length; pi += 1) {
        var pCtrl = hub.panels[pi];
        if (!pCtrl || typeof pCtrl.SetHeight !== "function" || typeof pCtrl.mHeight !== "number") {
            continue;
        }
        if (isPlaying && typeof pCtrl.mControlID === "number" && drivenPanels[pCtrl.mControlID]) {
            continue;
        }
        var vPin = pCtrl.mVerticalPinType;
        if (pCtrl.mParentControl && containsPanel(pCtrl.mParentControl) && (vPin === 2 || vPin === 4 || vPin === 5)) {
            continue;
        }
        var targetHeight = void 0;
        if (pCtrl.mControlID === 241896001) {
            targetHeight = Math.round(hub.playCtrl.mTop + pitchScaled + hub.playCtrl.mHeight);
        }
        else {
            var pPos = (0, vanilla_clone_1.getCtrlLocalPos)(pCtrl);
            targetHeight = Math.round(modsBottomY - pPos[1] - 7);
        }
        if (targetHeight > 0 && Math.abs(pCtrl.mHeight - targetHeight) > 1) {
            pCtrl.SetHeight(targetHeight);
        }
    }
    if (typeof hub.playCtrl.SetPosition === "function" &&
        typeof origPlayTop === "number" &&
        typeof origPlayHeight === "number" &&
        (hub.playCtrl.mTop !== origPlayTop || hub.playCtrl.mHeight !== origPlayHeight)) {
        hub.playCtrl.SetPosition(hub.playCtrl.mLeft, origPlayTop, hub.playCtrl.mWidth, origPlayHeight);
    }
    if (hub.resumeCtrl &&
        typeof hub.resumeCtrl.SetPosition === "function" &&
        typeof origResumeTop === "number" &&
        typeof origResumeHeight === "number" &&
        (hub.resumeCtrl.mTop !== origResumeTop || hub.resumeCtrl.mHeight !== origResumeHeight)) {
        hub.resumeCtrl.SetPosition(hub.resumeCtrl.mLeft, origResumeTop, hub.resumeCtrl.mWidth, origResumeHeight);
    }
}
function syncCloneToHubFrame(doc, clone, hub) {
    if (!clone || !clone.style || !hub.playCtrl || !hub.playCtrl.mRootElement) {
        return;
    }
    var playEl = hub.playCtrl.mRootElement;
    var playStyle = playEl.style || {};
    var playTop = parseFloat(playStyle.top);
    if (isNaN(playTop)) {
        playTop = Number(hub.playCtrl.mTop || 0);
    }
    var hubAnim = getActiveHubAnimation();
    var isPlaying = !!(hubAnim && typeof hubAnim.IsPlaying === "function" && hubAnim.IsPlaying());
    var animProg = 1;
    if (isPlaying) {
        var dur = typeof hubAnim.GetDurationMS === "function" ? Number(hubAnim.GetDurationMS() || 0) : 0;
        animProg = dur > 0 ? Math.max(0, Math.min(1, Number(hubAnim.mCurrentTimeMS || 0) / dur)) : 1;
    }
    var drivenPanels = patchHubPanelKeyframes(hub);
    expandHubPanels(hub, animProg, isPlaying, drivenPanels);
    var pitchNow = hub.localPitch;
    if (isPlaying) {
        if (hub.resumeCtrl && (0, vanilla_clone_1.isCtrlVisible)(hub.resumeCtrl) && playTop > Number(hub.resumeCtrl.mTop || 0) + 2) {
            pitchNow = Math.min(hub.localPitch, Math.max(0, playTop - Number(hub.resumeCtrl.mTop || 0)));
        }
        else {
            pitchNow = Math.round(hub.localPitch * animProg);
        }
    }
    var cloneTop = Math.round(playTop + pitchNow);
    var playOpacity = typeof hub.playCtrl.mOpacity === "number" ? hub.playCtrl.mOpacity : parseFloat(playStyle.opacity);
    if (isNaN(playOpacity)) {
        playOpacity = 1;
    }
    var finalOpacity = Math.max(0, Math.min(1, playOpacity));
    if (isPlaying) {
        var reveal = Math.max(0, Math.min(1, (animProg - 0.15) / 0.65));
        finalOpacity = finalOpacity * reveal;
    }
    clone.style.position = "absolute";
    clone.style.left = playStyle.left || Math.round(hub.playCtrl.mLeft || 0) + "px";
    clone.style.top = cloneTop + "px";
    clone.style.right = "auto";
    clone.style.bottom = "auto";
    clone.style.width = playStyle.width || Math.round(hub.playCtrl.mWidth || 0) + "px";
    clone.style.height = playStyle.height || Math.round(hub.playCtrl.mHeight || 0) + "px";
    clone.style.cursor = playStyle.cursor || "";
    clone.style.pointerEvents = finalOpacity >= 0.85 ? "auto" : "none";
    clone.style.visibility = finalOpacity <= 0.02 || !(0, vanilla_clone_1.isCtrlVisible)(hub.playCtrl) ? "hidden" : "visible";
    clone.style.opacity = String(Math.round(finalOpacity * 100) / 100);
    if (!clone.style.display || clone.style.display === "none") {
        clone.style.display = "inline";
    }
}
function installHubAnimationHook(host, doc) {
    var scrui = window.scrui;
    if (!scrui || !scrui.cAnimation || !scrui.cAnimation.prototype) {
        return;
    }
    var proto = scrui.cAnimation.prototype;
    if (proto.__simoderHubAnimWrapped) {
        return;
    }
    proto.__simoderHubAnimWrapped = true;
    var wrapMethod = function (name) {
        var orig = proto[name];
        if (typeof orig !== "function") {
            return;
        }
        proto[name] = function () {
            var res = orig.apply(this, arguments);
            if (!host.__simoderInAnimSync && host.lastPhase === "main.menu") {
                host.__simoderInAnimSync = true;
                try {
                    var clone = doc.getElementById("simoder-hub-vanilla-mods");
                    if (clone) {
                        var hub = findMainMenuHubColumn(doc);
                        if (hub && hub.playCtrl) {
                            syncCloneToHubFrame(doc, clone, hub);
                        }
                    }
                }
                catch (_e) {
                }
                finally {
                    host.__simoderInAnimSync = false;
                }
            }
            return res;
        };
    };
    wrapMethod("Update");
    wrapMethod("JumpToTime");
}
function mountVanillaHubButton(host, doc, container, hub) {
    if (!container || !hub || !hub.playCtrl || !hub.playCtrl.mRootElement || !hub.playCtrl.mRootElement.parentNode || !container.querySelector) {
        return false;
    }
    var btn = container.querySelector(".simoder-btn");
    if (!btn) {
        return false;
    }
    installHubAnimationHook(host, doc);
    var lblInfo = (0, vanilla_clone_1.extractTriggerLabelAndBadge)(btn, "MODS");
    var labelText = lblInfo.label;
    var badgeText = lblInfo.badge;
    var parentEl = hub.playCtrl.mRootElement.parentNode;
    var clone = doc.getElementById("simoder-hub-vanilla-mods");
    if (!clone ||
        clone.parentNode !== parentEl ||
        clone.getAttribute("data-simoder-vanilla-label") !== labelText ||
        clone.getAttribute("data-simoder-vanilla-badge") !== badgeText) {
        removeVanillaHubButton(doc);
        clone = hub.playCtrl.mRootElement.cloneNode(true);
        (0, vanilla_clone_1.populateVanillaCloneContent)(doc, clone, labelText, badgeText);
        clone.id = "simoder-hub-vanilla-mods";
        clone.setAttribute("data-simoder-slot", "hub.vanilla.clone");
        clone.setAttribute("data-simoder-vanilla-label", labelText);
        clone.setAttribute("data-simoder-vanilla-badge", badgeText);
        parentEl.appendChild(clone);
    }
    syncCloneToHubFrame(doc, clone, hub);
    (0, vanilla_clone_1.bindVanillaButtonClone)(clone, hub.playCtrl, btn, true);
    container.style.display = "none";
    return true;
}
function positionMainMenuSlot(host, doc, container) {
    installHubAnimationHook(host, doc);
    var hub = findMainMenuHubColumn(doc);
    if (!hub) {
        container.style.display = "none";
        removeVanillaHubButton(doc);
        return;
    }
    if (mountVanillaHubButton(host, doc, container, hub)) {
        return;
    }
    var step = Math.round(hub.rect.height + 8);
    container.style.display = "block";
    container.style.left = Math.round(hub.rect.left) + "px";
    container.style.right = "auto";
    container.style.top = Math.round(hub.rect.top + step) + "px";
    container.style.bottom = "auto";
    container.style.width = Math.round(hub.rect.width) + "px";
    container.style.height = Math.round(hub.rect.height) + "px";
    if (hub.typography && container.querySelector) {
        var hubBtn = container.querySelector(".simoder-btn");
        if (hubBtn && hubBtn.style) {
            if (hub.typography.fontSize) {
                hubBtn.style.fontSize = hub.typography.fontSize;
            }
            if (hub.typography.fontFamily) {
                hubBtn.style.fontFamily = hub.typography.fontFamily;
            }
            if (hub.typography.fontWeight) {
                hubBtn.style.fontWeight = hub.typography.fontWeight;
            }
            if (hub.typography.color) {
                hubBtn.style.color = hub.typography.color;
            }
        }
    }
}
  },
  "./anchors/native-anchor": function(exports, module, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.positionAfterText = positionAfterText;
/** @summary Place an instance after a measured localized label within its panel. */
function positionAfterText(panelWidth, panelHeight, left, top, textWidth, textHeight, itemWidth, itemHeight, gap) {
    var x = left + textWidth + gap;
    var y = top + (textHeight - itemHeight) / 2;
    if (x + itemWidth > panelWidth) {
        x = left;
        var below = top + textHeight + gap;
        y = below + itemHeight <= panelHeight ? below : Math.max(0, top - itemHeight - gap);
    }
    return { x: Math.round(x), y: Math.round(y) };
}
  },
  "./anchors/region-view": function(exports, module, require) {
"use strict";
/**
 * Region view (`MY_GAMES_PANEL`) preview & region-tile anchoring for `region.actions`.
 * Keeps `region.actions` hidden when no region preview/grid is active.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.findActiveRegionPreview = findActiveRegionPreview;
exports.clearRegionTileButtons = clearRegionTileButtons;
exports.syncRegionTileButtons = syncRegionTileButtons;
exports.positionRegionSlot = positionRegionSlot;
var scrui_adapter_1 = require("../scrui-adapter");
function resolveMyGamesTab(myGames, propName, tabKey) {
    if (!myGames) {
        return null;
    }
    if (myGames[propName]) {
        return myGames[propName];
    }
    if (typeof myGames.GetTab === "function") {
        try {
            var t = myGames.GetTab(tabKey);
            if (t) {
                return t;
            }
        }
        catch (_e) { }
    }
    if (myGames.mTabs && myGames.mTabs[tabKey]) {
        return myGames.mTabs[tabKey];
    }
    return null;
}
function findActiveRegionPreview(doc) {
    var sim = window.simcity;
    if (!sim) {
        return null;
    }
    var viewH = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 720;
    var viewW = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
    var myGames = sim.gMyGamesUIHandler ||
        (sim.cLauncher3D && sim.cLauncher3D.mPanels && sim.cLauncher3D.mPanels.MY_GAMES_PANEL && sim.cLauncher3D.mPanels.MY_GAMES_PANEL.uiHandler);
    if (!myGames) {
        return null;
    }
    var mgr = (0, scrui_adapter_1.getUiManager)();
    var tabs = [
        resolveMyGamesTab(myGames, "mContinueTab", "CONTINUE_TAB"),
        resolveMyGamesTab(myGames, "mCreateTab", "CREATE_TAB"),
    ];
    for (var i = 0; i < tabs.length; i += 1) {
        var tab = tabs[i];
        if (!tab || !tab.mOverviewMap || !tab.mOverviewMap.mRegionData) {
            continue;
        }
        var mapCtrl = tab.mOverviewMap;
        var reg = mapCtrl.mRegionData;
        if (!reg.id) {
            continue;
        }
        if (i === 0 && mgr && typeof mgr.FindControlByID === "function") {
            var mapWin = mgr.FindControlByID(237389748);
            if (mapWin && typeof mapWin.GetAbsoluteVisibility === "function" && !mapWin.GetAbsoluteVisibility()) {
                continue;
            }
        }
        var rootEl = mapCtrl.mRootElement ||
            (mapCtrl.mRootLayout && mapCtrl.mRootLayout.mRootElement) ||
            (mapCtrl.mParentControl && mapCtrl.mParentControl.mRootElement);
        if (!rootEl && i === 0 && mgr && typeof mgr.FindControlByID === "function") {
            var regMapCtrl = mgr.FindControlByID(237586561);
            rootEl = regMapCtrl ? regMapCtrl.mRootElement : null;
        }
        if (!rootEl || typeof rootEl.getBoundingClientRect !== "function") {
            continue;
        }
        var rect = rootEl.getBoundingClientRect();
        if (!rect || rect.width < 180 || rect.height < 120 || rect.right > viewW + 4 || rect.bottom > viewH + 4 || rect.left < 0 || rect.top < 0) {
            continue;
        }
        return {
            rect: rect,
            regionId: String(reg.id),
            regionName: String(reg.name || ""),
            sandbox: !!(reg.sandbox === true || reg.sandbox === "true"),
            viewW: viewW,
            viewH: viewH,
        };
    }
    return null;
}
function clearRegionTileButtons(doc) {
    if (!doc.querySelectorAll) {
        return;
    }
    var stale = doc.querySelectorAll("[data-simoder-slot='region.tile.btn']");
    for (var i = 0; i < stale.length; i += 1) {
        if (stale[i].parentNode) {
            stale[i].parentNode.removeChild(stale[i]);
        }
    }
}
function syncRegionTileButtons(host, doc, container) {
    var sim = window.simcity;
    if (!sim || !container || !container.querySelector) {
        clearRegionTileButtons(doc);
        return;
    }
    var mgr = (0, scrui_adapter_1.getUiManager)();
    var gridWin = mgr && typeof mgr.FindControlByID === "function" ? mgr.FindControlByID(237389708) : null;
    var gridVisible = gridWin && (typeof gridWin.GetAbsoluteVisibility === "function" ? !!gridWin.GetAbsoluteVisibility() : gridWin.mIsVisible === true);
    var myGames = sim.gMyGamesUIHandler ||
        (sim.cLauncher3D && sim.cLauncher3D.mPanels && sim.cLauncher3D.mPanels.MY_GAMES_PANEL && sim.cLauncher3D.mPanels.MY_GAMES_PANEL.uiHandler);
    var contTab = resolveMyGamesTab(myGames, "mContinueTab", "CONTINUE_TAB");
    var cacheRegs = sim.cLauncher3D && sim.cLauncher3D.mDataCache && sim.cLauncher3D.mDataCache.mUserRegions && sim.cLauncher3D.mDataCache.mUserRegions.regions
        ? sim.cLauncher3D.mDataCache.mUserRegions.regions
        : null;
    if (!gridVisible || !contTab || !contTab.mRegionList || !cacheRegs || !cacheRegs.length) {
        clearRegionTileButtons(doc);
        return;
    }
    var triggerBtn = container.querySelector(".simoder-btn");
    var wrapper = container.querySelector("[data-simoder-patch]");
    if (!wrapper) {
        clearRegionTileButtons(doc);
        return;
    }
    var patchId = wrapper.getAttribute("data-simoder-patch");
    var emit = (0, patch_events_1.eventsForGeneration)(Number(wrapper.getAttribute("data-simoder-generation")));
    var labelText = (triggerBtn && triggerBtn.textContent ? String(triggerBtn.textContent).replace(/^\s+|\s+$/g, "") : "") || "Mods";
    var mountedIds = {};
    for (var idx = 0; idx < cacheRegs.length && idx < contTab.mRegionList.length; idx += 1) {
        var tile = contTab.mRegionList[idx];
        var reg = cacheRegs[idx];
        if (!tile || !reg || !reg.id || typeof tile.FindControlByID !== "function") {
            continue;
        }
        var imgCtrl = tile.FindControlByID(236791249);
        var hostEl = imgCtrl && imgCtrl.mRootElement ? imgCtrl.mRootElement : tile.mRootElement;
        if (!hostEl) {
            continue;
        }
        var btnId = "simoder-region-tile-btn-" + String(reg.id);
        mountedIds[btnId] = true;
        var tileBtn = doc.getElementById(btnId);
        if (!tileBtn || tileBtn.parentNode !== hostEl) {
            if (tileBtn && tileBtn.parentNode) {
                tileBtn.parentNode.removeChild(tileBtn);
            }
            tileBtn = doc.createElement("button");
            tileBtn.type = "button";
            tileBtn.id = btnId;
            tileBtn.className = "simoder-region-tile-btn";
            tileBtn.setAttribute("data-simoder-slot", "region.tile.btn");
            hostEl.appendChild(tileBtn);
        }
        if (tileBtn.textContent !== labelText) {
            tileBtn.textContent = labelText;
        }
        var ctxPayload = JSON.stringify({
            regionId: String(reg.id),
            regionName: String(reg.name || ""),
            sandbox: !!(reg.sandbox === true || reg.sandbox === "true"),
        });
        tileBtn.onclick = (function (payload, pId) {
            return function (e) {
                if (e && e.stopPropagation) {
                    e.stopPropagation();
                }
                if (e) {
                    e.cancelBubble = true;
                }
                emit(host, pId, "open_region_mods", "mods_region_trigger_btn", payload);
            };
        })(ctxPayload, patchId);
    }
    if (doc.querySelectorAll) {
        var allTileBtns = doc.querySelectorAll("[data-simoder-slot='region.tile.btn']");
        for (var idx = 0; idx < allTileBtns.length; idx += 1) {
            var el = allTileBtns[idx];
            if (!mountedIds[el.id] && el.parentNode) {
                el.parentNode.removeChild(el);
            }
        }
    }
}
function positionRegionSlot(host, doc, container) {
    syncRegionTileButtons(host, doc, container);
    var preview = findActiveRegionPreview(doc);
    if (!preview) {
        container.style.display = "none";
        host.activeRegionContext = null;
        return;
    }
    host.activeRegionContext = {
        regionId: preview.regionId,
        regionName: preview.regionName,
        sandbox: preview.sandbox,
    };
    container.style.display = "block";
    container.style.left = Math.round(preview.rect.right - 138) + "px";
    container.style.top = Math.round(preview.rect.bottom - 38) + "px";
    container.style.right = "auto";
    container.style.bottom = "auto";
}
var patch_events_1 = require("../patch-events");
  },
  "./anchors/vanilla-clone": function(exports, module, require) {
"use strict";
/**
 * Shared ES5 helpers for cloning and binding native `scrui` buttons in-place
 * without storing game assets or styles in source.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSimoderNode = isSimoderNode;
exports.isCtrlVisible = isCtrlVisible;
exports.containsCtrl = containsCtrl;
exports.getCtrlLocalPos = getCtrlLocalPos;
exports.extractTriggerLabelAndBadge = extractTriggerLabelAndBadge;
exports.populateVanillaCloneContent = populateVanillaCloneContent;
exports.resolveHoverGrowSpec = resolveHoverGrowSpec;
exports.animateCloneScale = animateCloneScale;
exports.bindVanillaButtonClone = bindVanillaButtonClone;
var scrui_adapter_1 = require("../scrui-adapter");
function isSimoderNode(el) {
    var cur = el;
    while (cur && cur.getAttribute) {
        if (cur.getAttribute("data-simoder-slot") || (cur.id && cur.id.indexOf("simoder-") === 0)) {
            return true;
        }
        cur = cur.parentNode;
    }
    return false;
}
function isCtrlVisible(ctrl) {
    if (!ctrl) {
        return false;
    }
    if (typeof ctrl.GetAbsoluteVisibility === "function") {
        return !!ctrl.GetAbsoluteVisibility();
    }
    return ctrl.mIsVisible !== false;
}
function containsCtrl(root, target) {
    if (!root || !target) {
        return false;
    }
    if (typeof root.ContainsControl === "function") {
        return !!root.ContainsControl(target);
    }
    var cur = target;
    while (cur) {
        if (cur === root) {
            return true;
        }
        cur = cur.mParentControl;
    }
    return false;
}
function getCtrlLocalPos(ctrl) {
    if (!ctrl) {
        return [0, 0];
    }
    if (typeof ctrl.GetAbsolutePosition === "function") {
        try {
            var p = ctrl.GetAbsolutePosition();
            if (p && p.length >= 2 && isFinite(p[0]) && isFinite(p[1])) {
                return [p[0], p[1]];
            }
        }
        catch (_e) { }
    }
    return [Number(ctrl.mLeft || 0), Number(ctrl.mTop || 0)];
}
function extractTriggerLabelAndBadge(btn, defaultLabel) {
    if (btn && typeof btn.__simoderTriggerLabel === "string") {
        var directLabel = String(btn.__simoderTriggerLabel).replace(/^\s+|\s+$/g, "") || defaultLabel;
        var directBadge = typeof btn.__simoderTriggerBadge === "string" ? String(btn.__simoderTriggerBadge) : "";
        return { label: directLabel, badge: directBadge };
    }
    var labelText = "";
    var badgeText = "";
    for (var ci = 0; ci < btn.childNodes.length; ci += 1) {
        var ch = btn.childNodes[ci];
        if (ch.nodeType === 1 && ch.className && String(ch.className).indexOf("simoder-badge") !== -1) {
            badgeText = ch.textContent ? String(ch.textContent) : "";
        }
        else if (ch.textContent) {
            labelText += String(ch.textContent);
        }
    }
    labelText = labelText.replace(/^\s+|\s+$/g, "") || defaultLabel;
    return { label: labelText, badge: badgeText };
}
function populateVanillaCloneContent(doc, clone, labelText, badgeText) {
    var stripIds = function (node) {
        if (!node || node.nodeType !== 1) {
            return;
        }
        if (node.removeAttribute) {
            node.removeAttribute("id");
        }
        for (var k = 0; k < node.childNodes.length; k += 1) {
            stripIds(node.childNodes[k]);
        }
    };
    stripIds(clone);
    var replacedLabel = false;
    var replaceText = function (node) {
        if (!node) {
            return;
        }
        if (node.nodeType === 3) {
            var trimmed = String(node.nodeValue || "").replace(/^\s+|\s+$/g, "");
            if (trimmed.length > 0) {
                node.nodeValue = replacedLabel ? "" : labelText;
                replacedLabel = true;
            }
            return;
        }
        for (var k = 0; k < node.childNodes.length; k += 1) {
            replaceText(node.childNodes[k]);
        }
    };
    replaceText(clone);
    if (badgeText) {
        var badgeEl = doc.createElement("span");
        badgeEl.className = "simoder-badge";
        badgeEl.textContent = badgeText;
        if (badgeEl.style) {
            badgeEl.style.position = "absolute";
            badgeEl.style.top = "2px";
            badgeEl.style.right = "12px";
            badgeEl.style.zIndex = "5";
        }
        clone.appendChild(badgeEl);
    }
}
function clampNum(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
}
function extractGrowFromAnimations(anims, templateCtrl) {
    if (!Array.isArray(anims)) {
        return null;
    }
    for (var i = 0; i < anims.length; i += 1) {
        var anim = anims[i];
        if (!anim || !Array.isArray(anim.mControlTimelines)) {
            continue;
        }
        var tt = anim.mTriggerType;
        if (tt !== 3 && tt !== 16 && !(typeof tt === "number" && tt >= 1024)) {
            continue;
        }
        for (var ti = 0; ti < anim.mControlTimelines.length; ti += 1) {
            var tl = anim.mControlTimelines[ti];
            if (!tl || !Array.isArray(tl.mPropertyTimelines)) {
                continue;
            }
            for (var pi = 0; pi < tl.mPropertyTimelines.length; pi += 1) {
                var pt = tl.mPropertyTimelines[pi];
                if (!pt || !Array.isArray(pt.mKeyFrames) || pt.mKeyFrames.length < 2) {
                    continue;
                }
                var targetCtrl = tl.mAnimatedControl;
                if (typeof pt.IsExposedProperty === "function" && pt.IsExposedProperty() && typeof pt.GetExposedProperty === "function") {
                    try {
                        var exp = pt.GetExposedProperty();
                        if (exp && exp.mControl) {
                            targetCtrl = exp.mControl;
                        }
                    }
                    catch (_e) { }
                }
                if (templateCtrl && targetCtrl && targetCtrl !== templateCtrl) {
                    continue;
                }
                var propId = String(pt.mPropertyID || "");
                var propName = pt.mPropertyData && pt.mPropertyData.mName ? String(pt.mPropertyData.mName) : "";
                var firstVal = Number(pt.mKeyFrames[0].mValue);
                var lastVal = Number(pt.mKeyFrames[pt.mKeyFrames.length - 1].mValue);
                var rawDur = typeof anim.GetDurationMS === "function" ? Number(anim.GetDurationMS() || 110) : 110;
                var durationMs = clampNum(isNaN(rawDur) ? 110 : rawDur, 60, 260);
                if ((propId === "controlScale" || propName === "Scale") && lastVal > 1.005 && lastVal <= 1.2) {
                    return { hoverScale: lastVal, downScale: 0.99, durationMs: durationMs };
                }
                if ((propId === "controlWidth" || propName === "Width") && firstVal > 0 && lastVal > firstVal) {
                    var ratio = clampNum(lastVal / firstVal, 1.01, 1.15);
                    return { hoverScale: ratio, downScale: 0.99, durationMs: durationMs };
                }
            }
        }
    }
    return null;
}
function resolveHoverGrowSpec(templateCtrl) {
    var fallback = { hoverScale: 1.04, downScale: 0.99, durationMs: 110 };
    if (!templateCtrl) {
        return fallback;
    }
    var direct = extractGrowFromAnimations(templateCtrl.mTriggeredAnimations, templateCtrl);
    if (direct) {
        return direct;
    }
    if (typeof templateCtrl.GetParentLayout === "function") {
        try {
            var layout = templateCtrl.GetParentLayout();
            if (layout) {
                var fromLayout = extractGrowFromAnimations(layout.mTriggeredAnimations, templateCtrl) ||
                    extractGrowFromAnimations(layout.mAnimations, templateCtrl);
                if (fromLayout) {
                    return fromLayout;
                }
            }
        }
        catch (_e) { }
    }
    return fallback;
}
function applyCloneScale(el, s) {
    if (!el || !el.style) {
        return;
    }
    var tf = Math.abs(s - 1) < 0.002 ? "" : "scale(" + s.toFixed(3) + ")";
    el.style.webkitTransform = tf;
    el.style.WebkitTransform = tf;
    el.style.transform = tf;
    el.style.zIndex = s > 1.002 ? "5" : (el.__simoderBaseZIndex || "auto");
    el.__simoderCurScale = s;
}
function animateCloneScale(clone, targetScale, durationMs) {
    if (!clone) {
        return;
    }
    if (clone.__simoderScaleTimer && typeof clearInterval === "function") {
        clearInterval(clone.__simoderScaleTimer);
        clone.__simoderScaleTimer = null;
    }
    var startScale = typeof clone.__simoderCurScale === "number" ? clone.__simoderCurScale : 1;
    if (Math.abs(targetScale - startScale) < 0.001 || typeof setInterval !== "function" || durationMs <= 16) {
        applyCloneScale(clone, targetScale);
        return;
    }
    var startTime = Date.now();
    clone.__simoderScaleTimer = setInterval(function () {
        if (!clone.parentNode) {
            if (clone.__simoderScaleTimer && typeof clearInterval === "function") {
                clearInterval(clone.__simoderScaleTimer);
                clone.__simoderScaleTimer = null;
            }
            return;
        }
        var elapsed = Date.now() - startTime;
        var t = Math.min(1, Math.max(0, elapsed / durationMs));
        var eased = 1 - (1 - t) * (1 - t);
        var cur = startScale + (targetScale - startScale) * eased;
        applyCloneScale(clone, cur);
        if (t >= 1 && clone.__simoderScaleTimer && typeof clearInterval === "function") {
            clearInterval(clone.__simoderScaleTimer);
            clone.__simoderScaleTimer = null;
        }
    }, 16);
}
function bindVanillaButtonClone(clone, templateCtrl, triggerBtn, enableHoverGrow) {
    var dType = templateCtrl.mDrawableType;
    var styles = templateCtrl.mStyleList;
    var stateClasses = ["cButtonNormal", "cButtonRollover", "cButtonDown", "cButtonDisabled"];
    var grow = enableHoverGrow === true ? resolveHoverGrowSpec(templateCtrl) : null;
    if (clone && clone.style) {
        clone.style.outline = "none";
    }
    var applyState = function (stateIndex) {
        var stCls = stateClasses[stateIndex] || "cButtonNormal";
        if (dType !== 1 && clone.className) {
            var clsStr = String(clone.className).replace(/\bcButton(Normal|Rollover|Down|Disabled)\b/g, stCls);
            if (clsStr.indexOf(stCls) === -1) {
                clsStr += " " + stCls;
            }
            clone.className = clsStr;
        }
        if (!styles || styles.length <= stateIndex || !styles[stateIndex]) {
            return;
        }
        var st = String(styles[stateIndex]);
        if (dType === 1) {
            clone.className = st;
            return;
        }
        var updatedImg = false;
        for (var k = 0; k < clone.childNodes.length; k += 1) {
            var chNode = clone.childNodes[k];
            if (!chNode || chNode.nodeType !== 1) {
                continue;
            }
            if (chNode.tagName === "IMG") {
                chNode.src = st;
                updatedImg = true;
            }
            else if (dType === 2 && chNode.className) {
                var cls = String(chNode.className);
                if (cls.indexOf("pin") === 0) {
                    var spaceIdx = cls.indexOf(" ");
                    chNode.className = (spaceIdx !== -1 ? cls.slice(0, spaceIdx) : cls) + " " + st;
                }
            }
        }
        if (!updatedImg && clone.getElementsByTagName && /\.(png|jpg|jpeg|dds)$/i.test(st)) {
            var imgs = clone.getElementsByTagName("img");
            if (imgs && imgs.length > 0) {
                imgs[0].src = st;
            }
        }
    };
    applyState(clone.__simoderDown ? 2 : (clone.__simoderHover ? 1 : 0));
    clone.onmouseover = function () {
        if (!clone.__simoderHover) {
            clone.__simoderHover = true;
            (0, scrui_adapter_1.playSoundById)(templateCtrl.mAudioMouseOnID);
        }
        applyState(clone.__simoderDown ? 2 : 1);
        if (grow) {
            animateCloneScale(clone, clone.__simoderDown ? grow.downScale : grow.hoverScale, grow.durationMs);
        }
    };
    clone.onmouseout = function (e) {
        var rel = e ? (e.relatedTarget || e.toElement) : null;
        if (rel && clone.contains && (rel === clone || clone.contains(rel))) {
            return;
        }
        clone.__simoderHover = false;
        clone.__simoderDown = false;
        applyState(0);
        if (grow) {
            animateCloneScale(clone, 1, grow.durationMs);
        }
    };
    clone.onmousedown = function () {
        clone.__simoderDown = true;
        (0, scrui_adapter_1.playSoundById)(templateCtrl.mAudioMouseDownID);
        applyState(2);
        if (grow) {
            animateCloneScale(clone, grow.downScale, 60);
        }
    };
    clone.onmouseup = function () {
        clone.__simoderDown = false;
        applyState(clone.__simoderHover ? 1 : 0);
        if (grow) {
            animateCloneScale(clone, clone.__simoderHover ? grow.hoverScale : 1, 80);
        }
    };
    clone.onclick = function () {
        if (triggerBtn && typeof triggerBtn.__simoderActivate === "function") {
            triggerBtn.__simoderActivate();
        }
        else if (triggerBtn && typeof triggerBtn.onclick === "function") {
            triggerBtn.onclick();
        }
        if (clone && typeof clone.blur === "function") {
            try {
                clone.blur();
            }
            catch (_e) { }
        }
    };
}
  },
  "./bridge-telemetry": function(exports, module, require) {
"use strict";
/**
 * Captures EAWebKit console logs, window errors, and late-bound `window.Client`,
 * `window.scrui`, and `window.simcity` telemetry/bridge calls.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.pushConsoleLog = pushConsoleLog;
exports.installTelemetryHooks = installTelemetryHooks;
function formatArgs(args) {
    var out = [];
    for (var i = 0; i < args.length; i += 1) {
        var v = args[i];
        if (typeof v === "string") {
            out.push(v);
        }
        else {
            try {
                out.push(JSON.stringify(v));
            }
            catch (_e) {
                out.push(String(v));
            }
        }
    }
    return out.join(" ");
}
function tryWrap(obj, name, makeFn) {
    if (!obj || typeof obj[name] !== "function") {
        return false;
    }
    if (obj[name].__simoderWrapped === true) {
        return true;
    }
    var orig = obj[name];
    var wrapped = makeFn(orig);
    wrapped.__simoderWrapped = true;
    try {
        obj[name] = wrapped;
    }
    catch (_e) { }
    return !!(obj[name] && obj[name].__simoderWrapped === true);
}
function pushConsoleLog(host, level, source, message) {
    host.consoleLogs = host.consoleLogs || [];
    if (host.consoleLogs.length >= 64) {
        return;
    }
    var text = String(message === undefined || message === null ? "" : message);
    if (text.length > 512) {
        text = text.substring(0, 512) + "...";
    }
    host.consoleLogs.push({ level: String(level || "info"), source: String(source), message: text });
}
function installTelemetryHooks(host) {
    var w = window;
    if (w.console) {
        var levels = ["log", "info", "warn", "error", "debug"];
        var _loop_1 = function (i) {
            var method = levels[i];
            var mapped = method === "log" ? "info" : method;
            tryWrap(w.console, method, function (orig) { return function () {
                try {
                    pushConsoleLog(host, mapped, "EAWebKit::Console", formatArgs(arguments));
                }
                catch (_e) { }
                return orig.apply(this, arguments);
            }; });
        };
        for (var i = 0; i < levels.length; i += 1) {
            _loop_1(i);
        }
    }
    if (!host.errorLogHooked) {
        host.errorLogHooked = true;
        var prev_1 = w.onerror;
        w.onerror = function (msg, url, line) {
            try {
                pushConsoleLog(host, "error", "EAWebKit::Console", String(msg || "Script error") + (url ? " (" + url + ":" + (line || 0) + ")" : ""));
            }
            catch (_e) { }
            if (typeof prev_1 === "function") {
                return prev_1.apply(this, arguments);
            }
            return false;
        };
    }
    if (w.Client) {
        tryWrap(w.Client, "PostGameCommand", function (orig) { return function () {
            if (!host.simoderProbing) {
                try {
                    pushConsoleLog(host, "debug", "EAWebKit::ClientBridge", "PostGameCommand(" + formatArgs(arguments) + ")");
                }
                catch (_e) { }
            }
            return orig.apply(this, arguments);
        }; });
        tryWrap(w.Client, "SendGameAction", function (orig) { return function () {
            try {
                pushConsoleLog(host, "debug", "EAWebKit::ClientBridge", "SendGameAction(" + formatArgs(arguments) + ")");
            }
            catch (_e) { }
            return orig.apply(this, arguments);
        }; });
        tryWrap(w.Client, "RequestGameData", function (orig) { return function (q) {
            if (!host.simoderProbing && typeof q === "string" && q !== "periodTimes/0" && q !== "gamespeed") {
                try {
                    pushConsoleLog(host, "trace", "EAWebKit::ClientBridge", "RequestGameData(" + formatArgs(arguments) + ")");
                }
                catch (_e) { }
            }
            return orig.apply(this, arguments);
        }; });
    }
    if (w.scrui) {
        tryWrap(w.scrui, "gClient_PostGameCommand", function (orig) { return function () {
            if (!host.simoderProbing) {
                try {
                    pushConsoleLog(host, "debug", "EAWebKit::ClientBridge", "PostGameCommand(" + formatArgs(arguments) + ")");
                }
                catch (_e) { }
            }
            return orig.apply(this, arguments);
        }; });
        if (w.scrui.cUIManager) {
            tryWrap(w.scrui.cUIManager, "ReceiveGameEventFromClient", function (orig) { return function () {
                try {
                    pushConsoleLog(host, "debug", "EAWebKit::GameEvent", "ReceiveGameEventFromClient(" + formatArgs(arguments) + ")");
                }
                catch (_e) { }
                return orig.apply(this, arguments);
            }; });
        }
    }
    if (w.simcity) {
        tryWrap(w.simcity, "AddTelemetry", function (orig) { return function () {
            try {
                pushConsoleLog(host, "debug", "EAWebKit::Telemetry", "AddTelemetry(" + formatArgs(arguments) + ")");
            }
            catch (_e) { }
            return orig.apply(this, arguments);
        }; });
    }
}
  },
  "./custom/accordion": function(exports, module, require) {
"use strict";
/**
 * Game-styled `Custom.Accordion` & `Custom.AccordionItem` (`kind: "accordion"` / `"custom_accordion"`)
 * backed by SimCity `FE_Accordion_*` CSS states, rotating chevrons, single/multiple modes,
 * nesting, and `play_entry_open` / `play_entry_close` audio.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCustomAccordionNode = renderCustomAccordionNode;
var cva_1 = require("../utils/cva");
var drawable_1 = require("../reconciler/drawable");
var buttons_1 = require("./buttons");
var ACCORDION_STATES = [
    "FE_Accordion_Off_Normal",
    "FE_Accordion_Off_Over",
    "FE_Accordion_Off_Normal",
    "FE_Accordion_Off_Normal",
    "FE_Accordion_On_Normal",
    "FE_Accordion_On_Over",
    "FE_Accordion_On_Normal",
    "FE_Accordion_On_Normal",
];
function getAccordionMemory(host, key) {
    if (!host) {
        return {};
    }
    if (!host.__simoderAccordionState) {
        host.__simoderAccordionState = {};
    }
    if (!host.__simoderAccordionState[key]) {
        host.__simoderAccordionState[key] = {};
    }
    return host.__simoderAccordionState[key];
}
function arrayContains(arr, val) {
    for (var i = 0; i < arr.length; i += 1) {
        if (String(arr[i]) === val) {
            return true;
        }
    }
    return false;
}
/**
 * Render `Custom.Accordion` (`kind: "accordion"` / `"custom_accordion"`).
 */
function renderCustomAccordionNode(host, doc, patchId, node, renderChild, pushEvent) {
    var multiple = node.multiple === true;
    var items = Array.isArray(node.items) ? node.items : (Array.isArray(node.children) ? node.children : []);
    var accKey = patchId + ":" + String(node.id || "accordion");
    var mem = getAccordionMemory(host, accKey);
    var hasExpandedList = Array.isArray(node.expandedIds);
    var singleControlledId = node.value !== undefined && node.value !== null ? String(node.value) : null;
    var root = doc.createElement("div");
    root.className = "simoder-accordion";
    if (root.style && typeof node.width === "number" && node.width > 0) {
        root.style.width = Math.round(node.width) + "px";
    }
    var itemRefs = [];
    var applyVisualState = function (entry) {
        if (entry.header.setAttribute) {
            entry.header.setAttribute("aria-expanded", entry.expanded ? "true" : "false");
        }
        entry.body.style.display = entry.expanded ? "block" : "none";
        if (entry.chevronEl && entry.chevronEl.style) {
            entry.chevronEl.style.webkitTransform = entry.expanded ? "rotate(180deg)" : "rotate(0deg)";
            entry.chevronEl.style.transform = entry.expanded ? "rotate(180deg)" : "rotate(0deg)";
        }
    };
    var _loop_1 = function (i) {
        var item = items[i];
        if (!item || typeof item !== "object") {
            return "continue";
        }
        var itemId = String(item.id || ("item_" + i));
        var isExpanded = false;
        if (item.expanded !== undefined) {
            isExpanded = item.expanded === true;
        }
        else if (item.checked !== undefined) {
            isExpanded = item.checked === true;
        }
        else if (hasExpandedList) {
            isExpanded = arrayContains(node.expandedIds, itemId);
        }
        else if (singleControlledId !== null) {
            isExpanded = singleControlledId === itemId;
        }
        else if (mem[itemId] !== undefined) {
            isExpanded = mem[itemId] === true;
        }
        else if (item.defaultExpanded === true) {
            isExpanded = true;
            mem[itemId] = true;
        }
        var itemWrap = doc.createElement("div");
        itemWrap.className = "simoder-accordion-item";
        var header = doc.createElement("div");
        header.className = (0, cva_1.cx)("simoder-accordion-header", item.disabled === true ? "simoder-accordion-header-disabled" : undefined);
        if (header.setAttribute) {
            header.setAttribute("role", "button");
            header.setAttribute("tabindex", item.disabled === true ? "-1" : "0");
            header.setAttribute("data-simoder-accordion-id", itemId);
        }
        if (item.icon) {
            var ic = (0, buttons_1.renderCustomGlyph)(doc, String(item.icon), 14);
            if (ic) {
                if (ic.el.style) {
                    ic.el.style.position = "relative";
                    ic.el.style.display = "inline-block";
                    ic.el.style.verticalAlign = "middle";
                    ic.el.style.marginRight = "6px";
                }
                header.appendChild(ic.el);
            }
        }
        var titleSpan = doc.createElement("span");
        titleSpan.className = "simoder-accordion-title Header_12_Center_Lower";
        titleSpan.textContent = String(item.label || item.title || itemId);
        header.appendChild(titleSpan);
        if (item.badge !== undefined && item.badge !== null && String(item.badge) !== "") {
            var badge = doc.createElement("span");
            badge.className = "simoder-badge simoder-badge-muted";
            badge.textContent = String(item.badge);
            header.appendChild(badge);
        }
        var chevron = (0, buttons_1.renderCustomGlyph)(doc, "chevron-down", 14);
        if (chevron) {
            if (chevron.el.style) {
                chevron.el.style.left = "auto";
                chevron.el.style.right = "8px";
                chevron.el.style.top = "6px";
            }
            header.appendChild(chevron.el);
        }
        var body = doc.createElement("div");
        body.className = "simoder-accordion-body BuildingRollover_Background_White simoder-sharp-surface";
        var bodyKids = Array.isArray(item.children) ? item.children : [];
        for (var ci = 0; ci < bodyKids.length; ci += 1) {
            body.appendChild(renderChild(bodyKids[ci]));
        }
        var entry = {
            id: itemId,
            header: header,
            body: body,
            chevronEl: chevron ? chevron.el : null,
            expanded: isExpanded,
        };
        itemRefs.push(entry);
        applyVisualState(entry);
        var toggleItem = function () {
            if (item.disabled === true) {
                return;
            }
            var nextExpanded = !entry.expanded;
            if (!multiple && nextExpanded) {
                for (var j = 0; j < itemRefs.length; j += 1) {
                    if (itemRefs[j] !== entry) {
                        itemRefs[j].expanded = false;
                        mem[itemRefs[j].id] = false;
                        applyVisualState(itemRefs[j]);
                    }
                }
            }
            entry.expanded = nextExpanded;
            mem[itemId] = nextExpanded;
            applyVisualState(entry);
            pushEvent(host, patchId, item.action || node.action || "accordion_toggle", itemId, String(nextExpanded));
        };
        (0, drawable_1.attachGameDrawable)(doc, header, {
            kind: "css",
            states: ACCORDION_STATES,
            selected: isExpanded,
            disabled: item.disabled === true,
            host: host,
            audio: {
                on: "play_entry_rollover",
                down: isExpanded ? "play_entry_close" : "play_entry_open",
            },
            onActivate: toggleItem,
        });
        header.onkeydown = function (e) {
            var code = e ? (e.keyCode || e.which) : 0;
            if (code === 13 || code === 32) {
                if (e && e.preventDefault) {
                    e.preventDefault();
                }
                toggleItem();
            }
        };
        itemWrap.appendChild(header);
        itemWrap.appendChild(body);
        root.appendChild(itemWrap);
    };
    for (var i = 0; i < items.length; i += 1) {
        _loop_1(i);
    }
    return root;
}
  },
  "./custom/buttons": function(exports, module, require) {
"use strict";
/**
 * Scalable `Custom` buttons (`RoundButton`, `Button`, `WindowControls`, `AppBar`)
 * with 1:1 Vanilla fidelity at baseline dimensions and crisp 9-slice/vector scaling.
 * Strict ES5 runtime compatibility.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getButtonPreset = getButtonPreset;
exports.renderCustomGlyph = renderCustomGlyph;
exports.renderCustomRoundButtonNode = renderCustomRoundButtonNode;
exports.renderCustomButtonNode = renderCustomButtonNode;
var cva_1 = require("../utils/cva");
var drawable_1 = require("./drawable");
var STATE_GLYPH_COLORS = [
    "rgb(94, 94, 102)",
    "#ffffff",
    "#ffffff",
    "rgb(195, 195, 195)",
];
var ICON_GLYPH_MAP = {
    close: { glyph: "\u00D7", label: "Close" },
    minimize: { glyph: "\u2212", label: "Minimize" },
    maximize: { glyph: "\u25A1", label: "Maximize" },
    restore: { glyph: "\u29C9", label: "Restore" },
    "chevron-up": { glyph: "\u25B4", label: "Collapse" },
    "chevron-down": { glyph: "\u25BE", label: "Expand" },
    "chevron-left": { glyph: "\u2039", label: "Previous" },
    "chevron-right": { glyph: "\u203A", label: "Next" },
    play: { glyph: "\u25B6", label: "Play" },
    settings: { glyph: "\u2699", label: "Settings" },
    refresh: { glyph: "\u21BB", label: "Refresh" },
    check: { glyph: "\u2713", label: "Confirm" },
    plus: { glyph: "+", label: "Add" },
    warning: { glyph: "\u26A0", label: "Warning" },
};
var STANDARD_BUTTON_IMAGES = [
    "Graphics/Common/Buttons/Button_Standard_Medium_Normal.png",
    "Graphics/Common/Buttons/Button_Standard_Medium_Highlighted.png",
    "Graphics/Common/Buttons/Button_Standard_Medium_Selected.png",
    "Graphics/Common/Buttons/Button_Standard_Medium_Disabled.png",
];
var PLAY_BUTTON_IMAGES = [
    "Graphics/Common/Buttons/Button_HUB_Main_Normal.png",
    "Graphics/Common/Buttons/Button_HUB_Main_Highlighted.png",
    "Graphics/Common/Buttons/Button_HUB_Main_Highlighted.png",
    "Graphics/Common/Buttons/Button_HUB_Main_Normal.png",
];
function getButtonPreset(variant) {
    if (variant === "confirm" || variant === "primary") {
        return {
            images: STANDARD_BUTTON_IMAGES,
            baseW: 110,
            baseH: 25,
            insets: { top: 11, right: 18, bottom: 11, left: 18 },
            textClass: "LeaderboardButton_UC",
            normalColor: "rgb(0, 128, 0)",
            downColor: "#ffffff",
            disabledColor: "rgba(120, 130, 140, 0.75)",
            audioOn: "play_rollover",
            audioDown: "play_clickb",
        };
    }
    if (variant === "danger") {
        return {
            images: STANDARD_BUTTON_IMAGES,
            baseW: 110,
            baseH: 25,
            insets: { top: 11, right: 18, bottom: 11, left: 18 },
            textClass: "LeaderboardButton_UC",
            normalColor: "rgb(206, 15, 15)",
            downColor: "#ffffff",
            disabledColor: "rgba(120, 130, 140, 0.75)",
            audioOn: "play_rollover",
            audioDown: "play_clickb",
        };
    }
    if (variant === "play") {
        return {
            images: PLAY_BUTTON_IMAGES,
            baseW: 300,
            baseH: 74,
            insets: { top: 24, right: 38, bottom: 24, left: 38 },
            textClass: "Header_20_Center_Upper",
            normalColor: "rgb(38, 94, 148)",
            downColor: "rgb(25, 68, 112)",
            disabledColor: "rgba(120, 130, 140, 0.75)",
            audioOn: "play_rollover",
            audioDown: "play_click",
        };
    }
    return {
        images: STANDARD_BUTTON_IMAGES,
        baseW: 130,
        baseH: 28,
        insets: { top: 12, right: 20, bottom: 12, left: 20 },
        textClass: "Head_12_Cr_Vmid_UC",
        normalColor: "rgb(38, 94, 148)",
        downColor: "#ffffff",
        disabledColor: "rgba(120, 130, 140, 0.75)",
        audioOn: "play_rolloverd",
        audioDown: "play_clickd",
    };
}
function measureTextPx(doc, text, font) {
    if (!text) {
        return 0;
    }
    try {
        var canvas = doc.createElement("canvas");
        var ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
        if (ctx) {
            ctx.font = font;
            return Math.ceil(ctx.measureText(text).width);
        }
    }
    catch (_e) { }
    return Math.ceil(text.length * 7.5);
}
function drawVectorGlyph(ctx, icon, size, color) {
    var s = size;
    var mid = s / 2;
    var stroke = Math.max(1.4, s * 0.085);
    ctx.clearRect(0, 0, s, s);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = stroke;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (icon === "close") {
        var r = s * 0.22;
        ctx.beginPath();
        ctx.moveTo(mid - r, mid - r);
        ctx.lineTo(mid + r, mid + r);
        ctx.moveTo(mid + r, mid - r);
        ctx.lineTo(mid - r, mid + r);
        ctx.stroke();
        return true;
    }
    if (icon === "minimize") {
        var r = s * 0.24;
        var y = Math.round(mid + s * 0.08) + 0.5;
        ctx.beginPath();
        ctx.moveTo(mid - r, y);
        ctx.lineTo(mid + r, y);
        ctx.stroke();
        return true;
    }
    if (icon === "maximize") {
        var pad = Math.round(s * 0.28) + 0.5;
        var box = Math.max(4, s - pad * 2);
        ctx.strokeRect(pad, pad, box, box);
        ctx.fillRect(pad, pad, box, Math.max(1.5, Math.round(s * 0.1)));
        return true;
    }
    if (icon === "restore") {
        var p = Math.round(s * 0.25) + 0.5;
        var box = Math.max(4, Math.round(s * 0.38));
        var shift = Math.max(2, Math.round(s * 0.12));
        ctx.strokeRect(p + shift, p, box, box);
        ctx.strokeRect(p, p + shift, box, box);
        ctx.fillRect(p, p + shift, box, Math.max(1.5, Math.round(s * 0.08)));
        return true;
    }
    if (icon === "chevron-up" || icon === "chevron-down" || icon === "chevron-left" || icon === "chevron-right") {
        var dx = s * 0.2;
        var dy = s * 0.14;
        ctx.beginPath();
        if (icon === "chevron-down") {
            ctx.moveTo(mid - dx, mid - dy * 0.6);
            ctx.lineTo(mid, mid + dy);
            ctx.lineTo(mid + dx, mid - dy * 0.6);
        }
        else if (icon === "chevron-up") {
            ctx.moveTo(mid - dx, mid + dy * 0.6);
            ctx.lineTo(mid, mid - dy);
            ctx.lineTo(mid + dx, mid + dy * 0.6);
        }
        else if (icon === "chevron-left") {
            ctx.moveTo(mid + dy * 0.6, mid - dx);
            ctx.lineTo(mid - dy, mid);
            ctx.lineTo(mid + dy * 0.6, mid + dx);
        }
        else {
            ctx.moveTo(mid - dy * 0.6, mid - dx);
            ctx.lineTo(mid + dy, mid);
            ctx.lineTo(mid - dy * 0.6, mid + dx);
        }
        ctx.stroke();
        return true;
    }
    if (icon === "plus") {
        var r = s * 0.23;
        ctx.beginPath();
        ctx.moveTo(mid - r, mid);
        ctx.lineTo(mid + r, mid);
        ctx.moveTo(mid, mid - r);
        ctx.lineTo(mid, mid + r);
        ctx.stroke();
        return true;
    }
    if (icon === "check") {
        ctx.beginPath();
        ctx.moveTo(s * 0.27, s * 0.53);
        ctx.lineTo(s * 0.44, s * 0.7);
        ctx.lineTo(s * 0.74, s * 0.33);
        ctx.stroke();
        return true;
    }
    if (icon === "play") {
        ctx.beginPath();
        ctx.moveTo(s * 0.36, s * 0.28);
        ctx.lineTo(s * 0.72, mid);
        ctx.lineTo(s * 0.36, s * 0.72);
        ctx.closePath();
        ctx.fill();
        return true;
    }
    return false;
}
function renderCustomGlyph(doc, icon, sizePx) {
    if (!icon) {
        return null;
    }
    var key = String(icon);
    if (key.indexOf("/") !== -1 || key.indexOf("data:") === 0) {
        var img_1 = doc.createElement("img");
        img_1.className = "simoder-custom-glyph-img";
        img_1.src = (0, drawable_1.resolveGameAssetUrl)(key);
        if (img_1.setAttribute) {
            img_1.setAttribute("alt", "");
            img_1.setAttribute("draggable", "false");
            img_1.setAttribute("data-simoder-icon", key);
        }
        if (img_1.style) {
            var dim = Math.max(10, Math.round(sizePx * 0.58));
            img_1.style.width = dim + "px";
            img_1.style.height = dim + "px";
            img_1.style.position = "absolute";
            img_1.style.left = Math.round((sizePx - dim) / 2) + "px";
            img_1.style.top = Math.round((sizePx - dim) / 2) + "px";
            img_1.style.pointerEvents = "none";
        }
        return {
            el: img_1,
            updateState: function (idx) {
                if (img_1.style) {
                    img_1.style.opacity = idx === 3 ? "0.45" : "1";
                }
            },
        };
    }
    var canvas = doc.createElement("canvas");
    var ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
    if (ctx && drawVectorGlyph(ctx, key, sizePx, STATE_GLYPH_COLORS[0])) {
        canvas.width = sizePx;
        canvas.height = sizePx;
        canvas.className = "simoder-custom-glyph-canvas";
        if (canvas.setAttribute) {
            canvas.setAttribute("data-simoder-icon", key);
        }
        if (canvas.style) {
            canvas.style.position = "absolute";
            canvas.style.left = "0px";
            canvas.style.top = "0px";
            canvas.style.width = sizePx + "px";
            canvas.style.height = sizePx + "px";
            canvas.style.pointerEvents = "none";
        }
        return {
            el: canvas,
            updateState: function (idx) {
                drawVectorGlyph(ctx, key, sizePx, STATE_GLYPH_COLORS[idx] || STATE_GLYPH_COLORS[0]);
            },
        };
    }
    var span = doc.createElement("span");
    span.className = "simoder-custom-glyph";
    if (span.setAttribute) {
        span.setAttribute("data-simoder-icon", key);
    }
    var entry = ICON_GLYPH_MAP[key];
    span.textContent = entry ? entry.glyph : key;
    if (span.style) {
        span.style.display = "block";
        span.style.width = sizePx + "px";
        span.style.height = sizePx + "px";
        span.style.lineHeight = sizePx + "px";
        span.style.textAlign = "center";
        span.style.fontSize = Math.max(10, Math.round(sizePx * 0.58)) + "px";
        span.style.color = STATE_GLYPH_COLORS[0];
        span.style.pointerEvents = "none";
    }
    return {
        el: span,
        updateState: function (idx) {
            if (span.style) {
                span.style.color = STATE_GLYPH_COLORS[idx] || STATE_GLYPH_COLORS[0];
            }
        },
    };
}
/**
 * Render `Custom.RoundButton` (`kind: "custom_round_button"` / `"custom_icon_button"`).
 * Without `icon`, renders a clean 4-state sphere identical to Vanilla `Close` without `'×'`.
 */
function renderCustomRoundButtonNode(host, doc, patchId, node, renderChild, pushEvent) {
    var size = String(node.size || "md");
    var defaultSize = size === "sm" ? 18 : (size === "lg" ? 28 : 22);
    var sizePx = typeof node.width === "number" && node.width > 0
        ? Math.round(node.width)
        : (typeof node.height === "number" && node.height > 0 ? Math.round(node.height) : defaultSize);
    var shape = node.shape === "square" ? "square" : "round";
    var placement = node.placement === "top-right" ? "top-right" : "inline";
    var isDisabled = node.disabled === true;
    var iconKey = node.icon !== undefined && node.icon !== null && String(node.icon).length > 0
        ? String(node.icon)
        : null;
    var root = doc.createElement("div");
    root.className = (0, cva_1.cx)("simoder-custom-round-btn", shape === "round" ? "simoder-icon-btn-round" : "simoder-icon-btn-square", placement === "top-right" ? "simoder-close-btn" : "simoder-close-btn simoder-close-btn-inline", isDisabled ? "simoder-close-btn-disabled" : undefined);
    if (root.setAttribute) {
        root.setAttribute("role", "button");
        root.setAttribute("tabindex", isDisabled ? "-1" : "0");
        var reg = iconKey ? ICON_GLYPH_MAP[iconKey] : null;
        root.setAttribute("aria-label", String(node.tooltip || (reg ? reg.label : "Button")));
        if (node.action && !isDisabled) {
            root.setAttribute("data-simoder-native-action", String(node.action));
        }
        if (node.tooltip) {
            root.setAttribute("title", String(node.tooltip));
        }
        if (iconKey) {
            root.setAttribute("data-simoder-icon", iconKey);
        }
    }
    if (root.style) {
        root.style.position = placement === "top-right" ? "absolute" : "relative";
        root.style.width = sizePx + "px";
        root.style.height = sizePx + "px";
        root.style.borderRadius = shape === "round" ? "9999px" : "4px";
        root.style.cursor = isDisabled ? "default" : "pointer";
    }
    var glyph = renderCustomGlyph(doc, iconKey, sizePx);
    if (glyph) {
        root.appendChild(glyph.el);
    }
    var children = Array.isArray(node.children) ? node.children : [];
    for (var i = 0; i < children.length; i += 1) {
        root.appendChild(renderChild(children[i]));
    }
    var onActivate = function () {
        if (isDisabled) {
            return;
        }
        if (node.nativeMaximize === true && typeof window !== "undefined") {
            var wh = window.__simoderWindowHost;
            if (wh && typeof wh.toggleMaximize === "function") {
                wh.toggleMaximize();
            }
        }
        pushEvent(host, patchId, node.action || "click", node.id || "round_btn", null);
    };
    return (0, drawable_1.attachCleanRoundButtonDrawable)(doc, root, {
        sizePx: sizePx,
        disabled: isDisabled,
        selected: node.selected === true || node.checked === true,
        host: host,
        audio: {
            on: "play_rolloverb",
            down: iconKey === "close" ? "play_close" : "play_clickb",
        },
        onActivate: onActivate,
        onStateChange: function (idx) {
            if (glyph) {
                glyph.updateState(idx);
            }
        },
    });
}
/**
 * Render `Custom.Button` (`kind: "custom_button"`) with 1:1 Vanilla parity at baseline
 * dimensions and 9-slice scaling without image stretching when resized.
 */
function renderCustomButtonNode(host, doc, patchId, node, renderChild, pushEvent) {
    var variant = String(node.variant || node.tone || "standard");
    var preset = getButtonPreset(variant);
    var isDisabled = node.disabled === true;
    var labelText = String(node.label || "") + (node.badge ? " (" + String(node.badge) + ")" : "");
    var targetH = typeof node.height === "number" && node.height > 0
        ? Math.round(node.height)
        : (node.appearance && typeof node.appearance.height === "number" && node.appearance.height > 0
            ? Math.round(node.appearance.height)
            : preset.baseH);
    var targetW = typeof node.width === "number" && node.width > 0 ? Math.round(node.width) : preset.baseW;
    if (node.width === undefined && labelText) {
        var measured = measureTextPx(doc, labelText.toUpperCase(), "bold 12px EAAGSimCityStdBk, Arial, sans-serif");
        var iconPad = node.icon ? 20 : 0;
        if (measured + 28 + iconPad > targetW) {
            targetW = measured + 28 + iconPad;
        }
    }
    var root = doc.createElement("div");
    root.className = (0, cva_1.cx)("simoder-btn simoder-custom-btn", isDisabled ? "simoder-custom-btn-disabled" : undefined);
    if (root.setAttribute) {
        root.setAttribute("role", "button");
        root.setAttribute("tabindex", isDisabled ? "-1" : "0");
        root.setAttribute("aria-disabled", isDisabled ? "true" : "false");
        if (node.action && !isDisabled) {
            root.setAttribute("data-simoder-native-action", String(node.action));
        }
        if (node.tooltip) {
            root.setAttribute("title", String(node.tooltip));
        }
    }
    if (root.style) {
        root.style.position = "relative";
        root.style.display = "inline-block";
        root.style.verticalAlign = "middle";
        root.style.width = targetW + "px";
        root.style.height = targetH + "px";
        root.style.lineHeight = targetH + "px";
        root.style.boxSizing = "border-box";
        root.style.textAlign = "center";
        root.style.cursor = isDisabled ? "default" : "pointer";
        root.style.overflow = "hidden";
    }
    var glyph = null;
    if (node.icon) {
        var gSize = Math.max(12, Math.min(20, targetH - 6));
        glyph = renderCustomGlyph(doc, String(node.icon), gSize);
        if (glyph) {
            if (glyph.el.style) {
                glyph.el.style.left = "10px";
                glyph.el.style.top = Math.round((targetH - gSize) / 2) + "px";
            }
            root.appendChild(glyph.el);
        }
    }
    var lbl = doc.createElement("span");
    lbl.className = (0, cva_1.cx)("simoder-custom-btn-label", preset.textClass);
    lbl.textContent = labelText;
    if (lbl.style) {
        lbl.style.position = "relative";
        lbl.style.zIndex = "2";
        lbl.style.display = "block";
        lbl.style.width = "100%";
        lbl.style.height = targetH + "px";
        lbl.style.lineHeight = targetH + "px";
        lbl.style.padding = node.icon ? "0 12px 0 28px" : "0 12px";
        lbl.style.boxSizing = "border-box";
        lbl.style.whiteSpace = "nowrap";
        lbl.style.overflow = "hidden";
        lbl.style.textOverflow = "ellipsis";
        lbl.style.pointerEvents = "none";
        lbl.style.color = isDisabled ? preset.disabledColor : preset.normalColor;
    }
    root.appendChild(lbl);
    var children = Array.isArray(node.children) ? node.children : [];
    for (var i = 0; i < children.length; i += 1) {
        root.appendChild(renderChild(children[i]));
    }
    var activate = function () {
        if (isDisabled) {
            return;
        }
        if (node.text && typeof window.__simoderCopyText === "function") {
            window.__simoderCopyText(String(node.text));
        }
        pushEvent(host, patchId, node.action || "click", node.id || "custom_btn", null);
    };
    root.__simoderTriggerLabel = String(node.label || "");
    root.__simoderTriggerBadge = String(node.badge || "");
    root.__simoderActivate = activate;
    return (0, drawable_1.attachScalableImageStates)(doc, root, {
        states: preset.images,
        baselineWidth: preset.baseW,
        baselineHeight: preset.baseH,
        targetWidth: targetW,
        targetHeight: targetH,
        insets: preset.insets,
        selected: node.checked === true || node.selected === true,
        disabled: isDisabled,
        host: host,
        audio: { on: preset.audioOn, down: preset.audioDown },
        onActivate: activate,
        onStateChange: function (idx) {
            if (lbl.style) {
                lbl.style.color = idx === 3
                    ? preset.disabledColor
                    : (idx === 2 ? preset.downColor : preset.normalColor);
            }
            if (glyph) {
                glyph.updateState(idx);
            }
        },
    });
}
/**
 * Render the Launcher `Close-Button_Tab.png` window controls tray (`kind: "custom_window_controls"`).
 * At `N = 2` (`Minimize` + `Close`) with `22px` buttons, width is `106×33` (1:1 Vanilla).
 * With `Maximize/Restore` (`N = 3`), width scales cleanly via 9-slice to `133×33`.
 */
  },
  "./custom/chrome": function(exports, module, require) {
"use strict";
/**
 * Launcher-style window chrome (`WindowControls` `Close-Button_Tab.png` tray and pinned `AppBar`)
 * for `Simoder-Base` `Custom.*` suite (strict ES5 compatible).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCustomWindowControlsNode = renderCustomWindowControlsNode;
exports.renderCustomAppBarNode = renderCustomAppBarNode;
var buttons_1 = require("./buttons");
var drawable_1 = require("./drawable");
var WINDOW_TAB_IMAGES = [
    "Graphics/Launcher/Close-Button_Tab.png",
];
/**
 * Render the Launcher `Close-Button_Tab.png` window controls tray (`kind: "custom_window_controls"`).
 * At `N = 2` (`Minimize` + `Close`) with `22px` buttons, width is `106×33` (1:1 Vanilla).
 * With `Maximize/Restore` (`N = 3`), width scales cleanly via 9-slice to `133×33`.
 */
function renderCustomWindowControlsNode(host, doc, patchId, node, renderChild, pushEvent) {
    var btnSize = typeof node.buttonSize === "number" && node.buttonSize > 0 ? Math.round(node.buttonSize) : 22;
    var gap = Math.max(3, Math.round(btnSize * 0.22));
    var leftPad = Math.round(btnSize * 1.82);
    var rightPad = Math.round(btnSize * 0.77);
    var trayH = typeof node.height === "number" && node.height > 0 ? Math.round(node.height) : Math.round(btnSize * 1.5);
    var winHost = typeof window !== "undefined" ? window.__simoderWindowHost : null;
    var isMaximized = node.maximized === true || (winHost && typeof winHost.isMaximized === "function" && winHost.isMaximized() === true);
    var buttonEls = [];
    var explicitChildren = Array.isArray(node.children) ? node.children : [];
    if (explicitChildren.length > 0) {
        for (var i = 0; i < explicitChildren.length; i += 1) {
            buttonEls.push(renderChild(explicitChildren[i]));
        }
    }
    else {
        if (node.minimizable !== false) {
            buttonEls.push((0, buttons_1.renderCustomRoundButtonNode)(host, doc, patchId, {
                id: node.minimizeId || "window_minimize",
                action: node.minimizeAction || "minimize",
                icon: "minimize",
                width: btnSize,
                height: btnSize,
                tooltip: node.minimizeTooltip || "Minimize",
            }, renderChild, pushEvent));
        }
        if (node.maximizable === true) {
            buttonEls.push((0, buttons_1.renderCustomRoundButtonNode)(host, doc, patchId, {
                id: node.maximizeId || "window_maximize",
                action: node.maximizeAction || "maximize",
                icon: isMaximized ? "restore" : "maximize",
                width: btnSize,
                height: btnSize,
                nativeMaximize: node.nativeMaximize !== false,
                tooltip: isMaximized ? (node.restoreTooltip || "Restore") : (node.maximizeTooltip || "Maximize"),
            }, renderChild, pushEvent));
        }
        if (node.closable !== false) {
            buttonEls.push((0, buttons_1.renderCustomRoundButtonNode)(host, doc, patchId, {
                id: node.closeId || "window_close",
                action: node.closeAction || "close",
                icon: "close",
                width: btnSize,
                height: btnSize,
                tooltip: node.closeTooltip || "Close",
            }, renderChild, pushEvent));
        }
    }
    var count = Math.max(1, buttonEls.length);
    var autoW = leftPad + count * btnSize + (count - 1) * gap + rightPad;
    var trayW = typeof node.width === "number" && node.width > 0 ? Math.round(node.width) : autoW;
    var tray = doc.createElement("div");
    tray.className = "simoder-window-controls-tray";
    if (tray.style) {
        tray.style.position = node.inline === true ? "relative" : "absolute";
        if (node.inline !== true) {
            tray.style.top = "0px";
            tray.style.right = "0px";
        }
        tray.style.display = node.inline === true ? "inline-block" : "block";
        tray.style.width = trayW + "px";
        tray.style.height = trayH + "px";
        tray.style.boxSizing = "border-box";
    }
    (0, drawable_1.attachScalableImageStates)(doc, tray, {
        states: WINDOW_TAB_IMAGES,
        baselineWidth: 106,
        baselineHeight: 33,
        targetWidth: trayW,
        targetHeight: trayH,
        insets: { top: 6, right: 12, bottom: 8, left: 34 },
        interactive: false,
        host: host,
    });
    var btnTop = Math.max(2, Math.round((trayH - btnSize) / 2));
    for (var i = 0; i < buttonEls.length; i += 1) {
        var btn = buttonEls[i];
        if (btn && btn.style) {
            btn.style.position = "absolute";
            btn.style.top = btnTop + "px";
            btn.style.left = (leftPad + i * (btnSize + gap)) + "px";
            btn.style.right = "auto";
            btn.style.zIndex = "3";
        }
        tray.appendChild(btn);
    }
    return tray;
}
/**
 * Render a pinned full-width Launcher-style `AppBar` (`kind: "custom_app_bar"` / `"app_bar"`).
 * Supports native window dragging, `dblclick` maximize/restore, integrated toolbar, and
 * top-right `Close-Button_Tab.png` window controls.
 */
function renderCustomAppBarNode(host, doc, patchId, node, renderChild, pushEvent) {
    var bar = doc.createElement("div");
    bar.className = "simoder-custom-appbar Panel_Header simoder-sharp-header";
    var dragTargetId = String(node.dragTarget || node.titleId || (node.id ? node.id + "_drag" : "appbar_drag_target"));
    var topStrip = doc.createElement("div");
    topStrip.className = "simoder-custom-appbar-top";
    topStrip.id = dragTargetId;
    if (topStrip.setAttribute) {
        topStrip.setAttribute("data-simoder-target", dragTargetId);
    }
    var titleSpan = doc.createElement("span");
    titleSpan.className = "simoder-custom-appbar-title textRegionHeader";
    titleSpan.textContent = String(node.title || node.label || "");
    topStrip.appendChild(titleSpan);
    topStrip.onmousedown = function (e) {
        if (e && e.defaultPrevented) {
            return;
        }
        var tgt = e ? (e.target || e.srcElement) : null;
        if (tgt && tgt.closest && tgt.closest("button,input,select,textarea,[role='button'],.simoder-window-controls-tray")) {
            return;
        }
        var wh = typeof window !== "undefined" ? window.__simoderWindowHost : null;
        if (wh && typeof wh.drag === "function") {
            wh.drag();
        }
        else if (wh && typeof wh.dragWindow === "function") {
            wh.dragWindow();
        }
    };
    topStrip.ondblclick = function (e) {
        if (e && e.defaultPrevented) {
            return;
        }
        var tgt = e ? (e.target || e.srcElement) : null;
        if (tgt && tgt.closest && tgt.closest("button,input,select,textarea,[role='button'],.simoder-window-controls-tray")) {
            return;
        }
        var wh = typeof window !== "undefined" ? window.__simoderWindowHost : null;
        if (wh && typeof wh.toggleMaximize === "function") {
            wh.toggleMaximize();
        }
        if (node.maximizeAction) {
            pushEvent(host, patchId, node.maximizeAction, dragTargetId, null);
        }
    };
    bar.appendChild(topStrip);
    var wcSpec = node.windowControls && typeof node.windowControls === "object"
        ? node.windowControls
        : (node.closable !== false || node.minimizable || node.maximizable
            ? {
                minimizable: node.minimizable !== false,
                maximizable: node.maximizable === true,
                maximized: node.maximized === true,
                closable: node.closable !== false,
                minimizeId: node.minimizeId,
                minimizeAction: node.minimizeAction,
                maximizeId: node.maximizeId,
                maximizeAction: node.maximizeAction,
                closeId: node.closeId,
                closeAction: node.closeAction,
            }
            : null);
    if (wcSpec) {
        var controls = renderCustomWindowControlsNode(host, doc, patchId, wcSpec, renderChild, pushEvent);
        bar.appendChild(controls);
    }
    var toolbarNodes = Array.isArray(node.toolbar) ? node.toolbar : (Array.isArray(node.children) ? node.children : []);
    if (toolbarNodes.length > 0) {
        var tb = doc.createElement("div");
        tb.className = "simoder-custom-appbar-toolbar";
        for (var i = 0; i < toolbarNodes.length; i += 1) {
            tb.appendChild(renderChild(toolbarNodes[i]));
        }
        bar.appendChild(tb);
    }
    return bar;
}
  },
  "./custom/drawable": function(exports, module, require) {
"use strict";
/**
 * Scalable 4/8-state image, 9-slice, and clean round-button drawable engine
 * for `Simoder-Base` custom UI primitives (strict ES5 compatible).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveGameAssetUrl = resolveGameAssetUrl;
exports.attachScalableImageStates = attachScalableImageStates;
exports.attachCleanRoundButtonDrawable = attachCleanRoundButtonDrawable;
var scrui_adapter_1 = require("../scrui-adapter");
var CLOSE_STATE_IMAGES = [
    "Graphics/Common/Buttons/Button_Close_Window_Normal.png",
    "Graphics/Common/Buttons/Button_Close_Window_Highlight.png",
    "Graphics/Common/Buttons/Button_Close_Window_Selected.png",
    "Graphics/Common/Buttons/Button_Close_Window_Disabled.png",
];
var MINIMIZE_STATE_IMAGES = [
    "Graphics/Common/Buttons/Button_Minimize_Window_Normal.png",
    "Graphics/Common/Buttons/Button_Minimize_Window_Highlight.png",
    "Graphics/Common/Buttons/Button_Minimize_Window_Selected.png",
    "Graphics/Common/Buttons/Button_Minimize_Window_Disabled.png",
];
var MAX_CACHE_ENTRIES = 256;
function resolveGameAssetUrl(raw) {
    if (!raw || String(raw).toLowerCase() === "none") {
        return "";
    }
    var str = String(raw);
    if (str.indexOf("data:") === 0 || str.indexOf("/game/asset/") === 0) {
        return str;
    }
    var clean = str.replace(/^(\.\.\/)+/, "").replace(/^\/+/, "");
    if (typeof window !== "undefined" && window.__simoderMockPhase === "app.window") {
        return "/game/asset/" + clean;
    }
    return clean;
}
function getCache(host, prop) {
    if (!host) {
        return { keys: [], map: {} };
    }
    if (!host[prop]) {
        host[prop] = { keys: [], map: {} };
    }
    return host[prop];
}
function cacheSet(cache, key, val) {
    if (cache.map[key] === undefined) {
        if (cache.keys.length >= MAX_CACHE_ENTRIES) {
            var oldest = cache.keys.shift();
            if (oldest !== undefined) {
                delete cache.map[oldest];
            }
        }
        cache.keys.push(key);
    }
    cache.map[key] = val;
}
function loadCachedImage(host, url, onLoad) {
    if (!url || typeof Image === "undefined") {
        return null;
    }
    var cache = getCache(host, "__simoderCustomImageCache");
    var existing = cache.map[url];
    if (existing) {
        if (existing.complete && existing.naturalWidth > 0) {
            return existing;
        }
        if (existing.__waiters) {
            existing.__waiters.push(onLoad);
        }
        return null;
    }
    var img = new Image();
    img.__waiters = [onLoad];
    img.onload = function () {
        var waiters = img.__waiters || [];
        img.__waiters = null;
        for (var i = 0; i < waiters.length; i += 1) {
            try {
                waiters[i](img);
            }
            catch (_e) { }
        }
    };
    img.onerror = function () {
        img.__waiters = null;
    };
    cacheSet(cache, url, img);
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
        img.__waiters = null;
        return img;
    }
    return null;
}
function clampStateIndex(stateIdx, len, selected) {
    if (len <= 0) {
        return 0;
    }
    var target = stateIdx;
    if (selected) {
        if (stateIdx === 1) {
            target = 5;
        }
        else if (stateIdx === 2) {
            target = 6;
        }
        else if (stateIdx === 3) {
            target = 7;
        }
        else {
            target = 4;
        }
    }
    if (target >= len) {
        target = selected && len > 4 ? 4 : Math.min(stateIdx, len - 1);
    }
    return Math.max(0, Math.min(target, len - 1));
}
function clearSlicePieces(el) {
    if (!el || !el.childNodes) {
        return;
    }
    for (var i = el.childNodes.length - 1; i >= 0; i -= 1) {
        var ch = el.childNodes[i];
        if (ch && ch.getAttribute && ch.getAttribute("data-simoder-slice-piece") !== null) {
            el.removeChild(ch);
        }
    }
}
function clampInsets(insets, w, h) {
    var left = Math.max(0, Math.round(insets.left));
    var right = Math.max(0, Math.round(insets.right));
    var top = Math.max(0, Math.round(insets.top));
    var bottom = Math.max(0, Math.round(insets.bottom));
    if (left + right > w) {
        var halfW = Math.floor(w / 2);
        left = Math.min(left, halfW);
        right = Math.min(right, w - left);
    }
    if (top + bottom > h) {
        var halfH = Math.floor(h / 2);
        top = Math.min(top, halfH);
        bottom = Math.min(bottom, h - top);
    }
    return { top: top, right: right, bottom: bottom, left: left };
}
function renderNineSliceCanvasDataUrl(doc, host, img, url, baseW, baseH, targetW, targetH, insets) {
    var cache = getCache(host, "__simoderNineSliceUrlCache");
    var key = [url, targetW, targetH, insets.top, insets.right, insets.bottom, insets.left].join("|");
    if (cache.map[key]) {
        return cache.map[key];
    }
    try {
        var canvas = doc.createElement("canvas");
        if (!canvas || typeof canvas.getContext !== "function") {
            return null;
        }
        canvas.width = targetW;
        canvas.height = targetH;
        var ctx = canvas.getContext("2d");
        if (!ctx || typeof ctx.drawImage !== "function") {
            return null;
        }
        var natW = img.naturalWidth || baseW;
        var natH = img.naturalHeight || baseH;
        var sxScale = baseW > 0 ? natW / baseW : 1;
        var syScale = baseH > 0 ? natH / baseH : 1;
        var srcL = Math.max(0, Math.min(Math.floor(natW / 2), Math.round(insets.left * sxScale)));
        var srcR = Math.max(0, Math.min(Math.floor(natW / 2), Math.round(insets.right * sxScale)));
        var srcT = Math.max(0, Math.min(Math.floor(natH / 2), Math.round(insets.top * syScale)));
        var srcB = Math.max(0, Math.min(Math.floor(natH / 2), Math.round(insets.bottom * syScale)));
        var srcMidW = Math.max(1, natW - srcL - srcR);
        var srcMidH = Math.max(1, natH - srcT - srcB);
        var dst = clampInsets(insets, targetW, targetH);
        var dstMidW = Math.max(0, targetW - dst.left - dst.right);
        var dstMidH = Math.max(0, targetH - dst.top - dst.bottom);
        var sx = [0, srcL, natW - srcR];
        var sw = [srcL, srcMidW, srcR];
        var sy = [0, srcT, natH - srcB];
        var sh = [srcT, srcMidH, srcB];
        var dx = [0, dst.left, targetW - dst.right];
        var dw = [dst.left, dstMidW, dst.right];
        var dy = [0, dst.top, targetH - dst.bottom];
        var dh = [dst.top, dstMidH, dst.bottom];
        for (var r = 0; r < 3; r += 1) {
            if (sh[r] <= 0 || dh[r] <= 0) {
                continue;
            }
            for (var c = 0; c < 3; c += 1) {
                if (sw[c] <= 0 || dw[c] <= 0) {
                    continue;
                }
                ctx.drawImage(img, sx[c], sy[r], sw[c], sh[r], dx[c], dy[r], dw[c], dh[r]);
            }
        }
        var dataUrl = canvas.toDataURL("image/png");
        cacheSet(cache, key, dataUrl);
        return dataUrl;
    }
    catch (_e) {
        return null;
    }
}
function renderNineSliceDomFallback(doc, el, url, baseW, baseH, targetW, targetH, insets) {
    clearSlicePieces(el);
    if (!url) {
        return;
    }
    var dst = clampInsets(insets, targetW, targetH);
    var dstMidW = Math.max(0, targetW - dst.left - dst.right);
    var dstMidH = Math.max(0, targetH - dst.top - dst.bottom);
    var srcMidW = Math.max(1, baseW - insets.left - insets.right);
    var srcMidH = Math.max(1, baseH - insets.top - insets.bottom);
    var scaleX = dstMidW > 0 ? dstMidW / srcMidW : 1;
    var scaleY = dstMidH > 0 ? dstMidH / srcMidH : 1;
    var dx = [0, dst.left, targetW - dst.right];
    var dw = [dst.left, dstMidW, dst.right];
    var dy = [0, dst.top, targetH - dst.bottom];
    var dh = [dst.top, dstMidH, dst.bottom];
    var firstNonSlice = el.firstChild || null;
    var idx = 0;
    for (var r = 0; r < 3; r += 1) {
        for (var c = 0; c < 3; c += 1) {
            if (dw[c] <= 0 || dh[r] <= 0) {
                idx += 1;
                continue;
            }
            var piece = doc.createElement("div");
            if (piece.setAttribute) {
                piece.setAttribute("data-simoder-slice-piece", String(idx));
            }
            if (piece.style) {
                piece.style.position = "absolute";
                piece.style.left = dx[c] + "px";
                piece.style.top = dy[r] + "px";
                piece.style.width = dw[c] + "px";
                piece.style.height = dh[r] + "px";
                piece.style.pointerEvents = "none";
                piece.style.backgroundImage = "url('" + url + "')";
                piece.style.backgroundRepeat = "no-repeat";
                var bgW = c === 1 ? Math.round(baseW * scaleX) : baseW;
                var bgH = r === 1 ? Math.round(baseH * scaleY) : baseH;
                var bgX = c === 0 ? 0 : (c === 1 ? -Math.round(insets.left * scaleX) : -(baseW - dst.right));
                var bgY = r === 0 ? 0 : (r === 1 ? -Math.round(insets.top * scaleY) : -(baseH - dst.bottom));
                piece.style.backgroundSize = bgW + "px " + bgH + "px";
                piece.style.backgroundPosition = bgX + "px " + bgY + "px";
            }
            if (firstNonSlice) {
                el.insertBefore(piece, firstNonSlice);
            }
            else {
                el.appendChild(piece);
            }
            idx += 1;
        }
    }
}
function playDrawableAudio(host, audio, kind) {
    if (audio) {
        var direct = kind === "on"
            ? audio.on
            : (kind === "off" ? audio.off : (kind === "down" ? audio.down : audio.up));
        if ((0, scrui_adapter_1.playSoundById)(direct || null)) {
            return;
        }
    }
    if (host) {
        if (kind === "on") {
            (0, scrui_adapter_1.playNativeSound)(host, "hover");
        }
        else if (kind === "down") {
            (0, scrui_adapter_1.playNativeSound)(host, "down");
        }
    }
}
function attachButtonInputHandlers(el, disabled, host, audio, paint, onActivate) {
    if (disabled) {
        paint(3);
        return;
    }
    paint(0);
    el.onmouseover = function () {
        if (el.__simoderHover) {
            return;
        }
        el.__simoderHover = true;
        playDrawableAudio(host, audio, "on");
        paint(el.__simoderDown ? 2 : 1);
    };
    el.onmouseout = function (e) {
        var rel = e ? (e.relatedTarget || e.toElement) : null;
        if (rel && el.contains && (rel === el || el.contains(rel))) {
            return;
        }
        if (el.__simoderHover) {
            el.__simoderHover = false;
            el.__simoderDown = false;
            playDrawableAudio(host, audio, "off");
            paint(0);
        }
    };
    el.onmousedown = function (e) {
        if (e && typeof e.button === "number" && e.button !== 0) {
            return;
        }
        el.__simoderDown = true;
        el.__simoderPlayedDown = true;
        playDrawableAudio(host, audio, "down");
        paint(2);
    };
    el.onmouseup = function () {
        if (el.__simoderDown) {
            el.__simoderDown = false;
            playDrawableAudio(host, audio, "up");
            paint(el.__simoderHover ? 1 : 0);
        }
    };
    if (typeof onActivate === "function") {
        el.onclick = function () {
            if (!el.__simoderPlayedDown) {
                playDrawableAudio(host, audio, "down");
            }
            el.__simoderPlayedDown = false;
            onActivate();
            if (typeof el.blur === "function") {
                try {
                    el.blur();
                }
                catch (_e) { }
            }
        };
        el.onkeydown = function (e) {
            var code = e ? (e.keyCode || e.which) : 0;
            if (code === 13 || code === 32) {
                if (e && e.preventDefault) {
                    e.preventDefault();
                }
                playDrawableAudio(host, audio, "down");
                onActivate();
            }
        };
    }
}
/**
 * Attach a 4/8-state game image onto `el` using strict 1:1 rendering at Vanilla dimensions
 * and automatic 9-slice scaling when `targetWidth` or `targetHeight` differs.
 */
function attachScalableImageStates(doc, el, spec) {
    var states = spec.states || [];
    var baseW = Math.max(1, Math.round(spec.baselineWidth));
    var baseH = Math.max(1, Math.round(spec.baselineHeight));
    var targetW = Math.max(1, Math.round(spec.targetWidth || baseW));
    var targetH = Math.max(1, Math.round(spec.targetHeight || baseH));
    var isOneToOne = targetW === baseW && targetH === baseH;
    var defaultCap = Math.max(4, Math.floor(Math.min(baseW, baseH) * 0.42));
    var insets = spec.insets || {
        top: defaultCap,
        right: defaultCap,
        bottom: defaultCap,
        left: defaultCap,
    };
    if (el.setAttribute) {
        el.setAttribute("data-simoder-slice-mode", isOneToOne ? "1to1" : "9slice");
    }
    if (el.style) {
        el.style.outline = "none";
        if (!el.style.position || el.style.position === "static") {
            el.style.position = "relative";
        }
    }
    var currentEffective = spec.disabled ? 3 : 0;
    var paint = function (rawIdx) {
        var effective = spec.disabled ? 3 : rawIdx;
        currentEffective = effective;
        var idx = clampStateIndex(effective, states.length, spec.selected === true);
        var url = resolveGameAssetUrl(states[idx] || states[0] || "");
        if (typeof spec.onStateChange === "function") {
            spec.onStateChange(effective);
        }
        if (isOneToOne || !url) {
            clearSlicePieces(el);
            if (el.style) {
                el.style.backgroundImage = url ? "url('" + url + "')" : "none";
                el.style.backgroundSize = "100% 100%";
                el.style.backgroundRepeat = "no-repeat";
                el.style.backgroundPosition = "0 0";
            }
            return;
        }
        var loaded = loadCachedImage(spec.host, url, function () {
            if (currentEffective === effective) {
                paint(effective);
            }
        });
        if (loaded) {
            var slicedUrl = renderNineSliceCanvasDataUrl(doc, spec.host, loaded, url, baseW, baseH, targetW, targetH, insets);
            if (slicedUrl && el.style) {
                clearSlicePieces(el);
                el.style.backgroundImage = "url('" + slicedUrl + "')";
                el.style.backgroundSize = "100% 100%";
                el.style.backgroundRepeat = "no-repeat";
                el.style.backgroundPosition = "0 0";
                return;
            }
        }
        if (el.style) {
            el.style.backgroundImage = "none";
        }
        renderNineSliceDomFallback(doc, el, url, baseW, baseH, targetW, targetH, insets);
    };
    var interactive = spec.interactive !== undefined
        ? spec.interactive
        : (typeof spec.onActivate === "function" || states.length > 1);
    if (!interactive) {
        paint(spec.disabled ? 3 : 0);
        return el;
    }
    attachButtonInputHandlers(el, spec.disabled === true, spec.host, spec.audio, paint, spec.onActivate);
    return el;
}
function buildCleanRoundDataUrl(doc, host, closeImg, minImg, stateIdx, targetSize) {
    var cache = getCache(host, "__simoderCleanRoundCache");
    var key = String(stateIdx) + ":" + String(targetSize);
    if (cache.map[key]) {
        return cache.map[key];
    }
    try {
        var w = 55;
        var h = 55;
        var tmpC = doc.createElement("canvas");
        var tmpM = doc.createElement("canvas");
        var out = doc.createElement("canvas");
        if (!tmpC || !tmpM || !out || typeof tmpC.getContext !== "function") {
            return null;
        }
        tmpC.width = w;
        tmpC.height = h;
        tmpM.width = w;
        tmpM.height = h;
        var ctxC = tmpC.getContext("2d");
        var ctxM = tmpM.getContext("2d");
        var ctxOut = out.getContext("2d");
        if (!ctxC || !ctxM || !ctxOut || typeof ctxC.getImageData !== "function") {
            return null;
        }
        ctxC.drawImage(closeImg, 0, 0, w, h);
        ctxM.drawImage(minImg, 0, 0, w, h);
        var pxC = ctxC.getImageData(0, 0, w, h).data;
        var pxM = ctxM.getImageData(0, 0, w, h).data;
        var cleanImg = ctxC.createImageData(w, h);
        var dst = cleanImg.data;
        for (var y = 0; y < h; y += 1) {
            for (var x = 0; x < w; x += 1) {
                var off = (y * w + x) * 4;
                if (y < 29 || y > 34) {
                    dst[off] = pxM[off];
                    dst[off + 1] = pxM[off + 1];
                    dst[off + 2] = pxM[off + 2];
                    dst[off + 3] = pxM[off + 3];
                }
                else if (x < 12 || x > 42 || Math.abs(Math.abs(x - 27) - (y - 27)) > 4) {
                    dst[off] = pxC[off];
                    dst[off + 1] = pxC[off + 1];
                    dst[off + 2] = pxC[off + 2];
                    dst[off + 3] = pxC[off + 3];
                }
                else {
                    var t = (y - 28) / 7;
                    var topOff = (28 * w + x) * 4;
                    var botOff = (35 * w + x) * 4;
                    dst[off] = Math.round(pxM[topOff] + (pxM[botOff] - pxM[topOff]) * t);
                    dst[off + 1] = Math.round(pxM[topOff + 1] + (pxM[botOff + 1] - pxM[topOff + 1]) * t);
                    dst[off + 2] = Math.round(pxM[topOff + 2] + (pxM[botOff + 2] - pxM[topOff + 2]) * t);
                    dst[off + 3] = Math.round(pxM[topOff + 3] + (pxM[botOff + 3] - pxM[topOff + 3]) * t);
                }
            }
        }
        ctxC.putImageData(cleanImg, 0, 0);
        out.width = targetSize;
        out.height = targetSize;
        ctxOut.drawImage(tmpC, 0, 0, targetSize, targetSize);
        var url = out.toDataURL("image/png");
        cacheSet(cache, key, url);
        return url;
    }
    catch (_e) {
        return null;
    }
}
/**
 * Attach a 4-state generic round button sphere reconstructed cleanly without `'×'` or `'−'`.
 * At `22px` it matches Vanilla `Close` 1:1; at any other size it scales crisply in canvas.
 */
function attachCleanRoundButtonDrawable(doc, el, spec) {
    var sizePx = Math.max(12, Math.round(spec.sizePx || 22));
    var isOneToOne = sizePx === 22;
    if (el.setAttribute) {
        el.setAttribute("data-simoder-slice-mode", isOneToOne ? "1to1" : "scaled");
    }
    if (el.style) {
        el.style.outline = "none";
        el.style.width = sizePx + "px";
        el.style.height = sizePx + "px";
    }
    var currentEffective = spec.disabled ? 3 : 0;
    var paint = function (rawIdx) {
        var effective = spec.disabled ? 3 : rawIdx;
        currentEffective = effective;
        if (typeof spec.onStateChange === "function") {
            spec.onStateChange(effective);
        }
        var closeUrl = resolveGameAssetUrl(CLOSE_STATE_IMAGES[effective]);
        var minUrl = resolveGameAssetUrl(MINIMIZE_STATE_IMAGES[effective]);
        var triggerRepaint = function () {
            if (currentEffective === effective) {
                paint(effective);
            }
        };
        var closeImg = loadCachedImage(spec.host, closeUrl, triggerRepaint);
        var minImg = loadCachedImage(spec.host, minUrl, triggerRepaint);
        if (closeImg && minImg) {
            var cleanUrl = buildCleanRoundDataUrl(doc, spec.host, closeImg, minImg, effective, sizePx);
            if (cleanUrl && el.style) {
                el.style.backgroundImage = "url('" + cleanUrl + "')";
                el.style.backgroundSize = "100% 100%";
                el.style.backgroundRepeat = "no-repeat";
                return;
            }
        }
        if (el.style) {
            el.style.backgroundImage = minUrl ? "url('" + minUrl + "')" : "none";
            el.style.backgroundSize = "100% 100%";
            el.style.backgroundRepeat = "no-repeat";
        }
    };
    attachButtonInputHandlers(el, spec.disabled === true, spec.host, spec.audio, paint, spec.onActivate);
    return el;
}
  },
  "./custom/forms": function(exports, module, require) {
"use strict";
/**
 * Scalable `Custom` form widgets (`ComboBox` with portal, standalone `Slider`,
 * and `Keybind` capture) for `Simoder-Base` (strict ES5 compatible).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeCustomComboPortal = closeCustomComboPortal;
exports.positionCustomComboPortal = positionCustomComboPortal;
exports.renderCustomComboBoxNode = renderCustomComboBoxNode;
exports.renderCustomSliderNode = renderCustomSliderNode;
exports.renderCustomKeybindNode = renderCustomKeybindNode;
var cva_1 = require("../utils/cva");
var slider_drag_1 = require("../utils/slider-drag");
var scrui_adapter_1 = require("../scrui-adapter");
var buttons_1 = require("./buttons");
var drawable_1 = require("./drawable");
function closeCustomComboPortal(host, doc) {
    if (host) {
        host.__simoderOpenComboId = null;
        host.__simoderOpenComboTrigger = null;
    }
    if (!doc) {
        return;
    }
    var portal = doc.getElementById("simoder-combobox-portal");
    if (portal && portal.parentNode) {
        portal.parentNode.removeChild(portal);
    }
    if (host && host.__simoderComboOutsideHandler && doc.removeEventListener) {
        doc.removeEventListener("mousedown", host.__simoderComboOutsideHandler, true);
        host.__simoderComboOutsideHandler = null;
    }
}
function positionCustomComboPortal(host, doc) {
    if (!host || !doc) {
        return;
    }
    var portal = doc.getElementById("simoder-combobox-portal");
    var trigger = host.__simoderOpenComboTrigger;
    if (!portal || !trigger || typeof trigger.getBoundingClientRect !== "function" || !portal.style) {
        return;
    }
    var rect = trigger.getBoundingClientRect();
    var vh = (typeof window !== "undefined" && window.innerHeight) || (doc.documentElement && doc.documentElement.clientHeight) || 720;
    var vw = (typeof window !== "undefined" && window.innerWidth) || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
    var width = Math.max(120, Math.round(rect.width || 195));
    var estH = Math.min(240, Math.max(32, portal.children ? portal.children.length * 26 + 4 : 120));
    var openAbove = rect.bottom + estH > vh - 8 && rect.top > estH + 8;
    portal.style.left = Math.max(4, Math.min(vw - width - 4, Math.round(rect.left))) + "px";
    portal.style.width = width + "px";
    if (openAbove) {
        portal.style.top = "auto";
        portal.style.bottom = Math.max(4, Math.round(vh - rect.top + 2)) + "px";
    }
    else {
        portal.style.bottom = "auto";
        portal.style.top = Math.round(rect.bottom + 2) + "px";
    }
}
/**
 * Render `Custom.ComboBox` (`kind: "custom_combo_box"` / `"combo_box"`) built on top of
 * `Custom.Button` (`130x28` standard preset) with 9-slice scaling, etched bevel divider,
 * rotating chevron, and a `document.body` floating portal.
 */
function renderCustomComboBoxNode(host, doc, patchId, node, pushEvent) {
    var isDisabled = node.disabled === true;
    var opts = Array.isArray(node.options) ? node.options : [];
    var curVal = node.value !== undefined && node.value !== null ? String(node.value) : "";
    var comboKey = patchId + ":" + String(node.id || "combobox");
    var boxW = typeof node.width === "number" && node.width > 60 ? Math.round(node.width) : 195;
    var boxH = typeof node.height === "number" && node.height > 18 ? Math.round(node.height) : 28;
    var btnPreset = (0, buttons_1.getButtonPreset)("standard");
    var selectedIdx = -1;
    var displayLabel = String(node.placeholder || "");
    for (var i = 0; i < opts.length; i += 1) {
        if (String(opts[i].value) === curVal) {
            selectedIdx = i;
            displayLabel = String(opts[i].label || opts[i].value || "");
            break;
        }
    }
    if (selectedIdx === -1 && opts.length > 0 && !node.placeholder) {
        selectedIdx = 0;
        displayLabel = String(opts[0].label || opts[0].value || "");
    }
    var outer = doc.createElement("div");
    outer.className = (0, cva_1.cx)("simoder-field simoder-custom-combobox", isDisabled ? "simoder-custom-combobox-disabled" : undefined);
    if (outer.style) {
        outer.style.display = node.label ? "block" : "inline-block";
        outer.style.verticalAlign = "middle";
        outer.style.width = boxW + "px";
    }
    if (node.label) {
        var lbl = doc.createElement("div");
        lbl.className = "simoder-field-label achievementModuleTitle";
        lbl.textContent = String(node.label);
        outer.appendChild(lbl);
    }
    var trigger = doc.createElement("div");
    trigger.className = "simoder-custom-combobox-trigger";
    if (trigger.setAttribute) {
        trigger.setAttribute("role", "combobox");
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");
        trigger.setAttribute("tabindex", isDisabled ? "-1" : "0");
        if (node.tooltip) {
            trigger.setAttribute("title", String(node.tooltip));
        }
    }
    if (trigger.style) {
        trigger.style.position = "relative";
        trigger.style.width = boxW + "px";
        trigger.style.height = boxH + "px";
        trigger.style.lineHeight = boxH + "px";
        trigger.style.boxSizing = "border-box";
        trigger.style.cursor = isDisabled ? "default" : "pointer";
        trigger.style.overflow = "hidden";
    }
    var textEl = doc.createElement("span");
    textEl.className = "simoder-custom-combobox-text Header_14_Left_Lower";
    textEl.textContent = displayLabel;
    if (textEl.style) {
        textEl.style.position = "relative";
        textEl.style.zIndex = "2";
        textEl.style.display = "block";
        textEl.style.padding = "0 34px 0 12px";
        textEl.style.height = boxH + "px";
        textEl.style.lineHeight = boxH + "px";
        textEl.style.textAlign = "left";
        textEl.style.whiteSpace = "nowrap";
        textEl.style.overflow = "hidden";
        textEl.style.textOverflow = "ellipsis";
        textEl.style.pointerEvents = "none";
        textEl.style.color = isDisabled ? btnPreset.disabledColor : btnPreset.normalColor;
    }
    trigger.appendChild(textEl);
    var divLine1 = doc.createElement("div");
    divLine1.className = "simoder-custom-combobox-sep-dark";
    if (divLine1.style) {
        divLine1.style.position = "absolute";
        divLine1.style.right = "29px";
        divLine1.style.top = "5px";
        divLine1.style.bottom = "5px";
        divLine1.style.width = "1px";
        divLine1.style.zIndex = "2";
        divLine1.style.pointerEvents = "none";
    }
    trigger.appendChild(divLine1);
    var divLine2 = doc.createElement("div");
    divLine2.className = "simoder-custom-combobox-sep-light";
    if (divLine2.style) {
        divLine2.style.position = "absolute";
        divLine2.style.right = "28px";
        divLine2.style.top = "5px";
        divLine2.style.bottom = "5px";
        divLine2.style.width = "1px";
        divLine2.style.zIndex = "2";
        divLine2.style.pointerEvents = "none";
    }
    trigger.appendChild(divLine2);
    var chevSize = Math.max(14, Math.min(22, boxH - 6));
    var chevron = (0, buttons_1.renderCustomGlyph)(doc, "chevron-down", chevSize);
    if (chevron) {
        if (chevron.el.style) {
            chevron.el.style.left = "auto";
            chevron.el.style.right = "4px";
            chevron.el.style.top = Math.round((boxH - chevSize) / 2) + "px";
            chevron.el.style.zIndex = "2";
        }
        trigger.appendChild(chevron.el);
    }
    var highlightIdx = selectedIdx >= 0 ? selectedIdx : 0;
    var setExpandedVisual = function (open) {
        if (trigger.setAttribute) {
            trigger.setAttribute("aria-expanded", open ? "true" : "false");
        }
        if (chevron && chevron.el && chevron.el.style) {
            chevron.el.style.webkitTransform = open ? "rotate(180deg)" : "rotate(0deg)";
            chevron.el.style.transform = open ? "rotate(180deg)" : "rotate(0deg)";
        }
    };
    var selectOption = function (idx) {
        var opt = opts[idx];
        if (!opt) {
            return;
        }
        (0, scrui_adapter_1.playSoundById)("play_clickb");
        textEl.textContent = String(opt.label || opt.value || "");
        setExpandedVisual(false);
        closeCustomComboPortal(host, doc);
        pushEvent(host, patchId, node.action || "change", node.id || "combobox", String(opt.value));
    };
    var openMenu = function () {
        if (isDisabled || opts.length === 0 || !doc.body) {
            return;
        }
        if (host && host.__simoderOpenComboId === comboKey) {
            setExpandedVisual(false);
            closeCustomComboPortal(host, doc);
            return;
        }
        closeCustomComboPortal(host, doc);
        if (host) {
            host.__simoderOpenComboId = comboKey;
            host.__simoderOpenComboTrigger = trigger;
        }
        setExpandedVisual(true);
        var portal = doc.createElement("div");
        portal.id = "simoder-combobox-portal";
        portal.className = "simoder-combobox-portal Panel_Background_AllSharp";
        if (portal.setAttribute) {
            portal.setAttribute("role", "listbox");
            portal.setAttribute("data-simoder-combo-owner", comboKey);
        }
        if (portal.style) {
            portal.style.position = "fixed";
            portal.style.zIndex = "100020";
            portal.style.maxHeight = "240px";
            portal.style.overflowY = "auto";
            portal.style.boxSizing = "border-box";
        }
        var rowEls = [];
        var refreshHighlight = function () {
            for (var ri = 0; ri < rowEls.length; ri += 1) {
                var isSel = ri === selectedIdx;
                var isHi = ri === highlightIdx;
                rowEls[ri].className = (0, cva_1.cx)("simoder-combobox-option", isSel ? "simoder-combobox-option-selected" : undefined, isHi ? "simoder-combobox-option-active" : undefined);
            }
        };
        var _loop_1 = function (i) {
            var item = doc.createElement("div");
            item.className = "simoder-combobox-option";
            item.textContent = String(opts[i].label || opts[i].value || "");
            if (item.setAttribute) {
                item.setAttribute("role", "option");
                item.setAttribute("data-simoder-option-value", String(opts[i].value));
                item.setAttribute("aria-selected", i === selectedIdx ? "true" : "false");
            }
            (function (idx) {
                item.onmouseover = function () {
                    highlightIdx = idx;
                    (0, scrui_adapter_1.playSoundById)("play_rolloverb");
                    refreshHighlight();
                };
                item.onmousedown = function (e) {
                    if (e && e.stopPropagation) {
                        e.stopPropagation();
                    }
                    selectOption(idx);
                };
            })(i);
            rowEls.push(item);
            portal.appendChild(item);
        };
        for (var i = 0; i < opts.length; i += 1) {
            _loop_1(i);
        }
        refreshHighlight();
        doc.body.appendChild(portal);
        positionCustomComboPortal(host, doc);
        if (doc.addEventListener && host) {
            var onOutside = function (e) {
                var tgt = e ? (e.target || e.srcElement) : null;
                if (tgt && ((portal.contains && portal.contains(tgt)) || tgt === trigger || (trigger.contains && trigger.contains(tgt)))) {
                    return;
                }
                setExpandedVisual(false);
                closeCustomComboPortal(host, doc);
            };
            host.__simoderComboOutsideHandler = onOutside;
            doc.addEventListener("mousedown", onOutside, true);
        }
    };
    (0, drawable_1.attachScalableImageStates)(doc, trigger, {
        states: btnPreset.images,
        baselineWidth: btnPreset.baseW,
        baselineHeight: btnPreset.baseH,
        targetWidth: boxW,
        targetHeight: boxH,
        insets: btnPreset.insets,
        disabled: isDisabled,
        host: host,
        audio: { on: "play_rolloverb", down: "play_clickb" },
        onActivate: openMenu,
        onStateChange: function (idx) {
            if (textEl.style) {
                textEl.style.color = idx === 3
                    ? btnPreset.disabledColor
                    : (idx === 2 ? btnPreset.downColor : btnPreset.normalColor);
            }
            if (chevron) {
                chevron.updateState(idx);
            }
        },
    });
    trigger.onkeydown = function (e) {
        if (isDisabled) {
            return;
        }
        var code = e ? (e.keyCode || e.which) : 0;
        var isOpen = host && host.__simoderOpenComboId === comboKey;
        if (code === 40) {
            if (e && e.preventDefault) {
                e.preventDefault();
            }
            if (!isOpen) {
                openMenu();
            }
            else if (opts.length > 0) {
                highlightIdx = Math.min(opts.length - 1, highlightIdx + 1);
                var portal = doc.getElementById("simoder-combobox-portal");
                if (portal && portal.children) {
                    for (var i = 0; i < portal.children.length; i += 1) {
                        portal.children[i].className = (0, cva_1.cx)("simoder-combobox-option", i === selectedIdx ? "simoder-combobox-option-selected" : undefined, i === highlightIdx ? "simoder-combobox-option-active" : undefined);
                    }
                }
            }
        }
        else if (code === 38) {
            if (e && e.preventDefault) {
                e.preventDefault();
            }
            if (isOpen && opts.length > 0) {
                highlightIdx = Math.max(0, highlightIdx - 1);
                var portal = doc.getElementById("simoder-combobox-portal");
                if (portal && portal.children) {
                    for (var i = 0; i < portal.children.length; i += 1) {
                        portal.children[i].className = (0, cva_1.cx)("simoder-combobox-option", i === selectedIdx ? "simoder-combobox-option-selected" : undefined, i === highlightIdx ? "simoder-combobox-option-active" : undefined);
                    }
                }
            }
        }
        else if (code === 13 || code === 32) {
            if (e && e.preventDefault) {
                e.preventDefault();
            }
            if (isOpen && opts[highlightIdx]) {
                selectOption(highlightIdx);
            }
            else {
                openMenu();
            }
        }
        else if (code === 27 && isOpen) {
            if (e && e.preventDefault) {
                e.preventDefault();
            }
            setExpandedVisual(false);
            closeCustomComboPortal(host, doc);
        }
    };
    outer.appendChild(trigger);
    return outer;
}
/**
 * Render standalone interactive `Custom.Slider` (`kind: "custom_slider"`) matching
 * `Layouts/GlobalUI/SettingsSlider.js` (`195×11` track + `27×27` `Button_Slider.png` knob).
 * Captures `startRect` on `mousedown` so DOM detachment during live re-render cannot jump to `max`.
 */
function renderCustomSliderNode(host, doc, patchId, node, pushEvent) {
    var isDisabled = node.disabled === true;
    var min = typeof node.min === "number" ? node.min : 0;
    var max = typeof node.max === "number" && node.max > min ? node.max : min + 100;
    var step = typeof node.step === "number" && node.step > 0 ? node.step : 1;
    var currentVal = Number(node.value !== undefined && node.value !== null ? node.value : min);
    if (isNaN(currentVal)) {
        currentVal = min;
    }
    currentVal = Math.max(min, Math.min(max, currentVal));
    var trackW = typeof node.width === "number" && node.width > 40 ? Math.round(node.width) : 195;
    var trackH = typeof node.height === "number" && node.height >= 6 ? Math.round(node.height) : 11;
    var knobSize = Math.max(16, Math.round(trackH * (27 / 11)));
    var wrapH = Math.max(28, knobSize + 2);
    var outer = doc.createElement("div");
    outer.className = (0, cva_1.cx)("simoder-field simoder-custom-slider", isDisabled ? "simoder-custom-slider-disabled" : undefined);
    if (outer.style) {
        outer.style.width = trackW + "px";
        outer.style.textAlign = "left";
    }
    var labelEl = null;
    if (node.label) {
        labelEl = doc.createElement("div");
        labelEl.className = "simoder-field-label achievementModuleTitle";
        labelEl.textContent = String(node.label) + ": " + String(currentVal);
        outer.appendChild(labelEl);
    }
    var controlBox = doc.createElement("div");
    controlBox.className = "simoder-custom-slider-box";
    if (controlBox.setAttribute) {
        controlBox.setAttribute("role", "slider");
        controlBox.setAttribute("aria-valuemin", String(min));
        controlBox.setAttribute("aria-valuemax", String(max));
        controlBox.setAttribute("aria-valuenow", String(currentVal));
        controlBox.setAttribute("tabindex", isDisabled ? "-1" : "0");
    }
    if (controlBox.style) {
        controlBox.style.position = "relative";
        controlBox.style.width = trackW + "px";
        controlBox.style.height = wrapH + "px";
        controlBox.style.cursor = isDisabled ? "default" : "pointer";
    }
    var track = doc.createElement("div");
    track.className = "BarChart_Backing simoder-custom-slider-track";
    if (track.style) {
        track.style.position = "absolute";
        track.style.left = "0px";
        track.style.top = Math.round((wrapH - trackH) / 2) + "px";
        track.style.width = trackW + "px";
        track.style.height = trackH + "px";
        track.style.borderRadius = Math.round(trackH / 2) + "px";
        track.style.overflow = "hidden";
    }
    var fill = doc.createElement("div");
    fill.className = "simoder-custom-slider-fill";
    if (fill.style) {
        fill.style.position = "absolute";
        fill.style.left = "0px";
        fill.style.top = "0px";
        fill.style.height = trackH + "px";
    }
    track.appendChild(fill);
    controlBox.appendChild(track);
    var knob = doc.createElement("div");
    knob.className = "simoder-custom-slider-knob";
    if (knob.style) {
        knob.style.position = "absolute";
        knob.style.top = Math.round((wrapH - knobSize) / 2) + "px";
        knob.style.width = knobSize + "px";
        knob.style.height = knobSize + "px";
        knob.style.backgroundImage = "url('" + (0, drawable_1.resolveGameAssetUrl)("Graphics/Common/Buttons/Button_Slider.png") + "')";
        knob.style.backgroundSize = "100% 100%";
        knob.style.backgroundRepeat = "no-repeat";
        knob.style.pointerEvents = "none";
    }
    controlBox.appendChild(knob);
    var syncVisual = function (val) {
        var ratio = max > min ? Math.max(0, Math.min(1, (val - min) / (max - min))) : 0;
        var travel = Math.max(1, trackW - knobSize);
        var knobX = Math.round(ratio * travel);
        if (knob.style) {
            knob.style.left = knobX + "px";
        }
        if (fill.style) {
            fill.style.width = Math.round(knobX + knobSize / 2) + "px";
        }
        if (controlBox.setAttribute) {
            controlBox.setAttribute("aria-valuenow", String(val));
        }
        if (labelEl) {
            labelEl.textContent = String(node.label) + ": " + String(val);
        }
    };
    (0, slider_drag_1.attachLiveSliderBehavior)({
        host: host,
        doc: doc,
        patchId: patchId,
        sliderId: node.id || "slider",
        action: node.action || "change",
        min: min,
        max: max,
        step: step,
        initialValue: currentVal,
        disabled: isDisabled,
        fallbackTrackWidth: trackW,
        fallbackKnobWidth: knobSize,
        interactiveEl: controlBox,
        getTrackRect: function () {
            return typeof controlBox.getBoundingClientRect === "function"
                ? controlBox.getBoundingClientRect()
                : { left: 0, width: trackW };
        },
        getKnobWidth: function () {
            var knobRect = typeof knob.getBoundingClientRect === "function" ? knob.getBoundingClientRect() : null;
            return knobRect ? knobRect.width : knobSize;
        },
        syncVisual: syncVisual,
        pushEvent: pushEvent,
    });
    outer.appendChild(controlBox);
    return outer;
}
function keyTokenFromEvent(e) {
    var c = e ? (e.keyCode || e.which) : 0;
    if (c >= 65 && c <= 90) {
        return String.fromCharCode(c);
    }
    if (c >= 48 && c <= 57) {
        return String.fromCharCode(c);
    }
    if (c >= 112 && c <= 123) {
        return "F" + String(c - 111);
    }
    var map = {
        32: "Space", 13: "Enter", 9: "Tab", 27: "Esc", 8: "Backspace",
        46: "Delete", 45: "Insert", 36: "Home", 35: "End", 33: "PageUp",
        34: "PageDown", 38: "Up", 40: "Down", 37: "Left", 39: "Right",
        192: "Backquote", 189: "Minus", 187: "Equal", 219: "BracketLeft",
        221: "BracketRight", 186: "Semicolon", 222: "Quote", 188: "Comma",
        190: "Period", 191: "Slash", 220: "Backslash",
    };
    return map[c] || null;
}
/**
 * Render `Custom.Keybind` (`kind: "custom_keybind"` / `"keybind"`) with optional
 * field label, `Custom.Button` chord display, and live keyboard chord capture.
 */
function renderCustomKeybindNode(host, doc, patchId, node, renderChild, pushEvent) {
    var isDisabled = node.disabled === true;
    var unboundText = String(node.placeholder || "Unbound");
    var displayChord = (node.value && String(node.value).length > 0) ? String(node.value) : unboundText;
    var kbKey = patchId + ":" + String(node.id || "keybind");
    var isCapturing = !!(host && host.keybindCaptureActive === kbKey);
    var outer = doc.createElement("div");
    outer.className = "simoder-field simoder-custom-keybind";
    if (node.label) {
        var lbl = doc.createElement("div");
        lbl.className = "simoder-field-label achievementModuleTitle";
        lbl.textContent = String(node.label);
        outer.appendChild(lbl);
    }
    var btn = (0, buttons_1.renderCustomButtonNode)(host, doc, patchId, {
        id: node.id,
        label: isCapturing ? "Press key..." : displayChord,
        variant: isCapturing ? "confirm" : "standard",
        selected: isCapturing,
        disabled: isDisabled,
        width: typeof node.width === "number" && node.width > 60 ? node.width : 170,
        height: typeof node.height === "number" && node.height >= 20 ? node.height : 28,
        action: node.action || "rebind_key",
    }, renderChild, function () {
        if (isDisabled || (host && host.keybindCaptureActive)) {
            return;
        }
        if (host) {
            host.keybindCaptureActive = kbKey;
        }
        var lblSpan = btn.querySelector ? btn.querySelector(".simoder-custom-btn-label") : null;
        var setChordText = function (val) {
            if (lblSpan) {
                lblSpan.textContent = val;
            }
        };
        setChordText("Press key...");
        var onKey = function (e) {
            var c = e ? (e.keyCode || e.which) : 0;
            if (c === 16 || c === 17 || c === 18 || c === 91 || c === 92) {
                if (e && e.preventDefault) {
                    e.preventDefault();
                }
                if (e && e.stopPropagation) {
                    e.stopPropagation();
                }
                return;
            }
            if (e && e.preventDefault) {
                e.preventDefault();
            }
            if (e && e.stopPropagation) {
                e.stopPropagation();
            }
            if (e && e.stopImmediatePropagation) {
                e.stopImmediatePropagation();
            }
            if (doc.removeEventListener) {
                doc.removeEventListener("keydown", onKey, true);
            }
            if (host) {
                host.keybindCaptureActive = null;
            }
            if (c === 27) {
                setChordText(displayChord);
                return;
            }
            if (c === 8 && !e.ctrlKey && !e.altKey && !e.shiftKey) {
                setChordText(unboundText);
                pushEvent(host, patchId, node.action || "rebind_key", node.id, "");
                return;
            }
            var tok = keyTokenFromEvent(e);
            if (!tok) {
                setChordText(displayChord);
                return;
            }
            var parts = [];
            if (e.ctrlKey) {
                parts.push("Ctrl");
            }
            if (e.altKey) {
                parts.push("Alt");
            }
            if (e.shiftKey) {
                parts.push("Shift");
            }
            parts.push(tok);
            var chord = parts.join("+");
            setChordText(chord);
            pushEvent(host, patchId, node.action || "rebind_key", node.id, chord);
        };
        if (doc.addEventListener) {
            doc.addEventListener("keydown", onKey, true);
        }
    });
    outer.appendChild(btn);
    return outer;
}
  },
  "./custom/index": function(exports, module, require) {
"use strict";
/**
 * Router and layout synchronizer for `Simoder-Base` `Custom.*` components
 * (strict ES5 compatible).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCustomAccordionNode = exports.renderCustomTreeTableNode = exports.renderCustomTabsNode = exports.renderCustomCarouselNode = exports.renderCustomPaginationDotsNode = exports.renderCustomNotificationIndicatorNode = exports.renderCustomProgressBarNode = exports.renderCustomSliderNode = exports.renderCustomKeybindNode = exports.renderCustomComboBoxNode = exports.renderCustomWindowControlsNode = exports.renderCustomRoundButtonNode = exports.renderCustomButtonNode = exports.renderCustomAppBarNode = exports.positionCustomComboPortal = exports.closeCustomComboPortal = void 0;
exports.renderCustomWidgetNode = renderCustomWidgetNode;
exports.syncCustomLayouts = syncCustomLayouts;
var buttons_1 = require("./buttons");
Object.defineProperty(exports, "renderCustomButtonNode", { enumerable: true, get: function () { return buttons_1.renderCustomButtonNode; } });
Object.defineProperty(exports, "renderCustomRoundButtonNode", { enumerable: true, get: function () { return buttons_1.renderCustomRoundButtonNode; } });
var chrome_1 = require("./chrome");
Object.defineProperty(exports, "renderCustomAppBarNode", { enumerable: true, get: function () { return chrome_1.renderCustomAppBarNode; } });
Object.defineProperty(exports, "renderCustomWindowControlsNode", { enumerable: true, get: function () { return chrome_1.renderCustomWindowControlsNode; } });
var forms_1 = require("./forms");
Object.defineProperty(exports, "closeCustomComboPortal", { enumerable: true, get: function () { return forms_1.closeCustomComboPortal; } });
Object.defineProperty(exports, "positionCustomComboPortal", { enumerable: true, get: function () { return forms_1.positionCustomComboPortal; } });
Object.defineProperty(exports, "renderCustomComboBoxNode", { enumerable: true, get: function () { return forms_1.renderCustomComboBoxNode; } });
Object.defineProperty(exports, "renderCustomKeybindNode", { enumerable: true, get: function () { return forms_1.renderCustomKeybindNode; } });
Object.defineProperty(exports, "renderCustomSliderNode", { enumerable: true, get: function () { return forms_1.renderCustomSliderNode; } });
var indicators_1 = require("./indicators");
Object.defineProperty(exports, "renderCustomCarouselNode", { enumerable: true, get: function () { return indicators_1.renderCustomCarouselNode; } });
Object.defineProperty(exports, "renderCustomNotificationIndicatorNode", { enumerable: true, get: function () { return indicators_1.renderCustomNotificationIndicatorNode; } });
Object.defineProperty(exports, "renderCustomPaginationDotsNode", { enumerable: true, get: function () { return indicators_1.renderCustomPaginationDotsNode; } });
Object.defineProperty(exports, "renderCustomProgressBarNode", { enumerable: true, get: function () { return indicators_1.renderCustomProgressBarNode; } });
var tabs_1 = require("./tabs");
Object.defineProperty(exports, "renderCustomTabsNode", { enumerable: true, get: function () { return tabs_1.renderCustomTabsNode; } });
var treetable_1 = require("./treetable");
Object.defineProperty(exports, "renderCustomTreeTableNode", { enumerable: true, get: function () { return treetable_1.renderCustomTreeTableNode; } });
var accordion_1 = require("./accordion");
Object.defineProperty(exports, "renderCustomAccordionNode", { enumerable: true, get: function () { return accordion_1.renderCustomAccordionNode; } });
function renderLauncherShellNode(doc, node, renderChild) {
    var shell = doc.createElement("div");
    shell.className = "simoder-launcher-shell Panel_Background_AllSharp";
    var barSpec = node.appBar || null;
    var kids = Array.isArray(node.children) ? node.children : [];
    var headerNode = barSpec || kids[0] || null;
    var bodyNodes = barSpec ? kids : kids.slice(1);
    var barEl = null;
    if (headerNode) {
        barEl = renderChild(headerNode);
        shell.appendChild(barEl);
    }
    var bodyWrap = doc.createElement("div");
    bodyWrap.className = "simoder-launcher-shell-body";
    if (bodyWrap.setAttribute) {
        bodyWrap.setAttribute("data-simoder-shell-body", "1");
    }
    var defaultTop = headerNode && (Array.isArray(headerNode.toolbar) && headerNode.toolbar.length > 0 || Array.isArray(headerNode.children) && headerNode.children.length > 0)
        ? 70
        : 34;
    if (bodyWrap.style) {
        bodyWrap.style.top = (barEl && barEl.offsetHeight > 0 ? barEl.offsetHeight : defaultTop) + "px";
    }
    for (var i = 0; i < bodyNodes.length; i += 1) {
        bodyWrap.appendChild(renderChild(bodyNodes[i]));
    }
    shell.appendChild(bodyWrap);
    return shell;
}
/**
 * Render a `Custom.*` declarative node if `node.kind` belongs to the custom suite.
 * Returns `null` for standard Vanilla/modal nodes.
 */
function renderCustomWidgetNode(host, doc, patchId, node, renderChild, pushEvent) {
    var kind = node && node.kind ? String(node.kind) : "";
    if (!kind) {
        return null;
    }
    if (kind === "custom_round_button" || kind === "custom_icon_button") {
        return {
            el: (0, buttons_1.renderCustomRoundButtonNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_button") {
        return {
            el: (0, buttons_1.renderCustomButtonNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_window_controls") {
        return {
            el: (0, chrome_1.renderCustomWindowControlsNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_app_bar" || kind === "app_bar") {
        return {
            el: (0, chrome_1.renderCustomAppBarNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_combo_box" || kind === "combo_box") {
        return {
            el: (0, forms_1.renderCustomComboBoxNode)(host, doc, patchId, node, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_slider") {
        return {
            el: (0, forms_1.renderCustomSliderNode)(host, doc, patchId, node, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_keybind") {
        return {
            el: (0, forms_1.renderCustomKeybindNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_progress" || kind === "custom_progress_bar") {
        return {
            el: (0, indicators_1.renderCustomProgressBarNode)(doc, node),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_notification_indicator") {
        return {
            el: (0, indicators_1.renderCustomNotificationIndicatorNode)(doc, node),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_pagination_dots") {
        return {
            el: (0, indicators_1.renderCustomPaginationDotsNode)(host, doc, patchId, node, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_carousel") {
        return {
            el: (0, indicators_1.renderCustomCarouselNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_tabs" || kind === "custom_palette_tabs") {
        return {
            el: (0, tabs_1.renderCustomTabsNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "tree_table" || kind === "custom_tree_table") {
        return {
            el: (0, treetable_1.renderCustomTreeTableNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "accordion" || kind === "custom_accordion") {
        return {
            el: (0, accordion_1.renderCustomAccordionNode)(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "launcher_shell" || kind === "app_shell") {
        return {
            el: renderLauncherShellNode(doc, node, renderChild),
            skipDefaultChildren: true,
        };
    }
    return null;
}
/**
 * Synchronize pinned `launcher_shell` body top offsets, `.simoder-nav-drawer` `TreeTable`
 * top offsets, and any open `ComboBox` portal.
 */
function syncCustomLayouts(host, doc) {
    if (!doc || !doc.querySelectorAll) {
        return;
    }
    var shells = doc.querySelectorAll(".simoder-launcher-shell");
    for (var i = 0; i < shells.length; i += 1) {
        var shell = shells[i];
        var kids = shell.children;
        if (!kids || kids.length < 2) {
            continue;
        }
        var bar = kids[0];
        var body = kids[1];
        if (bar && body && body.style) {
            var h = bar.offsetHeight || (typeof bar.getBoundingClientRect === "function" ? Math.round(bar.getBoundingClientRect().height) : 0);
            if (h > 0) {
                body.style.top = h + "px";
            }
        }
    }
    var drawers = doc.querySelectorAll(".simoder-nav-drawer");
    for (var i = 0; i < drawers.length; i += 1) {
        var drawer = drawers[i];
        if (!drawer || !drawer.querySelector) {
            continue;
        }
        var field = drawer.querySelector(".simoder-field");
        var tt = drawer.querySelector(".simoder-treetable");
        if (field && tt && tt.style) {
            var fh = field.offsetHeight || (typeof field.getBoundingClientRect === "function" ? Math.round(field.getBoundingClientRect().height) : 0);
            if (fh > 0) {
                var topPx = (typeof field.offsetTop === "number" ? field.offsetTop : 6) + fh + 6;
                tt.style.top = topPx + "px";
            }
        }
    }
    (0, forms_1.positionCustomComboPortal)(host, doc);
}
  },
  "./custom/indicators": function(exports, module, require) {
"use strict";
/**
 * Scalable `Custom` indicator widgets (`ProgressBar`, `NotificationIndicator`,
 * `PaginationDots`, `Carousel`) for `Simoder-Base` (strict ES5 compatible).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCustomProgressBarNode = renderCustomProgressBarNode;
exports.renderCustomNotificationIndicatorNode = renderCustomNotificationIndicatorNode;
exports.renderCustomPaginationDotsNode = renderCustomPaginationDotsNode;
exports.renderCustomCarouselNode = renderCustomCarouselNode;
var cva_1 = require("../utils/cva");
var drawable_1 = require("./drawable");
var CAROUSEL_DOT_IMAGES = [
    "Graphics/Common/Buttons/Button_Carousel_Normal.png",
    "Graphics/Common/Buttons/Button_Carousel_Highlighted.png",
    "Graphics/Common/Buttons/Button_Carousel_Selected.png",
    "Graphics/Common/Buttons/Button_Carousel_Selected_Disabled.png",
    "Graphics/Common/Buttons/Button_Carousel_Selected.png",
    "Graphics/Common/Buttons/Button_Carousel_Selected_High.png",
    "Graphics/Common/Buttons/Button_Carousel_Highlighted.png",
    "Graphics/Common/Buttons/Button_Carousel_Selected_Disabled.png",
];
/**
 * Render scalable `Custom.ProgressBar` (`kind: "custom_progress"` / `"custom_progress_bar"`).
 */
function renderCustomProgressBarNode(doc, node) {
    var pMin = typeof node.min === "number" ? node.min : 0;
    var pMax = typeof node.max === "number" && node.max > pMin ? node.max : pMin + 100;
    var pCur = Number(node.value !== undefined && node.value !== null ? node.value : pMin);
    if (isNaN(pCur)) {
        pCur = pMin;
    }
    var ratio = Math.max(0, Math.min(1, (pCur - pMin) / (pMax - pMin)));
    var pct = Math.round(ratio * 100);
    var barW = typeof node.width === "number" && node.width > 30 ? Math.round(node.width) : 260;
    var barH = typeof node.height === "number" && node.height >= 6 ? Math.round(node.height) : 15;
    var isOneToOne = barW === 260 && barH === 15;
    var outer = doc.createElement("div");
    outer.className = "simoder-field simoder-custom-progress";
    if (outer.setAttribute) {
        outer.setAttribute("data-simoder-slice-mode", isOneToOne ? "1to1" : "scaled");
    }
    if (node.label) {
        var lbl = doc.createElement("div");
        lbl.className = "simoder-field-label achievementModuleTitle";
        lbl.textContent = String(node.label) + " (" + pct + "%)";
        outer.appendChild(lbl);
    }
    var track = doc.createElement("div");
    track.className = "GreatWorks_ProgressBarBackdrop simoder-custom-progress-track";
    if (track.style) {
        track.style.position = "relative";
        track.style.width = barW + "px";
        track.style.height = barH + "px";
        track.style.overflow = "hidden";
        track.style.borderRadius = Math.round(barH / 2) + "px";
        track.style.boxSizing = "border-box";
    }
    var fill = doc.createElement("div");
    fill.className = (node.tone === "danger" ? "GreatWorks_ProgressBarRed" : "GreatWorks_ProgressBarGreen") + " simoder-custom-progress-fill";
    if (fill.style) {
        fill.style.position = "absolute";
        fill.style.left = "0px";
        fill.style.top = "0px";
        fill.style.width = Math.max(0, Math.round(barW * ratio)) + "px";
        fill.style.height = barH + "px";
        fill.style.borderRadius = Math.round(barH / 2) + "px";
    }
    track.appendChild(fill);
    outer.appendChild(track);
    return outer;
}
/**
 * Render `Custom.NotificationIndicator` (`kind: "custom_notification_indicator"`),
 * inline by default and corner-pinned when nested inside a button or tab.
 */
function renderCustomNotificationIndicatorNode(doc, node) {
    var rawCount = node.count !== undefined && node.count !== null ? String(node.count) : "";
    var text = String(node.label || node.text || node.badge || rawCount);
    var h = typeof node.height === "number" && node.height >= 10 ? Math.round(node.height) : 14;
    var minW = typeof node.width === "number" && node.width >= 10 ? Math.round(node.width) : h;
    var badge = doc.createElement("span");
    badge.className = "NotificationBG simoder-custom-notification";
    badge.textContent = text;
    if (badge.setAttribute) {
        badge.setAttribute("data-simoder-slice-mode", (h === 14 && minW === 14) ? "1to1" : "scaled");
    }
    if (badge.style) {
        badge.style.position = "relative";
        badge.style.display = "inline-block";
        badge.style.verticalAlign = "middle";
        badge.style.minWidth = minW + "px";
        badge.style.height = h + "px";
        badge.style.lineHeight = h + "px";
        badge.style.padding = text.length > 0 ? "0 " + Math.max(4, Math.round(h * 0.28)) + "px" : "0px";
        badge.style.borderRadius = Math.round(h / 2) + "px";
        badge.style.fontSize = Math.max(9, Math.round(h * 0.68)) + "px";
        badge.style.fontWeight = "bold";
        badge.style.color = "#ffffff";
        badge.style.textAlign = "center";
        badge.style.boxSizing = "border-box";
    }
    return badge;
}
/**
 * Render `Custom.PaginationDots` (`kind: "custom_pagination_dots"`) using Launcher's
 * `Button_Carousel_*.png` (`16×16` baseline from `Advertisement_button.js`).
 */
function renderCustomPaginationDotsNode(host, doc, patchId, node, pushEvent) {
    var opts = Array.isArray(node.options) ? node.options : [];
    var activeVal = node.value !== undefined && node.value !== null ? String(node.value) : "0";
    var dotSize = typeof node.dotSize === "number" && node.dotSize >= 8
        ? Math.round(node.dotSize)
        : (typeof node.height === "number" && node.height >= 8 ? Math.round(node.height) : 16);
    var row = doc.createElement("div");
    row.className = "simoder-pagination-dots simoder-custom-pagination-dots";
    if (row.setAttribute) {
        row.setAttribute("data-simoder-slice-mode", dotSize === 16 ? "1to1" : "scaled");
    }
    var _loop_1 = function (i) {
        var dVal = String(opts[i].value !== undefined ? opts[i].value : i);
        var dLbl = String(opts[i].label || ("Slide " + (i + 1)));
        var isActive = dVal === activeVal;
        var dot = doc.createElement("div");
        dot.className = (0, cva_1.cx)("simoder-custom-dot", isActive ? "simoder-custom-dot-active" : undefined);
        if (dot.setAttribute) {
            dot.setAttribute("role", "button");
            dot.setAttribute("tabindex", "0");
            dot.setAttribute("aria-label", dLbl);
            dot.setAttribute("title", dLbl);
        }
        if (dot.style) {
            dot.style.display = "inline-block";
            dot.style.width = dotSize + "px";
            dot.style.height = dotSize + "px";
            dot.style.margin = "0 4px";
            dot.style.cursor = "pointer";
            dot.style.verticalAlign = "middle";
        }
        (function (capturedVal) {
            (0, drawable_1.attachScalableImageStates)(doc, dot, {
                states: CAROUSEL_DOT_IMAGES,
                baselineWidth: dotSize,
                baselineHeight: dotSize,
                targetWidth: dotSize,
                targetHeight: dotSize,
                selected: isActive,
                host: host,
                audio: { on: "play_rolloverd", down: "play_clickc" },
                onActivate: function () {
                    pushEvent(host, patchId, node.action || "select_slide", node.id || "pagination", capturedVal);
                },
            });
        })(dVal);
        row.appendChild(dot);
    };
    for (var i = 0; i < opts.length; i += 1) {
        _loop_1(i);
    }
    return row;
}
/**
 * Render `Custom.Carousel` (`kind: "custom_carousel"`).
 */
function renderCustomCarouselNode(host, doc, patchId, node, renderChild, pushEvent) {
    var panel = doc.createElement("div");
    panel.className = "simoder-panel BuildingRollover_Background_White simoder-sharp-surface";
    if (node.label) {
        var title = doc.createElement("div");
        title.className = "simoder-text-title achievementModuleTitle";
        title.textContent = String(node.label);
        panel.appendChild(title);
    }
    var slides = Array.isArray(node.slides) && node.slides.length > 0
        ? node.slides
        : (Array.isArray(node.children) ? node.children : []);
    var activeIndex = typeof node.activeIndex === "number"
        ? node.activeIndex
        : (node.value !== undefined ? Number(node.value) || 0 : 0);
    var activeSlide = slides[activeIndex] || slides[0];
    if (activeSlide) {
        panel.appendChild(renderChild(activeSlide));
    }
    var dotOpts = [];
    for (var i = 0; i < slides.length; i += 1) {
        dotOpts.push({ value: String(i), label: "Slide " + (i + 1) });
    }
    panel.appendChild(renderCustomPaginationDotsNode(host, doc, patchId, {
        id: node.dotsId || (node.id ? node.id + "_dots" : "carousel_dots"),
        action: node.action || "select_slide",
        value: String(activeIndex),
        dotSize: node.dotSize,
        options: dotOpts,
    }, pushEvent));
    return panel;
}
  },
  "./custom/tabs": function(exports, module, require) {
"use strict";
/**
 * Scalable `Custom.Tabs` (`kind: "custom_tabs"`) backed by 9-slice `Custom.Button` tabs
 * (zero image stretching) for `Simoder-Base` (strict ES5 compatible).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCustomTabsNode = renderCustomTabsNode;
var cva_1 = require("../utils/cva");
var buttons_1 = require("./buttons");
var indicators_1 = require("./indicators");
/**
 * Render `Custom.Tabs` (`kind: "custom_tabs"`).
 */
function renderCustomTabsNode(host, doc, patchId, node, renderChild, pushEvent) {
    var variant = String(node.tone || node.variant || "palette");
    var root = doc.createElement("div");
    root.className = (0, cva_1.cx)("simoder-tabs simoder-custom-tabs", variant === "palette" ? "simoder-custom-tabs-palette" : "simoder-custom-tabs-horizontal");
    var tabBar = doc.createElement("div");
    tabBar.className = variant === "palette"
        ? "simoder-tab-bar simoder-custom-tabs-bar Panel_Recessed_Background"
        : "simoder-tab-bar simoder-custom-tabs-bar";
    if (tabBar.setAttribute) {
        tabBar.setAttribute("role", "tablist");
    }
    if (tabBar.style) {
        tabBar.style.display = "block";
        tabBar.style.padding = variant === "palette" ? "5px 6px" : "2px 0";
        tabBar.style.boxSizing = "border-box";
    }
    var rawKids = Array.isArray(node.tabs) ? node.tabs : (Array.isArray(node.children) ? node.children : []);
    var tabs = [];
    for (var i = 0; i < rawKids.length; i += 1) {
        var ch = rawKids[i];
        if (ch && ch.kind !== "game_layout") {
            tabs.push(ch);
        }
    }
    var activeId = (node && node.value !== undefined && node.value !== null)
        ? String(node.value)
        : (tabs[0] && tabs[0].id ? String(tabs[0].id) : "");
    var activeTab = tabs[0] || null;
    for (var i = 0; i < tabs.length; i += 1) {
        if (tabs[i] && String(tabs[i].id || "") === activeId) {
            activeTab = tabs[i];
            break;
        }
    }
    var tabHeight = typeof node.height === "number" && node.height >= 20 ? Math.round(node.height) : 28;
    var minTabW = typeof node.width === "number" && node.width >= 60 ? Math.round(node.width) : 136;
    var _loop_1 = function (i) {
        var tn = tabs[i];
        if (!tn) {
            return "continue";
        }
        var tId = String(tn.id || ("tab_" + i));
        var isActive = tn === activeTab;
        var tabBtn = (0, buttons_1.renderCustomButtonNode)(host, doc, patchId, {
            id: tId,
            label: String(tn.label || tId),
            variant: isActive ? "confirm" : "standard",
            selected: isActive,
            disabled: tn.disabled === true,
            width: typeof tn.width === "number" && tn.width > 40 ? tn.width : minTabW,
            height: tabHeight,
            action: (node && node.action) || tn.action || "switch_tab",
        }, renderChild, function (evHost, evPatch, evAction, targetId) {
            pushEvent(evHost, evPatch, evAction, targetId, tId);
        });
        tabBtn.className = (0, cva_1.cx)(tabBtn.className, "simoder-custom-tab", isActive ? "simoder-custom-tab-active" : undefined);
        if (tabBtn.setAttribute) {
            tabBtn.setAttribute("role", "tab");
            tabBtn.setAttribute("aria-selected", isActive ? "true" : "false");
        }
        if (tabBtn.style) {
            tabBtn.style.display = "inline-block";
            tabBtn.style.verticalAlign = "middle";
            tabBtn.style.marginRight = "6px";
            tabBtn.style.marginBottom = "2px";
            tabBtn.style.overflow = "visible";
        }
        if (tn.badge !== undefined && tn.badge !== null && String(tn.badge) !== "") {
            var badgeEl = (0, indicators_1.renderCustomNotificationIndicatorNode)(doc, {
                count: tn.badge,
                height: 14,
                width: 14,
            });
            tabBtn.appendChild(badgeEl);
        }
        tabBar.appendChild(tabBtn);
    };
    for (var i = 0; i < tabs.length; i += 1) {
        _loop_1(i);
    }
    root.appendChild(tabBar);
    var tabBody = doc.createElement("div");
    tabBody.className = "simoder-tab-body";
    if (activeTab && Array.isArray(activeTab.children)) {
        for (var i = 0; i < activeTab.children.length; i += 1) {
            tabBody.appendChild(renderChild(activeTab.children[i]));
        }
    }
    root.appendChild(tabBody);
    return root;
}
  },
  "./custom/treetable": function(exports, module, require) {
"use strict";
/**
 * Tabular `Custom.TreeTable` (`kind: "tree_table"` / `"custom_tree_table"`)
 * with sticky column headers, visible vertical/horizontal grid lines, inline expand chevrons,
 * aligned secondary columns, and keyboard navigation (EAWebKit-2011-safe).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCustomTreeTableNode = renderCustomTreeTableNode;
var cva_1 = require("../utils/cva");
var scrui_adapter_1 = require("../scrui-adapter");
var buttons_1 = require("./buttons");
function normalizeColumns(node) {
    var raw = Array.isArray(node.columns) ? node.columns : [];
    if (raw.length === 0) {
        return [{ key: "name", label: String(node.label || "Name"), align: "left" }];
    }
    var out = [];
    for (var i = 0; i < raw.length; i += 1) {
        var col = raw[i];
        if (typeof col === "string") {
            out.push({ key: "col_" + i, label: col, align: "left" });
        }
        else if (col && typeof col === "object") {
            out.push({
                key: String(col.key || ("col_" + i)),
                label: String(col.label || col.title || col.key || ""),
                width: col.width,
                align: col.align ? String(col.align) : "left",
            });
        }
    }
    return out.length > 0 ? out : [{ key: "name", label: "Name", align: "left" }];
}
function buildColGroup(doc, cols) {
    var cg = doc.createElement("colgroup");
    for (var i = 0; i < cols.length; i += 1) {
        var colEl = doc.createElement("col");
        if (colEl.style && cols[i].width !== undefined && cols[i].width !== null) {
            colEl.style.width = typeof cols[i].width === "number" ? cols[i].width + "px" : String(cols[i].width);
        }
        cg.appendChild(colEl);
    }
    return cg;
}
/**
 * Render `Custom.TreeTable` (`kind: "tree_table"` / `"custom_tree_table"`).
 */
function renderCustomTreeTableNode(host, doc, patchId, node, renderChild, pushEvent) {
    var cols = normalizeColumns(node);
    var showHeader = node.showHeader !== false;
    var selectedId = node.selectedId !== undefined && node.selectedId !== null
        ? String(node.selectedId)
        : (node.value !== undefined && node.value !== null ? String(node.value) : "");
    var defaultRowAction = String(node.action || "tree_select");
    var defaultExpandAction = String(node.expandAction || "tree_toggle");
    var root = doc.createElement("div");
    root.className = "simoder-treetable Panel_Recessed_Empty_Background_Square";
    if (root.setAttribute) {
        root.setAttribute("role", "treegrid");
        root.setAttribute("tabindex", "0");
    }
    if (root.style) {
        if (typeof node.width === "number" && node.width > 0) {
            root.style.width = Math.round(node.width) + "px";
        }
        if (typeof node.height === "number" && node.height > 0) {
            root.style.height = Math.round(node.height) + "px";
        }
    }
    var bodyWrap = doc.createElement("div");
    bodyWrap.className = "simoder-treetable-body";
    if (bodyWrap.setAttribute) {
        bodyWrap.setAttribute("data-simoder-treetable-body", JSON.stringify([patchId, String(node.id || "treetable")]));
    }
    if (bodyWrap.style && typeof node.maxHeight === "number" && node.maxHeight > 0) {
        bodyWrap.style.maxHeight = Math.round(node.maxHeight) + "px";
    }
    var bodyTable = doc.createElement("table");
    bodyTable.className = "simoder-treetable-grid";
    bodyTable.appendChild(buildColGroup(doc, cols));
    if (showHeader) {
        var thead = doc.createElement("thead");
        thead.className = "simoder-treetable-thead Panel_Header";
        var tr = doc.createElement("tr");
        for (var i = 0; i < cols.length; i += 1) {
            var th = doc.createElement("th");
            th.className = "simoder-treetable-th achievementModuleTitle";
            th.textContent = cols[i].label;
            if (th.style && cols[i].align) {
                th.style.textAlign = cols[i].align;
            }
            tr.appendChild(th);
        }
        thead.appendChild(tr);
        bodyTable.appendChild(thead);
    }
    var tbody = doc.createElement("tbody");
    var flatRows = [];
    var focusedIdx = -1;
    var appendRow = function (row, depth) {
        if (!row || typeof row !== "object") {
            return;
        }
        var rowId = String(row.id || "");
        var kids = Array.isArray(row.children) ? row.children : [];
        var hasKids = kids.length > 0 || row.expandable === true;
        var expanded = row.expanded !== undefined ? row.expanded === true : row.checked !== false;
        var isActive = row.active === true || row.selected === true || (selectedId !== "" && rowId === selectedId);
        var rowAction = String(row.action || defaultRowAction);
        var expandAction = String(row.expandAction || defaultExpandAction);
        var selectable = row.selectable !== false;
        var tr = doc.createElement("tr");
        tr.className = (0, cva_1.cx)("simoder-treetable-row", isActive ? "simoder-treetable-row-active Tab_Btm_On" : undefined, row.disabled === true ? "simoder-treetable-row-disabled" : undefined);
        if (tr.setAttribute) {
            tr.setAttribute("role", "row");
            tr.setAttribute("aria-level", String(depth + 1));
            if (hasKids) {
                tr.setAttribute("aria-expanded", expanded ? "true" : "false");
            }
            if (rowId) {
                tr.setAttribute("data-simoder-row-id", rowId);
            }
        }
        var rowIndex = flatRows.length;
        if (isActive) {
            focusedIdx = rowIndex;
        }
        flatRows.push({
            tr: tr,
            id: rowId,
            hasKids: hasKids,
            expanded: expanded,
            selectable: selectable,
            action: rowAction,
            expandAction: expandAction,
        });
        var hasBadge = row.badge !== undefined && row.badge !== null && String(row.badge) !== "";
        var labelText = String(row.label || row.text || "");
        var resolvedTooltip = row.tooltip
            ? String(row.tooltip)
            : (hasBadge ? labelText + " (" + String(row.badge) + ")" : labelText);
        if (resolvedTooltip && tr.setAttribute) {
            tr.setAttribute("title", resolvedTooltip);
        }
        // First column: tree indent + inline chevron + optional icon + label + optional badge
        var td0 = doc.createElement("td");
        td0.className = "simoder-treetable-cell simoder-treetable-cell-tree";
        if (resolvedTooltip && td0.setAttribute) {
            td0.setAttribute("title", resolvedTooltip);
        }
        var treeLine = doc.createElement("div");
        treeLine.className = "simoder-treetable-tree-line";
        if (treeLine.style) {
            treeLine.style.paddingLeft = Math.min(depth * 14, 98) + "px";
            if (hasBadge) {
                treeLine.style.position = "relative";
                treeLine.style.paddingRight = "30px";
            }
        }
        var expSlot = doc.createElement("span");
        expSlot.className = "simoder-treetable-expander";
        if (hasKids) {
            var chev = (0, buttons_1.renderCustomGlyph)(doc, expanded ? "chevron-down" : "chevron-right", 14);
            if (chev) {
                if (chev.el.style) {
                    chev.el.style.position = "relative";
                    chev.el.style.display = "inline-block";
                    chev.el.style.verticalAlign = "middle";
                }
                expSlot.appendChild(chev.el);
            }
            if (expSlot.setAttribute) {
                expSlot.setAttribute("role", "button");
                expSlot.setAttribute("aria-label", expanded ? "Collapse" : "Expand");
            }
            expSlot.onclick = function (e) {
                if (e && e.stopPropagation) {
                    e.stopPropagation();
                }
                if (row.disabled === true) {
                    return;
                }
                (0, scrui_adapter_1.playSoundById)("play_clickd");
                pushEvent(host, patchId, expandAction, rowId, String(!expanded));
            };
        }
        else {
            expSlot.className += " simoder-treetable-expander-empty";
        }
        treeLine.appendChild(expSlot);
        if (row.icon) {
            var ic = (0, buttons_1.renderCustomGlyph)(doc, String(row.icon), 14);
            if (ic) {
                if (ic.el.style) {
                    ic.el.style.position = "relative";
                    ic.el.style.display = "inline-block";
                    ic.el.style.verticalAlign = "middle";
                    ic.el.style.marginRight = "4px";
                }
                treeLine.appendChild(ic.el);
            }
        }
        var lbl = doc.createElement("span");
        lbl.className = "simoder-treetable-label";
        lbl.textContent = labelText;
        if (lbl.style) {
            lbl.style.display = "inline-block";
            lbl.style.maxWidth = row.icon ? "calc(100% - 40px)" : "calc(100% - 22px)";
            lbl.style.overflow = "hidden";
            lbl.style.textOverflow = "ellipsis";
            lbl.style.whiteSpace = "nowrap";
            lbl.style.verticalAlign = "middle";
        }
        if (resolvedTooltip && lbl.setAttribute) {
            lbl.setAttribute("title", resolvedTooltip);
        }
        treeLine.appendChild(lbl);
        if (hasBadge) {
            var b = doc.createElement("span");
            b.className = "simoder-badge simoder-badge-muted simoder-treetable-badge";
            b.textContent = String(row.badge);
            treeLine.appendChild(b);
        }
        td0.appendChild(treeLine);
        tr.appendChild(td0);
        var cells = Array.isArray(row.cells) ? row.cells : [];
        for (var ci = 1; ci < cols.length; ci += 1) {
            var td = doc.createElement("td");
            td.className = "simoder-treetable-cell";
            if (td.style && cols[ci].align) {
                td.style.textAlign = cols[ci].align;
            }
            var cellVal = cells[ci - 1];
            if (cellVal && typeof cellVal === "object" && cellVal.kind) {
                td.appendChild(renderChild(cellVal));
            }
            else if (cellVal !== undefined && cellVal !== null) {
                var cellStr = String(cellVal);
                if (cellStr !== "" && td.setAttribute) {
                    td.setAttribute("title", cellStr);
                }
                var span = doc.createElement("span");
                span.className = "simoder-treetable-cell-text";
                span.textContent = cellStr;
                td.appendChild(span);
            }
            tr.appendChild(td);
        }
        if (row.disabled !== true) {
            tr.onclick = function () {
                (0, scrui_adapter_1.playSoundById)("play_clickd");
                if (!selectable && hasKids) {
                    pushEvent(host, patchId, expandAction, rowId, String(!expanded));
                }
                else {
                    pushEvent(host, patchId, rowAction, rowId, null);
                }
            };
        }
        tbody.appendChild(tr);
        if (hasKids && expanded) {
            for (var ki = 0; ki < kids.length; ki += 1) {
                appendRow(kids[ki], depth + 1);
            }
        }
    };
    var topRows = Array.isArray(node.rows) ? node.rows : (Array.isArray(node.children) ? node.children : []);
    for (var i = 0; i < topRows.length; i += 1) {
        appendRow(topRows[i], 0);
    }
    root.onkeydown = function (e) {
        if (flatRows.length === 0) {
            return;
        }
        var code = e ? (e.keyCode || e.which) : 0;
        if (code === 40) {
            if (e && e.preventDefault) {
                e.preventDefault();
            }
            focusedIdx = Math.min(flatRows.length - 1, focusedIdx + 1);
            var target = flatRows[focusedIdx];
            if (target) {
                (0, scrui_adapter_1.playSoundById)("play_rolloverd");
                pushEvent(host, patchId, target.action, target.id, null);
            }
        }
        else if (code === 38) {
            if (e && e.preventDefault) {
                e.preventDefault();
            }
            focusedIdx = Math.max(0, focusedIdx <= 0 ? 0 : focusedIdx - 1);
            var target = flatRows[focusedIdx];
            if (target) {
                (0, scrui_adapter_1.playSoundById)("play_rolloverd");
                pushEvent(host, patchId, target.action, target.id, null);
            }
        }
        else if (code === 39 && focusedIdx >= 0) {
            var cur = flatRows[focusedIdx];
            if (cur && cur.hasKids && !cur.expanded) {
                if (e && e.preventDefault) {
                    e.preventDefault();
                }
                pushEvent(host, patchId, cur.expandAction, cur.id, "true");
            }
        }
        else if (code === 37 && focusedIdx >= 0) {
            var cur = flatRows[focusedIdx];
            if (cur && cur.hasKids && cur.expanded) {
                if (e && e.preventDefault) {
                    e.preventDefault();
                }
                pushEvent(host, patchId, cur.expandAction, cur.id, "false");
            }
        }
        else if (code === 13 && focusedIdx >= 0) {
            var cur = flatRows[focusedIdx];
            if (cur) {
                if (e && e.preventDefault) {
                    e.preventDefault();
                }
                pushEvent(host, patchId, cur.action, cur.id, null);
            }
        }
    };
    bodyTable.appendChild(tbody);
    bodyWrap.appendChild(bodyTable);
    root.appendChild(bodyWrap);
    return root;
}
  },
  "./index": function(exports, module, require) {
"use strict";
/// <reference path="./css.d.ts" />
/**
 * Modular strict-ES5 entry point for the EAWebKit DOM patch applicator.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = applyPatch;
var styles_css_1 = __importDefault(require("./styles.css"));
var bridge_telemetry_1 = require("./bridge-telemetry");
var phase_observer_1 = require("./phase-observer");
var scrui_adapter_1 = require("./scrui-adapter");
var control_target_1 = require("./anchors/control-target");
var launcher_1 = require("./anchors/launcher");
var native_anchor_1 = require("./anchors/native-anchor");
var native_tab_sizing_1 = require("./reconciler/native-tab-sizing");
var main_menu_hub_1 = require("./anchors/main-menu-hub");
var region_view_1 = require("./anchors/region-view");
var escape_menu_1 = require("./anchors/escape-menu");
var widgets_1 = require("./reconciler/widgets");
var patch_events_1 = require("./patch-events");
var native_layout_registry_1 = require("./reconciler/native-layout-registry");
var split_stage_1 = require("./reconciler/split-stage");
var index_1 = require("./custom/index");
function ensureStyles(doc) {
    var existing = doc.getElementById("simoder-ui-styles");
    if (existing) {
        if (existing.textContent !== styles_css_1.default) {
            existing.textContent = styles_css_1.default;
        }
        return;
    }
    var style = doc.createElement("style");
    style.id = "simoder-ui-styles";
    style.textContent = styles_css_1.default;
    (doc.head || doc.body).appendChild(style);
}
function ensureGameStylesFallback(doc, gameCss) {
    if (!gameCss) {
        return false;
    }
    var existing = doc.getElementById("simoder-game-css-fallback");
    if (existing) {
        if (existing.textContent !== gameCss) {
            existing.textContent = gameCss;
            return true;
        }
        return false;
    }
    var style = doc.createElement("style");
    style.id = "simoder-game-css-fallback";
    style.textContent = gameCss;
    (doc.head || doc.body).appendChild(style);
    return true;
}
function hasNativeGameStyles(doc) {
    if (typeof window !== "undefined" && window.__simoderMockPhase === "app.window") {
        return true;
    }
    if (doc.getElementById("simoder-game-css-fallback")) {
        return true;
    }
    var sheets = doc.styleSheets;
    if (sheets && sheets.length) {
        for (var i = 0; i < sheets.length; i += 1) {
            try {
                var rules = sheets[i].cssRules || sheets[i].rules;
                if (!rules) {
                    continue;
                }
                for (var j = 0; j < Math.min(rules.length, 16); j += 1) {
                    var sel = rules[j] && rules[j].selectorText;
                    if (sel === ".windowStyles" || sel === ".Panel_Background") {
                        return true;
                    }
                }
            }
            catch (_e) { }
        }
    }
    return false;
}
function applySkipIntroIfRequested(host, packet) {
    var w = window;
    var sim = w.simcity || null;
    if (packet.skipIntro !== true || !sim) {
        return;
    }
    if (sim.cLauncher3D) {
        sim.cLauncher3D.mSkipIntroMovie = true;
    }
    if (sim.gSessionManager && typeof sim.gSessionManager.SetSkipMovie === "function") {
        sim.gSessionManager.SetSkipMovie(true);
    }
    if (!host.skipIntroPatched && sim.cCurtainUIHandler && sim.cCurtainUIHandler.prototype) {
        host.skipIntroPatched = true;
        var curtainProto = sim.cCurtainUIHandler.prototype;
        curtainProto.Show = function () {
            if (sim.cLauncher3D) {
                sim.cLauncher3D.mSkipIntroMovie = true;
            }
            if (sim.gSessionManager && typeof sim.gSessionManager.SetSkipMovie === "function") {
                sim.gSessionManager.SetSkipMovie(true);
            }
            if (typeof this.OnIntroMovieStop === "function") {
                this.OnIntroMovieStop();
            }
        };
        curtainProto.PlayIntroMovie = function () {
            this.mMoviePlaying = false;
            if (typeof this.DestroyListeners === "function") {
                this.DestroyListeners();
            }
            if (typeof this.OnIntroMovieStop === "function") {
                this.OnIntroMovieStop();
            }
        };
    }
    if (sim.gCurtainUIHandler && sim.gCurtainUIHandler.mMoviePlaying && typeof sim.gCurtainUIHandler.StopIntroMovie === "function") {
        sim.gCurtainUIHandler.StopIntroMovie();
    }
}
function slotClassFor(viewName, slotName) {
    if (slotName === "window.root") {
        return "simoder-app-window-slot";
    }
    if (slotName === "modal.overlay") {
        return "simoder-modal-slot";
    }
    if (slotName === "region.actions") {
        return "simoder-slot-region";
    }
    if (slotName === "hud.top") {
        return "simoder-slot-hud-top";
    }
    if (slotName === "hud.dock") {
        return "simoder-slot-hud-dock";
    }
    if (slotName === "hud.windows") {
        return "simoder-slot-hud-windows";
    }
    if (viewName === "launcher.menu") {
        return "simoder-slot-launcher";
    }
    if (viewName === "main.menu") {
        return "simoder-slot-hub";
    }
    return "simoder-slot-ingame";
}
function positionSlotContainer(host, doc, container, viewName, slotName) {
    if (!container || !container.style) {
        return;
    }
    if (slotName === "region.actions") {
        (0, region_view_1.positionRegionSlot)(host, doc, container);
        return;
    }
    if (slotName !== "menu.actions") {
        return;
    }
    if (viewName === "launcher.menu") {
        var anchored = false;
        var manager = (0, scrui_adapter_1.getUiManager)();
        for (var i = 0; i < container.children.length; i += 1) {
            var wrapper = container.children[i];
            var spec = wrapper.__nativeAnchor;
            var target = spec && manager && manager.FindControlByID(spec.target);
            var panel = target && target.mParentControl && target.mParentControl.mRootElement;
            var text = target && target.mTextElement;
            if (!panel || !text || !text.getBoundingClientRect || !panel.getBoundingClientRect) {
                continue;
            }
            if (container.parentNode !== panel) {
                panel.appendChild(container);
            }
            var bounds = panel.getBoundingClientRect();
            var label = text.getBoundingClientRect();
            var textWidth = typeof target.GetTextWidth === "function" ? target.GetTextWidth() : label.width;
            var itemWidth = wrapper.offsetWidth;
            var itemHeight = wrapper.offsetHeight;
            var pos = (0, native_anchor_1.positionAfterText)(bounds.width, bounds.height, label.left - bounds.left, label.top - bounds.top, textWidth, label.height, itemWidth, itemHeight, spec.gap);
            container.style.position = "absolute";
            container.style.left = pos.x + "px";
            container.style.top = pos.y + "px";
            container.style.bottom = "auto";
            container.style.right = "auto";
            container.style.zIndex = "5";
            anchored = true;
            break;
        }
        if (!anchored) {
            (0, launcher_1.positionLauncherSlot)(doc, container);
        }
        // @summary Keep the game's hit-test coordinates aligned with the slot.
        for (var i = 0; i < container.children.length; i += 1) {
            var wrapper = container.children[i];
            var control = wrapper.__nativeControl;
            var root = control && control.mParentControl && control.mParentControl.mRootElement;
            if (root && root.getBoundingClientRect && wrapper.getBoundingClientRect) {
                container.style.pointerEvents = "none";
                var a = wrapper.getBoundingClientRect();
                var b = root.getBoundingClientRect();
                control.SetPosition(Math.round(a.left - b.left), Math.round(a.top - b.top), control.mWidth, control.mHeight);
            }
        }
    }
    else if (viewName === "main.menu") {
        (0, main_menu_hub_1.positionMainMenuSlot)(host, doc, container);
    }
    else if (viewName === "ingame.options") {
        var esc = (0, escape_menu_1.findInGameEscapeMenu)();
        if (!esc) {
            container.style.display = "none";
            (0, escape_menu_1.removeVanillaEscButton)(doc);
            return;
        }
        (0, escape_menu_1.mountVanillaEscButton)(doc, container, esc);
    }
}
/** @summary Synchronize native modal control hit testing with its current DOM position. */
function syncNativeModalControls(host) {
    var controls = host.nativeLayoutControls || [];
    for (var i = 0; i < controls.length; i += 1) {
        var control = controls[i];
        var wrap = control && control.__simoderModalWrapper;
        var parent_1 = control && control.mParentControl && control.mParentControl.mRootElement;
        if (!wrap || !wrap.parentNode || !parent_1 || !wrap.getBoundingClientRect || !parent_1.getBoundingClientRect) {
            continue;
        }
        var b = parent_1.getBoundingClientRect();
        if (control.__simoderTabLabel && wrap.parentNode && wrap.parentNode.__simoderTabsSizedWidth !== wrap.parentNode.clientWidth) {
            var row = wrap.parentNode;
            var canvas = wrap.ownerDocument.createElement("canvas");
            var context = canvas.getContext && canvas.getContext("2d");
            if (context && window.getComputedStyle && row.clientWidth > 0) {
                var available = row.clientWidth;
                var sizes = [];
                var minimums = [];
                for (var j = 0; j < row.children.length; j += 1) {
                    var item = row.children[j];
                    var tab = item.__nativeControl;
                    var textControl = tab && tab.__simoderTabText;
                    var label = textControl && textControl.mTextElement;
                    if (!tab || !label) {
                        continue;
                    }
                    var style = window.getComputedStyle(label, null);
                    context.font = [style.fontStyle || "normal", style.fontWeight || "normal", style.fontSize || "12px", style.fontFamily || "sans-serif"].join(" ");
                    var measuredText = style.textTransform === "uppercase" ? tab.__simoderTabLabel.toUpperCase()
                        : style.textTransform === "lowercase" ? tab.__simoderTabLabel.toLowerCase() : tab.__simoderTabLabel;
                    var measuredWidth = context.measureText(measuredText).width;
                    var minimum = (0, native_tab_sizing_1.nativeTabMinWidth)(measuredWidth, available);
                    minimums.push(minimum);
                    sizes.push({ item: item, tab: tab, text: textControl, width: measuredWidth, minimum: minimum });
                }
                var widths = (0, native_tab_sizing_1.nativeTabWidths)(minimums, available);
                for (var j = 0; j < sizes.length; j += 1) {
                    var entry = sizes[j];
                    entry.item.style.width = widths[j] + "px";
                    entry.item.style.minWidth = entry.minimum + "px";
                    if (typeof entry.text.SetTextOverflowEllipsis === "function") {
                        entry.text.SetTextOverflowEllipsis(entry.width + 20 > available);
                    }
                    if (entry.width + 20 > available) {
                        entry.tab.mRootElement.setAttribute("title", entry.tab.__simoderTabLabel);
                    }
                    else {
                        entry.tab.mRootElement.removeAttribute("title");
                    }
                }
                row.__simoderTabsSizedWidth = available;
            }
        }
        // @summary Measure after the row has been sized so the first tab uses its final width immediately.
        var a = wrap.getBoundingClientRect();
        var scale = control.__simoderScale || 1;
        control.SetPosition(Math.round(a.left - b.left), Math.round(a.top - b.top), control.__simoderFillWidth ? Math.round(a.width / scale) : control.mWidth, control.__simoderFillHeight ? Math.round(a.height / scale) : control.mHeight);
        control.mRootElement.style.left = "0px";
        control.mRootElement.style.top = "0px";
    }
}
function ensureSlotContainer(host, doc, viewName, slotName) {
    var slotDomId = "simoder-slot-" + viewName.replace(/[^a-zA-Z0-9_-]/g, "_") + "-" + slotName.replace(/[^a-zA-Z0-9_-]/g, "_");
    var existing = doc.getElementById(slotDomId);
    if (existing) {
        positionSlotContainer(host, doc, existing, viewName, slotName);
        return existing;
    }
    var container = doc.createElement("div");
    container.id = slotDomId;
    container.setAttribute("data-simoder-slot", slotName);
    container.setAttribute("data-simoder-view", viewName);
    container.className = slotClassFor(viewName, slotName);
    if (slotName === "modal.overlay") {
        (0, scrui_adapter_1.attachModalSentinel)(container);
        var stopModalMouseProp = function (e) {
            if (e && e.stopPropagation) {
                e.stopPropagation();
            }
            if (e) {
                e.cancelBubble = true;
            }
        };
        container.onmousedown = stopModalMouseProp;
        container.onmouseup = stopModalMouseProp;
        container.onmousemove = stopModalMouseProp;
        container.oncontextmenu = stopModalMouseProp;
        container.onmousewheel = stopModalMouseProp;
        container.onclick = function (e) {
            var tgt = e ? (e.target || e.srcElement) : null;
            if (tgt === container && host.activeModalClose) {
                host.activeModalClose.emit(host, host.activeModalClose.patchId, host.activeModalClose.action, "modal_backdrop_close", null);
            }
        };
    }
    doc.body.appendChild(container);
    positionSlotContainer(host, doc, container, viewName, slotName);
    return container;
}
function fitModalScrollPanels(host, doc) {
    if (!doc.querySelectorAll) {
        return;
    }
    var bodies = doc.querySelectorAll(".simoder-modal-body");
    for (var bi = 0; bi < bodies.length; bi += 1) {
        var bodyEl = bodies[bi];
        if (!bodyEl || typeof bodyEl.getBoundingClientRect !== "function" || !bodyEl.querySelectorAll) {
            continue;
        }
        var bodyRect = bodyEl.getBoundingClientRect();
        if (!bodyRect || bodyRect.height <= 0) {
            continue;
        }
        var scrolls = bodyEl.querySelectorAll(".simoder-panel-scroll");
        for (var si = 0; si < scrolls.length; si += 1) {
            var scrollEl = scrolls[si];
            if (!scrollEl || typeof scrollEl.getBoundingClientRect !== "function") {
                continue;
            }
            var sr = scrollEl.getBoundingClientRect();
            if (!sr || sr.width <= 0) {
                continue;
            }
            var avail = Math.floor(bodyRect.bottom - sr.top - 12);
            if (avail < 80) {
                avail = 80;
            }
            scrollEl.style.maxHeight = avail + "px";
        }
    }
    host.lastModalFitH = window.innerHeight || 0;
}
function applyPatch(rawPacket) {
    try {
        var packet = JSON.parse(rawPacket);
        if (!window || !window.document) {
            return JSON.stringify({ ok: false, error: "DOM document unavailable" });
        }
        var doc_1 = window.document;
        var w = window;
        if (!w.__simoderUiHost) {
            w.__simoderUiHost = {
                revision: -1,
                reloadGen: -1,
                lastPhase: "",
                events: [],
                consoleLogs: [],
                activeModalClose: null,
                activeRegionContext: null,
                escBound: false,
                simoderProbing: false,
            };
        }
        var host_1 = w.__simoderUiHost;
        host_1.consoleLogs = host_1.consoleLogs || [];
        (0, bridge_telemetry_1.installTelemetryHooks)(host_1);
        (0, scrui_adapter_1.installCameraInputGuard)();
        if (!host_1.customResizeBound && typeof window !== "undefined" && typeof window.addEventListener === "function") {
            host_1.customResizeBound = true;
            window.addEventListener("resize", function () {
                (0, index_1.syncCustomLayouts)(host_1, doc_1);
            }, false);
        }
        var obs = (0, phase_observer_1.observeCurrentViews)(host_1);
        if (packet.op === "observe") {
            (0, index_1.syncCustomLayouts)(host_1, doc_1);
            syncNativeModalControls(host_1);
            return JSON.stringify({
                ok: true,
                observation: obs,
                events: [],
                consoleLogs: [],
                activeRegionId: (host_1.activeRegionContext && host_1.activeRegionContext.regionId) ? String(host_1.activeRegionContext.regionId) : null,
                needsGameCss: !hasNativeGameStyles(doc_1),
            });
        }
        if (!doc_1.body) {
            return JSON.stringify({ ok: false, error: "document.body unavailable" });
        }
        var gameLayoutsChanged = false;
        if (packet.op === "sync") {
            var layouts = packet.gameLayouts && typeof packet.gameLayouts === "object" ? packet.gameLayouts : {};
            var layoutFingerprint = JSON.stringify(layouts);
            gameLayoutsChanged = host_1.gameLayoutFingerprint !== layoutFingerprint;
            host_1.gameLayoutFingerprint = layoutFingerprint;
            host_1.gameLayouts = layouts;
        }
        var gameCssChanged = false;
        if (typeof packet.gameCss === "string" && packet.gameCss.length > 0) {
            gameCssChanged = ensureGameStylesFallback(doc_1, packet.gameCss);
        }
        applySkipIntroIfRequested(host_1, packet);
        if (!host_1.escBound && doc_1.addEventListener) {
            host_1.escBound = true;
            doc_1.addEventListener("keydown", function (e) {
                if (host_1.keybindCaptureActive) {
                    return;
                }
                var code = e ? (e.keyCode || e.which) : 0;
                if (code === 27 && host_1.activeModalClose) {
                    host_1.activeModalClose.emit(host_1, host_1.activeModalClose.patchId, host_1.activeModalClose.action, "modal_escape_close", null);
                }
            }, false);
        }
        var patches = packet.patches || [];
        var active = [];
        for (var i = 0; i < patches.length; i += 1) {
            if (patches[i].view === obs.phase || patches[i].view === "*" || obs.activeViews.indexOf(patches[i].view) !== -1) {
                active.push(patches[i]);
            }
        }
        var reqReloadGen = typeof packet.reloadGen === "number" ? packet.reloadGen : 0;
        var needsReconcile = gameCssChanged || gameLayoutsChanged || host_1.revision !== packet.revision || host_1.lastPhase !== obs.phase || host_1.reloadGen !== reqReloadGen;
        if (!needsReconcile && active.length > 0 && !doc_1.getElementById("simoder-patch-" + active[0].patchId)) {
            needsReconcile = true;
        }
        if (obs.phase !== "main.menu") {
            (0, main_menu_hub_1.removeVanillaHubButton)(doc_1);
            (0, region_view_1.clearRegionTileButtons)(doc_1);
            host_1.activeRegionContext = null;
        }
        if (obs.phase !== "ingame.options") {
            (0, escape_menu_1.removeVanillaEscButton)(doc_1);
        }
        if (needsReconcile) {
            ensureStyles(doc_1);
            var restoreDrawerScroll = (0, split_stage_1.preserveSplitDrawerScroll)(doc_1);
            var focusRestore = null;
            var activeEl = doc_1.activeElement;
            if (activeEl && activeEl.tagName === "INPUT" && (!activeEl.type || String(activeEl.type).toLowerCase() === "text")) {
                var curTarget = activeEl;
                while (curTarget && curTarget.getAttribute && !curTarget.getAttribute("data-simoder-target")) {
                    curTarget = curTarget.parentNode;
                }
                if (curTarget && curTarget.getAttribute && curTarget.getAttribute("data-simoder-target")) {
                    focusRestore = {
                        target: String(curTarget.getAttribute("data-simoder-target")),
                        value: String(activeEl.value),
                        start: activeEl.selectionStart || 0,
                        end: activeEl.selectionEnd || 0,
                    };
                }
            }
            // @summary Save the native input focus before scrui destruction blurs it.
            if (host_1.nativeLayoutControls) {
                for (var i = 0; i < host_1.nativeLayoutControls.length; i += 1) {
                    var control = host_1.nativeLayoutControls[i];
                    if (control && typeof control.DestroyControl === "function") {
                        control.DestroyControl();
                    }
                }
                host_1.nativeLayoutControls = [];
            }
            (0, native_layout_registry_1.releaseMountLayouts)(host_1);
            (0, index_1.closeCustomComboPortal)(host_1, doc_1);
            host_1.activeModalClose = null;
            var oldSlots = doc_1.querySelectorAll ? doc_1.querySelectorAll("[data-simoder-slot]") : [];
            for (var i = 0; i < oldSlots.length; i += 1) {
                if (oldSlots[i].parentNode) {
                    oldSlots[i].parentNode.removeChild(oldSlots[i]);
                }
            }
            var uiMgr = (0, scrui_adapter_1.getUiManager)();
            if (uiMgr && uiMgr.mControlUnderMouse && uiMgr.mControlUnderMouse.__simoderModalSentinel && typeof uiMgr.SetControlUnderMouse === "function") {
                uiMgr.SetControlUnderMouse(null);
            }
            for (var i = 0; i < active.length; i += 1) {
                var p = active[i];
                if (p.op === "modify_props") {
                    (0, control_target_1.applyModifyProps)((0, control_target_1.resolvePatchTarget)(doc_1, p.target), p.node);
                    continue;
                }
                var emit = (0, patch_events_1.eventsForGeneration)(p.ownerGeneration);
                if (p.slot === "modal.overlay" && p.node && p.node.action) {
                    host_1.activeModalClose = { patchId: p.patchId, action: p.node.action, emit: emit };
                }
                var slotName = p.slot || "menu.actions";
                var container = ensureSlotContainer(host_1, doc_1, obs.phase, slotName);
                var wrapper = (0, widgets_1.renderDeclarativeNode)(host_1, doc_1, p.patchId, p.node, emit);
                wrapper.id = "simoder-patch-" + p.patchId;
                wrapper.setAttribute("data-simoder-patch", p.patchId);
                wrapper.setAttribute("data-simoder-generation", String(p.ownerGeneration));
                if (p.op === "prepend" && container.firstChild) {
                    container.insertBefore(wrapper, container.firstChild);
                }
                else if (p.op === "insert_before" && p.target && container.querySelector) {
                    var beforeRef = container.querySelector("[data-simoder-target='" + String(p.target) + "']");
                    if (beforeRef && beforeRef.parentNode === container) {
                        container.insertBefore(wrapper, beforeRef);
                    }
                    else {
                        container.appendChild(wrapper);
                    }
                }
                else if (p.op === "insert_after" && p.target && container.querySelector) {
                    var afterRef = container.querySelector("[data-simoder-target='" + String(p.target) + "']");
                    if (afterRef && afterRef.parentNode === container) {
                        container.insertBefore(wrapper, afterRef.nextSibling);
                    }
                    else {
                        container.appendChild(wrapper);
                    }
                }
                else {
                    container.appendChild(wrapper);
                }
                positionSlotContainer(host_1, doc_1, container, obs.phase, slotName);
            }
            fitModalScrollPanels(host_1, doc_1);
            (0, index_1.syncCustomLayouts)(host_1, doc_1);
            if (typeof setTimeout === "function") {
                setTimeout(function () {
                    (0, index_1.syncCustomLayouts)(host_1, doc_1);
                }, 0);
            }
            host_1.revision = packet.revision;
            host_1.reloadGen = reqReloadGen;
            host_1.lastPhase = obs.phase;
            if (focusRestore && doc_1.querySelector) {
                var restoredWrap = doc_1.querySelector("[data-simoder-target='" + focusRestore.target.replace(/'/g, "") + "']");
                var restoredInp = restoredWrap && restoredWrap.querySelector ? restoredWrap.querySelector("input") : null;
                if (restoredInp && typeof restoredInp.focus === "function") {
                    try {
                        if (restoredInp.value !== focusRestore.value) {
                            restoredInp.value = focusRestore.value;
                        }
                        restoredInp.focus();
                        if (typeof restoredInp.setSelectionRange === "function") {
                            var valLen = restoredInp.value ? restoredInp.value.length : 0;
                            restoredInp.setSelectionRange(Math.min(focusRestore.start, valLen), Math.min(focusRestore.end, valLen));
                        }
                    }
                    catch (_e) { }
                }
            }
            restoreDrawerScroll();
        }
        else {
            var safePhase = obs.phase.replace(/[^a-zA-Z0-9_-]/g, "_");
            var actionsSlot = doc_1.getElementById("simoder-slot-" + safePhase + "-menu_actions");
            if (actionsSlot) {
                positionSlotContainer(host_1, doc_1, actionsSlot, obs.phase, "menu.actions");
            }
            var regionSlot = doc_1.getElementById("simoder-slot-" + safePhase + "-region_actions");
            if (regionSlot) {
                positionSlotContainer(host_1, doc_1, regionSlot, obs.phase, "region.actions");
            }
            if (host_1.activeModalClose && (window.innerHeight || 0) !== host_1.lastModalFitH) {
                fitModalScrollPanels(host_1, doc_1);
            }
            (0, index_1.syncCustomLayouts)(host_1, doc_1);
        }
        syncNativeModalControls(host_1);
        return JSON.stringify({
            ok: true,
            observation: obs,
            events: host_1.events.splice(0, host_1.events.length),
            consoleLogs: host_1.consoleLogs.splice(0, host_1.consoleLogs.length),
            activeRegionId: (host_1.activeRegionContext && host_1.activeRegionContext.regionId) ? String(host_1.activeRegionContext.regionId) : null,
            needsGameCss: !hasNativeGameStyles(doc_1),
        });
    }
    catch (err) {
        return JSON.stringify({ ok: false, error: String((err && err.message) || err) });
    }
}
  },
  "./patch-events": function(exports, module, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventsForGeneration = eventsForGeneration;
/** @summary Keep the mounting generation on delayed callbacks, including callbacks after reconciliation. */
function eventsForGeneration(ownerGeneration) {
    return function (host, patchId, action, targetId, value) {
        if (!action || host.events.length >= 64) {
            return;
        }
        host.events.push({
            patchId: String(patchId),
            ownerGeneration: ownerGeneration,
            action: String(action),
            targetId: targetId ? String(targetId) : null,
            value: value === undefined || value === null ? null : String(value),
        });
        if (typeof window !== "undefined" && typeof window.__simoderNotifyEvent === "function") {
            window.__simoderNotifyEvent();
        }
    };
}
  },
  "./phase-observer": function(exports, module, require) {
"use strict";
/**
 * Observes active SimCity EAWebKit phase, visible view identifiers, and game locale (`mLocaleCode`).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.observeCurrentViews = observeCurrentViews;
var scrui_adapter_1 = require("./scrui-adapter");
var vanilla_clone_1 = require("./anchors/vanilla-clone");
function detectPhase(host) {
    var w = window;
    if (typeof w.__simoderMockPhase === "string" && w.__simoderMockPhase.length > 0) {
        return w.__simoderMockPhase;
    }
    var sim = w.simcity || null;
    var client = w.Client || null;
    var mgr = (0, scrui_adapter_1.getUiManager)();
    if (sim && sim.gUpdater && client && typeof client.RequestUpdaterData === "function") {
        return "launcher.menu";
    }
    if (sim && sim.gCurtainUIHandler && sim.gCurtainUIHandler.mMoviePlaying === true) {
        return "intro";
    }
    if (client && typeof client.RequestGameData === "function") {
        host.simoderProbing = true;
        try {
            var fin = client.RequestGameData("isLoadingFinalized");
            if (typeof fin === "string") {
                fin = JSON.parse(fin);
            }
            if (fin && fin.json !== undefined) {
                fin = fin.json;
            }
            if (fin === true) {
                var boxId = client.RequestGameData("activeBoxId");
                if (typeof boxId === "string") {
                    boxId = JSON.parse(boxId);
                }
                if (boxId && boxId.json !== undefined) {
                    boxId = boxId.json;
                }
                if (boxId !== undefined && boxId !== null && String(boxId) !== "0") {
                    if (typeof (sim === null || sim === void 0 ? void 0 : sim.IsOptionMenuVisible) === "function") {
                        return sim.IsOptionMenuVisible() ? "ingame.options" : "ingame.hud";
                    }
                    if (mgr && typeof mgr.FindControlByID === "function") {
                        var escBtn = mgr.FindControlByID(212665064);
                        if (escBtn) {
                            return (0, vanilla_clone_1.isCtrlVisible)(escBtn) ? "ingame.options" : "ingame.hud";
                        }
                    }
                    return "ingame.options";
                }
                return "main.menu";
            }
        }
        catch (_err) {
            /* ignore transient query error before preload finishes */
        }
        finally {
            host.simoderProbing = false;
        }
    }
    if (sim && sim.cLauncher3D) {
        return sim.cLauncher3D.mPreloadDone === true ? "main.menu" : "loading";
    }
    return "cold";
}
function observeCurrentViews(host) {
    var mgr = (0, scrui_adapter_1.getUiManager)();
    var locale = "en-us";
    if (mgr && mgr.mLocaleManager && typeof mgr.mLocaleManager.mLocaleCode === "string" && mgr.mLocaleManager.mLocaleCode.length > 0) {
        locale = String(mgr.mLocaleManager.mLocaleCode);
    }
    var phase = detectPhase(host);
    var activeViews = [];
    if (phase === "launcher.menu" || phase === "main.menu") {
        activeViews.push(phase);
    }
    else if (phase === "ingame.options") {
        activeViews.push("ingame.hud");
        activeViews.push("ingame.options");
    }
    else if (phase === "ingame.hud") {
        activeViews.push("ingame.hud");
    }
    return { phase: phase, activeViews: activeViews, locale: locale };
}
  },
  "./reconciler/drawable": function(exports, module, require) {
"use strict";
/**
 * Unified 4- and 8-state SimCity drawable controller (`css`, `nine_slice`, `image`)
 * matching `7D14BE70.js` (`cControlBase` / `cButton`) and OpenSCP `makeStateful`.
 * Strict ES5 runtime compatibility (no WeakMap/Set/Array.from).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NINE_SLICE_PINS = void 0;
exports.attachGameDrawable = attachGameDrawable;
var vanilla_clone_1 = require("../anchors/vanilla-clone");
var scrui_adapter_1 = require("../scrui-adapter");
exports.NINE_SLICE_PINS = [
    "pinTopLeft",
    "pinTop",
    "pinTopRight",
    "pinRight",
    "pinBottomRight",
    "pinBottom",
    "pinBottomLeft",
    "pinLeft",
    "pinCenter",
];
function clampStateIndex(stateIdx, len, selected) {
    if (len <= 0) {
        return 0;
    }
    var target = stateIdx;
    if (selected) {
        if (stateIdx === 1) {
            target = 5;
        }
        else if (stateIdx === 2) {
            target = 6;
        }
        else if (stateIdx === 3) {
            target = 7;
        }
        else {
            target = 4;
        }
    }
    if (target >= len) {
        target = selected && len > 4 ? 4 : Math.min(stateIdx, len - 1);
    }
    return Math.max(0, Math.min(target, len - 1));
}
function splitTokens(raw) {
    var out = [];
    var parts = String(raw || "").split(/\s+/);
    for (var i = 0; i < parts.length; i += 1) {
        if (parts[i]) {
            out.push(parts[i]);
        }
    }
    return out;
}
function collectDistinctTokens(states) {
    var seen = {};
    var out = [];
    for (var i = 0; i < states.length; i += 1) {
        var toks = splitTokens(states[i]);
        for (var j = 0; j < toks.length; j += 1) {
            if (!seen[toks[j]]) {
                seen[toks[j]] = true;
                out.push(toks[j]);
            }
        }
    }
    return out;
}
function resolveDrawableImageUrl(raw) {
    if (!raw || raw.toLowerCase() === "none") {
        return "";
    }
    if (raw.indexOf("data:") === 0 || raw.indexOf("/game/asset/") === 0) {
        return raw;
    }
    if (typeof window !== "undefined" && window.__simoderMockPhase === "app.window") {
        var clean = raw.replace(/^(\.\.\/)+/, "").replace(/^\/+/, "");
        return "/game/asset/" + clean;
    }
    return raw;
}
function cButtonStateClass(idx, selected) {
    if (selected) {
        if (idx === 3) {
            return "cButtonSelectedDisabled";
        }
        if (idx === 2) {
            return "cButtonSelectedDown";
        }
        if (idx === 1) {
            return "cButtonSelectedRollover";
        }
        return "cButtonSelectedNormal";
    }
    if (idx === 3) {
        return "cButtonDisabled";
    }
    if (idx === 2) {
        return "cButtonDown";
    }
    if (idx === 1) {
        return "cButtonRollover";
    }
    return "cButtonNormal";
}
function applyCssClasses(el, distinct, activeStr, stateIdx, selected) {
    var tokens = splitTokens(el.className || "");
    var kept = [];
    var removeMap = {};
    for (var i = 0; i < distinct.length; i += 1) {
        removeMap[distinct[i]] = true;
    }
    var cbtnStates = [
        "cButtonNormal", "cButtonRollover", "cButtonDown", "cButtonDisabled",
        "cButtonSelectedNormal", "cButtonSelectedRollover", "cButtonSelectedDown", "cButtonSelectedDisabled",
    ];
    var hasCButton = false;
    for (var i = 0; i < tokens.length; i += 1) {
        var t = tokens[i];
        if (t === "cButton") {
            hasCButton = true;
        }
        var isCBtnState = false;
        for (var k = 0; k < cbtnStates.length; k += 1) {
            if (t === cbtnStates[k]) {
                isCBtnState = true;
                break;
            }
        }
        if (!removeMap[t] && !isCBtnState) {
            kept.push(t);
        }
    }
    if (hasCButton) {
        kept.push(cButtonStateClass(stateIdx, selected));
    }
    var nextTokens = splitTokens(activeStr);
    for (var i = 0; i < nextTokens.length; i += 1) {
        kept.push(nextTokens[i]);
    }
    el.className = kept.join(" ");
}
function ensureNineSliceChildren(doc, el, stateClass) {
    if (el.style && (!el.style.position || el.style.position === "static")) {
        el.style.position = "relative";
    }
    var existing = [];
    if (el.childNodes) {
        for (var i = 0; i < el.childNodes.length; i += 1) {
            var ch = el.childNodes[i];
            if (ch && ch.getAttribute && ch.getAttribute("data-simoder-nineslice") === "1") {
                existing.push(ch);
            }
        }
    }
    if (existing.length === 9) {
        for (var i = 0; i < 9; i += 1) {
            existing[i].className = exports.NINE_SLICE_PINS[i] + (stateClass ? " " + stateClass : "");
        }
        return;
    }
    var firstNonSlice = el.firstChild || null;
    for (var i = 0; i < exports.NINE_SLICE_PINS.length; i += 1) {
        var piece = doc.createElement("div");
        piece.className = exports.NINE_SLICE_PINS[i] + (stateClass ? " " + stateClass : "");
        if (piece.setAttribute) {
            piece.setAttribute("data-simoder-nineslice", "1");
        }
        if (piece.style) {
            piece.style.position = "absolute";
            piece.style.pointerEvents = "none";
        }
        if (firstNonSlice) {
            el.insertBefore(piece, firstNonSlice);
        }
        else {
            el.appendChild(piece);
        }
    }
}
/**
 * Attach a 4- or 8-state SimCity drawable (`css`, `nine_slice`, `image`) with optional
 * interactive hover/down/click/audio handling onto `el`.
 */
function attachGameDrawable(doc, el, spec) {
    var states = spec.states || [];
    var selected = spec.selected === true;
    var isDisabled = spec.disabled === true;
    var distinctCss = spec.kind === "css" ? collectDistinctTokens(states) : [];
    if (el.style) {
        el.style.outline = "none";
        el.style.cursor = "";
    }
    var paintState = function (rawIdx) {
        var effectiveIdx = isDisabled ? 3 : rawIdx;
        var idx = clampStateIndex(effectiveIdx, states.length, selected);
        var val = states[idx] || states[0] || "";
        if (spec.kind === "css") {
            applyCssClasses(el, distinctCss, val, effectiveIdx, selected);
        }
        else if (spec.kind === "nine_slice") {
            ensureNineSliceChildren(doc, el, val);
        }
        else if (spec.kind === "image") {
            var url = resolveDrawableImageUrl(val);
            if (el.style) {
                el.style.backgroundImage = url ? "url('" + url + "')" : "none";
                el.style.backgroundSize = "100% 100%";
                el.style.backgroundRepeat = "no-repeat";
            }
        }
        if (spec.hoverScale && spec.hoverScale !== 1 && !isDisabled) {
            if (effectiveIdx === 1) {
                (0, vanilla_clone_1.animateCloneScale)(el, spec.hoverScale, 110);
            }
            else if (effectiveIdx === 2) {
                (0, vanilla_clone_1.animateCloneScale)(el, 0.985, 60);
            }
            else if (effectiveIdx === 0) {
                (0, vanilla_clone_1.animateCloneScale)(el, 1, 110);
            }
        }
    };
    var playAudio = function (kind) {
        if (spec.audio) {
            var id = kind === "on"
                ? spec.audio.on
                : (kind === "off" ? spec.audio.off : (kind === "down" ? spec.audio.down : spec.audio.up));
            if ((0, scrui_adapter_1.playSoundById)(id || null)) {
                return;
            }
        }
        if (spec.host) {
            (0, scrui_adapter_1.playNativeSound)(spec.host, kind === "down" ? "down" : "hover");
        }
    };
    paintState(isDisabled ? 3 : 0);
    var interactive = typeof spec.onActivate === "function" || states.length > 1;
    if (!interactive) {
        return el;
    }
    el.onmouseover = function () {
        if (isDisabled || el.__simoderHover) {
            return;
        }
        el.__simoderHover = true;
        playAudio("on");
        paintState(1);
    };
    el.onmouseout = function (e) {
        var rel = e ? (e.relatedTarget || e.toElement) : null;
        if (rel && el.contains && (rel === el || el.contains(rel))) {
            return;
        }
        el.__simoderHover = false;
        el.__simoderDown = false;
        if (!isDisabled) {
            playAudio("off");
            paintState(0);
        }
    };
    el.onmousedown = function () {
        if (isDisabled) {
            return;
        }
        el.__simoderDown = true;
        playAudio("down");
        paintState(2);
    };
    el.onmouseup = function () {
        if (isDisabled) {
            return;
        }
        el.__simoderDown = false;
        playAudio("up");
        paintState(el.__simoderHover ? 1 : 0);
    };
    if (typeof spec.onActivate === "function") {
        var activate_1 = spec.onActivate;
        el.onclick = function () {
            if (isDisabled) {
                return;
            }
            activate_1();
            if (typeof el.blur === "function") {
                try {
                    el.blur();
                }
                catch (_e) { }
            }
        };
    }
    return el;
}
  },
  "./reconciler/icon-button": function(exports, module, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.iconButtonVariants = exports.ICON_REGISTRY = void 0;
exports.attachNativeButtonBehavior = attachNativeButtonBehavior;
exports.createNativeIconButton = createNativeIconButton;
exports.createNativeCloseButton = createNativeCloseButton;
var scrui_layout_1 = require("./scrui-layout");
/**
 * Reusable round/square `IconButton` & `CloseButton` renderer backed by `cva` variants,
 * live `scrui` 4-state templates (`close` / `minimize`), and native UI audio events.
 */
var cva_1 = require("../utils/cva");
var scrui_adapter_1 = require("../scrui-adapter");
exports.ICON_REGISTRY = {
    close: { glyph: "\u00D7", label: "Close" },
    minimize: { glyph: "\u2212", label: "Minimize" },
    play: { glyph: "\u25B6", label: "Play" },
    settings: { glyph: "\u2699", label: "Settings" },
    refresh: { glyph: "\u21BB", label: "Refresh" },
    check: { glyph: "\u2713", label: "Confirm" },
    warning: { glyph: "\u26A0", label: "Warning" },
    plus: { glyph: "+", label: "Add" },
    "chevron-left": { glyph: "\u2039", label: "Previous" },
    "chevron-right": { glyph: "\u203A", label: "Next" },
};
exports.iconButtonVariants = (0, cva_1.cva)("simoder-icon-btn", {
    variants: {
        shape: {
            round: "simoder-icon-btn-round",
            square: "simoder-icon-btn-square",
        },
        size: {
            sm: "simoder-icon-btn-sm",
            md: "simoder-icon-btn-md",
            lg: "simoder-icon-btn-lg",
        },
        placement: {
            "top-right": "simoder-close-btn",
            inline: "simoder-close-btn simoder-close-btn-inline",
        },
    },
    defaultVariants: {
        shape: "round",
        size: "md",
        placement: "inline",
    },
});
/**
 * Attach shared 4-state (`Normal`, `Rollover`, `Down`, `Disabled`) mouse, keyboard,
 * and `scrui` audio behavior to any interactive button element.
 */
function attachNativeButtonBehavior(root, opts) {
    var isDisabled = opts.disabled === true;
    if (root && root.style) {
        root.style.outline = "none";
    }
    var setState = function (idx) {
        var stCls = idx === 3
            ? "cButtonDisabled"
            : (idx === 2 ? "cButtonDown" : (idx === 1 ? "cButtonRollover" : "cButtonNormal"));
        var nextCls = String(root.className || "").replace(/\bcButton(Normal|Rollover|Down|Disabled)\b/g, stCls);
        if (nextCls.indexOf(stCls) === -1) {
            nextCls += " " + stCls;
        }
        root.className = nextCls;
        if (opts.onStateChange) {
            opts.onStateChange(idx);
        }
    };
    var playSound = function (kind) {
        if (opts.audio) {
            var direct = kind === "on"
                ? opts.audio.on
                : (kind === "off" ? opts.audio.off : (kind === "down" ? opts.audio.down : opts.audio.up));
            if ((0, scrui_adapter_1.playSoundById)(direct || null)) {
                return;
            }
        }
        if (kind === "on") {
            (0, scrui_adapter_1.playNativeSound)(opts.host, "hover");
        }
        else if (kind === "down") {
            (0, scrui_adapter_1.playNativeSound)(opts.host, "down");
        }
    };
    if (isDisabled) {
        setState(3);
        return root;
    }
    root.onmouseover = function () {
        if (!root.__simoderHover) {
            root.__simoderHover = true;
            playSound("on");
        }
        setState(root.__simoderDown ? 2 : 1);
    };
    root.onmouseout = function (e) {
        var rel = e ? (e.relatedTarget || e.toElement) : null;
        if (rel && root.contains && (rel === root || root.contains(rel))) {
            return;
        }
        if (root.__simoderHover) {
            root.__simoderHover = false;
            root.__simoderDown = false;
            playSound("off");
            setState(0);
        }
    };
    root.onmousedown = function (e) {
        if (e && typeof e.button === "number" && e.button !== 0) {
            return;
        }
        root.__simoderDown = true;
        root.__simoderPlayedDown = true;
        playSound("down");
        setState(2);
    };
    root.onmouseup = function () {
        if (root.__simoderDown) {
            root.__simoderDown = false;
            playSound("up");
            setState(root.__simoderHover ? 1 : 0);
        }
    };
    root.onclick = function () {
        if (!root.__simoderPlayedDown) {
            playSound("down");
        }
        root.__simoderPlayedDown = false;
        opts.onActivate();
        if (typeof root.blur === "function") {
            try {
                root.blur();
            }
            catch (_e) { }
        }
    };
    root.onkeydown = function (e) {
        var code = e ? (e.keyCode || e.which) : 0;
        if (code === 13 || code === 32) {
            if (e && e.preventDefault) {
                e.preventDefault();
            }
            playSound("down");
            opts.onActivate();
        }
    };
    return root;
}
/**
 * Construct a reusable round/square icon button backed by `cva` variants,
 * live `scrui` 4-state templates (`close` / `minimize`), or custom icons/glyphs.
 */
function createNativeIconButton(host, doc, options) {
    var rawCls = options.className ? String(options.className) : "";
    var variant = options.variant || "custom";
    var shape = options.shape
        || (rawCls.indexOf("simoder-icon-btn-square") !== -1 ? "square" : "round");
    var size = options.size
        || (rawCls.indexOf("simoder-icon-btn-sm") !== -1 ? "sm" : (rawCls.indexOf("simoder-icon-btn-lg") !== -1 ? "lg" : "md"));
    var placement = options.placement
        || (options.inline || rawCls.indexOf("simoder-close-btn-inline") !== -1 ? "inline" : "top-right");
    var isDisabled = options.disabled === true;
    var sizePx = size === "sm" ? 18 : (size === "lg" ? 28 : 22);
    var variants = (0, exports.iconButtonVariants)({ shape: shape, size: size, placement: placement, className: rawCls });
    if (variant === "close" || variant === "minimize") {
        var control = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, "", {
            value: variant === "close" ? "0xC3969E96#245250668" : "0xC3969E96#245250678",
            tone: "native",
            width: sizePx,
            height: sizePx,
            disabled: isDisabled,
            tooltip: options.tooltip || exports.ICON_REGISTRY[variant].label,
            action: "activate",
        }, options.onActivate);
        if (control.getAttribute("data-simoder-native-unavailable"))
            return control;
        control.className = variants;
        control.style.position = "";
        return control;
    }
    var root = doc.createElement("div");
    root.className = (0, exports.iconButtonVariants)({
        shape: shape,
        size: size,
        placement: placement,
        className: "cButton cButtonNormal " + rawCls,
    });
    var iconKey = options.icon || "";
    var regEntry = iconKey && exports.ICON_REGISTRY[iconKey] ? exports.ICON_REGISTRY[iconKey] : null;
    var ariaLabel = options.tooltip || (regEntry ? regEntry.label : (iconKey || "Button"));
    if (root.setAttribute) {
        root.setAttribute("role", "button");
        root.setAttribute("tabindex", isDisabled ? "-1" : "0");
        root.setAttribute("aria-label", String(ariaLabel));
        if (options.tooltip) {
            root.setAttribute("title", String(options.tooltip));
        }
    }
    if (root.style) {
        root.style.width = sizePx + "px";
        root.style.height = sizePx + "px";
        if (shape === "round") {
            root.style.borderRadius = "9999px";
        }
        else {
            root.style.borderRadius = "4px";
        }
    }
    var imgEl = null;
    if (options.icon && (options.icon.indexOf("/") !== -1 || options.icon.indexOf("data:") === 0)) {
        imgEl = doc.createElement("img");
        imgEl.className = "simoder-icon-btn-img";
        imgEl.src = options.icon;
        if (imgEl.setAttribute) {
            imgEl.setAttribute("alt", "");
            imgEl.setAttribute("draggable", "false");
        }
        root.appendChild(imgEl);
    }
    else {
        var glyph = doc.createElement("span");
        glyph.className = "simoder-close-btn-glyph simoder-icon-btn-glyph";
        glyph.textContent = regEntry ? regEntry.glyph : (options.icon || "\u00D7");
        root.appendChild(glyph);
    }
    return attachNativeButtonBehavior(root, {
        host: host,
        disabled: isDisabled,
        onActivate: options.onActivate,
    });
}
/**
 * Construct a reusable native-styled close button backed by live in-memory `scrui`
 * 4-state images (`Normal`, `Highlight`, `Selected`, `Disabled`) and UI audio events.
 */
function createNativeCloseButton(host, doc, options) {
    return createNativeIconButton(host, doc, {
        variant: "close",
        shape: "round",
        placement: options.inline ? "inline" : "top-right",
        inline: options.inline,
        disabled: options.disabled,
        tooltip: options.tooltip,
        className: options.className,
        onActivate: options.onActivate,
    });
}
  },
  "./reconciler/native-layout-registry": function(exports, module, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cloneMountLayout = cloneMountLayout;
exports.releaseMountLayouts = releaseMountLayouts;
exports.nativeControlUnavailable = nativeControlUnavailable;
exports.deserializeGameControl = deserializeGameControl;
/** @summary Clone an original layout and redirect its dependency paths to private registrations. */
function cloneMountLayout(host, manager, original) {
    var registrations = host.nativeLayoutRegistrations || (host.nativeLayoutRegistrations = []);
    var cache = manager && manager.mCachedLayouts;
    var layouts = host.gameLayouts;
    function clone(node) {
        var tree = JSON.parse(JSON.stringify(node));
        rewrite(tree);
        return tree;
    }
    function rewrite(node) {
        if (!node || typeof node !== "object")
            return;
        ["itemLayoutPath", "panelLayoutPath"].forEach(function (property) {
            var source = node[property];
            if (typeof source !== "string" || !cache || !layouts || !layouts[source])
                return;
            var registration;
            for (var i = 0; i < registrations.length; ++i) {
                if (registrations[i].source === source && registrations[i].cache === cache) {
                    registration = registrations[i];
                    break;
                }
            }
            if (!registration) {
                var key = void 0;
                do {
                    host.nativeLayoutSequence = (host.nativeLayoutSequence || 0) + 1;
                    key = "simoder/private/native-" + host.nativeLayoutSequence;
                } while (key in cache);
                registration = { source: source, key: key, tree: null, cache: cache };
                registrations.push(registration);
                registration.tree = clone(layouts[source]);
                cache[key] = registration.tree;
            }
            node[property] = registration.key;
        });
        var children = node.children || [];
        for (var i = 0; i < children.length; ++i)
            rewrite(children[i]);
    }
    return clone(original);
}
/** @summary Release only aliases still owned by the previous mount. */
function releaseMountLayouts(host) {
    var registrations = host.nativeLayoutRegistrations || [];
    for (var i = 0; i < registrations.length; ++i) {
        var registration = registrations[i];
        if (registration.cache[registration.key] === registration.tree) {
            delete registration.cache[registration.key];
        }
    }
    host.nativeLayoutRegistrations = [];
}
/** @summary Show an inert diagnostic when an original scrui control cannot be mounted. */
function nativeControlUnavailable(doc, id, source, reason) {
    if (typeof console !== "undefined" && typeof console.error === "function" && reason !== "scrui runtime unavailable") {
        console.error("[Simoder UI] Native control unavailable: " + (id || "(unnamed)") + " [" + (source || "missing source") + "] (" + reason + ")");
    }
    var diagnostic = doc.createElement("div");
    diagnostic.className = "simoder-text-muted";
    diagnostic.setAttribute("data-simoder-native-unavailable", reason);
    diagnostic.textContent = "Native game control unavailable: " + (id || "(unnamed)") + " [" + (source || "missing source") + "] (" + reason + ")";
    return diagnostic;
}
/** @summary Keep scrui deserialization failures local to the control being mounted. */
function deserializeGameControl(scrui, tree, parent, sourceRef) {
    try {
        return scrui.cControlBase.Deserialize(tree, parent);
    }
    catch (error) {
        if (typeof console !== "undefined" && typeof console.error === "function") {
            console.error("[Simoder UI] scrui.cControlBase.Deserialize threw for " + (sourceRef || (tree && tree.type) || "layout") + ":", error);
        }
        return null;
    }
}
  },
  "./reconciler/native-tab-sizing": function(exports, module, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nativeTabMinWidth = nativeTabMinWidth;
exports.nativeTabWidths = nativeTabWidths;
/** @summary Calculate the minimum native tab width from its game-font text and available row width. */
function nativeTabMinWidth(textWidth, availableWidth) {
    return Math.min(Math.ceil(Math.max(0, textWidth) + 20), Math.max(0, availableWidth));
}
/** @summary Distribute remaining row space after accounting for each localized label. */
function nativeTabWidths(minimums, availableWidth) {
    var total = 0;
    for (var i = 0; i < minimums.length; i += 1) {
        total += minimums[i];
    }
    var extra = minimums.length ? Math.max(0, Math.floor((availableWidth - total - minimums.length) / minimums.length)) : 0;
    return minimums.map(function (width) { return width + extra; });
}
  },
  "./reconciler/scrui-forms": function(exports, module, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderNativeDropdownNode = renderNativeDropdownNode;
exports.renderNativeSliderNode = renderNativeSliderNode;
exports.renderNativeCheckboxNode = renderNativeCheckboxNode;
exports.renderNativeProgressNode = renderNativeProgressNode;
var native_layout_registry_1 = require("./native-layout-registry");
var scrui_adapter_1 = require("../scrui-adapter");
/**
 * Native SimCity form controls (`SettingsDropdown.js` `cDropDown`, `SettingsSlider.js`,
 * `SettingsCheckbox.js`, `ProgressBar_horizontal.js`, and `cTextInput`) instantiated
 * directly via `window.scrui.cControlBase.Deserialize`.
 */
var cva_1 = require("../utils/cva");
var slider_drag_1 = require("../utils/slider-drag");
function stripLocaleStringsDeep(node) {
    if (!node || typeof node !== "object") {
        return;
    }
    delete node.localeString;
    delete node.tooltipLocaleString;
    delete node.placeholderLocaleString;
    var kids = node.children || [];
    for (var i = 0; i < kids.length; i += 1) {
        stripLocaleStringsDeep(kids[i]);
    }
}
function zeroControlIdsDeep(node, keepIds) {
    if (!node || typeof node !== "object") {
        return;
    }
    if (typeof node.controlID === "number" && !keepIds[node.controlID]) {
        node.controlID = 0;
    }
    var kids = node.children || [];
    for (var i = 0; i < kids.length; i += 1) {
        zeroControlIdsDeep(kids[i], keepIds);
    }
}
function getScruiRoot() {
    var scrui = typeof window !== "undefined" ? window.scrui : null;
    var mgr = scrui && scrui.gUIManager;
    var parent = mgr && typeof mgr.GetRootWindow === "function" ? mgr.GetRootWindow() : null;
    if (!scrui || !parent || !scrui.cControlBase || typeof scrui.cControlBase.Deserialize !== "function") {
        return null;
    }
    return { scrui: scrui, parent: parent };
}
function registerTrackedControl(host, doc, control, w, h, className, sourceRef) {
    host.nativeLayoutControls = host.nativeLayoutControls || [];
    host.nativeLayoutControls.push(control);
    var wrap = doc.createElement("div");
    wrap.className = (0, cva_1.cx)("simoder-native-control", className);
    if (wrap.style) {
        wrap.style.position = "relative";
        wrap.style.display = "block";
        wrap.style.width = Math.round(w) + "px";
        wrap.style.height = Math.round(h) + "px";
        wrap.style.pointerEvents = "none";
    }
    if (control.mRootElement) {
        if (sourceRef && control.mRootElement.setAttribute) {
            control.mRootElement.setAttribute("data-simoder-source", sourceRef);
        }
        if (control.mRootElement.style) {
            control.mRootElement.style.pointerEvents = "auto";
            control.mRootElement.style.left = "0px";
            control.mRootElement.style.top = "0px";
        }
    }
    wrap.appendChild(control.mRootElement);
    wrap.__nativeControl = control;
    control.__simoderModalWrapper = wrap;
    return wrap;
}
function renderUnavailable(doc, label, ref) {
    var diag = doc.createElement("div");
    diag.className = "simoder-text-muted Body_10_LT_Vmid_Grey";
    diag.textContent = label + " unavailable (" + (ref || "missing source") + ")";
    return diag;
}
/** Render SimCity's `Layouts/GlobalUI/SettingsDropdown.js` (`scrui.cDropDown`, control `241695798`). */
function renderNativeDropdownNode(host, doc, patchId, node, pushEvent) {
    var sourceRef = String(node.source || "Layouts/GlobalUI/SettingsDropdown.js");
    var rawTree = host && host.gameLayouts ? host.gameLayouts[sourceRef] : null;
    var rt = getScruiRoot();
    var opts = Array.isArray(node.options) ? node.options : [];
    if (rt && rawTree) {
        var clone = (0, native_layout_registry_1.cloneMountLayout)(host, rt.scrui.gUIManager, rawTree);
        stripLocaleStringsDeep(clone);
        var hasLabel = typeof node.label === "string" && node.label.length > 0;
        var boxW = typeof node.width === "number" && node.width >= 100 ? Math.round(node.width) : 220;
        var ddSource = clone;
        if (clone.type !== "cDropDown") {
            var findHolder_1 = function (n) {
                if (!n || typeof n !== "object") {
                    return null;
                }
                if (n.controlID === 241696283) {
                    return n;
                }
                var ch = n.children || [];
                for (var i = 0; i < ch.length; i += 1) {
                    var f = findHolder_1(ch[i]);
                    if (f) {
                        return f;
                    }
                }
                return null;
            };
            var holder = findHolder_1(clone);
            if (holder && Array.isArray(holder.children)) {
                holder.left = 0;
                holder.top = 0;
                holder.horizontalPinType = 0;
                holder.width = boxW;
                holder.height = 28;
                var kept = [];
                for (var ci = 0; ci < holder.children.length; ci += 1) {
                    var ch = holder.children[ci];
                    if (!ch || ch.controlID === 241695679) {
                        continue;
                    }
                    if (ch.controlID === 241695798 || ch.type === "cDropDown") {
                        ch.left = 0;
                        ch.top = 1;
                        ch.width = boxW;
                        ch.horizontalPinType = 2;
                        if (Array.isArray(ch.children) && ch.children[0]) {
                            ch.children[0].width = Math.max(40, boxW - 28);
                            ch.children[0].horizontalPinType = 2;
                        }
                    }
                    else if (ch.instanceID === 6) {
                        ch.left = Math.max(20, boxW - 26);
                        ch.top = 6;
                        ch.horizontalPinType = 1;
                    }
                    kept.push(ch);
                }
                holder.children = kept;
                ddSource = holder;
            }
        }
        zeroControlIdsDeep(ddSource, { 241695679: true, 241695798: true, 246636721: true });
        ddSource.left = 0;
        ddSource.top = 0;
        ddSource.width = boxW;
        var control = (0, native_layout_registry_1.deserializeGameControl)(rt.scrui, ddSource, rt.parent, sourceRef);
        if (control && control.mRootElement) {
            var ddCtrl_1 = control.mType === "cDropDown" || typeof control.SetItemData === "function"
                ? control
                : (typeof control.FindControlByID === "function" ? control.FindControlByID(241695798) : null);
            var totalW = boxW;
            var totalH = ddSource.height || 28;
            control.SetPosition(0, 0, totalW, totalH);
            if (ddCtrl_1 && typeof ddCtrl_1.SetItemData === "function") {
                var itemLabels = [];
                var selIdx = 0;
                var curVal = node.value !== undefined && node.value !== null ? String(node.value) : "";
                for (var i = 0; i < opts.length; i += 1) {
                    itemLabels.push(String(opts[i].label || opts[i].value || ""));
                    if (String(opts[i].value) === curVal) {
                        selIdx = i;
                    }
                }
                ddCtrl_1.SetItemData(itemLabels);
                if (typeof ddCtrl_1.SetEnabled === "function") {
                    ddCtrl_1.SetEnabled(node.disabled !== true);
                }
                if (itemLabels.length > 0 && typeof ddCtrl_1.SetSelectedIndex === "function") {
                    ddCtrl_1.SetSelectedIndex(selIdx);
                }
                var choiceText = typeof ddCtrl_1.FindControlByID === "function" ? ddCtrl_1.FindControlByID(246636721) : null;
                if (choiceText && typeof choiceText.SetText === "function" && itemLabels[selIdx] !== undefined) {
                    choiceText.SetText(itemLabels[selIdx]);
                }
                var suppressInit_1 = false;
                var origSetSel_1 = ddCtrl_1.SetSelectedIndex;
                ddCtrl_1.SetSelectedIndex = function (idx) {
                    origSetSel_1.call(ddCtrl_1, idx);
                    if (!suppressInit_1 && opts[idx]) {
                        pushEvent(host, patchId, node.action || "change", node.id, String(opts[idx].value));
                    }
                };
                suppressInit_1 = true;
                if (itemLabels.length > 0) {
                    ddCtrl_1.SetSelectedIndex(selIdx);
                }
                suppressInit_1 = false;
                ddCtrl_1.mRootElement.style.pointerEvents = "auto";
                ddCtrl_1.mRootElement.style.cursor = "pointer";
                ddCtrl_1.mRootElement.onclick = function (ev) {
                    if (ev && ev.stopPropagation) {
                        ev.stopPropagation();
                    }
                    if (node.disabled === true) {
                        return;
                    }
                    if (typeof ddCtrl_1.Private_OnClick === "function") {
                        ddCtrl_1.Private_OnClick();
                    }
                };
            }
            var wrap = registerTrackedControl(host, doc, control, totalW, totalH, node.className, sourceRef);
            if (wrap.style) {
                wrap.style.maxWidth = "100%";
                if (!hasLabel) {
                    wrap.style.display = "inline-block";
                    wrap.style.verticalAlign = "middle";
                }
            }
            if (hasLabel) {
                var outer = doc.createElement("div");
                outer.className = "simoder-field";
                if (outer.style) {
                    outer.style.maxWidth = "100%";
                }
                var lbl = doc.createElement("div");
                lbl.className = "simoder-field-label achievementModuleTitle";
                lbl.textContent = String(node.label);
                outer.appendChild(lbl);
                outer.appendChild(wrap);
                return outer;
            }
            return wrap;
        }
    }
    return renderUnavailable(doc, "Dropdown", sourceRef);
}
/** Render SimCity's `Layouts/GlobalUI/SettingsSlider.js` (`242839779` bar + `242839808` knob). */
function findParentWithControlId(node, targetId) {
    if (!node || typeof node !== "object" || !Array.isArray(node.children)) {
        return null;
    }
    for (var i = 0; i < node.children.length; i += 1) {
        var ch = node.children[i];
        if (ch && Number(ch.controlID) === targetId) {
            return node;
        }
        var found = findParentWithControlId(ch, targetId);
        if (found) {
            return found;
        }
    }
    return null;
}
/** @summary Mount the original game slider (`Layouts/GlobalUI/SettingsSlider.js`) and connect drag + keyboard control. */
function renderNativeSliderNode(host, doc, patchId, node, pushEvent) {
    var sourceRef = String(node.source || "Layouts/GlobalUI/SettingsSlider.js");
    var rawTree = host && host.gameLayouts ? host.gameLayouts[sourceRef] : null;
    var rt = getScruiRoot();
    var isDisabled = node.disabled === true;
    var min = typeof node.min === "number" ? node.min : 0;
    var max = typeof node.max === "number" && node.max > min ? node.max : min + 100;
    var step = typeof node.step === "number" && node.step > 0 ? node.step : 1;
    var currentVal = Number(node.value !== undefined && node.value !== null ? node.value : min);
    if (isNaN(currentVal)) {
        currentVal = min;
    }
    currentVal = Math.max(min, Math.min(max, currentVal));
    if (rt && rawTree) {
        var clone = (0, native_layout_registry_1.cloneMountLayout)(host, rt.scrui.gUIManager, rawTree);
        stripLocaleStringsDeep(clone);
        var sliderHolder = findParentWithControlId(clone, 242839779) || clone;
        var barNode = findLayoutNodeById(sliderHolder, 242839779);
        var knobNode = findLayoutNodeById(sliderHolder, 242839808);
        if (Array.isArray(sliderHolder.children) && barNode && knobNode) {
            sliderHolder.children = [barNode, knobNode];
        }
        zeroControlIdsDeep(sliderHolder, { 242839779: true, 242839808: true });
        var trackW_1 = typeof node.width === "number" && node.width >= 60 ? Math.round(node.width) : 195;
        var origBarW = barNode && typeof barNode.width === "number" && barNode.width > 20 ? barNode.width : trackW_1;
        var origBarH = barNode && typeof barNode.height === "number" && barNode.height > 2 ? barNode.height : 11;
        var origKnobW = knobNode && typeof knobNode.width === "number" && knobNode.width > 4 ? knobNode.width : 27;
        var origKnobH = knobNode && typeof knobNode.height === "number" && knobNode.height > 4 ? knobNode.height : 27;
        var wrapH = Math.max(30, origKnobH + 2);
        var barTop = Math.round((wrapH - origBarH) / 2);
        var knobTop_1 = Math.round((wrapH - origKnobH) / 2);
        sliderHolder.left = 0;
        sliderHolder.top = 0;
        sliderHolder.width = origBarW;
        sliderHolder.height = wrapH;
        sliderHolder.horizontalPinType = 0;
        sliderHolder.verticalPinType = 0;
        if (barNode) {
            barNode.left = 0;
            barNode.top = barTop;
            barNode.width = origBarW;
            barNode.height = origBarH;
            barNode.horizontalPinType = 2;
            barNode.verticalPinType = 0;
        }
        if (knobNode) {
            knobNode.left = 0;
            knobNode.top = knobTop_1;
            knobNode.width = origKnobW;
            knobNode.height = origKnobH;
            knobNode.horizontalPinType = 0;
            knobNode.verticalPinType = 0;
        }
        var control_1 = (0, native_layout_registry_1.deserializeGameControl)(rt.scrui, sliderHolder, rt.parent, sourceRef);
        if (control_1 && control_1.mRootElement) {
            control_1.SetPosition(0, 0, trackW_1, wrapH);
            var barCtrl_1 = typeof control_1.FindControlByID === "function" ? control_1.FindControlByID(242839779) : null;
            var knobCtrl_1 = typeof control_1.FindControlByID === "function" ? control_1.FindControlByID(242839808) : null;
            if (barCtrl_1 && typeof barCtrl_1.SetPosition === "function") {
                barCtrl_1.SetPosition(0, barTop, trackW_1, origBarH);
            }
            if (control_1.mRootElement.style) {
                control_1.mRootElement.style.left = "0px";
                control_1.mRootElement.style.top = "0px";
                control_1.mRootElement.style.width = trackW_1 + "px";
                control_1.mRootElement.style.height = wrapH + "px";
            }
            if (barCtrl_1 && barCtrl_1.mRootElement && barCtrl_1.mRootElement.style) {
                barCtrl_1.mRootElement.style.left = "0px";
                barCtrl_1.mRootElement.style.top = barTop + "px";
                barCtrl_1.mRootElement.style.width = trackW_1 + "px";
            }
            var knobW_1 = knobCtrl_1 && typeof knobCtrl_1.mWidth === "number" && knobCtrl_1.mWidth > 4 ? knobCtrl_1.mWidth : origKnobW;
            var knobH_1 = knobCtrl_1 && typeof knobCtrl_1.mHeight === "number" && knobCtrl_1.mHeight > 4 ? knobCtrl_1.mHeight : origKnobH;
            var outer = doc.createElement("div");
            outer.className = (0, cva_1.cx)("simoder-field", node.className);
            if (outer.style) {
                outer.style.maxWidth = "100%";
                outer.style.textAlign = "left";
            }
            var labelEl_1 = null;
            if (node.label) {
                labelEl_1 = doc.createElement("div");
                labelEl_1.className = "simoder-field-label achievementModuleTitle";
                labelEl_1.textContent = String(node.label) + ": " + String(currentVal);
                outer.appendChild(labelEl_1);
            }
            var wrap_1 = registerTrackedControl(host, doc, control_1, trackW_1, wrapH, undefined, sourceRef);
            if (wrap_1.style) {
                wrap_1.style.pointerEvents = "auto";
                wrap_1.style.cursor = isDisabled ? "default" : "pointer";
            }
            control_1.mRootElement.style.pointerEvents = "auto";
            control_1.mRootElement.style.cursor = isDisabled ? "default" : "pointer";
            if (wrap_1.setAttribute) {
                wrap_1.setAttribute("role", "slider");
                wrap_1.setAttribute("aria-valuemin", String(min));
                wrap_1.setAttribute("aria-valuemax", String(max));
                wrap_1.setAttribute("aria-valuenow", String(currentVal));
                wrap_1.setAttribute("tabindex", isDisabled ? "-1" : "0");
            }
            if (typeof (knobCtrl_1 === null || knobCtrl_1 === void 0 ? void 0 : knobCtrl_1.SetEnabled) === "function") {
                knobCtrl_1.SetEnabled(!isDisabled);
            }
            (0, slider_drag_1.attachLiveSliderBehavior)({
                host: host,
                doc: doc,
                patchId: patchId,
                sliderId: node.id || "slider",
                action: node.action || "change",
                min: min,
                max: max,
                step: step,
                initialValue: currentVal,
                disabled: isDisabled,
                fallbackTrackWidth: trackW_1,
                fallbackKnobWidth: knobW_1,
                interactiveEl: wrap_1,
                getTrackRect: function () {
                    var measureEl = (barCtrl_1 && barCtrl_1.mRootElement) || control_1.mRootElement || wrap_1;
                    return typeof measureEl.getBoundingClientRect === "function"
                        ? measureEl.getBoundingClientRect()
                        : { left: 0, width: trackW_1 };
                },
                getKnobWidth: function () {
                    var knobRect = knobCtrl_1 && knobCtrl_1.mRootElement && typeof knobCtrl_1.mRootElement.getBoundingClientRect === "function"
                        ? knobCtrl_1.mRootElement.getBoundingClientRect()
                        : null;
                    return knobRect ? knobRect.width : knobW_1;
                },
                syncVisual: function (val) {
                    var ratio = max > min ? Math.max(0, Math.min(1, (val - min) / (max - min))) : 0;
                    var knobX = Math.round(ratio * Math.max(1, trackW_1 - knobW_1));
                    if (knobCtrl_1 && typeof knobCtrl_1.SetPosition === "function") {
                        knobCtrl_1.SetPosition(knobX, knobTop_1, knobW_1, knobH_1);
                    }
                    if (knobCtrl_1 && knobCtrl_1.mRootElement && knobCtrl_1.mRootElement.style) {
                        knobCtrl_1.mRootElement.style.left = knobX + "px";
                        knobCtrl_1.mRootElement.style.top = knobTop_1 + "px";
                    }
                    if (labelEl_1) {
                        labelEl_1.textContent = String(node.label) + ": " + String(val);
                    }
                    if (wrap_1.setAttribute) {
                        wrap_1.setAttribute("aria-valuenow", String(val));
                    }
                },
                pushEvent: pushEvent,
            });
            outer.appendChild(wrap_1);
            return outer;
        }
    }
    return (0, native_layout_registry_1.nativeControlUnavailable)(doc, node.id, sourceRef, !rawTree ? "resource missing" : (!rt ? "scrui runtime unavailable" : "scrui mount failed"));
}
function findLayoutNodeById(node, targetId) {
    if (!node || typeof node !== "object") {
        return null;
    }
    if (Number(node.controlID) === targetId || Number(node.id) === targetId) {
        return node;
    }
    var kids = Array.isArray(node.children) ? node.children : [];
    for (var i = 0; i < kids.length; i += 1) {
        var found = findLayoutNodeById(kids[i], targetId);
        if (found) {
            return found;
        }
    }
    return null;
}
/** @summary Mount the original game checkbox and connect its activation. */
function renderNativeCheckboxNode(host, doc, patchId, node, pushEvent) {
    var sourceRef = String(node.source || "Layouts/GlobalUI/SettingsCheckbox.js");
    var rawTree = host && host.gameLayouts ? host.gameLayouts[sourceRef] : null;
    var rt = getScruiRoot();
    var isChecked = node.checked === true;
    var isDisabled = node.disabled === true;
    if (rt && rawTree) {
        var clone = (0, native_layout_registry_1.cloneMountLayout)(host, rt.scrui.gUIManager, rawTree);
        stripLocaleStringsDeep(clone);
        var cbTree = findLayoutNodeById(clone, 242995460) || clone;
        zeroControlIdsDeep(cbTree, { 242995460: true });
        cbTree.left = 0;
        cbTree.top = 0;
        cbTree.width = 25;
        cbTree.height = 25;
        delete cbTree.horizontalPinType;
        delete cbTree.verticalPinType;
        var control = (0, native_layout_registry_1.deserializeGameControl)(rt.scrui, cbTree, rt.parent);
        if (control && control.mRootElement) {
            if (typeof control.SetPosition === "function") {
                control.SetPosition(0, 0, 25, 25);
            }
            var cbCtrl_1 = typeof control.FindControlByID === "function"
                ? (control.FindControlByID(242995460) || control)
                : control;
            if (typeof cbCtrl_1.SetEnabled === "function") {
                cbCtrl_1.SetEnabled(!isDisabled);
            }
            if (typeof cbCtrl_1.SetSelected === "function") {
                cbCtrl_1.SetSelected(isChecked);
            }
            var outer = doc.createElement("div");
            outer.className = "simoder-field simoder-checkbox-row" + (node.className ? " " + String(node.className) : "");
            if (outer.style) {
                if (typeof node.width === "number" && node.width > 60) {
                    outer.style.width = node.width + "px";
                }
                outer.style.maxWidth = "100%";
                outer.style.cursor = isDisabled ? "default" : "pointer";
            }
            var labelText = String(node.label || "");
            var lblSpan = doc.createElement("span");
            lblSpan.className = "simoder-checkbox-label achievementModuleTitle";
            lblSpan.textContent = labelText;
            outer.appendChild(lblSpan);
            var cbWrap = registerTrackedControl(host, doc, control, 25, 25, undefined, sourceRef);
            if (cbWrap.style) {
                cbWrap.style.position = labelText ? "absolute" : "relative";
                if (labelText) {
                    cbWrap.style.right = "4px";
                    cbWrap.style.top = "50%";
                    cbWrap.style.marginTop = "-12px";
                }
                cbWrap.style.display = "inline-block";
                cbWrap.style.width = "25px";
                cbWrap.style.height = "25px";
            }
            var toggle = function (ev) {
                if (ev && ev.stopPropagation) {
                    ev.stopPropagation();
                }
                if (isDisabled) {
                    return;
                }
                isChecked = !isChecked;
                (0, scrui_adapter_1.playSoundById)("play_clickd");
                if (typeof cbCtrl_1.SetSelected === "function") {
                    cbCtrl_1.SetSelected(isChecked);
                }
                pushEvent(host, patchId, node.action || "change", node.id, String(isChecked));
            };
            control.mRootElement.style.pointerEvents = "auto";
            control.mRootElement.style.cursor = isDisabled ? "default" : "pointer";
            control.mRootElement.onclick = toggle;
            outer.onclick = toggle;
            outer.appendChild(cbWrap);
            return outer;
        }
    }
    return renderUnavailable(doc, "Checkbox", sourceRef);
}
/** Render SimCity's `Layouts/Region/ProgressBar_horizontal.js` (`242323479` moving fill bar). */
function renderNativeProgressNode(host, doc, node) {
    var sourceRef = String(node.source || "Layouts/Region/ProgressBar_horizontal.js");
    var rawTree = host && host.gameLayouts ? host.gameLayouts[sourceRef] : null;
    var rt = getScruiRoot();
    var pMin = typeof node.min === "number" ? node.min : 0;
    var pMax = typeof node.max === "number" && node.max > pMin ? node.max : pMin + 100;
    var pCur = Number(node.value !== undefined && node.value !== null ? node.value : pMin);
    if (isNaN(pCur)) {
        pCur = pMin;
    }
    var ratio = Math.max(0, Math.min(1, (pCur - pMin) / (pMax - pMin)));
    var pct = Math.round(ratio * 100);
    var outer = doc.createElement("div");
    outer.className = (0, cva_1.cx)("simoder-field", node.className);
    if (node.label) {
        var lbl = doc.createElement("div");
        lbl.className = "simoder-field-label achievementModuleTitle";
        lbl.textContent = String(node.label) + " (" + pct + "%)";
        outer.appendChild(lbl);
    }
    if (rt && rawTree) {
        var clone = (0, native_layout_registry_1.cloneMountLayout)(host, rt.scrui.gUIManager, rawTree);
        stripLocaleStringsDeep(clone);
        zeroControlIdsDeep(clone, { 242323479: true });
        clone.left = 0;
        clone.top = 0;
        var barW = typeof node.width === "number" && node.width > 60 ? node.width : 260;
        var barH = 20;
        clone.width = barW;
        clone.height = barH;
        var control = (0, native_layout_registry_1.deserializeGameControl)(rt.scrui, clone, rt.parent);
        if (control && control.mRootElement) {
            control.SetPosition(0, 0, barW, barH);
            if (control.mChildren && control.mChildren[0] && typeof control.mChildren[0].SetPosition === "function") {
                control.mChildren[0].SetPosition(0, 0, barW, 15);
            }
            var fillCtrl = typeof control.FindControlByID === "function" ? control.FindControlByID(242323479) : null;
            if (fillCtrl && typeof fillCtrl.SetPosition === "function") {
                fillCtrl.SetPosition(0, 0, Math.max(0, Math.round(barW * ratio)), 15);
            }
            outer.appendChild(registerTrackedControl(host, doc, control, barW, barH, undefined, sourceRef));
            return outer;
        }
    }
    outer.appendChild(renderUnavailable(doc, "ProgressBar", sourceRef));
    return outer;
}
  },
  "./reconciler/scrui-layout": function(exports, module, require) {
"use strict";
/**
 * SimCity `.layout` (`UiNodeKind::GameLayout`) & native `window.scrui.cControlBase.Deserialize`
 * renderer.
 * Strict ES5 compatible.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderGameLayoutNode = renderGameLayoutNode;
var native_layout_registry_1 = require("./native-layout-registry");
var cva_1 = require("../utils/cva");
function stripLocaleRefsDeep(node) {
    if (!node || typeof node !== "object") {
        return;
    }
    delete node.localeString;
    delete node.tooltipLocaleString;
    delete node.placeholderLocaleString;
    var kids = node.children || [];
    for (var i = 0; i < kids.length; i += 1) {
        stripLocaleRefsDeep(kids[i]);
    }
}
function measureTextWidthPx(doc, text) {
    if (!text) {
        return 0;
    }
    try {
        var canvas = doc.createElement("canvas");
        var ctx2d = canvas && canvas.getContext && canvas.getContext("2d");
        if (ctx2d) {
            ctx2d.font = "bold 12px EAAGSimCityStdBk, Arial, Helvetica, sans-serif";
            return Math.ceil(ctx2d.measureText(text).width);
        }
    }
    catch (_e) { }
    return Math.ceil(text.length * 7.5);
}
/**
 * Render a declarative SimCity `.layout` (`UiNodeKind::GameLayout`) inside `outerNode`
 * using `window.scrui.cControlBase.Deserialize`.
 */
function renderGameLayoutNode(host, doc, patchId, outerNode, pushEvent) {
    var layoutRef = String((outerNode && outerNode.value) || "");
    var rawTree = outerNode.__nativeRawTree || (host && host.gameLayouts ? host.gameLayouts[layoutRef] : null);
    if (rawTree) {
        var scrui = typeof window !== "undefined" ? window.scrui : null;
        var mgr = scrui && scrui.gUIManager;
        var anchorTarget = outerNode.anchor && mgr && mgr.FindControlByID && mgr.FindControlByID(outerNode.anchor.target);
        var anchor = anchorTarget ? outerNode.anchor : null;
        var parent_1 = (anchorTarget && anchorTarget.mParentControl) || (mgr && mgr.GetRootWindow && mgr.GetRootWindow());
        if (parent_1 && scrui.cControlBase && typeof scrui.cControlBase.Deserialize === "function") {
            var source = (0, native_layout_registry_1.cloneMountLayout)(host, mgr, rawTree);
            if ((outerNode.label !== undefined && outerNode.label !== null)
                || (outerNode.tooltip !== undefined && outerNode.tooltip !== null)
                || (typeof window !== "undefined" && !("Client" in window))) {
                stripLocaleRefsDeep(source);
            }
            source.controlID = 0;
            var isTreeRow = outerNode.nativeTreeFolder === true || outerNode.nativeTreeItem === true;
            if (isTreeRow && Array.isArray(source.children)) {
                var keptKids = [];
                for (var ci = 0; ci < source.children.length; ci += 1) {
                    var ch = source.children[ci];
                    if (!ch) {
                        continue;
                    }
                    if (ch.type === "cButton" || ch.desiredOpacity === 0) {
                        continue;
                    }
                    keptKids.push(ch);
                }
                source.children = keptKids;
            }
            if (outerNode.nativeTab || isTreeRow) {
                source.buttonType = 1;
            }
            var fullLabel = String(outerNode.label || "") + (outerNode.badge ? " (" + outerNode.badge + ")" : "");
            var srcW = source.width || 120;
            var srcH = source.height || 28;
            var rowH = isTreeRow && outerNode.height > 0 ? outerNode.height : srcH;
            var targetWidth = outerNode.width > 0 ? outerNode.width : srcW;
            if (!outerNode.nativeTab && !isTreeRow && !outerNode.nativeDecor && !outerNode.nativeInput && outerNode.width === undefined && fullLabel) {
                var estW = measureTextWidthPx(doc, fullLabel.toUpperCase()) + 32;
                if (estW > targetWidth) {
                    targetWidth = estW;
                }
            }
            var scale = !isTreeRow && outerNode.height > 0 && srcH > 0 ? outerNode.height / srcH : 1;
            var renderWidth = outerNode.width > 0 ? targetWidth : targetWidth * scale;
            targetWidth = renderWidth / scale;
            var control_1 = (0, native_layout_registry_1.deserializeGameControl)(scrui, source, parent_1, layoutRef);
            if (control_1 && control_1.mRootElement) {
                if (control_1.mRootElement.setAttribute && layoutRef) {
                    control_1.mRootElement.setAttribute("data-simoder-source", layoutRef);
                }
                if (outerNode.className && typeof control_1.GetClassName === "function") {
                    var instanceClasses_1 = String(outerNode.className).replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 256);
                    var nativeClassName_1 = control_1.GetClassName;
                    control_1.GetClassName = function () { return (0, cva_1.cx)(nativeClassName_1.apply(this, arguments), instanceClasses_1); };
                    control_1.mRootElement.className = control_1.GetClassName();
                }
                control_1.SetPosition(0, 0, targetWidth, rowH);
                if (scale !== 1 && typeof control_1.SetScale === "function") {
                    control_1.mRootElement.style.webkitTransformOrigin = "0 0";
                    control_1.SetScale(scale);
                }
                var textControls = [];
                var kids = control_1.mChildren || [];
                for (var i = 0; i < kids.length; i += 1) {
                    if (kids[i] && typeof kids[i].SetText === "function") {
                        textControls.push(kids[i]);
                    }
                }
                var treeLeftPad = (outerNode.nativeTreeFolder || outerNode.hasExpander) ? 24 : 11;
                if (textControls.length === 0 && fullLabel.length > 0 && typeof scrui.cText === "function" && !outerNode.nativeDecor && !outerNode.nativeInput) {
                    var leftPad = isTreeRow ? treeLeftPad : 8;
                    var createdTxt = new scrui.cText(0, leftPad, Math.max(0, Math.round((rowH - 16) / 2)), Math.max(40, srcW - leftPad - 8), 16, control_1);
                    if (typeof createdTxt.SetIgnoreMouse === "function") {
                        createdTxt.SetIgnoreMouse(true);
                    }
                    if (typeof createdTxt.SetTextWrap === "function") {
                        createdTxt.SetTextWrap(false);
                    }
                    if (typeof createdTxt.SetTextOverflowEllipsis === "function") {
                        createdTxt.SetTextOverflowEllipsis(true);
                    }
                    if (typeof createdTxt.SetTextStyle === "function") {
                        createdTxt.SetTextStyle(outerNode.nativeTreeFolder ? "Header_12_Left_Upper" : (isTreeRow ? "Body_Bold_14_Left" : "Head_12_Cr_Vmid_UC"));
                    }
                    textControls.push(createdTxt);
                }
                var text_1 = textControls[0];
                if (text_1 && (outerNode.label !== undefined && outerNode.label !== null || outerNode.badge || outerNode.nativeTab || isTreeRow)) {
                    for (var i = 0; i < textControls.length; i += 1) {
                        textControls[i].SetText(fullLabel);
                        if (outerNode.nativeTab && textControls.length === 2 && typeof textControls[i].SetVisibility === "function") {
                            textControls[i].SetVisibility(outerNode.selected ? i === 0 : i === 1);
                        }
                    }
                    if (isTreeRow) {
                        for (var i = 0; i < textControls.length; i += 1) {
                            var tc = textControls[i];
                            if (typeof tc.SetIgnoreMouse === "function") {
                                tc.SetIgnoreMouse(true);
                            }
                            if (typeof tc.SetTextWrap === "function") {
                                tc.SetTextWrap(false);
                            }
                            if (typeof tc.SetTextOverflowEllipsis === "function") {
                                tc.SetTextOverflowEllipsis(true);
                            }
                            if (typeof tc.SetTextStyle === "function") {
                                tc.SetTextStyle(outerNode.nativeTreeFolder ? "Header_12_Left_Upper" : "Body_Bold_14_Left");
                            }
                            if (typeof tc.SetTextColor === "function") {
                                tc.SetTextColor(outerNode.selected ? "rgb(255, 255, 255)" : (outerNode.nativeTreeFolder ? "rgb(38, 94, 148)" : "rgb(45, 72, 98)"));
                            }
                            if (typeof tc.SetPosition === "function") {
                                tc.SetPosition(treeLeftPad, Math.max(0, Math.round((rowH - 16) / 2)), Math.max(40, srcW - treeLeftPad - 8), 16);
                            }
                            if (typeof tc.SetPinning === "function" && scrui.cControlBase) {
                                tc.SetPinning(scrui.cControlBase.kPinStretch || 2, scrui.cControlBase.kPinLeft || 0);
                            }
                            if (tc.mTextElement && tc.mTextElement.style) {
                                tc.mTextElement.style.textAlign = "left";
                                tc.mTextElement.style.lineHeight = "16px";
                                tc.mTextElement.style.whiteSpace = "nowrap";
                                tc.mTextElement.style.overflow = "hidden";
                                tc.mTextElement.style.textOverflow = "ellipsis";
                            }
                        }
                    }
                    if (!outerNode.nativeTab && !isTreeRow && !outerNode.nativeDecor && !outerNode.nativeInput && outerNode.width === undefined && fullLabel && text_1.mTextElement && window.getComputedStyle) {
                        var canvas = doc.createElement("canvas");
                        var ctx2d = canvas.getContext && canvas.getContext("2d");
                        if (ctx2d) {
                            var cs = window.getComputedStyle(text_1.mTextElement, null);
                            ctx2d.font = [cs.fontStyle || "normal", cs.fontWeight || "normal", cs.fontSize || "12px", cs.fontFamily || "EAAGSimCityStdBk, sans-serif"].join(" ");
                            var measuredText = cs.textTransform === "uppercase" ? fullLabel.toUpperCase()
                                : cs.textTransform === "lowercase" ? fullLabel.toLowerCase() : fullLabel;
                            var measuredW = Math.ceil(ctx2d.measureText(measuredText).width);
                            if (measuredW + 28 > targetWidth) {
                                targetWidth = measuredW + 28;
                            }
                        }
                    }
                    if (!outerNode.nativeTab && !isTreeRow && !outerNode.nativeDecor && !outerNode.nativeInput) {
                        control_1.SetPosition(0, 0, targetWidth, srcH);
                        for (var i = 0; i < textControls.length; i += 1) {
                            var tc = textControls[i];
                            if (typeof tc.SetPinning === "function" && scrui.cControlBase) {
                                tc.SetPinning(scrui.cControlBase.kPinLeft || 0, tc.mVerticalPinType || 0);
                            }
                            if (typeof tc.SetPosition === "function") {
                                tc.SetPosition(6, typeof tc.mTop === "number" ? tc.mTop : Math.max(2, Math.round((srcH - 18) / 2)), Math.max(20, targetWidth - 12), tc.mHeight || 18);
                            }
                            if (tc.mTextElement && tc.mTextElement.style) {
                                tc.mTextElement.style.textAlign = "center";
                                tc.mTextElement.style.width = "100%";
                            }
                        }
                    }
                    if (scale < 1 && text_1.mTextElement && typeof text_1.SetScale === "function" && window.getComputedStyle) {
                        var fontSize = parseFloat(window.getComputedStyle(text_1.mTextElement, null).fontSize || "0");
                        if (fontSize > 0 && fontSize * scale < 10) {
                            text_1.SetScale(10 / (fontSize * scale));
                        }
                    }
                }
                if (typeof control_1.SetEnabled === "function") {
                    control_1.SetEnabled(!outerNode.disabled);
                }
                if ((outerNode.nativeTab || isTreeRow) && typeof control_1.SetSelected === "function") {
                    control_1.SetSelected(outerNode.selected === true);
                }
                if (outerNode.tooltip && typeof control_1.SetTooltipText === "function") {
                    control_1.SetTooltipText(String(outerNode.tooltip));
                }
                var activate = function () {
                    if (outerNode.disabled) {
                        return;
                    }
                    if (outerNode.copyText && typeof window.__simoderCopyText === "function") {
                        window.__simoderCopyText(String(outerNode.copyText));
                    }
                    pushEvent(host, patchId, outerNode.action || "layout_click", outerNode.id, null);
                };
                if (anchor || outerNode.nativeTab) {
                    control_1.RegisterEventCallback(scrui.kMsgTypeButtonClicked, activate);
                }
                host.nativeLayoutControls = host.nativeLayoutControls || [];
                host.nativeLayoutControls.push(control_1);
                control_1.__simoderScale = scale;
                var isActionButton = !outerNode.nativeTab && !isTreeRow && !outerNode.nativeDecor && !outerNode.nativeInput;
                var nativeWrap = doc.createElement("div");
                if (isActionButton) {
                    nativeWrap.className = "simoder-btn";
                    nativeWrap.__simoderTriggerLabel = String(outerNode.label || "");
                    nativeWrap.__simoderTriggerBadge = String(outerNode.badge || "");
                    nativeWrap.__simoderActivate = activate;
                }
                nativeWrap.style.position = "relative";
                nativeWrap.style.width = isTreeRow ? "100%" : (targetWidth * scale) + "px";
                nativeWrap.style.height = (isTreeRow && outerNode.height > 0 ? outerNode.height : (srcH * scale)) + "px";
                nativeWrap.style.pointerEvents = "none";
                if (anchor) {
                    nativeWrap.style.margin = "0";
                }
                nativeWrap.__nativeControl = control_1;
                nativeWrap.__nativeSetText = function (value) {
                    if (text_1 && typeof text_1.SetText === "function") {
                        text_1.SetText(value);
                    }
                };
                nativeWrap.__nativeAnchor = anchor;
                if (!anchor) {
                    nativeWrap.style.display = isTreeRow ? "block" : "inline-block";
                    if (isTreeRow) {
                        control_1.__simoderFillWidth = true;
                        control_1.__simoderFillHeight = true;
                    }
                    control_1.mRootElement.style.pointerEvents = "auto";
                    if (outerNode.nativeDecor) {
                        nativeWrap.style.display = "block";
                        nativeWrap.style.width = "100%";
                        control_1.mRootElement.style.pointerEvents = "none";
                        control_1.__simoderFillWidth = true;
                    }
                    else if (!outerNode.nativeInput && (outerNode.action || outerNode.nativeTab || isTreeRow)) {
                        var trigger_1 = outerNode.nativeTab && typeof control_1.Private_OnClick === "function"
                            ? function () { if (!outerNode.disabled) {
                                control_1.Private_OnClick();
                            } }
                            : activate;
                        control_1.mRootElement.onclick = trigger_1;
                        if (outerNode.action && !outerNode.disabled) {
                            control_1.mRootElement.setAttribute("data-simoder-native-action", outerNode.action);
                        }
                        control_1.mRootElement.setAttribute("role", outerNode.nativeTab ? "tab" : "button");
                        control_1.mRootElement.setAttribute("tabindex", outerNode.disabled ? "-1" : "0");
                        control_1.mRootElement.setAttribute("aria-disabled", outerNode.disabled ? "true" : "false");
                        control_1.mRootElement.onkeydown = function (event) {
                            if (event && (event.keyCode === 13 || event.keyCode === 32)) {
                                if (event.preventDefault) {
                                    event.preventDefault();
                                }
                                trigger_1();
                            }
                        };
                        if (outerNode.nativeTab || isTreeRow) {
                            control_1.mRootElement.onmouseover = function (event) {
                                var from = event && event.relatedTarget;
                                if ((!from || !control_1.mRootElement.contains(from)) && typeof control_1.Private_OnGainFocus === "function") {
                                    control_1.Private_OnGainFocus(null);
                                }
                            };
                            control_1.mRootElement.onmouseout = function (event) {
                                var to = event && event.relatedTarget;
                                if ((!to || !control_1.mRootElement.contains(to)) && typeof control_1.Private_OnLoseFocus === "function") {
                                    control_1.Private_OnLoseFocus(null);
                                }
                            };
                        }
                        if (outerNode.nativeTab) {
                            control_1.mRootElement.setAttribute("aria-selected", outerNode.selected ? "true" : "false");
                            nativeWrap.style.width = (100 / outerNode.tabCount) + "%";
                            control_1.__simoderTabCount = outerNode.tabCount;
                            control_1.__simoderFillWidth = true;
                            control_1.__simoderTabText = outerNode.selected && textControls.length === 2 ? textControls[0] : (textControls[1] || textControls[0]);
                            control_1.__simoderTabLabel = fullLabel;
                        }
                    }
                    else if (outerNode.nativeInput) {
                        nativeWrap.style.display = "block";
                        nativeWrap.style.width = "100%";
                        control_1.__simoderFillWidth = true;
                    }
                    if (control_1.mImageElement && control_1.mImageElement.style) {
                        control_1.mImageElement.style.left = "0px";
                        control_1.mImageElement.style.top = "0px";
                    }
                    nativeWrap.appendChild(control_1.mRootElement);
                    control_1.__simoderModalWrapper = nativeWrap;
                }
                return nativeWrap;
            }
        }
    }
    var manager = typeof window !== "undefined" && window.scrui && window.scrui.gUIManager;
    var runtime = typeof window !== "undefined" && window.scrui;
    var reason = !rawTree ? "resource missing" :
        !manager || !runtime.cControlBase || typeof runtime.cControlBase.Deserialize !== "function" ?
            "scrui runtime unavailable" : "scrui mount failed";
    return (0, native_layout_registry_1.nativeControlUnavailable)(doc, outerNode.id, layoutRef, reason);
}
  },
  "./reconciler/scrui-tree": function(exports, module, require) {
"use strict";
/**
 * Native SimCity collapsible folder headers (`0x99664CD5#240602255` `FE_Accordion_*` + `icn_arrow_expand.png`)
 * and selectable tree/drawer items (`0x21B0EFBC#246360711` `Tab_Btm_*_Rounded`)
 * instantiated via `window.scrui.cControlBase.Deserialize`.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderTreeFolderNode = renderTreeFolderNode;
exports.renderTreeItemNode = renderTreeItemNode;
var cva_1 = require("../utils/cva");
var scrui_layout_1 = require("./scrui-layout");
/** Render a collapsible folder row + nested child container for `NavigationDrawer` and trees. */
function renderTreeFolderNode(host, doc, patchId, node, renderChild, pushEvent) {
    var expanded = node.checked !== false;
    var depth = typeof node.min === "number" && node.min > 0 ? node.min : 0;
    var indentPx = Math.min(depth * 10, 70);
    var sourceRef = String(node.source || "0x99664CD5#240602255");
    var wrap = doc.createElement("div");
    wrap.className = (0, cva_1.cx)("simoder-tree-folder", node.className);
    if (wrap.style) {
        wrap.style.marginLeft = indentPx + "px";
    }
    var rowWrap = doc.createElement("div");
    rowWrap.className = "simoder-tree-folder-header";
    if (rowWrap.style) {
        rowWrap.style.position = "relative";
        rowWrap.style.height = "26px";
        rowWrap.style.marginBottom = "3px";
    }
    var headerBtn = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, {
        value: sourceRef,
        tone: "native",
        nativeTreeFolder: true,
        selected: false,
        id: node.id,
        label: node.label || node.text || "",
        badge: node.badge,
        height: 26,
        action: node.action || "tree_toggle",
    }, pushEvent);
    rowWrap.appendChild(headerBtn);
    wrap.appendChild(rowWrap);
    if (expanded && Array.isArray(node.children) && node.children.length > 0) {
        var kidsWrap = doc.createElement("div");
        kidsWrap.className = "simoder-tree-children";
        for (var i = 0; i < node.children.length; i += 1) {
            kidsWrap.appendChild(renderChild(node.children[i]));
        }
        wrap.appendChild(kidsWrap);
    }
    return wrap;
}
/** Render a selectable `0x21B0EFBC#246360711` leaf/component row with optional subpage toggle. */
function renderTreeItemNode(host, doc, patchId, node, renderChild, pushEvent) {
    var active = node.checked === true;
    var depth = typeof node.min === "number" && node.min > 0 ? node.min : 0;
    var indentPx = Math.min(depth * 10, 80);
    var hasSubItems = Array.isArray(node.children) && node.children.length > 0;
    var subExpanded = node.minimizable !== false;
    var sourceRef = String(node.source || "0x21B0EFBC#246360711");
    var wrap = doc.createElement("div");
    wrap.className = (0, cva_1.cx)("simoder-tree-item-wrap", active ? "simoder-tree-item-active" : undefined, node.className);
    if (wrap.style) {
        wrap.style.marginLeft = indentPx + "px";
        wrap.style.marginBottom = "2px";
    }
    var row = doc.createElement("div");
    row.className = "simoder-tree-item-row";
    if (row.style) {
        row.style.position = "relative";
        row.style.height = "26px";
    }
    var itemBtn = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, {
        value: sourceRef,
        tone: "native",
        nativeTreeItem: true,
        hasExpander: hasSubItems,
        selected: active,
        disabled: node.disabled === true,
        id: node.id,
        label: node.label || node.text || "",
        badge: node.badge,
        tooltip: node.tooltip || node.label,
        height: 26,
        action: node.action || "nav_select",
    }, pushEvent);
    row.appendChild(itemBtn);
    wrap.appendChild(row);
    if (hasSubItems && node.placeholder !== node.action) {
        // @summary Mount the game's accordion control for a separate examples action.
        wrap.appendChild((0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, {
            value: "0x99664CD5#240602255",
            tone: "native",
            nativeTreeFolder: true,
            id: node.id,
            label: subExpanded ? "Collapse examples" : "Expand examples",
            tooltip: subExpanded ? "Collapse examples" : "Expand examples",
            action: node.placeholder || "tree_toggle_sub",
        }, function (eventHost, eventPatch, action, id) {
            pushEvent(eventHost, eventPatch, action, id, String(!subExpanded));
        }));
    }
    if (hasSubItems && subExpanded) {
        var kidsWrap = doc.createElement("div");
        kidsWrap.className = "simoder-tree-sub-children";
        for (var i = 0; i < node.children.length; i += 1) {
            kidsWrap.appendChild(renderChild(node.children[i]));
        }
        wrap.appendChild(kidsWrap);
    }
    return wrap;
}
  },
  "./reconciler/split-stage": function(exports, module, require) {
"use strict";
/**
 * EAWebKit-2011-safe `SplitView` (NavigationDrawer + Workspace) and `PreviewStage`
 * backed by SimCity `Panel_Background_AllRounded` and `Panel_Recessed_Background` surfaces.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.preserveSplitDrawerScroll = preserveSplitDrawerScroll;
exports.renderSplitViewNode = renderSplitViewNode;
exports.renderPreviewStageNode = renderPreviewStageNode;
/**
 * @summary Capture named SplitView drawer, content, and TreeTable scroll offsets before reconciliation.
 * @returns A function that restores the offsets on the newly mounted containers.
 */
function preserveSplitDrawerScroll(doc) {
    var selectors = [
        { attr: "data-simoder-split-drawer", sel: "[data-simoder-split-drawer]" },
        { attr: "data-simoder-split-content", sel: "[data-simoder-split-content]" },
        { attr: "data-simoder-treetable-body", sel: "[data-simoder-treetable-body]" },
    ];
    var saved = [];
    for (var s = 0; s < selectors.length; s += 1) {
        var entry = selectors[s];
        var offsets = Object.create(null);
        var nodes = doc.querySelectorAll(entry.sel);
        for (var i = 0; i < nodes.length; i += 1) {
            var el = nodes[i];
            var key = el.getAttribute(entry.attr);
            if (!key)
                continue;
            offsets[key] = el.clientHeight > 0 ? el.scrollTop : (el.hiddenScrollTop || 0);
        }
        saved.push({ attr: entry.attr, sel: entry.sel, offsets: offsets });
    }
    return function () {
        for (var s = 0; s < saved.length; s += 1) {
            var entry = saved[s];
            var mounted = doc.querySelectorAll(entry.sel);
            for (var i = 0; i < mounted.length; i += 1) {
                var el = mounted[i];
                var key = el.getAttribute(entry.attr);
                if (!key || entry.offsets[key] === undefined)
                    continue;
                el.hiddenScrollTop = entry.offsets[key];
                if (el.clientHeight > 0)
                    el.scrollTop = entry.offsets[key];
            }
        }
    };
}
/** @summary Render a SplitView with sharp Launcher surfaces and a drawer identified by its patch and node IDs. */
function renderSplitViewNode(doc, node, patchId, renderChild) {
    var collapsed = node && node.checked === true;
    var drawerW = typeof (node === null || node === void 0 ? void 0 : node.width) === "number" && node.width > 140 ? node.width : 280;
    var root = doc.createElement("div");
    root.className = "simoder-split-view Panel_Background_AllSharp simoder-sharp-surface" + (collapsed ? " simoder-split-collapsed" : "");
    if (root.style) {
        root.style.width = "100%";
        root.style.height = "100%";
    }
    var drawerWrap = doc.createElement("div");
    drawerWrap.className = "simoder-split-drawer-wrap Panel_Recessed_Background simoder-sharp-surface";
    if (node && node.id) {
        drawerWrap.setAttribute("data-simoder-split-drawer", JSON.stringify([patchId, node.id]));
    }
    if (drawerWrap.style) {
        drawerWrap.style.width = drawerW + "px";
        drawerWrap.style.display = collapsed ? "none" : "block";
    }
    var contentWrap = doc.createElement("div");
    contentWrap.className = "simoder-split-content-wrap Panel_Background_AllSharp simoder-sharp-surface";
    if (node && node.id) {
        contentWrap.setAttribute("data-simoder-split-content", JSON.stringify([patchId, node.id]));
    }
    if (contentWrap.style) {
        contentWrap.style.left = (collapsed ? 0 : drawerW) + "px";
    }
    var children = (node && node.children) || [];
    if (children[0]) {
        drawerWrap.appendChild(renderChild(children[0]));
    }
    if (children[1]) {
        contentWrap.appendChild(renderChild(children[1]));
    }
    for (var i = 2; i < children.length; i += 1) {
        contentWrap.appendChild(renderChild(children[i]));
    }
    root.appendChild(drawerWrap);
    root.appendChild(contentWrap);
    return root;
}
function renderPreviewStageNode(doc, node, renderChild) {
    var tone = node && typeof node.tone === "string" ? node.tone : "light";
    var stageCls = tone === "dark"
        ? "simoder-preview-stage Panel_Recessed_Background simoder-preview-stage-dark"
        : (tone === "contrast" || tone === "grid"
            ? "simoder-preview-stage Panel_Recessed_Background simoder-preview-stage-contrast"
            : "simoder-preview-stage BuildingRollover_Background_White");
    var hostEl = doc.createElement("div");
    hostEl.className = stageCls;
    var children = (node && node.children) || [];
    var inner = doc.createElement("div");
    inner.className = "simoder-stage-canvas";
    if (inner.style) {
        inner.style.position = "relative";
        inner.style.fontFamily = "EAAGSimCityStdBk, Arial, Helvetica, sans-serif";
    }
    for (var i = 0; i < children.length; i += 1) {
        inner.appendChild(renderChild(children[i]));
    }
    hostEl.appendChild(inner);
    return hostEl;
}
  },
  "./reconciler/tabs": function(exports, module, require) {
"use strict";
/**
 * Native SimCity `Tabs` renderer (`PaletteTab` `0xBA64B338#204051110` + `PaletteTabStrip`
 * `0xE99FFF56#5` and `HorizontalTab` `0x14AB4FC4#242222015`) backed strictly by `.layout` / `window.scrui`.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderNativeTabsNode = renderNativeTabsNode;
var scrui_layout_1 = require("./scrui-layout");
function findInstance(tree, id) {
    if (!tree || typeof tree !== "object") {
        return null;
    }
    if (String(tree.instanceID) === id) {
        return tree;
    }
    var nested = tree.children || [];
    for (var i = 0; i < nested.length; i += 1) {
        var found = findInstance(nested[i], id);
        if (found) {
            return found;
        }
    }
    return null;
}
function renderNativeTabsNode(host, doc, patchId, node, renderChild, pushEvent) {
    var el = doc.createElement("div");
    el.className = "simoder-tabs";
    var tabBar = doc.createElement("div");
    tabBar.className = "simoder-tab-bar";
    tabBar.setAttribute("role", "tablist");
    var tabItems = tabBar;
    var tabBody = doc.createElement("div");
    tabBody.className = "simoder-tab-body";
    var children = (node && node.children) || [];
    var tabs = [];
    var background = null;
    for (var i = 0; i < children.length; i += 1) {
        if (children[i] && children[i].kind === "game_layout" && children[i].id === "__simoder_tab_background") {
            background = children[i];
        }
        else {
            tabs.push(children[i]);
        }
    }
    var tabSource = (node && node.source) || "0xBA64B338#204051110";
    if (background && host && host.gameLayouts && host.gameLayouts[background.value]) {
        var original = findInstance(host.gameLayouts[background.value], String(background.label));
        if (original) {
            var decor = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, { value: background.value, tone: "native", nativeDecor: true, __nativeRawTree: original }, pushEvent);
            tabBar.style.position = "relative";
            decor.style.position = "absolute";
            decor.style.left = "0";
            decor.style.top = "0";
            decor.style.height = "100%";
            decor.style.pointerEvents = "none";
            decor.style.overflow = "hidden";
            decor.style.borderRadius = "14px";
            decor.style.webkitBorderRadius = "14px";
            decor.style.opacity = "0.35";
            var backgroundControl = decor.__nativeControl;
            if (backgroundControl) {
                backgroundControl.__simoderFillHeight = true;
                backgroundControl.mRootElement.style.webkitBorderRadius = "14px";
                backgroundControl.mRootElement.style.overflow = "hidden";
            }
            tabBar.appendChild(decor);
            tabBar.style.padding = "3px 0";
            tabItems = doc.createElement("div");
            tabItems.style.position = "relative";
            tabItems.style.margin = "0 6px";
            tabBar.appendChild(tabItems);
        }
    }
    var activeId = (node && node.value) || (tabs[0] && tabs[0].id) || "";
    var activeTab = tabs[0] || null;
    for (var i = 0; i < tabs.length; i += 1) {
        if (tabs[i] && tabs[i].id === activeId) {
            activeTab = tabs[i];
        }
    }
    for (var i = 0; i < tabs.length; i += 1) {
        var tn = tabs[i];
        if (!tn) {
            continue;
        }
        var isActive = tn === activeTab;
        var nativeTab = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, {
            value: tabSource,
            tone: "native",
            nativeTab: true,
            height: 28,
            tabCount: tabs.length,
            selected: isActive,
            id: tn.id,
            label: tn.label || tn.id || ("Tab " + (i + 1)),
            badge: tn.badge,
            action: (node && node.action) || tn.action || "switch_tab",
        }, function (eventHost, eventPatch, eventAction, targetId) {
            pushEvent(eventHost, eventPatch, eventAction, targetId, targetId);
        });
        tabItems.appendChild(nativeTab);
    }
    el.appendChild(tabBar);
    if (activeTab && activeTab.children) {
        for (var i = 0; i < activeTab.children.length; i += 1) {
            tabBody.appendChild(renderChild(activeTab.children[i]));
        }
    }
    el.appendChild(tabBody);
    return el;
}
  },
  "./reconciler/widgets": function(exports, module, require) {
"use strict";
/**
 * Declarative widget DOM renderer for `Simoder-Base` (strict ES5 compatible, no raw HTML,
 * zero custom imitations — every control delegates to genuine SimCity `.layout` / `scrui`).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderDeclarativeNode = renderDeclarativeNode;
var scrui_adapter_1 = require("../scrui-adapter");
var drawable_1 = require("./drawable");
var scrui_forms_1 = require("./scrui-forms");
var scrui_layout_1 = require("./scrui-layout");
var scrui_tree_1 = require("./scrui-tree");
var split_stage_1 = require("./split-stage");
var tabs_1 = require("./tabs");
var index_1 = require("../custom/index");
var DEFAULT_STANDARD_BUTTON = "0x17A4BA99#241725112";
var DEFAULT_CONFIRM_BUTTON = "0x0BDF6A39#250014816";
var DEFAULT_DANGER_BUTTON = "0x0BDF6A39#250014817";
var DEFAULT_TEXT_INPUT = "0x3C432A3C#226152775";
function appendSafeClassName(el, rawClassName) {
    if (!el || typeof rawClassName !== "string" || !rawClassName) {
        return;
    }
    var safe = rawClassName.replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 256).replace(/^\s+|\s+$/g, "");
    if (safe) {
        el.className = (el.className ? el.className + " " : "") + safe;
    }
}
function toCssProperty(prop) {
    return String(prop || "").replace(/([A-Z])/g, function (_m, ch) {
        return "-" + ch.toLowerCase();
    });
}
function applySafeStyle(el, rawStyle) {
    if (!el || !el.style || !rawStyle || typeof rawStyle !== "object") {
        return;
    }
    var keys = Object.keys(rawStyle);
    for (var i = 0; i < keys.length && i < 32; i += 1) {
        var key = keys[i];
        if (!/^[A-Za-z][A-Za-z0-9-]{0,63}$/.test(key)) {
            continue;
        }
        var val = rawStyle[key];
        if (val === undefined || val === null) {
            continue;
        }
        var str = typeof val === "number" ? String(val) + "px" : String(val);
        if (!str || str.length > 128 || /[;{}<>]/.test(str) || /url\(|expression\(|javascript:|@import/i.test(str)) {
            continue;
        }
        var cssProp = toCssProperty(key);
        if (typeof el.style.setProperty === "function") {
            el.style.setProperty(cssProp, str, "");
        }
        else {
            el.style[key] = str;
        }
    }
}
function isIconButtonNode(kind, node) {
    if (kind === "icon_button") {
        return true;
    }
    if (kind !== "button" || !node) {
        return false;
    }
    if (node.tone === "icon" || node.tone === "icon-inline" || node.tone === "minimize" || node.tone === "minimize-inline") {
        return true;
    }
    if (node.icon && !node.label) {
        return true;
    }
    return false;
}
function resolveButtonSource(node) {
    if (node && typeof node.source === "string" && node.source.length > 0) {
        return node.source;
    }
    if (node && typeof node.value === "string" && node.value.length > 0) {
        return node.value;
    }
    var tone = node && typeof node.tone === "string" ? node.tone : "";
    if (tone === "danger") {
        return DEFAULT_DANGER_BUTTON;
    }
    if (tone === "primary" || tone === "confirm") {
        return DEFAULT_CONFIRM_BUTTON;
    }
    return DEFAULT_STANDARD_BUTTON;
}
/** @summary Render a node with the event writer captured by its owning patch. */
function renderDeclarativeNode(host, doc, patchId, node, pushEvent) {
    var kind = (node && node.kind) || "panel";
    var el;
    var childHost = null;
    var footerHost = null;
    var skipDefaultChildren = false;
    var customMatch = (0, index_1.renderCustomWidgetNode)(host, doc, patchId, node, function (childNode) {
        return renderDeclarativeNode(host, doc, patchId, childNode, pushEvent);
    }, pushEvent);
    if (customMatch) {
        el = customMatch.el;
        skipDefaultChildren = customMatch.skipDefaultChildren;
    }
    else if (kind === "panel" && node && node.tone === "tree_folder") {
        skipDefaultChildren = true;
        el = (0, scrui_tree_1.renderTreeFolderNode)(host, doc, patchId, node, function (childNode) {
            return renderDeclarativeNode(host, doc, patchId, childNode, pushEvent);
        }, pushEvent);
    }
    else if (kind === "panel" && node && node.tone === "tree_item") {
        skipDefaultChildren = true;
        el = (0, scrui_tree_1.renderTreeItemNode)(host, doc, patchId, node, function (childNode) {
            return renderDeclarativeNode(host, doc, patchId, childNode, pushEvent);
        }, pushEvent);
    }
    else if (isIconButtonNode(kind, node)) {
        var tone = String(node.tone || "");
        var inferredVariant = node.variant ||
            (tone.indexOf("minimize") === 0 || node.icon === "minimize"
                ? "minimize"
                : tone.indexOf("close") === 0 || node.icon === "close"
                    ? "close"
                    : "custom");
        var inferredPlacement = node.placement ||
            (tone === "icon" || tone === "minimize" || tone === "close" ? "top-right" : undefined);
        if (inferredVariant === "custom") {
            el = (0, index_1.renderCustomRoundButtonNode)(host, doc, patchId, node, function (childNode) {
                return renderDeclarativeNode(host, doc, patchId, childNode, pushEvent);
            }, pushEvent);
        }
        else {
            el = (0, scrui_adapter_1.createNativeIconButton)(host, doc, {
                variant: inferredVariant,
                icon: node.icon || null,
                shape: node.shape,
                size: node.size,
                placement: inferredPlacement,
                disabled: node.disabled === true,
                tooltip: node.tooltip || null,
                className: node.className || null,
                onActivate: function () {
                    pushEvent(host, patchId, node.action || "click", node.id || "icon_btn", null);
                },
            });
        }
    }
    else if (kind === "button" && (node.tone === "close" || node.tone === "close-inline")) {
        el = (0, scrui_adapter_1.createNativeCloseButton)(host, doc, {
            inline: node.tone === "close-inline",
            disabled: node.disabled === true,
            tooltip: node.tooltip || null,
            className: node.className || null,
            onActivate: function () {
                pushEvent(host, patchId, node.action || "close", node.id || "close_btn", null);
            },
        });
    }
    else if (kind === "button" || kind === "toolbar_button") {
        el = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, {
            value: resolveButtonSource(node),
            tone: "native",
            id: node.id,
            label: node.label,
            badge: node.badge,
            action: node.action || "click",
            tooltip: node.tooltip,
            disabled: node.disabled === true,
            width: node.width,
            height: node.height,
            anchor: node.anchor,
            copyText: node.text,
            className: node.className,
        }, pushEvent);
    }
    else if (kind === "toggle" || kind === "checkbox") {
        el = (0, scrui_forms_1.renderNativeCheckboxNode)(host, doc, patchId, node, pushEvent);
    }
    else if (kind === "select") {
        el = (0, scrui_forms_1.renderNativeDropdownNode)(host, doc, patchId, node, pushEvent);
    }
    else if (kind === "slider") {
        el = (0, scrui_forms_1.renderNativeSliderNode)(host, doc, patchId, node, pushEvent);
    }
    else if (kind === "progress") {
        el = (0, scrui_forms_1.renderNativeProgressNode)(host, doc, node);
    }
    else if (kind === "input") {
        el = doc.createElement("div");
        el.className = "simoder-field";
        if (node.label) {
            var lbl = doc.createElement("div");
            lbl.className = "simoder-field-label achievementModuleTitle";
            lbl.textContent = node.label;
            el.appendChild(lbl);
        }
        var inputSource = node.source || DEFAULT_TEXT_INPUT;
        var nativeInput = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, {
            value: inputSource,
            tone: "native",
            nativeInput: true,
            disabled: node.disabled,
            id: node.id,
            width: node.width,
            height: node.height,
        }, pushEvent);
        var nativeControl = nativeInput && nativeInput.__nativeControl;
        var inp_1 = (nativeControl && nativeControl.mTextElement) || null;
        if (inp_1) {
            if (typeof nativeControl.SetMaxLength === "function") {
                nativeControl.SetMaxLength(1024);
            }
            inp_1.disabled = node.disabled === true;
            inp_1.value = node.value || "";
            if (node.placeholder) {
                inp_1.placeholder = node.placeholder;
            }
            var inputTimer_1 = null;
            inp_1.oninput = function () {
                if (typeof setTimeout !== "function") {
                    return;
                }
                if (inputTimer_1 && typeof clearTimeout === "function") {
                    clearTimeout(inputTimer_1);
                }
                inputTimer_1 = setTimeout(function () {
                    pushEvent(host, patchId, node.action || "change", node.id, inp_1.value);
                }, 120);
            };
            var nativeChange_1 = inp_1.onchange;
            inp_1.onchange = function (event) {
                if (nativeChange_1) {
                    nativeChange_1.call(inp_1, event);
                }
                if (inputTimer_1 && typeof clearTimeout === "function") {
                    clearTimeout(inputTimer_1);
                    inputTimer_1 = null;
                }
                pushEvent(host, patchId, node.action || "change", node.id, inp_1.value);
            };
        }
        el.appendChild(nativeInput);
    }
    else if (kind === "split_view") {
        skipDefaultChildren = true;
        el = (0, split_stage_1.renderSplitViewNode)(doc, node, patchId, function (childNode) {
            return renderDeclarativeNode(host, doc, patchId, childNode, pushEvent);
        });
    }
    else if (kind === "preview_stage") {
        skipDefaultChildren = true;
        el = (0, split_stage_1.renderPreviewStageNode)(doc, node, function (childNode) {
            return renderDeclarativeNode(host, doc, patchId, childNode, pushEvent);
        });
    }
    else if (kind === "game_layout") {
        el = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, {
            value: node.value,
            tone: node.tone,
            id: node.id,
            label: node.label,
            badge: node.badge,
            action: node.action,
            tooltip: node.tooltip,
            disabled: node.disabled === true,
            width: node.width,
            height: node.height,
            anchor: node.anchor,
            copyText: node.text,
            className: node.className,
        }, pushEvent);
    }
    else if (kind === "notification_indicator") {
        if (node.source) {
            el = (0, scrui_layout_1.renderGameLayoutNode)(host, doc, patchId, {
                value: node.source,
                tone: "native",
                nativeDecor: true,
                id: node.id,
                label: node.label || node.text || node.badge,
                width: node.width,
                height: node.height,
            }, pushEvent);
        }
        else {
            el = (0, index_1.renderCustomNotificationIndicatorNode)(doc, node);
        }
    }
    else if (kind === "tabs") {
        skipDefaultChildren = true;
        el = (0, tabs_1.renderNativeTabsNode)(host, doc, patchId, node, function (childNode) {
            return renderDeclarativeNode(host, doc, patchId, childNode, pushEvent);
        }, pushEvent);
    }
    else if (kind === "keybind") {
        skipDefaultChildren = true;
        el = (0, index_1.renderCustomKeybindNode)(host, doc, patchId, node, function (childNode) {
            return renderDeclarativeNode(host, doc, patchId, childNode, pushEvent);
        }, pushEvent);
    }
    else if (kind === "divider") {
        el = doc.createElement("div");
        el.className = "simoder-divider HUD_Palette_Divider";
    }
    else if (kind === "badge") {
        el = doc.createElement("span");
        el.className = "simoder-badge" + (node.tone === "primary" ? " simoder-badge-ok" : (node.tone === "muted" ? " simoder-badge-muted" : ""));
        el.textContent = node.label || node.text || "";
    }
    else if (kind === "text") {
        var isSelectable = node.selectable === true || node.tone === "code";
        el = doc.createElement("div");
        el.className = (node.tone === "muted" ? "simoder-text-muted Body_10_LT_Vmid_Grey"
            : node.tone === "title" ? "simoder-text-title achievementModuleTitle"
                : node.tone === "danger" ? "simoder-text simoder-text-danger"
                    : node.tone === "code" ? "simoder-text simoder-text-code Panel_Recessed_Background"
                        : "simoder-text textPalettePanelinfoTextDark") + (isSelectable ? " simoder-text-selectable" : "");
        el.textContent = node.text || node.label || "";
    }
    else if (kind === "modal" || kind === "window") {
        el = doc.createElement("div");
        var isWindow = kind === "window";
        el.className = (isWindow ? "simoder-window" : "simoder-modal") + " Panel_Background_AllRounded";
        if (!isWindow && el.style) {
            var vw = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
            var vh = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 720;
            if (vw > 0) {
                var modalW = Math.min(620, Math.max(300, vw - 48));
                el.style.width = modalW + "px";
                el.style.left = Math.round((vw - modalW) / 2) + "px";
                el.style.marginLeft = "0";
            }
            if (vh > 0) {
                var modalH = Math.min(520, Math.max(320, vh - 52));
                el.style.height = modalH + "px";
                el.style.top = Math.round((vh - modalH) / 2) + "px";
                el.style.bottom = "auto";
            }
        }
        var hdrBar = doc.createElement("div");
        hdrBar.className = (isWindow ? "simoder-window-header" : "simoder-modal-header") + " Panel_Header";
        var showClose = isWindow ? (node.closable !== false && !!node.action) : !!node.action;
        if (showClose) {
            var closeEl = (0, scrui_adapter_1.createNativeCloseButton)(host, doc, {
                inline: false,
                disabled: false,
                tooltip: node.tooltip || null,
                onActivate: function () {
                    pushEvent(host, patchId, node.action, "modal_header_close", null);
                },
            });
            if (closeEl.setAttribute) {
                closeEl.setAttribute("data-simoder-target", "modal_header_close");
            }
            hdrBar.appendChild(closeEl);
        }
        var titleSpan = doc.createElement("span");
        var isTitleSelectable = node.selectable === true;
        titleSpan.className = "simoder-modal-title textRegionHeader" + (isTitleSelectable ? " simoder-modal-title-selectable" : "");
        titleSpan.textContent = node.label || "";
        hdrBar.appendChild(titleSpan);
        el.appendChild(hdrBar);
        childHost = doc.createElement("div");
        childHost.className = (isWindow ? "simoder-window-body" : "simoder-modal-body") + " Panel_Background";
        el.appendChild(childHost);
        if (node.minimizable === true) {
            var targetBody_1 = childHost;
            var minEl = (0, scrui_adapter_1.createNativeIconButton)(host, doc, {
                variant: "minimize",
                placement: "top-right",
                className: "simoder-minimize-btn",
                tooltip: "Minimize",
                onActivate: function () {
                    if (targetBody_1 && targetBody_1.style) {
                        var isHidden = targetBody_1.style.display === "none";
                        targetBody_1.style.display = isHidden ? "block" : "none";
                    }
                    pushEvent(host, patchId, "window_minimize", node.id || "window", null);
                },
            });
            hdrBar.appendChild(minEl);
        }
        if (isWindow && el.style) {
            var curX_1 = typeof node.defaultX === "number" ? node.defaultX : 120;
            var curY_1 = typeof node.defaultY === "number" ? node.defaultY : 90;
            el.style.left = curX_1 + "px";
            el.style.top = curY_1 + "px";
            if (typeof node.width === "number" && node.width > 120) {
                el.style.width = node.width + "px";
            }
            if (typeof node.height === "number" && node.height > 80 && childHost.style) {
                childHost.style.maxHeight = Math.max(60, node.height - 40) + "px";
            }
            hdrBar.onmousedown = function (e) {
                var tgt = e ? (e.target || e.srcElement) : null;
                if (tgt && tgt.className && String(tgt.className).indexOf("simoder-close-btn") !== -1) {
                    return;
                }
                if (e && e.preventDefault) {
                    e.preventDefault();
                }
                var startX = e ? e.clientX : 0;
                var startY = e ? e.clientY : 0;
                var origX = curX_1;
                var origY = curY_1;
                var onMove = function (me) {
                    curX_1 = Math.max(0, origX + ((me ? me.clientX : 0) - startX));
                    curY_1 = Math.max(0, origY + ((me ? me.clientY : 0) - startY));
                    el.style.left = curX_1 + "px";
                    el.style.top = curY_1 + "px";
                };
                var onUp = function () {
                    doc.removeEventListener("mousemove", onMove, true);
                    doc.removeEventListener("mouseup", onUp, true);
                };
                doc.addEventListener("mousemove", onMove, true);
                doc.addEventListener("mouseup", onUp, true);
            };
        }
        var mKids = node.children || [];
        var hasFooter = false;
        for (var i = 0; i < mKids.length; i += 1) {
            if (mKids[i] && mKids[i].kind === "row" && mKids[i].tone === "footer") {
                hasFooter = true;
                break;
            }
        }
        if (hasFooter) {
            footerHost = doc.createElement("div");
            footerHost.className = "simoder-modal-footer Panel_Footer";
            el.appendChild(footerHost);
        }
        else if (!isWindow) {
            childHost.className += " simoder-modal-body-nofooter";
        }
    }
    else if (kind === "hud_dock") {
        el = doc.createElement("div");
        el.className = "simoder-hud-dock Palette_tab";
    }
    else if (kind === "icon") {
        var iconSpan = doc.createElement("span");
        iconSpan.className = "simoder-icon";
        if (node.icon && String(node.icon).indexOf("javascript:") === -1) {
            var icImg = doc.createElement("img");
            icImg.src = String(node.icon);
            var iw = typeof node.width === "number" && node.width > 0 ? node.width : 20;
            var ih = typeof node.height === "number" && node.height > 0 ? node.height : 20;
            icImg.style.width = iw + "px";
            icImg.style.height = ih + "px";
            icImg.style.verticalAlign = "middle";
            iconSpan.appendChild(icImg);
        }
        if (node.tooltip && iconSpan.setAttribute) {
            iconSpan.setAttribute("title", String(node.tooltip));
        }
        el = iconSpan;
    }
    else if (kind === "row") {
        el = doc.createElement("div");
        if (node.tone === "window-controls") {
            el.className = "simoder-window-controls";
        }
        else if (node.tone === "pagination-dots") {
            el.className = "simoder-pagination-dots";
            var dOpts = node.options || [];
            var activeDotVal = node.value !== undefined && node.value !== null ? String(node.value) : "0";
            var _loop_1 = function (di) {
                var dVal = String(dOpts[di].value !== undefined ? dOpts[di].value : di);
                var dLbl = String(dOpts[di].label || ("Slide " + (di + 1)));
                var dBtn = doc.createElement("button");
                dBtn.type = "button";
                dBtn.className = "simoder-dot-btn" + (dVal === activeDotVal ? " simoder-dot-btn-active" : "");
                dBtn.setAttribute("aria-label", dLbl);
                dBtn.setAttribute("title", dLbl);
                (function (capturedVal) {
                    dBtn.onclick = function () {
                        pushEvent(host, patchId, node.action || "select_slide", node.id || "pagination", capturedVal);
                    };
                })(dVal);
                el.appendChild(dBtn);
            };
            for (var di = 0; di < dOpts.length; di += 1) {
                _loop_1(di);
            }
        }
        else {
            el.className = "simoder-row";
        }
    }
    else {
        el = doc.createElement("div");
        if (node.tone === "scroll") {
            el.className = "simoder-panel-scroll Panel_Recessed_Background";
        }
        else {
            el.className = "simoder-panel"
                + (node.tone === "danger" ? " simoder-panel-danger Rollover_Recessed" : " BuildingRollover_Background_White");
        }
        if (node.drawable && node.drawable.states && node.drawable.states.length > 0) {
            (0, drawable_1.attachGameDrawable)(doc, el, {
                kind: node.drawable.kind,
                states: node.drawable.states,
                borderWidth: node.drawable.borderWidth,
                host: host,
            });
        }
        if (node.action && (node.tone === "closable" || node.closable === true)) {
            el.className += " simoder-has-close-btn";
            var panelClose = (0, scrui_adapter_1.createNativeCloseButton)(host, doc, {
                inline: false,
                disabled: false,
                tooltip: node.tooltip || null,
                onActivate: function () {
                    pushEvent(host, patchId, node.action, node.id || "panel_close", null);
                },
            });
            el.appendChild(panelClose);
        }
        if (node.label) {
            var pTitle = doc.createElement("div");
            pTitle.className = "simoder-text-title achievementModuleTitle" + (node.selectable === true ? " simoder-text-selectable" : "");
            pTitle.textContent = node.label;
            el.appendChild(pTitle);
        }
        if (node.text) {
            var pBody = doc.createElement("div");
            pBody.className = "simoder-text textPalettePanelinfoTextDark" + (node.selectable === true ? " simoder-text-selectable" : "");
            pBody.textContent = node.text;
            el.appendChild(pBody);
        }
    }
    if (node && node.id && el.setAttribute) {
        el.setAttribute("data-simoder-target", String(node.id));
    }
    if (node && node.className) {
        appendSafeClassName(el, node.className);
    }
    if (node && node.visible === false && el.style) {
        el.style.display = "none";
    }
    if (node && node.style) {
        applySafeStyle(el, node.style);
    }
    var kids = (!skipDefaultChildren && node && node.children) || [];
    for (var i = 0; i < kids.length; i += 1) {
        var kNode = kids[i];
        if ((kind === "modal" || kind === "window") && kNode && kNode.kind === "row" && kNode.tone === "footer" && footerHost) {
            footerHost.appendChild(renderDeclarativeNode(host, doc, patchId, kNode, pushEvent));
        }
        else {
            (childHost || el).appendChild(renderDeclarativeNode(host, doc, patchId, kNode, pushEvent));
        }
    }
    return el;
}
  },
  "./scrui-adapter": function(exports, module, require) {
"use strict";
/**
 * Clean-room runtime adapter for SimCity's `scrui` UI manager.
 * Extracts audio IDs, button styles, and control templates dynamically from
 * live `EAWebKit` / `gUIManager` memory without storing game assets, styles, or code in source.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNativeCloseButton = exports.createNativeIconButton = exports.attachNativeButtonBehavior = exports.iconButtonVariants = exports.ICON_REGISTRY = void 0;
exports.getUiManager = getUiManager;
exports.forEachControl = forEachControl;
exports.extractNativeAudioIds = extractNativeAudioIds;
exports.playSoundById = playSoundById;
exports.playNativeSound = playNativeSound;
exports.installCameraInputGuard = installCameraInputGuard;
exports.attachModalSentinel = attachModalSentinel;
function validSoundId(raw) {
    if (typeof raw === "number" && raw !== 0 && !isNaN(raw)) {
        return raw;
    }
    if (typeof raw === "string" && raw.length > 0 && raw !== "0") {
        return raw;
    }
    return null;
}
function nonEmptyString(raw) {
    if (typeof raw === "string" && raw.length > 0) {
        return raw;
    }
    return null;
}
function getUiManager() {
    var w = window;
    return w.gUIManager || (w.scrui && w.scrui.gUIManager) || null;
}
/**
 * Walk live `scrui` controls in memory (including hidden dialog/window controls)
 * bounded to prevent unbounded traversal on cyclic mocks.
 */
function forEachControl(mgr, visitor) {
    if (!mgr) {
        return;
    }
    var queue = [];
    var rootWin = typeof mgr.GetRootWindow === "function" ? mgr.GetRootWindow() : (mgr.mRootWindow || mgr.mRootControl || null);
    if (rootWin) {
        queue.push(rootWin);
    }
    if (Array.isArray(mgr.mRootWindows)) {
        for (var i = 0; i < mgr.mRootWindows.length; i += 1) {
            if (mgr.mRootWindows[i]) {
                queue.push(mgr.mRootWindows[i]);
            }
        }
    }
    var visited = 0;
    while (queue.length > 0 && visited < 768) {
        var cur = queue.shift();
        if (!cur || typeof cur !== "object") {
            continue;
        }
        visited += 1;
        if (visitor(cur) === true) {
            return;
        }
        var children = cur.mChildren;
        if (Array.isArray(children)) {
            for (var k = 0; k < children.length; k += 1) {
                if (children[k]) {
                    queue.push(children[k]);
                }
            }
        }
    }
}
function extractNativeAudioIds(host) {
    if (host.nativeAudioIds && host.nativeAudioIds.hover && host.nativeAudioIds.down) {
        return host.nativeAudioIds;
    }
    var ids = {
        hover: (host.nativeAudioIds && host.nativeAudioIds.hover) || null,
        down: (host.nativeAudioIds && host.nativeAudioIds.down) || null,
    };
    var mgr = getUiManager();
    if (mgr && typeof mgr.FindControlByID === "function") {
        var probe = mgr.FindControlByID(212665064) || mgr.FindControlByID(237051648);
        if (probe) {
            ids.hover = ids.hover || validSoundId(probe.mAudioMouseOnID);
            ids.down = ids.down || validSoundId(probe.mAudioMouseDownID);
        }
    }
    if ((!ids.hover || !ids.down) && mgr) {
        forEachControl(mgr, function (ctrl) {
            var onId = validSoundId(ctrl.mAudioMouseOnID);
            var downId = validSoundId(ctrl.mAudioMouseDownID);
            if (onId && !ids.hover) {
                ids.hover = onId;
            }
            if (downId && !ids.down) {
                ids.down = downId;
            }
            return !!(ids.hover && ids.down);
        });
    }
    if (!ids.hover || !ids.down) {
        var doc = window.document;
        var scrui = window.scrui;
        if (doc && doc.querySelectorAll) {
            var btns = doc.querySelectorAll(".cButton");
            for (var i = 0; i < btns.length; i += 1) {
                var el = btns[i];
                var ctrl = el.mControl || (scrui && typeof scrui.GetControlFromElement === "function" ? scrui.GetControlFromElement(el) : null);
                if (ctrl) {
                    var onId = validSoundId(ctrl.mAudioMouseOnID);
                    var downId = validSoundId(ctrl.mAudioMouseDownID);
                    if (onId && !ids.hover) {
                        ids.hover = onId;
                    }
                    if (downId && !ids.down) {
                        ids.down = downId;
                    }
                    if (ids.hover && ids.down) {
                        break;
                    }
                }
            }
        }
    }
    if (ids.hover || ids.down) {
        host.nativeAudioIds = ids;
    }
    return ids;
}
function fnv1Lower(raw) {
    var str = String(raw || "").toLowerCase();
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i += 1) {
        h = (((h * 0x01000193) >>> 0) ^ str.charCodeAt(i)) >>> 0;
    }
    return h >>> 0;
}
function playSoundById(soundId) {
    if (!soundId) {
        return false;
    }
    var scrui = window.scrui;
    if (!scrui || typeof scrui.Play2DSound !== "function") {
        return false;
    }
    try {
        var resolved = soundId;
        if (typeof soundId === "string") {
            resolved = typeof scrui.IDFromName === "function" ? scrui.IDFromName(soundId) : fnv1Lower(soundId);
        }
        if (!resolved || resolved === 0) {
            return false;
        }
        scrui.Play2DSound(resolved);
        return true;
    }
    catch (_e) {
        return false;
    }
}
function playNativeSound(host, kind) {
    var ids = extractNativeAudioIds(host);
    var soundId = kind === "down" ? ids.down : ids.hover;
    playSoundById(soundId);
}
function installCameraInputGuard() {
    var scrui = window.scrui;
    if (!scrui || !scrui.cUIManager || !scrui.cUIManager.prototype) {
        return;
    }
    var proto = scrui.cUIManager.prototype;
    if (proto.__simoderCameraGuardInstalled) {
        return;
    }
    proto.__simoderCameraGuardInstalled = true;
    var isSimoderBlockingVisible = function () {
        var doc = window.document;
        if (!doc || !doc.querySelectorAll) {
            return false;
        }
        var modals = doc.querySelectorAll(".simoder-modal-slot");
        for (var i = 0; i < modals.length; i += 1) {
            var el = modals[i];
            if (el && el.style && el.style.display !== "none") {
                return true;
            }
        }
        return false;
    };
    var origIsMouseInUI = proto.IsMouseInUI;
    if (typeof origIsMouseInUI === "function") {
        proto.IsMouseInUI = function () {
            if (isSimoderBlockingVisible()) {
                return true;
            }
            return origIsMouseInUI.apply(this, arguments);
        };
    }
    var origIsPointInUI = proto.IsPointInUI;
    if (typeof origIsPointInUI === "function") {
        proto.IsPointInUI = function (x, y) {
            if (isSimoderBlockingVisible()) {
                return true;
            }
            var doc = window.document;
            if (doc && typeof doc.elementFromPoint === "function") {
                var hit = doc.elementFromPoint(x, y);
                var cur = hit;
                while (cur && cur.getAttribute) {
                    var cls = cur.className || "";
                    if (cls.indexOf("simoder-window") !== -1 || cls.indexOf("simoder-hud-dock") !== -1) {
                        return true;
                    }
                    cur = cur.parentNode;
                }
            }
            return origIsPointInUI.apply(this, arguments);
        };
    }
}
function attachModalSentinel(container) {
    var mgr = getUiManager();
    container.mControl = {
        __simoderModalSentinel: true,
        mSelectable: true,
        mPrivate_IsDestroyed: false,
        ConvertAbsoluteToLocalSpace: function (x, y) {
            return [x, y];
        },
        Private_OnMouseDown: function () {
            if (mgr) {
                mgr.mAllowDefaultMouseBehavior = true;
            }
        },
        Private_OnMouseUp: function () {
            if (mgr) {
                mgr.mAllowDefaultMouseBehavior = true;
            }
        },
        Private_OnMouseMove: function () {
            if (mgr) {
                mgr.mAllowDefaultMouseBehavior = true;
            }
        },
        Private_OnGainFocus: function () { },
        Private_OnLoseFocus: function () { },
    };
}
var icon_button_1 = require("./reconciler/icon-button");
Object.defineProperty(exports, "ICON_REGISTRY", { enumerable: true, get: function () { return icon_button_1.ICON_REGISTRY; } });
Object.defineProperty(exports, "iconButtonVariants", { enumerable: true, get: function () { return icon_button_1.iconButtonVariants; } });
Object.defineProperty(exports, "attachNativeButtonBehavior", { enumerable: true, get: function () { return icon_button_1.attachNativeButtonBehavior; } });
Object.defineProperty(exports, "createNativeIconButton", { enumerable: true, get: function () { return icon_button_1.createNativeIconButton; } });
Object.defineProperty(exports, "createNativeCloseButton", { enumerable: true, get: function () { return icon_button_1.createNativeCloseButton; } });
  },
  "./utils/cva": function(exports, module, require) {
"use strict";
/**
 * Lightweight, zero-dependency, ES5-compatible `cx`, `cva`, and `animationVariants`
 * utilities for declarative class composition in `Simoder-Base`.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.animationVariants = void 0;
exports.cx = cx;
exports.cva = cva;
function appendClass(out, value) {
    if (!value) {
        return;
    }
    if (typeof value === "string" || typeof value === "number") {
        var s = String(value).replace(/^\s+|\s+$/g, "");
        if (s) {
            out.push(s);
        }
        return;
    }
    if (Object.prototype.toString.call(value) === "[object Array]") {
        var arr = value;
        for (var i = 0; i < arr.length; i += 1) {
            appendClass(out, arr[i]);
        }
        return;
    }
    if (typeof value === "object") {
        var obj = value;
        for (var key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key]) {
                out.push(key);
            }
        }
    }
}
/**
 * Join class names conditionally (ES5-compatible `clsx` equivalent).
 */
function cx() {
    var _inputs = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        _inputs[_i] = arguments[_i];
    }
    var out = [];
    for (var i = 0; i < arguments.length; i += 1) {
        appendClass(out, arguments[i]);
    }
    return out.join(" ");
}
/**
 * Create a variant-driven class builder (ES5-compatible `cva` equivalent).
 */
function cva(base, config) {
    var variants = (config && config.variants) || {};
    var defaults = (config && config.defaultVariants) || {};
    return function (props) {
        var classes = [base];
        var p = props || {};
        for (var key in variants) {
            if (!Object.prototype.hasOwnProperty.call(variants, key)) {
                continue;
            }
            var variantMap = variants[key];
            var selected = p[key] !== undefined && p[key] !== null
                ? p[key]
                : defaults[key];
            if (selected !== undefined && selected !== null && Object.prototype.hasOwnProperty.call(variantMap, String(selected))) {
                classes.push(variantMap[String(selected)]);
            }
        }
        if (p.className) {
            classes.push(p.className);
        }
        return cx.apply(null, classes);
    };
}
exports.animationVariants = cva("", {
    variants: {
        animate: {
            none: "",
            fade: "simoder-anim-fade",
            "slide-up": "simoder-anim-slide-up",
            "slide-down": "simoder-anim-slide-down",
            scale: "simoder-anim-scale",
        },
    },
    defaultVariants: { animate: "none" },
});
  },
  "./utils/slider-drag": function(exports, module, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.attachLiveSliderBehavior = attachLiveSliderBehavior;
var scrui_adapter_1 = require("../scrui-adapter");
/**
 * Attach throttled live-emit pointer dragging and keyboard stepping to a native or custom slider.
 * Rebinds `syncVisual` across mid-drag DOM reconciliations so holding LPM updates both visuals and Luau state live.
 */
function attachLiveSliderBehavior(cfg) {
    var dragKey = String(cfg.patchId) + "::" + String(cfg.sliderId || "slider");
    var currentVal = cfg.initialValue;
    if (cfg.host && cfg.host.activeSliderDrag && cfg.host.activeSliderDrag.key === dragKey) {
        currentVal = cfg.host.activeSliderDrag.value;
        cfg.host.activeSliderDrag.syncVisual = cfg.syncVisual;
    }
    cfg.syncVisual(currentVal);
    if (cfg.disabled) {
        return;
    }
    var snapValue = function (raw) {
        var clamped = Math.max(cfg.min, Math.min(cfg.max, raw));
        var steps = Math.round((clamped - cfg.min) / cfg.step);
        return Math.max(cfg.min, Math.min(cfg.max, Number((cfg.min + steps * cfg.step).toFixed(4))));
    };
    cfg.interactiveEl.onmousedown = function (e) {
        if (e && typeof e.button === "number" && e.button !== 0) {
            return;
        }
        if (e && e.preventDefault) {
            e.preventDefault();
        }
        var startRect = cfg.getTrackRect();
        var boxLeft = startRect.left;
        var boxW = startRect.width > 0 ? startRect.width : cfg.fallbackTrackWidth;
        var rawKnobW = cfg.getKnobWidth();
        var effKnobW = rawKnobW > 4 ? rawKnobW : cfg.fallbackKnobWidth;
        var valueFromClientX = function (clientX) {
            var rel = (clientX - boxLeft - effKnobW / 2) / Math.max(1, boxW - effKnobW);
            return cfg.min + Math.max(0, Math.min(1, rel)) * (cfg.max - cfg.min);
        };
        var dragState = {
            key: dragKey,
            value: currentVal,
            syncVisual: cfg.syncVisual,
        };
        if (cfg.host) {
            cfg.host.activeSliderDrag = dragState;
        }
        var lastEmittedVal = currentVal;
        var lastEmitMs = 0;
        var trailingTimer = null;
        var emitNow = function (val) {
            if (trailingTimer && typeof clearTimeout === "function") {
                clearTimeout(trailingTimer);
                trailingTimer = null;
            }
            if (val === lastEmittedVal) {
                return;
            }
            lastEmittedVal = val;
            lastEmitMs = Date.now();
            cfg.pushEvent(cfg.host, cfg.patchId, cfg.action, cfg.sliderId, String(val));
        };
        var updateFromPointer = function (clientX, immediate) {
            var snapped = snapValue(valueFromClientX(clientX));
            currentVal = snapped;
            dragState.value = snapped;
            dragState.syncVisual(snapped);
            if (snapped === lastEmittedVal) {
                return;
            }
            var elapsed = Date.now() - lastEmitMs;
            if (immediate || elapsed >= 24 || typeof setTimeout !== "function") {
                emitNow(snapped);
            }
            else if (!trailingTimer) {
                trailingTimer = setTimeout(function () {
                    trailingTimer = null;
                    emitNow(dragState.value);
                }, Math.max(8, 24 - elapsed));
            }
        };
        (0, scrui_adapter_1.playSoundById)("play_clickd");
        updateFromPointer(e ? e.clientX : 0, true);
        if (!cfg.doc.addEventListener) {
            return;
        }
        var onMove = function (me) {
            updateFromPointer(me ? me.clientX : 0, false);
        };
        var onUp = function (ue) {
            cfg.doc.removeEventListener("mousemove", onMove, true);
            cfg.doc.removeEventListener("mouseup", onUp, true);
            if (trailingTimer && typeof clearTimeout === "function") {
                clearTimeout(trailingTimer);
                trailingTimer = null;
            }
            var finalVal = snapValue(valueFromClientX(ue ? ue.clientX : 0));
            currentVal = finalVal;
            dragState.value = finalVal;
            dragState.syncVisual(finalVal);
            if (cfg.host && cfg.host.activeSliderDrag === dragState) {
                cfg.host.activeSliderDrag = null;
            }
            (0, scrui_adapter_1.playSoundById)("play_clickc");
            emitNow(finalVal);
        };
        cfg.doc.addEventListener("mousemove", onMove, true);
        cfg.doc.addEventListener("mouseup", onUp, true);
    };
    cfg.interactiveEl.onkeydown = function (e) {
        var code = e ? (e.keyCode || e.which) : 0;
        var next = null;
        if (code === 37 || code === 40) {
            next = snapValue(currentVal - cfg.step);
        }
        else if (code === 39 || code === 38) {
            next = snapValue(currentVal + cfg.step);
        }
        else if (code === 36) {
            next = cfg.min;
        }
        else if (code === 35) {
            next = cfg.max;
        }
        if (next === null) {
            return;
        }
        if (e && e.preventDefault) {
            e.preventDefault();
        }
        (0, scrui_adapter_1.playSoundById)("play_clickc");
        currentVal = next;
        cfg.syncVisual(next);
        cfg.pushEvent(cfg.host, cfg.patchId, cfg.action, cfg.sliderId, String(next));
    };
}
  },
  "./styles.css": function(exports, module) { module.exports = { __esModule: true, default: "/* Clean-room Simoder layout & slot geometry primitives (visuals come exclusively from SimCity CSS & scrui) */ [data-simoder-slot],[data-simoder-slot] *,[data-simoder-slot] *:focus,[data-simoder-slot] *:active,.simoder-modal-slot,.simoder-modal-slot *,.simoder-modal-slot *:focus,.simoder-modal-slot *:active,.simoder-region-tile-btn,.simoder-region-tile-btn:focus,.simoder-region-tile-btn:active,.simoder-close-btn,.simoder-close-btn:focus,.simoder-icon-btn,.simoder-icon-btn:focus{outline:none !important;outline-width:0 !important;-webkit-tap-highlight-color:rgba(0,0,0,0);} .simoder-slot-launcher{position:fixed;left:305px;bottom:8px;z-index:10;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;} .simoder-slot-launcher>*{pointer-events:auto;display:inline-block;margin:0 4px;} .simoder-slot-hub{position:fixed;left:44px;bottom:84px;z-index:99980;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;display:none;} .simoder-slot-region{position:fixed;z-index:99982;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;display:none;} .simoder-region-tile-btn{position:absolute;right:6px;bottom:6px;z-index:25;padding:3px 9px;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;text-transform:uppercase;letter-spacing:0.3px;border:1px solid #95a0ac;cursor:inherit;outline:none;} .simoder-slot-ingame{position:fixed;z-index:99980;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;display:none;} .simoder-slot-hud-top{position:fixed;top:10px;left:50%;margin-left:-240px;width:480px;z-index:15000;pointer-events:none;text-align:center;} .simoder-slot-hud-top>*{pointer-events:auto;display:inline-block;margin:0 4px;} .simoder-slot-hud-dock{position:fixed;left:16px;top:120px;z-index:15000;pointer-events:auto;} .simoder-slot-hud-windows{position:fixed;left:0;top:0;width:0;height:0;z-index:18000;pointer-events:none;} .simoder-modal-slot{position:fixed;top:0;left:0;right:0;bottom:0;z-index:99990;background:rgba(18,22,26,0.68);font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;overflow:hidden;} .simoder-modal{position:fixed;top:28px;left:50%;width:620px;margin-left:-310px;overflow:hidden;box-sizing:border-box;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;} .simoder-window{position:fixed;min-width:260px;min-height:140px;overflow:hidden;box-sizing:border-box;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;pointer-events:auto;} .simoder-window-header{position:relative;height:32px;line-height:32px;padding:0 58px 0 12px;cursor:default;-webkit-user-select:none;user-select:none;} .simoder-window-body{padding:10px 12px;overflow-y:auto;box-sizing:border-box;} .simoder-modal-header{position:relative;height:40px;line-height:40px;padding:0 44px;box-sizing:border-box;} .simoder-modal-title{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-modal-title-selectable{-webkit-user-select:text;user-select:text;cursor:text;} .simoder-close-btn,.simoder-icon-btn{position:absolute;top:8px;right:8px;left:auto;bottom:auto;width:22px;height:22px;margin:0;padding:0;display:block;z-index:10;cursor:inherit;pointer-events:auto;outline:none;-webkit-user-select:none;box-sizing:border-box;} .simoder-modal-header>.simoder-close-btn{top:9px;right:10px;} .simoder-modal-header>.simoder-minimize-btn{top:9px;right:36px;} .simoder-window-header>.simoder-close-btn{top:5px;right:6px;} .simoder-window-header>.simoder-minimize-btn{top:5px;right:32px;} .simoder-close-btn-inline{position:relative;top:auto;right:auto;display:inline-block;vertical-align:middle;} .simoder-close-btn-disabled{opacity:0.6;} .simoder-icon-btn-round{-webkit-border-radius:9999px;border-radius:9999px;} .simoder-icon-btn-square{-webkit-border-radius:4px;border-radius:4px;} .simoder-icon-btn-sm{width:18px;height:18px;line-height:16px;font-size:12px;} .simoder-icon-btn-md{width:22px;height:22px;line-height:20px;font-size:15px;} .simoder-icon-btn-lg{width:28px;height:28px;line-height:26px;font-size:18px;} .simoder-icon-btn-img{display:block;width:100%;height:100%;pointer-events:none;} .simoder-window-controls{position:absolute;top:5px;right:6px;display:inline-block;vertical-align:middle;white-space:nowrap;} .simoder-window-controls>.simoder-icon-btn{position:relative;top:auto;right:auto;display:inline-block;vertical-align:middle;margin-left:4px;} .simoder-window-controls-inline{position:relative;top:auto;right:auto;} .simoder-has-close-btn{position:relative;padding-right:34px;} .simoder-close-btn-glyph,.simoder-icon-btn-glyph{display:block;line-height:inherit;text-align:center;pointer-events:none;} .simoder-modal-body{position:absolute;top:40px;left:0;right:0;bottom:46px;padding:10px 14px;overflow-y:auto;box-sizing:border-box;} .simoder-modal-body-nofooter{bottom:0;} .simoder-modal-footer{position:absolute;left:0;right:0;bottom:0;height:46px;padding:9px 14px;text-align:right;box-sizing:border-box;} .simoder-modal-footer .simoder-row{margin:0;} .simoder-modal-footer .simoder-row>*{margin-right:0;margin-left:8px;} .simoder-panel{position:static;padding:8px 10px;margin:6px 0;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-panel-scroll{max-height:260px;overflow-y:auto;padding:6px;margin:6px 0 0 0;box-sizing:border-box;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-panel-scroll>.simoder-panel:first-child{margin-top:0;} .simoder-panel-scroll>.simoder-panel:last-child{margin-bottom:0;} .simoder-panel-danger{border-left:4px solid #c93d32;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-row{margin:5px 0;} .simoder-row>*{display:inline-block;vertical-align:middle;margin-right:8px;} .simoder-row>.simoder-close-btn{display:block;margin-right:0;} .simoder-row>.simoder-close-btn-inline{display:inline-block;margin-right:6px;} .simoder-badge{position:relative;z-index:2;background:#d94235;color:#ffffff;-webkit-border-radius:9px;border-radius:9px;padding:1px 6px;margin-left:6px;font-size:10px;font-weight:bold;vertical-align:middle;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-notification-indicator{position:absolute;top:-4px;right:-4px;min-width:8px;height:8px;padding:0 3px;line-height:8px;margin-left:0;pointer-events:none;} .simoder-badge-ok{background:#2d9620;} .simoder-badge-muted{background:#667788;} .simoder-text{margin-bottom:4px;text-align:left;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-text-muted{margin-bottom:4px;word-break:break-word;text-align:left;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-text-title{margin-bottom:4px;text-align:left;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-text-danger{color:#b91c1c;font-weight:bold;-webkit-user-select:none;user-select:none;cursor:default;} .simoder-text-code{font-family:\"Lucida Typewriter Std\",Consolas,monospace;font-size:12px;line-height:17px;white-space:pre-wrap;word-break:break-word;padding:8px 10px;-webkit-user-select:text;user-select:text;cursor:text;} .simoder-text-selectable{-webkit-user-select:text;user-select:text;cursor:text;} .simoder-divider{width:100%;height:2px;margin:6px 0;} .simoder-field{margin:6px 0;} .simoder-field-label{margin-bottom:3px;text-align:left;} .simoder-native-input{width:100%;height:100%;margin:0;padding:0 8px;border:0;outline:none;box-sizing:border-box;-webkit-user-select:text !important;user-select:text !important;pointer-events:auto !important;} .simoder-tab-bar{margin-bottom:8px;} .simoder-mods-tabs .simoder-tab-bar{padding:3px 0;} .simoder-pagination-dots{text-align:center;margin:6px 0;} .simoder-dot-btn{display:inline-block;width:10px;height:10px;padding:0;margin:0 4px;border:1px solid #8a96a3;-webkit-border-radius:9999px;border-radius:9999px;background:#d0d7de;cursor:inherit;outline:none;} .simoder-dot-btn-active{width:12px;height:12px;background:#20a4ea;border-color:#0d80c4;} .simoder-hud-dock{padding:6px;} .simoder-app-window-slot{position:relative;width:100%;height:100%;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;overflow:hidden;box-sizing:border-box;border:1px solid #5a6672;-webkit-box-shadow:inset 0 0 0 1px rgba(255,255,255,0.65);box-shadow:inset 0 0 0 1px rgba(255,255,255,0.65);-webkit-border-radius:0;border-radius:0;background:#eaeef2;} .simoder-sharp-surface,.simoder-sharp-header{-webkit-border-radius:0 !important;border-radius:0 !important;} .simoder-launcher-shell{position:relative;width:100%;height:100%;overflow:hidden;box-sizing:border-box;-webkit-border-radius:0;border-radius:0;} .simoder-launcher-shell-body{position:absolute;top:34px;left:0;right:0;bottom:0;overflow:hidden;box-sizing:border-box;} .simoder-custom-appbar{position:relative;width:100%;z-index:20;box-sizing:border-box;border-bottom:1px solid #9aa6b2;-webkit-user-select:none;user-select:none;} .simoder-custom-appbar-top{position:relative;height:33px;line-height:33px;padding:0 150px 0 12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;cursor:default;} .simoder-custom-appbar-title{display:inline-block;vertical-align:middle;font-weight:bold;} .simoder-custom-appbar-toolbar{padding:6px 10px;border-top:1px solid rgba(140,153,166,0.45);background:rgba(240,244,247,0.85);} .simoder-custom-appbar-toolbar .simoder-row{margin:0;} .simoder-window-controls-tray{position:absolute;top:0;right:0;z-index:25;} .simoder-custom-btn,.simoder-custom-round-btn{-webkit-user-select:none;user-select:none;} .simoder-custom-btn-disabled,.simoder-custom-round-btn.simoder-close-btn-disabled{opacity:0.65;} .simoder-custom-combobox-sep-dark{background:rgba(128,128,128,0.45);} .simoder-custom-combobox-sep-light{background:rgba(255,255,255,0.75);} .simoder-combobox-portal{border:1px solid #5a6672;-webkit-box-shadow:0 4px 12px rgba(0,0,0,0.35);box-shadow:0 4px 12px rgba(0,0,0,0.35);background:#f2f5f8;} .simoder-combobox-option{padding:5px 10px;font-family:EAAGSimCityStdBk,Arial,Helvetica,sans-serif;font-size:12px;color:#265e94;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-bottom:1px solid rgba(160,172,184,0.28);} .simoder-combobox-option-active{background:#dce9f5;color:#143e66;} .simoder-combobox-option-selected{font-weight:bold;background:#1ebcff;color:#ffffff;} .simoder-custom-slider-track{border:1px solid rgba(90,102,114,0.65);background:#bfc8d2;} .simoder-custom-slider-fill{background:#1ebcff;} .simoder-custom-progress-track{border:1px solid rgba(90,102,114,0.55);} .simoder-treetable{position:relative;width:100%;box-sizing:border-box;border:1px solid #8c99a6;background:#eef2f5;-webkit-border-radius:0;border-radius:0;outline:none;} .simoder-treetable-body{overflow-y:auto;overflow-x:hidden;max-height:360px;} .simoder-treetable-grid{width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0;} .simoder-treetable-thead th{position:sticky;top:0;z-index:3;background:#e3e8ee;border-bottom:1px solid #8c99a6;} .simoder-treetable-th{padding:5px 8px;font-size:11px;font-weight:bold;text-align:left;color:#265e94;border-right:1px solid rgba(140,153,166,0.45);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;box-sizing:border-box;} .simoder-treetable-th:last-child{border-right:none;} .simoder-treetable-row{cursor:pointer;background:#f7f9fb;} .simoder-treetable-row:hover{background:#e4eff8;} .simoder-treetable-row-active{background:#1ebcff !important;color:#ffffff !important;} .simoder-treetable-row-active .simoder-treetable-label,.simoder-treetable-row-active .simoder-treetable-cell-text{color:#ffffff !important;} .simoder-treetable-row-disabled{opacity:0.55;cursor:default;} .simoder-treetable-cell{padding:4px 8px;font-size:12px;color:#2d4862;border-right:1px solid rgba(140,153,166,0.42);border-bottom:1px solid rgba(140,153,166,0.35);vertical-align:middle;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;box-sizing:border-box;} .simoder-treetable-cell:last-child{border-right:none;} .simoder-treetable-tree-line{position:relative;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;box-sizing:border-box;} .simoder-treetable-expander{display:inline-block;width:16px;height:16px;line-height:16px;text-align:center;vertical-align:middle;margin-right:3px;cursor:pointer;} .simoder-treetable-expander-empty{cursor:default;} .simoder-treetable-label,.simoder-treetable-cell-text{vertical-align:middle;} .simoder-treetable-badge{position:absolute;right:2px;top:50%;margin-top:-8px;margin-left:0;} .simoder-checkbox-row{position:relative;width:100%;max-width:100%;min-height:28px;padding:4px 34px 4px 0;box-sizing:border-box;border-bottom:1px solid rgba(140,153,166,0.35);} .simoder-checkbox-label{display:inline-block;max-width:100%;line-height:20px;vertical-align:middle;word-wrap:break-word;} .simoder-accordion{width:100%;box-sizing:border-box;border:1px solid #8c99a6;background:#f4f6f8;} .simoder-accordion-item{border-bottom:1px solid rgba(140,153,166,0.45);} .simoder-accordion-item:last-child{border-bottom:none;} .simoder-accordion-header{position:relative;height:26px;line-height:26px;padding:0 28px 0 10px;cursor:pointer;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;-webkit-user-select:none;user-select:none;box-sizing:border-box;} .simoder-accordion-header-disabled{opacity:0.55;cursor:default;} .simoder-accordion-title{vertical-align:middle;} .simoder-accordion-body{padding:8px 10px;border-top:1px solid rgba(140,153,166,0.35);box-sizing:border-box;} .simoder-split-view{position:relative;width:100%;height:100%;min-height:420px;box-sizing:border-box;overflow:hidden;} .simoder-split-drawer-wrap{position:absolute;top:0;left:0;bottom:0;width:304px;overflow:hidden;padding:8px;box-sizing:border-box;border-right:1px solid #9aa6b2;-webkit-border-radius:0;border-radius:0;} .simoder-split-content-wrap{position:absolute;top:0;right:0;bottom:0;left:304px;overflow-y:auto;overflow-x:hidden;padding:10px 14px;box-sizing:border-box;-webkit-border-radius:0;border-radius:0;} .simoder-nav-drawer{position:relative;height:100%;padding:6px;margin:0;box-sizing:border-box;} .simoder-nav-drawer>.simoder-field{margin:0;width:100%;box-sizing:border-box;} .simoder-nav-drawer>.simoder-treetable{position:absolute;top:44px;left:6px;right:6px;bottom:6px;width:auto;margin-top:0;} .simoder-nav-drawer .simoder-treetable-body{position:absolute;top:0;left:0;right:0;bottom:0;max-height:none;} .simoder-split-content{padding:6px;margin:0;box-sizing:border-box;max-width:100%;} .simoder-tree-folder{margin:2px 0;} .simoder-tree-children,.simoder-tree-sub-children{margin-top:1px;} .simoder-preview-stage{position:relative;padding:18px;margin:8px 0;min-height:130px;max-width:100%;overflow-x:auto;box-sizing:border-box;} .simoder-btn>.simoder-custom-notification,.simoder-custom-btn>.simoder-custom-notification,.simoder-custom-tab>.simoder-custom-notification{position:absolute !important;top:-5px;right:-5px;z-index:4;pointer-events:none;} .simoder-custom-tabs-bar{margin-bottom:8px;} .simoder-preview-stage-dark{background:#182028;color:#e8eef4;} .simoder-preview-stage-contrast{background:#cfd8e3;color:#1f2b37;} .simoder-game-layout{position:relative;overflow:hidden;box-sizing:border-box;margin:4px 0;} .simoder-scrui-el{position:absolute;box-sizing:border-box;} .simoder-scrui-text{position:relative;width:100%;height:100%;overflow:hidden;} .pinTopLeft,.pinTop,.pinTopRight,.pinRight,.pinBottomRight,.pinBottom,.pinBottomLeft,.pinLeft,.pinCenter{position:absolute;pointer-events:none;} @-webkit-keyframes simoderFadeIn{from{opacity:0;}to{opacity:1;}} @-webkit-keyframes simoderSlideUp{from{opacity:0;-webkit-transform:translateY(8px);}to{opacity:1;-webkit-transform:translateY(0);}} @-webkit-keyframes simoderSlideDown{from{opacity:0;-webkit-transform:translateY(-8px);}to{opacity:1;-webkit-transform:translateY(0);}} @-webkit-keyframes simoderScaleIn{from{opacity:0;-webkit-transform:scale(0.94);}to{opacity:1;-webkit-transform:scale(1);}} .simoder-anim-fade{-webkit-animation:simoderFadeIn 180ms ease-out;} .simoder-anim-slide-up{-webkit-animation:simoderSlideUp 220ms ease-out;} .simoder-anim-slide-down{-webkit-animation:simoderSlideDown 220ms ease-out;} .simoder-anim-scale{-webkit-animation:simoderScaleIn 180ms ease-out;} .block{display:block;}.inline-block{display:inline-block;}.hidden{display:none;} .text-left{text-align:left;}.text-center{text-align:center;}.text-right{text-align:right;} .font-bold{font-weight:bold;}.font-normal{font-weight:normal;}.uppercase{text-transform:uppercase;} .text-xs{font-size:11px;}.text-sm{font-size:12px;}.text-base{font-size:14px;} .truncate{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;} .w-full{width:100%;box-sizing:border-box;}.w-half{width:50%;box-sizing:border-box;} .rounded-none{-webkit-border-radius:0;border-radius:0;}.rounded-sm{-webkit-border-radius:2px;border-radius:2px;}.rounded-md{-webkit-border-radius:4px;border-radius:4px;}.rounded-full{-webkit-border-radius:999px;border-radius:999px;} .opacity-50{opacity:0.5;}.opacity-75{opacity:0.75;}.opacity-100{opacity:1;} .p-0{padding:0;}.p-1{padding:4px;}.p-2{padding:8px;}.p-3{padding:12px;}.p-4{padding:16px;} .px-0{padding-left:0;padding-right:0;}.px-1{padding-left:4px;padding-right:4px;}.px-2{padding-left:8px;padding-right:8px;}.px-3{padding-left:12px;padding-right:12px;}.px-4{padding-left:16px;padding-right:16px;} .py-0{padding-top:0;padding-bottom:0;}.py-1{padding-top:4px;padding-bottom:4px;}.py-2{padding-top:8px;padding-bottom:8px;}.py-3{padding-top:12px;padding-bottom:12px;}.py-4{padding-top:16px;padding-bottom:16px;} .m-0{margin:0;}.m-1{margin:4px;}.m-2{margin:8px;}.m-3{margin:12px;}.m-4{margin:16px;} .mt-0{margin-top:0;}.mt-1{margin-top:4px;}.mt-2{margin-top:8px;}.mt-3{margin-top:12px;}.mt-4{margin-top:16px;} .mb-0{margin-bottom:0;}.mb-1{margin-bottom:4px;}.mb-2{margin-bottom:8px;}.mb-3{margin-bottom:12px;}.mb-4{margin-bottom:16px;} .ml-0{margin-left:0;}.ml-1{margin-left:4px;}.ml-2{margin-left:8px;}.ml-3{margin-left:12px;}.ml-4{margin-left:16px;} .mr-0{margin-right:0;}.mr-1{margin-right:4px;}.mr-2{margin-right:8px;}.mr-3{margin-right:12px;}.mr-4{margin-right:16px;} .gap-1>*{margin-right:4px;}.gap-2>*{margin-right:8px;}.gap-3>*{margin-right:12px;}.gap-4>*{margin-right:16px;}" }; }
  };
  var __cache = {};
  function __normalize(baseId, request) {
    if (request.indexOf(".") !== 0) return request;
    var baseParts = baseId.split("/").slice(0, -1);
    var reqParts = request.split("/");
    for (var i = 0; i < reqParts.length; i += 1) {
      var part = reqParts[i];
      if (!part || part === ".") continue;
      if (part === "..") baseParts.pop();
      else baseParts.push(part);
    }
    return "./" + baseParts.slice(1).join("/");
  }
  function __require(fromId, request) {
    var id = __normalize(fromId, request).replace(/\.(ts|tsx|js)$/, "");
    if (__cache[id]) return __cache[id].exports;
    var factory = __modules[id];
    if (!factory) throw new Error("Cannot find bundled module: " + id);
    var mod = { exports: {} };
    __cache[id] = mod;
    factory(mod.exports, mod, function(req) { return __require(id, req); });
    return mod.exports;
  }
  var __entry = __require("./__root__", "./index");
  return __entry.default(packetText);
})
