/**
 * Main Menu Hub column anchoring (`MODS` below `PLAY`) and 60fps `scrui.cAnimation`
 * synchronization so injected buttons slide out smoothly with the native mode panel.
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

const HUB_ANIMATION_IDS = [241354926, 244749562, 253643031, 267879713, 267897006];

export interface MainMenuHub {
    rect: ClientRect;
    playPos: [number, number] | null;
    resumePos: [number, number] | null;
    localPitch: number;
    typography: { fontFamily: string; fontSize: string; fontWeight: string; color: string } | null;
    playCtrl: any;
    resumeCtrl: any;
    panels: any[];
    viewW: number;
    viewH: number;
}

export function removeVanillaHubButton(doc: Document): void {
    const existing = doc.getElementById("simoder-hub-vanilla-mods");
    if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
    }
}

function readPlayTypography(ctrl: any): MainMenuHub["typography"] {
    if (!ctrl || !ctrl.mRootElement || typeof window.getComputedStyle !== "function") {
        return null;
    }
    let textEl = ctrl.mTextElement || null;
    if (!textEl && ctrl.mRootElement.getElementsByTagName) {
        const kids = ctrl.mRootElement.getElementsByTagName("*");
        for (let ki = 0; ki < kids.length; ki += 1) {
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
        const cs = window.getComputedStyle(textEl, null);
        if (!cs) {
            return null;
        }
        return {
            fontFamily: cs.fontFamily || "",
            fontSize: cs.fontSize || "",
            fontWeight: cs.fontWeight || "",
            color: cs.color || "",
        };
    } catch (_e) {
        return null;
    }
}

export function findMainMenuHubColumn(doc: Document): MainMenuHub | null {
    const viewH = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 720;
    const viewW = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
    const mgr = getUiManager();

    if (mgr && typeof mgr.FindControlByID === "function") {
        const playCtrl = mgr.FindControlByID(237051648);
        if (
            playCtrl &&
            isCtrlVisible(playCtrl) &&
            playCtrl.mRootElement &&
            typeof playCtrl.mWidth === "number" &&
            typeof playCtrl.mHeight === "number" &&
            playCtrl.mWidth >= 100 &&
            playCtrl.mHeight >= 20 &&
            typeof playCtrl.mRootElement.getBoundingClientRect === "function"
        ) {
            const playRect = playCtrl.mRootElement.getBoundingClientRect();
            if (
                playRect &&
                playRect.width >= 100 &&
                playRect.height >= 20 &&
                playRect.left >= 0 &&
                playRect.top >= 0 &&
                playRect.right <= viewW &&
                playRect.bottom <= viewH
            ) {
                const playPos = getCtrlLocalPos(playCtrl);
                const resumeCtrl = mgr.FindControlByID(237051575);
                let resumePos: [number, number] | null = null;
                let localPitch = Math.round(playCtrl.mHeight + 8);
                if (resumeCtrl && isCtrlVisible(resumeCtrl) && resumeCtrl.mRootElement && typeof resumeCtrl.mHeight === "number") {
                    resumePos = getCtrlLocalPos(resumeCtrl);
                    if (playPos[1] > resumePos[1]) {
                        localPitch = Math.max(24, Math.min(140, Math.round(playPos[1] - resumePos[1])));
                    }
                }
                const hubCtrl = mgr.FindControlByID(241896001);
                const walkRoot = hubCtrl || playCtrl.mParentControl;
                const panels: any[] = [];
                const playCenterX = playPos[0] + playCtrl.mWidth * 0.5;
                const seenCtrls: any[] = [];
                const alreadySeen = function (c: any): boolean {
                    for (let si = 0; si < seenCtrls.length; si += 1) {
                        if (seenCtrls[si] === c) {
                            return true;
                        }
                    }
                    return false;
                };
                const collectPanels = function (ctrl: any): void {
                    if (!ctrl || !isCtrlVisible(ctrl) || alreadySeen(ctrl)) {
                        return;
                    }
                    seenCtrls.push(ctrl);
                    if (ctrl === playCtrl || ctrl === resumeCtrl || containsCtrl(playCtrl, ctrl) || (resumeCtrl && containsCtrl(resumeCtrl, ctrl))) {
                        return;
                    }
                    if (ctrl.mRootElement && typeof ctrl.mWidth === "number" && typeof ctrl.mHeight === "number" && ctrl.mWidth > 0 && ctrl.mHeight > 0) {
                        const cPos = getCtrlLocalPos(ctrl);
                        const ctrlCenterX = cPos[0] + ctrl.mWidth * 0.5;
                        if (
                            Math.abs(ctrlCenterX - playCenterX) <= 40 &&
                            ctrl.mWidth >= playCtrl.mWidth * 0.75 &&
                            ctrl.mWidth <= playCtrl.mWidth + 140 &&
                            cPos[1] <= playPos[1] + 20 &&
                            cPos[1] + ctrl.mHeight >= playPos[1] + playCtrl.mHeight - 20 &&
                            ctrl.mHeight >= playCtrl.mHeight * 1.4 &&
                            ctrl.mHeight <= playCtrl.mHeight * 6
                        ) {
                            panels.push(ctrl);
                        }
                    }
                    if (ctrl.mChildren && ctrl.mChildren.length) {
                        for (let ci = 0; ci < ctrl.mChildren.length; ci += 1) {
                            collectPanels(ctrl.mChildren[ci]);
                        }
                    }
                };
                collectPanels(walkRoot);
                if (playCtrl.mParentControl && playCtrl.mParentControl !== walkRoot) {
                    collectPanels(playCtrl.mParentControl);
                }
                return {
                    rect: playRect,
                    playPos,
                    resumePos,
                    localPitch,
                    typography: readPlayTypography(playCtrl),
                    playCtrl,
                    resumeCtrl,
                    panels,
                    viewW,
                    viewH,
                };
            }
        }
    }

    if (!doc.getElementsByTagName) {
        return null;
    }
    const all = doc.getElementsByTagName("*");
    let bestRect: ClientRect | null = null;
    for (let i = 0; i < all.length; i += 1) {
        const el = all[i] as any;
        if (isSimoderNode(el) || typeof el.getBoundingClientRect !== "function") {
            continue;
        }
        let bg = el.style && el.style.backgroundImage ? String(el.style.backgroundImage) : "";
        if (!bg && typeof window.getComputedStyle === "function") {
            try {
                bg = String(window.getComputedStyle(el, null).backgroundImage || "");
            } catch (_e) {}
        }
        const src = el.src ? String(el.src) : "";
        if (bg.indexOf("Button_HUB_Main") === -1 && src.indexOf("Button_HUB_Main") === -1) {
            continue;
        }
        const rect = el.getBoundingClientRect();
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
              viewW,
              viewH,
          }
        : null;
}

function getActiveHubAnimation(): any {
    const sim = (window as any).simcity;
    if (sim && sim.gHubUIHandler && typeof sim.gHubUIHandler.GetAnimation === "function") {
        try {
            return sim.gHubUIHandler.GetAnimation();
        } catch (_e) {}
    }
    return null;
}

function patchHubPanelKeyframes(hub: MainMenuHub): { [id: number]: boolean } {
    const driven: { [id: number]: boolean } = {};
    if (!hub.panels || !hub.panels.length || !hub.playCtrl) {
        return driven;
    }
    const sim = (window as any).simcity;
    const mgr = getUiManager();
    const isHubPanel = function (ctrl: any): boolean {
        for (let i = 0; i < hub.panels.length; i += 1) {
            if (hub.panels[i] === ctrl) {
                return true;
            }
        }
        return false;
    };

    for (let ai = 0; ai < HUB_ANIMATION_IDS.length; ai += 1) {
        const animId = HUB_ANIMATION_IDS[ai];
        let anim: any = null;
        try {
            if (sim && sim.gHubUIHandler && typeof sim.gHubUIHandler.FindAnimationByID === "function") {
                anim = sim.gHubUIHandler.FindAnimationByID(animId);
            } else if (mgr && typeof mgr.FindAnimationByID === "function") {
                anim = mgr.FindAnimationByID(animId);
            }
        } catch (_e) {}
        if (!anim || !anim.mControlTimelines) {
            continue;
        }
        for (let ti = 0; ti < anim.mControlTimelines.length; ti += 1) {
            const tl = anim.mControlTimelines[ti];
            if (!tl || !tl.mPropertyTimelines) {
                continue;
            }
            for (let pi = 0; pi < tl.mPropertyTimelines.length; pi += 1) {
                const pt = tl.mPropertyTimelines[pi];
                if (!pt || !pt.mKeyFrames || !pt.mKeyFrames.length) {
                    continue;
                }
                let targetCtrl = tl.mAnimatedControl;
                if (typeof pt.IsExposedProperty === "function" && pt.IsExposedProperty() && typeof pt.GetExposedProperty === "function") {
                    try {
                        const exp = pt.GetExposedProperty();
                        if (exp && exp.mControl) {
                            targetCtrl = exp.mControl;
                        }
                    } catch (_e) {}
                }
                if (!targetCtrl || !isHubPanel(targetCtrl)) {
                    continue;
                }
                const propName = pt.mPropertyData && pt.mPropertyData.mName ? String(pt.mPropertyData.mName).toLowerCase() : "";
                if (pt.mPropertyID !== "height" && propName.indexOf("height") === -1) {
                    continue;
                }
                if (typeof targetCtrl.mControlID === "number") {
                    driven[targetCtrl.mControlID] = true;
                }
                for (let ki = 0; ki < pt.mKeyFrames.length; ki += 1) {
                    const kf = pt.mKeyFrames[ki];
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

function expandHubPanels(hub: MainMenuHub, animProg: number, isPlaying: boolean, drivenPanels: { [id: number]: boolean }): void {
    if (!hub.panels || !hub.panels.length || !hub.playCtrl || !hub.playPos) {
        return;
    }
    const origPlayTop = hub.playCtrl.mTop;
    const origPlayHeight = hub.playCtrl.mHeight;
    const origResumeTop = hub.resumeCtrl ? hub.resumeCtrl.mTop : null;
    const origResumeHeight = hub.resumeCtrl ? hub.resumeCtrl.mHeight : null;
    const pitchScaled = isPlaying ? Math.round(hub.localPitch * animProg) : hub.localPitch;
    const modsBottomY = hub.playPos[1] + pitchScaled + hub.playCtrl.mHeight;

    const containsPanel = function (candidate: any): boolean {
        for (let j = 0; j < hub.panels.length; j += 1) {
            if (hub.panels[j] === candidate) {
                return true;
            }
        }
        return false;
    };

    for (let pi = 0; pi < hub.panels.length; pi += 1) {
        const pCtrl = hub.panels[pi];
        if (!pCtrl || typeof pCtrl.SetHeight !== "function" || typeof pCtrl.mHeight !== "number") {
            continue;
        }
        if (isPlaying && typeof pCtrl.mControlID === "number" && drivenPanels[pCtrl.mControlID]) {
            continue;
        }
        const vPin = pCtrl.mVerticalPinType;
        if (pCtrl.mParentControl && containsPanel(pCtrl.mParentControl) && (vPin === 2 || vPin === 4 || vPin === 5)) {
            continue;
        }
        let targetHeight: number;
        if (pCtrl.mControlID === 241896001) {
            targetHeight = Math.round(hub.playCtrl.mTop + pitchScaled + hub.playCtrl.mHeight);
        } else {
            const pPos = getCtrlLocalPos(pCtrl);
            targetHeight = Math.round(modsBottomY - pPos[1] - 7);
        }
        if (targetHeight > 0 && Math.abs(pCtrl.mHeight - targetHeight) > 1) {
            pCtrl.SetHeight(targetHeight);
        }
    }

    if (
        typeof hub.playCtrl.SetPosition === "function" &&
        typeof origPlayTop === "number" &&
        typeof origPlayHeight === "number" &&
        (hub.playCtrl.mTop !== origPlayTop || hub.playCtrl.mHeight !== origPlayHeight)
    ) {
        hub.playCtrl.SetPosition(hub.playCtrl.mLeft, origPlayTop, hub.playCtrl.mWidth, origPlayHeight);
    }
    if (
        hub.resumeCtrl &&
        typeof hub.resumeCtrl.SetPosition === "function" &&
        typeof origResumeTop === "number" &&
        typeof origResumeHeight === "number" &&
        (hub.resumeCtrl.mTop !== origResumeTop || hub.resumeCtrl.mHeight !== origResumeHeight)
    ) {
        hub.resumeCtrl.SetPosition(hub.resumeCtrl.mLeft, origResumeTop, hub.resumeCtrl.mWidth, origResumeHeight);
    }
}

function syncCloneToHubFrame(doc: Document, clone: HTMLElement, hub: MainMenuHub): void {
    if (!clone || !clone.style || !hub.playCtrl || !hub.playCtrl.mRootElement) {
        return;
    }
    const playEl = hub.playCtrl.mRootElement as HTMLElement;
    const playStyle = playEl.style || ({} as any);
    let playTop = parseFloat(playStyle.top);
    if (isNaN(playTop)) {
        playTop = Number(hub.playCtrl.mTop || 0);
    }

    const hubAnim = getActiveHubAnimation();
    const isPlaying = !!(hubAnim && typeof hubAnim.IsPlaying === "function" && hubAnim.IsPlaying());
    let animProg = 1;
    if (isPlaying) {
        const dur = typeof hubAnim.GetDurationMS === "function" ? Number(hubAnim.GetDurationMS() || 0) : 0;
        animProg = dur > 0 ? Math.max(0, Math.min(1, Number(hubAnim.mCurrentTimeMS || 0) / dur)) : 1;
    }

    const drivenPanels = patchHubPanelKeyframes(hub);
    expandHubPanels(hub, animProg, isPlaying, drivenPanels);

    let pitchNow = hub.localPitch;
    if (isPlaying) {
        if (hub.resumeCtrl && isCtrlVisible(hub.resumeCtrl) && playTop > Number(hub.resumeCtrl.mTop || 0) + 2) {
            pitchNow = Math.min(hub.localPitch, Math.max(0, playTop - Number(hub.resumeCtrl.mTop || 0)));
        } else {
            pitchNow = Math.round(hub.localPitch * animProg);
        }
    }
    const cloneTop = Math.round(playTop + pitchNow);

    let playOpacity = typeof hub.playCtrl.mOpacity === "number" ? hub.playCtrl.mOpacity : parseFloat(playStyle.opacity);
    if (isNaN(playOpacity)) {
        playOpacity = 1;
    }
    let finalOpacity = Math.max(0, Math.min(1, playOpacity));
    if (isPlaying) {
        const reveal = Math.max(0, Math.min(1, (animProg - 0.15) / 0.65));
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
    clone.style.visibility = finalOpacity <= 0.02 || !isCtrlVisible(hub.playCtrl) ? "hidden" : "visible";
    clone.style.opacity = String(Math.round(finalOpacity * 100) / 100);
    if (!clone.style.display || clone.style.display === "none") {
        clone.style.display = "inline";
    }
}

export function installHubAnimationHook(host: any, doc: Document): void {
    const scrui = (window as any).scrui;
    if (!scrui || !scrui.cAnimation || !scrui.cAnimation.prototype) {
        return;
    }
    const proto = scrui.cAnimation.prototype;
    if (proto.__simoderHubAnimWrapped) {
        return;
    }
    proto.__simoderHubAnimWrapped = true;

    const wrapMethod = function (name: string): void {
        const orig = proto[name];
        if (typeof orig !== "function") {
            return;
        }
        proto[name] = function () {
            const res = orig.apply(this, arguments);
            if (!host.__simoderInAnimSync && host.lastPhase === "main.menu") {
                host.__simoderInAnimSync = true;
                try {
                    const clone = doc.getElementById("simoder-hub-vanilla-mods");
                    if (clone) {
                        const hub = findMainMenuHubColumn(doc);
                        if (hub && hub.playCtrl) {
                            syncCloneToHubFrame(doc, clone, hub);
                        }
                    }
                } catch (_e) {
                } finally {
                    host.__simoderInAnimSync = false;
                }
            }
            return res;
        };
    };

    wrapMethod("Update");
    wrapMethod("JumpToTime");
}

export function mountVanillaHubButton(host: any, doc: Document, container: HTMLElement, hub: MainMenuHub | null): boolean {
    if (!container || !hub || !hub.playCtrl || !hub.playCtrl.mRootElement || !hub.playCtrl.mRootElement.parentNode || !container.querySelector) {
        return false;
    }
    const btn = container.querySelector(".simoder-btn") as HTMLElement | null;
    if (!btn) {
        return false;
    }

    installHubAnimationHook(host, doc);

    const lblInfo = extractTriggerLabelAndBadge(btn, "MODS");
    const labelText = lblInfo.label;
    const badgeText = lblInfo.badge;
    const parentEl = hub.playCtrl.mRootElement.parentNode;
    let clone = doc.getElementById("simoder-hub-vanilla-mods");

    if (
        !clone ||
        clone.parentNode !== parentEl ||
        clone.getAttribute("data-simoder-vanilla-label") !== labelText ||
        clone.getAttribute("data-simoder-vanilla-badge") !== badgeText
    ) {
        removeVanillaHubButton(doc);
        clone = hub.playCtrl.mRootElement.cloneNode(true) as HTMLElement;
        populateVanillaCloneContent(doc, clone, labelText, badgeText);
        clone.id = "simoder-hub-vanilla-mods";
        clone.setAttribute("data-simoder-slot", "hub.vanilla.clone");
        clone.setAttribute("data-simoder-vanilla-label", labelText);
        clone.setAttribute("data-simoder-vanilla-badge", badgeText);
        parentEl.appendChild(clone);
    }

    syncCloneToHubFrame(doc, clone, hub);
    bindVanillaButtonClone(clone, hub.playCtrl, btn, true);
    container.style.display = "none";
    return true;
}

export function positionMainMenuSlot(host: any, doc: Document, container: HTMLElement): void {
    installHubAnimationHook(host, doc);
    const hub = findMainMenuHubColumn(doc);
    if (!hub) {
        container.style.display = "none";
        removeVanillaHubButton(doc);
        return;
    }
    if (mountVanillaHubButton(host, doc, container, hub)) {
        return;
    }
    const step = Math.round(hub.rect.height + 8);
    container.style.display = "block";
    container.style.left = Math.round(hub.rect.left) + "px";
    container.style.right = "auto";
    container.style.top = Math.round(hub.rect.top + step) + "px";
    container.style.bottom = "auto";
    container.style.width = Math.round(hub.rect.width) + "px";
    container.style.height = Math.round(hub.rect.height) + "px";
    if (hub.typography && container.querySelector) {
        const hubBtn = container.querySelector(".simoder-btn") as HTMLElement | null;
        if (hubBtn && hubBtn.style) {
            if (hub.typography.fontSize) { hubBtn.style.fontSize = hub.typography.fontSize; }
            if (hub.typography.fontFamily) { hubBtn.style.fontFamily = hub.typography.fontFamily; }
            if (hub.typography.fontWeight) { hubBtn.style.fontWeight = hub.typography.fontWeight; }
            if (hub.typography.color) { hubBtn.style.color = hub.typography.color; }
        }
    }
}
