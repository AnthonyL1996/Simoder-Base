/**
 * Clean-room two-pass `scrui` declarative `.layout` positioning & renderer
 * ported from OpenSCP (`src/lib/game-ui/scrui.ts` + `replica/render.ts`).
 * Strict ES5 compatible.
 */

import { attachGameDrawable } from "./drawable";
import { cx } from "../utils/cva";

export const PIN_LEFT = 0;
export const PIN_RIGHT = 1;
export const PIN_STRETCH = 2;
export const PIN_CENTER = 3;
export const PIN_FILL = 4;
export const PIN_PROPORTIONAL = 5;

const HOVER_LAYERS: { [k: string]: boolean } = { ring: true, ring2: true, highlight: true };
const SELECT_LAYERS: { [k: string]: boolean } = {
    "ring on": true,
    "frame on": true,
    "toggle button2": true,
    "icon on (white)": true,
};
const ALERT_LAYERS: { [k: string]: boolean } = {
    tab: true,
    "tool unlocked": true,
    "critical red frame": true,
    "caution alert triggered": true,
    Need: true,
    Opportunity: true,
    "Category Icon Critical": true,
    "Category Icon Alert": true,
    "Category Icon Caution": true,
    spec: true,
};

export function initOffsets(node: any, parentWidth: number, parentHeight: number): void {
    const l = typeof node.left === "number" ? node.left : 0;
    const t = typeof node.top === "number" ? node.top : 0;
    const r = l + (typeof node.width === "number" ? node.width : 0);
    const b = t + (typeof node.height === "number" ? node.height : 0);
    const hp = typeof node.horizontalPinType === "number" ? node.horizontalPinType : PIN_LEFT;
    const vp = typeof node.verticalPinType === "number" ? node.verticalPinType : PIN_LEFT;
    const off = { lo: 0, ro: 0, to: 0, bo: 0 };

    if (hp === PIN_RIGHT || hp === PIN_STRETCH) {
        off.lo = l;
        off.ro = r - parentWidth;
    } else if (hp === PIN_CENTER) {
        off.lo = l - parentWidth / 2;
        off.ro = r - parentWidth / 2;
    } else if (hp === PIN_PROPORTIONAL) {
        off.lo = l - (node.leftProportionalRatio || 0) * parentWidth;
        off.ro = r - (node.rightProportionalRatio || 0) * parentWidth;
    }

    if (vp === PIN_RIGHT || vp === PIN_STRETCH) {
        off.to = t;
        off.bo = b - parentHeight;
    } else if (vp === PIN_CENTER) {
        off.to = t - parentHeight / 2;
        off.bo = b - parentHeight / 2;
    } else if (vp === PIN_PROPORTIONAL) {
        off.to = t - (node.topProportionalRatio || 0) * parentHeight;
        off.bo = b - (node.bottomProportionalRatio || 0) * parentHeight;
    }
    node.__scruiOff = off;
}

export function designPass(root: any, stageW: number, stageH: number): void {
    const walk = function (node: any, pw: number, ph: number) {
        initOffsets(node, pw, ph);
        const kids = node.children || [];
        const nw = typeof node.width === "number" ? node.width : 0;
        const nh = typeof node.height === "number" ? node.height : 0;
        for (let i = 0; i < kids.length; i += 1) {
            walk(kids[i], nw, nh);
        }
    };
    walk(root, stageW, stageH);
}

export function updatePosition(node: any, parentWidth: number, parentHeight: number): { x: number; y: number; w: number; h: number } {
    const off = node.__scruiOff || { lo: 0, ro: 0, to: 0, bo: 0 };
    const l = typeof node.left === "number" ? node.left : 0;
    const t = typeof node.top === "number" ? node.top : 0;
    let x = l;
    let y = t;
    let w = typeof node.width === "number" ? node.width : 0;
    let h = typeof node.height === "number" ? node.height : 0;
    const hp = typeof node.horizontalPinType === "number" ? node.horizontalPinType : PIN_LEFT;
    const vp = typeof node.verticalPinType === "number" ? node.verticalPinType : PIN_LEFT;

    if (hp === PIN_STRETCH) {
        w = Math.max(parentWidth - off.lo + off.ro, 0);
    } else if (hp === PIN_RIGHT) {
        x = parentWidth - w + off.ro;
    } else if (hp === PIN_CENTER) {
        x = parentWidth / 2 + off.lo;
        w = Math.max(parentWidth / 2 + off.ro - x, 0);
    } else if (hp === PIN_FILL) {
        x = 0;
        w = parentWidth;
    } else if (hp === PIN_PROPORTIONAL) {
        x = (node.leftProportionalRatio || 0) * parentWidth + off.lo;
        w = Math.max(off.ro + (node.rightProportionalRatio || 0) * parentWidth - x, 0);
    }

    if (vp === PIN_STRETCH) {
        h = Math.max(parentHeight - off.to + off.bo, 0);
    } else if (vp === PIN_RIGHT) {
        y = parentHeight - h + off.bo;
    } else if (vp === PIN_CENTER) {
        y = parentHeight / 2 + off.to;
        h = Math.max(parentHeight / 2 + off.bo - y, 0);
    } else if (vp === PIN_FILL) {
        y = 0;
        h = parentHeight;
    } else if (vp === PIN_PROPORTIONAL) {
        y = (node.topProportionalRatio || 0) * parentHeight + off.to;
        h = Math.max(off.bo + (node.bottomProportionalRatio || 0) * parentHeight - y, 0);
    }

    return { x: x, y: y, w: w, h: h };
}

function isHiddenStateLayer(comment: string): boolean {
    if (!comment) { return false; }
    return !!(HOVER_LAYERS[comment] || SELECT_LAYERS[comment] || ALERT_LAYERS[comment]);
}

function placeScruiNode(
    host: any,
    doc: Document,
    patchId: string,
    outerNode: any,
    layoutRef: string,
    node: any,
    parentEl: HTMLElement,
    rect: { x: number; y: number; w: number; h: number },
    pushEvent: (host: any, patchId: string, action: string, targetId?: string | null, value?: string | null) => void
): void {
    if (!node || node.visibility === false || isHiddenStateLayer(node.comment || "")) {
        return;
    }

    const el = doc.createElement("div");
    el.className = "simoder-scrui-el";
    if (el.style) {
        el.style.position = "absolute";
        el.style.left = rect.x.toFixed(2) + "px";
        el.style.top = rect.y.toFixed(2) + "px";
        el.style.width = rect.w.toFixed(2) + "px";
        el.style.height = rect.h.toFixed(2) + "px";
        if (node.desiredOpacity !== undefined && node.desiredOpacity !== null) {
            el.style.opacity = String(node.desiredOpacity);
        }
        if (node.zIndex !== undefined && node.zIndex !== null) {
            el.style.zIndex = String(node.zIndex);
        }
        if (node.overflowType === 1) {
            el.style.overflow = "hidden";
        } else if (node.overflowType === 4) {
            el.style.overflow = "auto";
        }
        if (node.rootElement && node.rootElement.backgroundColor) {
            el.style.backgroundColor = String(node.rootElement.backgroundColor);
        }
    }
    if (node.instanceID !== undefined && el.setAttribute) {
        el.setAttribute("data-scrui-iid", String(node.instanceID));
    }

    const isButton = node.type === "cButton" || node.buttonType !== undefined && node.buttonType !== null;
    const onActivate = isButton
        ? function () {
            const targetId = String(node.controlID || node.instanceID || outerNode.id || "scrui_btn");
            const payload = node.comment ? String(node.comment) : layoutRef;
            pushEvent(host, patchId, outerNode.action || "layout_click", targetId, payload);
        }
        : undefined;

    const dr = node.drawable;
    if (dr && typeof dr === "object") {
        if (dr.type === 1) {
            const st = dr.nineSliceStyles || dr.styles || [];
            if (st.length > 0) {
                attachGameDrawable(doc, el, {
                    kind: "nine_slice",
                    states: st,
                    selected: node.isSelected === true,
                    host: host,
                    onActivate: onActivate,
                });
            }
        } else if (dr.type === 2 && dr.images && dr.images.length > 0) {
            attachGameDrawable(doc, el, {
                kind: "image",
                states: dr.images,
                selected: node.isSelected === true,
                host: host,
                onActivate: onActivate,
            });
        } else if (dr.type === 5 && dr.cssStyles && dr.cssStyles.length > 0) {
            attachGameDrawable(doc, el, {
                kind: "css",
                states: dr.cssStyles,
                selected: node.isSelected === true,
                host: host,
                onActivate: onActivate,
            });
        }
    } else if (onActivate) {
        el.onclick = onActivate;
    }

    if (typeof node.text === "string" && node.text.length > 0) {
        const txtEl = doc.createElement("div");
        txtEl.className = "simoder-scrui-text" + (node.textStyle ? " " + String(node.textStyle) : "");
        txtEl.textContent = node.text;
        if (node.textColor && txtEl.style) {
            txtEl.style.color = String(node.textColor);
        }
        el.appendChild(txtEl);
    }

    parentEl.appendChild(el);

    const kids = node.children || [];
    for (let i = 0; i < kids.length; i += 1) {
        const child = kids[i];
        const childRect = updatePosition(child, rect.w, rect.h);
        placeScruiNode(host, doc, patchId, outerNode, layoutRef, child, el, childRect, pushEvent);
    }
}

/**
 * Render a declarative SimCity `.layout` (`UiNodeKind::GameLayout`) inside `outerNode`
 * using the two-pass `scrui` pin engine.
 */
export function renderGameLayoutNode(
    host: any,
    doc: Document,
    patchId: string,
    outerNode: any,
    pushEvent: (host: any, patchId: string, action: string, targetId?: string | null, value?: string | null) => void
): HTMLElement {
    const layoutRef = String((outerNode && outerNode.value) || "");
    const rawTree = host && host.gameLayouts ? host.gameLayouts[layoutRef] : null;

    // @summary Instantiate the installed control with the game's own scrui implementation.
    if (outerNode.tone === "native" && rawTree) {
        const scrui: any = (window as any).scrui;
        const mgr = scrui && scrui.gUIManager;
        const anchorTarget = outerNode.anchor && mgr && mgr.FindControlByID && mgr.FindControlByID(outerNode.anchor.target);
        const parent = anchorTarget && anchorTarget.mParentControl || (mgr && mgr.GetRootWindow && mgr.GetRootWindow());
        if (parent && scrui.cControlBase && typeof scrui.cControlBase.Deserialize === "function") {
            const source = JSON.parse(JSON.stringify(rawTree));
            source.controlID = 0;
            // @summary Isolate modal tabs from radio groups owned by the game's root window.
            if (outerNode.nativeTab) { source.buttonType = 1; }
            const control = scrui.cControlBase.Deserialize(source, parent);
            if (control && control.mRootElement) {
                if (outerNode.className && typeof control.GetClassName === "function") {
                    const instanceClasses = String(outerNode.className).replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 256);
                    const nativeClassName = control.GetClassName;
                    control.GetClassName = function () { return cx(nativeClassName.apply(this, arguments), instanceClasses); };
                    control.mRootElement.className = control.GetClassName();
                }
                control.SetPosition(0, 0, source.width, source.height);
                const scale = outerNode.height > 0 ? outerNode.height / source.height : 1;
                if (scale !== 1 && typeof control.SetScale === "function") {
                    control.mRootElement.style.webkitTransformOrigin = "0 0";
                    control.SetScale(scale);
                }
                const child = source.children && source.children[0];
                const text = child && child.controlID && control.FindControlByID && control.FindControlByID(child.controlID)
                    || control.mChildren && control.mChildren[0];
                if (text && typeof text.SetText === "function") {
                    text.SetText(String(outerNode.label || "") + (outerNode.badge ? " (" + outerNode.badge + ")" : ""));
                    // @summary Keep the original text style readable when the native button is scaled down.
                    if (scale < 1 && text.mTextElement && typeof text.SetScale === "function" && window.getComputedStyle) {
                        const fontSize = parseFloat(window.getComputedStyle(text.mTextElement, null).fontSize || "0");
                        if (fontSize > 0 && fontSize * scale < 10) {
                            text.SetScale(10 / (fontSize * scale));
                        }
                    }
                }
                if (typeof control.SetEnabled === "function") { control.SetEnabled(!outerNode.disabled); }
                if (outerNode.nativeTab && typeof control.SetSelected === "function") { control.SetSelected(outerNode.selected === true); }
                if (outerNode.tooltip && typeof control.SetTooltipText === "function") { control.SetTooltipText(String(outerNode.tooltip)); }
                const activate = function () {
                    if (outerNode.disabled) { return; }
                    pushEvent(host, patchId, outerNode.action || "layout_click", outerNode.id, null);
                };
                if (outerNode.anchor || outerNode.nativeTab) { control.RegisterEventCallback(scrui.kMsgTypeButtonClicked, activate); }
                host.nativeLayoutControls = host.nativeLayoutControls || [];
                host.nativeLayoutControls.push(control);
                const nativeWrap = doc.createElement("div");
                nativeWrap.style.position = "relative";
                nativeWrap.style.width = (source.width * scale) + "px";
                nativeWrap.style.height = (source.height * scale) + "px";
                nativeWrap.style.pointerEvents = "none";
                if (outerNode.anchor) { nativeWrap.style.margin = "0"; }
                (nativeWrap as any).__nativeControl = control;
                (nativeWrap as any).__nativeSetText = function (value: string): void {
                    if (text && typeof text.SetText === "function") { text.SetText(value); }
                };
                (nativeWrap as any).__nativeAnchor = outerNode.anchor;
                if (!outerNode.anchor) {
                    // @summary Keep native controls inside their modal's clipping and stacking context.
                    nativeWrap.style.display = "inline-block";
                    control.mRootElement.style.pointerEvents = "auto";
                    // @summary Modal input is isolated from scrui, so forward activation at the DOM boundary.
                    if (!outerNode.nativeInput) {
                        const trigger = outerNode.nativeTab && typeof control.Private_OnClick === "function"
                            ? function () { if (!outerNode.disabled) { control.Private_OnClick(); } }
                            : activate;
                        control.mRootElement.onclick = trigger;
                        control.mRootElement.setAttribute("role", "button");
                        control.mRootElement.setAttribute("tabindex", outerNode.disabled ? "-1" : "0");
                        control.mRootElement.setAttribute("aria-disabled", outerNode.disabled ? "true" : "false");
                        control.mRootElement.onkeydown = function (event: any) {
                            if (event && (event.keyCode === 13 || event.keyCode === 32)) {
                                if (event.preventDefault) { event.preventDefault(); }
                                trigger();
                            }
                        };
                        if (outerNode.nativeTab) {
                            // @summary Forward hover to the original control while modal events stay isolated.
                            control.mRootElement.onmouseover = function (event: any) {
                                const from = event && event.relatedTarget;
                                if ((!from || !control.mRootElement.contains(from)) && typeof control.Private_OnGainFocus === "function") { control.Private_OnGainFocus(null); }
                            };
                            control.mRootElement.onmouseout = function (event: any) {
                                const to = event && event.relatedTarget;
                                if ((!to || !control.mRootElement.contains(to)) && typeof control.Private_OnLoseFocus === "function") { control.Private_OnLoseFocus(null); }
                            };
                            control.mRootElement.setAttribute("role", "tab");
                            control.mRootElement.setAttribute("aria-selected", outerNode.selected ? "true" : "false");
                            nativeWrap.style.width = (100 / outerNode.tabCount) + "%";
                            control.__simoderFillWidth = true;
                            control.__simoderTabLabel = String(outerNode.label || "") + (outerNode.badge ? " (" + outerNode.badge + ")" : "");
                        }
                    } else {
                        nativeWrap.style.display = "block";
                        nativeWrap.style.width = "100%";
                        control.__simoderFillWidth = true;
                    }
                    if (control.mImageElement && control.mImageElement.style) {
                        control.mImageElement.style.left = "0px";
                        control.mImageElement.style.top = "0px";
                    }
                    nativeWrap.appendChild(control.mRootElement);
                    control.__simoderModalWrapper = nativeWrap;
                }
                return nativeWrap;
            }
        }
    }

    if (outerNode.tone === "native") {
        const unavailable = doc.createElement("div");
        unavailable.textContent = "Native game control unavailable";
        return unavailable;
    }

    const wrap = doc.createElement("div");
    wrap.className = "simoder-game-layout";
    const stageW = typeof outerNode?.width === "number" && outerNode.width > 0
        ? outerNode.width
        : (rawTree && typeof rawTree.width === "number" && rawTree.width > 0 ? rawTree.width : 320);
    const stageH = typeof outerNode?.height === "number" && outerNode.height > 0
        ? outerNode.height
        : (rawTree && typeof rawTree.height === "number" && rawTree.height > 0 ? rawTree.height : 120);

    if (wrap.style) {
        wrap.style.position = "relative";
        wrap.style.overflow = "hidden";
        wrap.style.width = stageW + "px";
        wrap.style.height = stageH + "px";
    }

    if (!rawTree || typeof rawTree !== "object") {
        const diag = doc.createElement("div");
        diag.className = "simoder-text-muted Body_10_LT_Vmid_Grey";
        diag.textContent = "Layout unavailable: " + (layoutRef || "(empty)");
        wrap.appendChild(diag);
        return wrap;
    }

    const tree = JSON.parse(JSON.stringify(rawTree));
    const designW = typeof tree.width === "number" && tree.width > 0 ? tree.width : stageW;
    const designH = typeof tree.height === "number" && tree.height > 0 ? tree.height : stageH;
    designPass(tree, designW, designH);
    placeScruiNode(host, doc, patchId, outerNode, layoutRef, tree, wrap, {
        x: 0,
        y: 0,
        w: stageW,
        h: stageH,
    }, pushEvent);

    return wrap;
}
