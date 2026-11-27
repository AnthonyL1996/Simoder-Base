/**
 * In-game Escape/Options menu anchoring (`ingame.options`) cloning the native Settings button.
 */

import { getUiManager } from "../scrui-adapter";
import {
    bindVanillaButtonClone,
    containsCtrl,
    extractTriggerLabelAndBadge,
    getCtrlLocalPos,
    isCtrlVisible,
    isSimoderNode,
    populateVanillaCloneContent,
} from "./vanilla-clone";

export function removeVanillaEscButton(doc: Document): void {
    const existing = doc.getElementById("simoder-esc-vanilla-mods");
    if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
    }
}

function hasPanelStyle(ctrl: any): boolean {
    if (!ctrl) {
        return false;
    }
    const cls = ctrl.mRootElement && ctrl.mRootElement.className ? String(ctrl.mRootElement.className) : "";
    if (cls.indexOf("Panel_flatFill_Bottom") !== -1) {
        return true;
    }
    if (ctrl.mStyleList && ctrl.mStyleList.length) {
        for (let si = 0; si < ctrl.mStyleList.length; si += 1) {
            if (ctrl.mStyleList[si] && String(ctrl.mStyleList[si]).indexOf("Panel_flatFill_Bottom") !== -1) {
                return true;
            }
        }
    }
    return false;
}

export function findInGameEscapeMenu(): any {
    const sim = (window as any).simcity;
    if (!sim) {
        return null;
    }
    const mgr = getUiManager();
    if (!mgr || typeof mgr.FindControlByID !== "function") {
        return null;
    }
    const menuCtrl = mgr.FindControlByID(sim.kWinIDMainMenu || 185362957);
    if (!isCtrlVisible(menuCtrl) || !menuCtrl.mRootElement) {
        return null;
    }
    if (typeof sim.IsOptionMenuVisible === "function" && !sim.IsOptionMenuVisible()) {
        return null;
    }

    let panelCtrl: any = null;
    const mc = menuCtrl.mChildren || [];
    for (let i = 0; i < mc.length; i += 1) {
        if (
            isCtrlVisible(mc[i]) &&
            mc[i].mRootElement &&
            hasPanelStyle(mc[i]) &&
            typeof mc[i].mWidth === "number" &&
            typeof mc[i].mHeight === "number" &&
            mc[i].mWidth >= 200 &&
            mc[i].mWidth <= 800 &&
            mc[i].mHeight >= 120
        ) {
            panelCtrl = mc[i];
            break;
        }
    }
    if (!panelCtrl) {
        return null;
    }

    const buttons: { ctrl: any; pos: [number, number] }[] = [];
    const collectButtons = function (ctrl: any): void {
        if (!ctrl || !isCtrlVisible(ctrl)) {
            return;
        }
        if (ctrl.mRootElement && !isSimoderNode(ctrl.mRootElement)) {
            const cls = ctrl.mRootElement.className ? String(ctrl.mRootElement.className) : "";
            if (
                cls.indexOf("cButton") !== -1 &&
                typeof ctrl.mWidth === "number" &&
                typeof ctrl.mHeight === "number" &&
                ctrl.mWidth >= 120 &&
                ctrl.mHeight >= 20 &&
                ctrl.mHeight <= 64
            ) {
                buttons.push({ ctrl, pos: getCtrlLocalPos(ctrl) });
            }
        }
        if (ctrl.mChildren && ctrl.mChildren.length) {
            for (let ci = 0; ci < ctrl.mChildren.length; ci += 1) {
                collectButtons(ctrl.mChildren[ci]);
            }
        }
    };
    collectButtons(panelCtrl);
    if (!buttons.length) {
        return null;
    }

    let settingsCtrl = mgr.FindControlByID(212665064);
    if (!settingsCtrl || !isCtrlVisible(settingsCtrl) || !settingsCtrl.mRootElement || !containsCtrl(panelCtrl, settingsCtrl)) {
        let topmost = buttons[0];
        for (let i = 1; i < buttons.length; i += 1) {
            if (buttons[i].pos[1] < topmost.pos[1]) {
                topmost = buttons[i];
            }
        }
        settingsCtrl = topmost.ctrl;
    }

    const topGroupCtrl = settingsCtrl.mParentControl || panelCtrl;
    const settingsPos = getCtrlLocalPos(settingsCtrl);
    let nextBelowY: number | null = null;
    for (let i = 0; i < buttons.length; i += 1) {
        if (buttons[i].ctrl === settingsCtrl) {
            continue;
        }
        if (topGroupCtrl !== panelCtrl && !containsCtrl(topGroupCtrl, buttons[i].ctrl)) {
            continue;
        }
        if (Math.abs(buttons[i].pos[0] - settingsPos[0]) <= 8 && buttons[i].pos[1] > settingsPos[1] + 4) {
            if (nextBelowY === null || buttons[i].pos[1] < nextBelowY) {
                nextBelowY = buttons[i].pos[1];
            }
        }
    }
    let pitch = Math.round(settingsCtrl.mHeight + 6);
    if (nextBelowY !== null) {
        const diff = Math.round(nextBelowY - settingsPos[1]);
        if (diff >= 28 && diff <= 64) {
            pitch = diff;
        }
    }

    return {
        panelCtrl,
        topGroupCtrl,
        templateBtn: settingsCtrl,
        pitch,
        width: settingsCtrl.mWidth,
        height: settingsCtrl.mHeight,
    };
}

export function mountVanillaEscButton(doc: Document, container: HTMLElement, esc: any): boolean {
    if (!container || !esc || !esc.panelCtrl || !esc.panelCtrl.mRootElement || !esc.templateBtn || !esc.templateBtn.mRootElement || !container.querySelector) {
        removeVanillaEscButton(doc);
        if (container && container.style) {
            container.style.display = "none";
        }
        return false;
    }
    const btn = container.querySelector(".simoder-btn") as HTMLElement | null;
    if (!btn) {
        removeVanillaEscButton(doc);
        container.style.display = "none";
        return false;
    }

    const setCtrlTop = function (ctrl: any, targetTop: number): void {
        if (!ctrl) {
            return;
        }
        const curTop = Number(ctrl.mTop || 0);
        if (Math.abs(curTop - targetTop) <= 0.5) {
            return;
        }
        if (typeof ctrl.SetPosition === "function") {
            ctrl.SetPosition(ctrl.mLeft, targetTop, ctrl.mWidth, ctrl.mHeight);
        } else if (typeof ctrl.SetTop === "function") {
            ctrl.SetTop(targetTop);
        }
    };

    if (typeof esc.templateBtn.__simoderOrigTop !== "number") {
        esc.templateBtn.__simoderOrigTop = Number(esc.templateBtn.mTop || 0);
    }
    const settingsOrigTop = esc.templateBtn.__simoderOrigTop;
    let mountHostCtrl = esc.panelCtrl;
    const cloneLeft = Math.round(Number(esc.templateBtn.mLeft || 0) * 10) / 10;
    const cloneTop = Math.round((settingsOrigTop + esc.pitch) * 10) / 10;

    if (esc.topGroupCtrl && esc.topGroupCtrl !== esc.panelCtrl && esc.topGroupCtrl.mRootElement) {
        mountHostCtrl = esc.topGroupCtrl;
        if (typeof esc.topGroupCtrl.__simoderOrigTop !== "number") {
            esc.topGroupCtrl.__simoderOrigTop = Number(esc.topGroupCtrl.mTop || 0);
        }
        if (typeof esc.topGroupCtrl.__simoderOrigHeight !== "number") {
            esc.topGroupCtrl.__simoderOrigHeight = Number(esc.topGroupCtrl.mHeight || 0);
        }
        const topGroupOrigTop = esc.topGroupCtrl.__simoderOrigTop;
        const topGroupOrigHeight = esc.topGroupCtrl.__simoderOrigHeight;

        const gKids = esc.topGroupCtrl.mChildren || [];
        for (let gi = 0; gi < gKids.length; gi += 1) {
            const gCh = gKids[gi];
            if (!gCh || gCh === esc.templateBtn || (gCh.mRootElement && isSimoderNode(gCh.mRootElement))) {
                continue;
            }
            if (typeof gCh.__simoderOrigTop !== "number") {
                gCh.__simoderOrigTop = Number(gCh.mTop || 0);
            }
            const gOrigTop = gCh.__simoderOrigTop;
            if (gOrigTop > settingsOrigTop + 1) {
                setCtrlTop(gCh, gOrigTop + esc.pitch);
            }
        }

        const targetTopGroupHeight = Math.round(topGroupOrigHeight + esc.pitch);
        if (
            typeof esc.topGroupCtrl.SetHeight === "function" &&
            typeof esc.topGroupCtrl.mHeight === "number" &&
            Math.abs(esc.topGroupCtrl.mHeight - targetTopGroupHeight) > 1
        ) {
            esc.topGroupCtrl.SetHeight(targetTopGroupHeight);
        }

        const thresholdY = topGroupOrigTop + topGroupOrigHeight - 4;
        const pKids = esc.panelCtrl.mChildren || [];
        let maxPanelBottom = topGroupOrigTop + targetTopGroupHeight;
        for (let pi = 0; pi < pKids.length; pi += 1) {
            const pCh = pKids[pi];
            if (!pCh || pCh === esc.topGroupCtrl || (pCh.mRootElement && isSimoderNode(pCh.mRootElement))) {
                continue;
            }
            if (typeof pCh.__simoderOrigTop !== "number") {
                pCh.__simoderOrigTop = Number(pCh.mTop || 0);
            }
            const pOrigTop = pCh.__simoderOrigTop;
            const pTargetTop = pOrigTop >= thresholdY ? pOrigTop + esc.pitch : pOrigTop;
            if (pOrigTop >= thresholdY) {
                setCtrlTop(pCh, pTargetTop);
            }
            if (pCh.mIsVisible !== false && typeof pCh.mHeight === "number") {
                const pBottom = pTargetTop + pCh.mHeight;
                if (pBottom > maxPanelBottom) {
                    maxPanelBottom = pBottom;
                }
            }
        }

        const targetPanelHeight = Math.round(maxPanelBottom);
        if (
            typeof esc.panelCtrl.SetHeight === "function" &&
            typeof esc.panelCtrl.mHeight === "number" &&
            Math.abs(esc.panelCtrl.mHeight - targetPanelHeight) > 1
        ) {
            esc.panelCtrl.SetHeight(targetPanelHeight);
        }
    }

    const lblInfo = extractTriggerLabelAndBadge(btn, "Mods");
    const labelText = lblInfo.label;
    const badgeText = lblInfo.badge;
    const parentEl = mountHostCtrl.mRootElement;
    let clone = doc.getElementById("simoder-esc-vanilla-mods");
    if (
        !clone ||
        clone.parentNode !== parentEl ||
        clone.getAttribute("data-simoder-vanilla-label") !== labelText ||
        clone.getAttribute("data-simoder-vanilla-badge") !== badgeText
    ) {
        removeVanillaEscButton(doc);
        clone = esc.templateBtn.mRootElement.cloneNode(true) as HTMLElement;
        populateVanillaCloneContent(doc, clone, labelText, badgeText);
        clone.id = "simoder-esc-vanilla-mods";
        clone.setAttribute("data-simoder-slot", "esc.vanilla.clone");
        clone.setAttribute("data-simoder-vanilla-label", labelText);
        clone.setAttribute("data-simoder-vanilla-badge", badgeText);
        parentEl.appendChild(clone);
    }

    if (clone.style) {
        const tplStyle = (esc.templateBtn.mRootElement && esc.templateBtn.mRootElement.style) || {};
        (clone as any).__simoderBaseZIndex = "10";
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
        if (!((clone as any).__simoderCurScale > 1.002)) {
            clone.style.zIndex = "10";
        }
        if (!clone.style.display || clone.style.display === "none") {
            clone.style.display = "inline";
        }
    }

    bindVanillaButtonClone(clone, esc.templateBtn, btn, true);
    container.style.display = "none";
    return true;
}
