/**
 * Shared ES5 helpers for cloning and binding native `scrui` buttons in-place
 * without storing game assets or styles in source.
 */

import { playSoundById } from "../scrui-adapter";

export function isSimoderNode(el: any): boolean {
    let cur = el;
    while (cur && cur.getAttribute) {
        if (cur.getAttribute("data-simoder-slot") || (cur.id && cur.id.indexOf("simoder-") === 0)) {
            return true;
        }
        cur = cur.parentNode;
    }
    return false;
}

export function isCtrlVisible(ctrl: any): boolean {
    if (!ctrl) {
        return false;
    }
    if (typeof ctrl.GetAbsoluteVisibility === "function") {
        return !!ctrl.GetAbsoluteVisibility();
    }
    return ctrl.mIsVisible !== false;
}

export function containsCtrl(root: any, target: any): boolean {
    if (!root || !target) {
        return false;
    }
    if (typeof root.ContainsControl === "function") {
        return !!root.ContainsControl(target);
    }
    let cur = target;
    while (cur) {
        if (cur === root) {
            return true;
        }
        cur = cur.mParentControl;
    }
    return false;
}

export function getCtrlLocalPos(ctrl: any): [number, number] {
    if (!ctrl) {
        return [0, 0];
    }
    if (typeof ctrl.GetAbsolutePosition === "function") {
        try {
            const p = ctrl.GetAbsolutePosition();
            if (p && p.length >= 2 && isFinite(p[0]) && isFinite(p[1])) {
                return [p[0], p[1]];
            }
        } catch (_e) {}
    }
    return [Number(ctrl.mLeft || 0), Number(ctrl.mTop || 0)];
}

export function extractTriggerLabelAndBadge(btn: HTMLElement, defaultLabel: string): { label: string; badge: string } {
    if (btn && typeof (btn as any).__simoderTriggerLabel === "string") {
        const directLabel = String((btn as any).__simoderTriggerLabel).replace(/^\s+|\s+$/g, "") || defaultLabel;
        const directBadge = typeof (btn as any).__simoderTriggerBadge === "string" ? String((btn as any).__simoderTriggerBadge) : "";
        return { label: directLabel, badge: directBadge };
    }
    let labelText = "";
    let badgeText = "";
    for (let ci = 0; ci < btn.childNodes.length; ci += 1) {
        const ch = btn.childNodes[ci] as HTMLElement;
        if (ch.nodeType === 1 && ch.className && String(ch.className).indexOf("simoder-badge") !== -1) {
            badgeText = ch.textContent ? String(ch.textContent) : "";
        } else if (ch.textContent) {
            labelText += String(ch.textContent);
        }
    }
    labelText = labelText.replace(/^\s+|\s+$/g, "") || defaultLabel;
    return { label: labelText, badge: badgeText };
}

export function populateVanillaCloneContent(doc: Document, clone: HTMLElement, labelText: string, badgeText: string): void {
    const stripIds = function (node: any): void {
        if (!node || node.nodeType !== 1) {
            return;
        }
        if (node.removeAttribute) {
            node.removeAttribute("id");
        }
        for (let k = 0; k < node.childNodes.length; k += 1) {
            stripIds(node.childNodes[k]);
        }
    };
    stripIds(clone);

    let replacedLabel = false;
    const replaceText = function (node: any): void {
        if (!node) {
            return;
        }
        if (node.nodeType === 3) {
            const trimmed = String(node.nodeValue || "").replace(/^\s+|\s+$/g, "");
            if (trimmed.length > 0) {
                node.nodeValue = replacedLabel ? "" : labelText;
                replacedLabel = true;
            }
            return;
        }
        for (let k = 0; k < node.childNodes.length; k += 1) {
            replaceText(node.childNodes[k]);
        }
    };
    replaceText(clone);

    if (badgeText) {
        const badgeEl = doc.createElement("span");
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

export interface HoverGrowSpec {
    hoverScale: number;
    downScale: number;
    durationMs: number;
}

function clampNum(v: number, lo: number, hi: number): number {
    return v < lo ? lo : v > hi ? hi : v;
}

function extractGrowFromAnimations(anims: any[], templateCtrl: any): HoverGrowSpec | null {
    if (!Array.isArray(anims)) {
        return null;
    }
    for (let i = 0; i < anims.length; i += 1) {
        const anim = anims[i];
        if (!anim || !Array.isArray(anim.mControlTimelines)) {
            continue;
        }
        const tt = anim.mTriggerType;
        if (tt !== 3 && tt !== 16 && !(typeof tt === "number" && tt >= 1024)) {
            continue;
        }
        for (let ti = 0; ti < anim.mControlTimelines.length; ti += 1) {
            const tl = anim.mControlTimelines[ti];
            if (!tl || !Array.isArray(tl.mPropertyTimelines)) {
                continue;
            }
            for (let pi = 0; pi < tl.mPropertyTimelines.length; pi += 1) {
                const pt = tl.mPropertyTimelines[pi];
                if (!pt || !Array.isArray(pt.mKeyFrames) || pt.mKeyFrames.length < 2) {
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
                if (templateCtrl && targetCtrl && targetCtrl !== templateCtrl) {
                    continue;
                }
                const propId = String(pt.mPropertyID || "");
                const propName = pt.mPropertyData && pt.mPropertyData.mName ? String(pt.mPropertyData.mName) : "";
                const firstVal = Number(pt.mKeyFrames[0].mValue);
                const lastVal = Number(pt.mKeyFrames[pt.mKeyFrames.length - 1].mValue);
                const rawDur = typeof anim.GetDurationMS === "function" ? Number(anim.GetDurationMS() || 110) : 110;
                const durationMs = clampNum(isNaN(rawDur) ? 110 : rawDur, 60, 260);
                if ((propId === "controlScale" || propName === "Scale") && lastVal > 1.005 && lastVal <= 1.2) {
                    return { hoverScale: lastVal, downScale: 0.99, durationMs };
                }
                if ((propId === "controlWidth" || propName === "Width") && firstVal > 0 && lastVal > firstVal) {
                    const ratio = clampNum(lastVal / firstVal, 1.01, 1.15);
                    return { hoverScale: ratio, downScale: 0.99, durationMs };
                }
            }
        }
    }
    return null;
}

export function resolveHoverGrowSpec(templateCtrl: any): HoverGrowSpec {
    const fallback: HoverGrowSpec = { hoverScale: 1.04, downScale: 0.99, durationMs: 110 };
    if (!templateCtrl) {
        return fallback;
    }
    const direct = extractGrowFromAnimations(templateCtrl.mTriggeredAnimations, templateCtrl);
    if (direct) {
        return direct;
    }
    if (typeof templateCtrl.GetParentLayout === "function") {
        try {
            const layout = templateCtrl.GetParentLayout();
            if (layout) {
                const fromLayout =
                    extractGrowFromAnimations(layout.mTriggeredAnimations, templateCtrl) ||
                    extractGrowFromAnimations(layout.mAnimations, templateCtrl);
                if (fromLayout) {
                    return fromLayout;
                }
            }
        } catch (_e) {}
    }
    return fallback;
}

function applyCloneScale(el: any, s: number): void {
    if (!el || !el.style) {
        return;
    }
    const tf = Math.abs(s - 1) < 0.002 ? "" : "scale(" + s.toFixed(3) + ")";
    (el.style as any).webkitTransform = tf;
    (el.style as any).WebkitTransform = tf;
    el.style.transform = tf;
    el.style.zIndex = s > 1.002 ? "5" : (el.__simoderBaseZIndex || "auto");
    el.__simoderCurScale = s;
}

export function animateCloneScale(clone: any, targetScale: number, durationMs: number): void {
    if (!clone) {
        return;
    }
    if (clone.__simoderScaleTimer && typeof clearInterval === "function") {
        clearInterval(clone.__simoderScaleTimer);
        clone.__simoderScaleTimer = null;
    }
    const startScale = typeof clone.__simoderCurScale === "number" ? clone.__simoderCurScale : 1;
    if (Math.abs(targetScale - startScale) < 0.001 || typeof setInterval !== "function" || durationMs <= 16) {
        applyCloneScale(clone, targetScale);
        return;
    }
    const startTime = Date.now();
    clone.__simoderScaleTimer = setInterval(function () {
        if (!clone.parentNode) {
            if (clone.__simoderScaleTimer && typeof clearInterval === "function") {
                clearInterval(clone.__simoderScaleTimer);
                clone.__simoderScaleTimer = null;
            }
            return;
        }
        const elapsed = Date.now() - startTime;
        const t = Math.min(1, Math.max(0, elapsed / durationMs));
        const eased = 1 - (1 - t) * (1 - t);
        const cur = startScale + (targetScale - startScale) * eased;
        applyCloneScale(clone, cur);
        if (t >= 1 && clone.__simoderScaleTimer && typeof clearInterval === "function") {
            clearInterval(clone.__simoderScaleTimer);
            clone.__simoderScaleTimer = null;
        }
    }, 16);
}

export function bindVanillaButtonClone(clone: any, templateCtrl: any, triggerBtn: any, enableHoverGrow?: boolean): void {
    const dType = templateCtrl.mDrawableType;
    const styles = templateCtrl.mStyleList;
    const stateClasses = ["cButtonNormal", "cButtonRollover", "cButtonDown", "cButtonDisabled"];
    const grow = enableHoverGrow === true ? resolveHoverGrowSpec(templateCtrl) : null;
    if (clone && clone.style) {
        clone.style.outline = "none";
    }

    const applyState = function (stateIndex: number): void {
        const stCls = stateClasses[stateIndex] || "cButtonNormal";
        if (dType !== 1 && clone.className) {
            let clsStr = String(clone.className).replace(/\bcButton(Normal|Rollover|Down|Disabled)\b/g, stCls);
            if (clsStr.indexOf(stCls) === -1) {
                clsStr += " " + stCls;
            }
            clone.className = clsStr;
        }
        if (!styles || styles.length <= stateIndex || !styles[stateIndex]) {
            return;
        }
        const st = String(styles[stateIndex]);
        if (dType === 1) {
            clone.className = st;
            return;
        }
        let updatedImg = false;
        for (let k = 0; k < clone.childNodes.length; k += 1) {
            const chNode = clone.childNodes[k];
            if (!chNode || chNode.nodeType !== 1) {
                continue;
            }
            if (chNode.tagName === "IMG") {
                chNode.src = st;
                updatedImg = true;
            } else if (dType === 2 && chNode.className) {
                const cls = String(chNode.className);
                if (cls.indexOf("pin") === 0) {
                    const spaceIdx = cls.indexOf(" ");
                    chNode.className = (spaceIdx !== -1 ? cls.slice(0, spaceIdx) : cls) + " " + st;
                }
            }
        }
        if (!updatedImg && clone.getElementsByTagName && /\.(png|jpg|jpeg|dds)$/i.test(st)) {
            const imgs = clone.getElementsByTagName("img");
            if (imgs && imgs.length > 0) {
                imgs[0].src = st;
            }
        }
    };

    applyState(clone.__simoderDown ? 2 : (clone.__simoderHover ? 1 : 0));
    clone.onmouseover = function () {
        if (!clone.__simoderHover) {
            clone.__simoderHover = true;
            playSoundById(templateCtrl.mAudioMouseOnID);
        }
        applyState(clone.__simoderDown ? 2 : 1);
        if (grow) {
            animateCloneScale(clone, clone.__simoderDown ? grow.downScale : grow.hoverScale, grow.durationMs);
        }
    };
    clone.onmouseout = function (e: any) {
        const rel = e ? (e.relatedTarget || e.toElement) : null;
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
        playSoundById(templateCtrl.mAudioMouseDownID);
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
        } else if (triggerBtn && typeof triggerBtn.onclick === "function") {
            triggerBtn.onclick();
        }
        if (clone && typeof clone.blur === "function") {
            try { clone.blur(); } catch (_e) {}
        }
    };
}
