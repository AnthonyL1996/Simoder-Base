/**
 * Declarative widget DOM renderer for `Simoder-Base` (strict ES5 compatible, no raw HTML).
 */

import { cva } from "../utils/cva";
import { createNativeCloseButton, createNativeIconButton, playNativeSound } from "../scrui-adapter";
import { attachGameDrawable } from "./drawable";
import { createNativePillButton } from "./pill-button";
import { renderGameLayoutNode } from "./scrui-layout";
import { renderNativeTabsNode } from "./tabs";
import { renderPreviewStageNode, renderSplitViewNode } from "./split-stage";

const progressFillVariants = cva("simoder-progress-fill", {
    variants: {
        tone: {
            primary: "Progress_Green",
            info: "Tab_Btm_Blue_Rounded",
            warning: "Progress_Orange",
            danger: "Progress_Red",
        },
    },
    defaultVariants: { tone: "primary" },
});

function pushEvent(host: any, patchId: string, action: string, targetId?: string | null, value?: string | null): void {
    if (!action || (host.events && host.events.length >= 64)) {
        return;
    }
    host.events.push({
        patchId: String(patchId),
        action: String(action || "click"),
        targetId: targetId ? String(targetId) : null,
        value: value === undefined || value === null ? null : String(value),
    });
}

function appendSafeClassName(el: HTMLElement, rawClassName?: string | null): void {
    if (!el || typeof rawClassName !== "string" || !rawClassName) {
        return;
    }
    const safe = rawClassName.replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 256).replace(/^\s+|\s+$/g, "");
    if (safe) {
        el.className = (el.className ? el.className + " " : "") + safe;
    }
}

function isIconButtonNode(kind: string, node: any): boolean {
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

export function renderDeclarativeNode(host: any, doc: Document, patchId: string, node: any): HTMLElement {
    const kind = (node && node.kind) || "panel";
    let el: HTMLElement;
    let childHost: HTMLElement | null = null;
    let footerHost: HTMLElement | null = null;
    let skipDefaultChildren = false;

    if (isIconButtonNode(kind, node)) {
        const tone = String(node.tone || "");
        const inferredVariant =
            node.variant ||
            (tone.indexOf("minimize") === 0 || node.icon === "minimize"
                ? "minimize"
                : tone.indexOf("close") === 0 || node.icon === "close"
                  ? "close"
                  : "custom");
        const inferredPlacement =
            node.placement ||
            (tone === "icon" || tone === "minimize" || tone === "close" ? "top-right" : undefined);
        el = createNativeIconButton(host, doc, {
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
    } else if (kind === "button" && (node.tone === "close" || node.tone === "close-inline")) {
        el = createNativeCloseButton(host, doc, {
            inline: node.tone === "close-inline",
            disabled: node.disabled === true,
            tooltip: node.tooltip || null,
            className: node.className || null,
            onActivate: function () {
                pushEvent(host, patchId, node.action || "close", node.id || "close_btn", null);
            },
        });
    } else if (kind === "button" || kind === "toggle" || kind === "toolbar_button") {
        el = createNativePillButton(host, doc, {
            id: node.id,
            label: node.label,
            badge: node.badge,
            tone: node.tone,
            tooltip: node.tooltip,
            disabled: node.disabled === true,
            isToggle: kind === "toggle",
            checked: node.checked === true,
            drawable: node.drawable || null,
            onActivate: function () {
                const payload = kind === "toggle" ? String(!node.checked) : null;
                pushEvent(host, patchId, node.action || "click", node.id, payload);
            },
        });
    } else if (kind === "input") {
        el = doc.createElement("div");
        el.className = "simoder-field";
        if (node.label) {
            const lbl = doc.createElement("div");
            lbl.className = "simoder-field-label achievementModuleTitle";
            lbl.textContent = node.label;
            el.appendChild(lbl);
        }
        const nativeInput: any = node.source ? renderGameLayoutNode(host, doc, patchId, {
            value: node.source, tone: "native", nativeInput: true, disabled: node.disabled, id: node.id,
        }, pushEvent) : null;
        const nativeControl = nativeInput && nativeInput.__nativeControl;
        const inp: HTMLInputElement = nativeControl && nativeControl.mTextElement || doc.createElement("input");
        if (!nativeInput) { inp.type = "text"; inp.className = "simoder-input textInputPadded textTextFieldInput"; }
        if (nativeControl && typeof nativeControl.SetMaxLength === "function") { nativeControl.SetMaxLength(1024); }
        inp.disabled = node.disabled === true;
        inp.value = node.value || "";
        if (node.placeholder) { inp.placeholder = node.placeholder; }
        let inputTimer: any = null;
        inp.oninput = function () {
            if (typeof setTimeout !== "function") { return; }
            if (inputTimer && typeof clearTimeout === "function") { clearTimeout(inputTimer); }
            inputTimer = setTimeout(function () {
                pushEvent(host, patchId, node.action || "change", node.id, inp.value);
            }, 120);
        };
        const nativeChange = inp.onchange;
        inp.onchange = function (event: any) {
            if (nativeChange) { nativeChange.call(inp, event); }
            if (inputTimer && typeof clearTimeout === "function") { clearTimeout(inputTimer); inputTimer = null; }
            pushEvent(host, patchId, node.action || "change", node.id, inp.value);
        };
        el.appendChild(nativeInput || inp);
    } else if (kind === "select") {
        el = doc.createElement("div");
        el.className = "simoder-field";
        const sel = doc.createElement("select");
        sel.className = "simoder-select textInputPadded textTextFieldInput";
        const opts = node.options || [];
        for (let i = 0; i < opts.length; i += 1) {
            const optEl = doc.createElement("option");
            optEl.value = opts[i].value || "";
            optEl.textContent = opts[i].label || opts[i].value || "";
            sel.appendChild(optEl);
        }
        if (node.value !== undefined && node.value !== null) { sel.value = String(node.value); }
        sel.onchange = function () { pushEvent(host, patchId, node.action || "change", node.id, sel.value); };
        el.appendChild(sel);
    } else if (kind === "slider") {
        const sMin = typeof node.min === "number" ? node.min : 0;
        const sMax = typeof node.max === "number" ? node.max : 100;
        const sVal = node.value !== undefined && node.value !== null ? String(node.value) : String(sMin);
        el = doc.createElement("div");
        el.className = "simoder-field";
        const lbl = doc.createElement("div");
        lbl.className = "simoder-field-label";
        lbl.textContent = (node.label ? node.label + ": " : "") + sVal;
        el.appendChild(lbl);
        const rng = doc.createElement("input");
        rng.type = "range";
        rng.className = "simoder-slider";
        rng.min = String(sMin);
        rng.max = String(sMax);
        rng.step = String(typeof node.step === "number" && node.step > 0 ? node.step : 1);
        rng.value = sVal;
        rng.onchange = function () {
            lbl.textContent = (node.label ? node.label + ": " : "") + rng.value;
            pushEvent(host, patchId, node.action || "change", node.id, rng.value);
        };
        el.appendChild(rng);
    } else if (kind === "checkbox") {
        el = doc.createElement("label");
        el.className = "simoder-checkbox-wrap";
        const cb = doc.createElement("input");
        cb.type = "checkbox";
        cb.checked = node.checked === true;
        cb.onchange = function () { pushEvent(host, patchId, node.action || "change", node.id, String(!!cb.checked)); };
        el.appendChild(cb);
        const cbTxt = doc.createElement("span");
        cbTxt.textContent = node.label || "";
        el.appendChild(cbTxt);
    } else if (kind === "progress") {
        const pMin = typeof node.min === "number" ? node.min : 0;
        const pMax = typeof node.max === "number" && node.max > pMin ? node.max : pMin + 100;
        let pCur = Number(node.value !== undefined && node.value !== null ? node.value : pMin);
        if (isNaN(pCur)) { pCur = pMin; }
        const pct = Math.max(0, Math.min(100, Math.round(((pCur - pMin) * 100) / (pMax - pMin))));
        el = doc.createElement("div");
        el.className = "simoder-field";
        const lbl = doc.createElement("div");
        lbl.className = "simoder-field-label achievementModuleTitle";
        lbl.textContent = node.label ? node.label + " (" + pct + "%)" : pct + "%";
        el.appendChild(lbl);
        const track = doc.createElement("div");
        track.className = "simoder-progress-track Progress_Recessed_Background";
        const fill = doc.createElement("div");
        fill.className = progressFillVariants({
            tone: node.tone === "info" || node.tone === "warning" || node.tone === "danger" ? node.tone : "primary",
        });
        if (fill.style) { fill.style.width = pct + "%"; }
        track.appendChild(fill);
        el.appendChild(track);
    } else if (kind === "split_view") {
        skipDefaultChildren = true;
        el = renderSplitViewNode(doc, node, function (childNode: any) {
            return renderDeclarativeNode(host, doc, patchId, childNode);
        });
    } else if (kind === "preview_stage") {
        skipDefaultChildren = true;
        el = renderPreviewStageNode(doc, node, function (childNode: any) {
            return renderDeclarativeNode(host, doc, patchId, childNode);
        });
    } else if (kind === "game_layout") {
        skipDefaultChildren = true;
        el = renderGameLayoutNode(host, doc, patchId, node, pushEvent);
    } else if (kind === "tabs") {
        skipDefaultChildren = true;
        el = renderNativeTabsNode(
            host,
            doc,
            patchId,
            node,
            function (childNode: any) {
                return renderDeclarativeNode(host, doc, patchId, childNode);
            },
            pushEvent
        );
    } else if (kind === "keybind") {
        const displayChord = (node.value && String(node.value).length > 0) ? String(node.value) : (node.placeholder || "Unbound");
        let beginCapture: () => void;
        const native = !!node.source;
        const btn: any = native ? renderGameLayoutNode(host, doc, patchId, {
            value: node.source, tone: "native", label: displayChord, disabled: node.disabled, id: node.id,
        }, function () { beginCapture(); }) : doc.createElement("button");
        if (!native) { btn.type = "button"; btn.className = "simoder-btn simoder-keybind-btn"; }
        if (btn.style) { btn.style.outline = "none"; }
        if (node.tone === "danger") { btn.className += " simoder-btn-danger"; }
        else if (node.tone === "primary") { btn.className += " simoder-btn-primary"; }
        else if (node.tone === "warning") { btn.className += " simoder-btn-warning"; }
        if (node.disabled === true) { btn.disabled = true; }
        const kbSpan = doc.createElement("span");
        kbSpan.className = "simoder-btn-label";
        if (!native) { kbSpan.textContent = displayChord; btn.appendChild(kbSpan); }
        /** @summary Update the actual game text control while capturing a shortcut. */
        const setChordText = function (value: string): void {
            if (native && btn.__nativeSetText) { btn.__nativeSetText(value); }
            else { kbSpan.textContent = value; }
        };
        const keyTokenFromEvent = function (e: any): string | null {
            const c = e ? (e.keyCode || e.which) : 0;
            if (c >= 65 && c <= 90) { return String.fromCharCode(c); }
            if (c >= 48 && c <= 57) { return String.fromCharCode(c); }
            if (c >= 112 && c <= 123) { return "F" + String(c - 111); }
            const map: { [code: number]: string } = {
                32: "Space", 13: "Enter", 9: "Tab", 27: "Esc", 8: "Backspace",
                46: "Delete", 45: "Insert", 36: "Home", 35: "End", 33: "PageUp",
                34: "PageDown", 38: "Up", 40: "Down", 37: "Left", 39: "Right",
                192: "Backquote", 189: "Minus", 187: "Equal", 219: "BracketLeft",
                221: "BracketRight", 186: "Semicolon", 222: "Quote", 188: "Comma",
                190: "Period", 191: "Slash", 220: "Backslash"
            };
            return map[c] || null;
        };
        beginCapture = function () {
            if (node.disabled || host.keybindCaptureActive) { return; }
            host.keybindCaptureActive = true;
            setChordText("Press key...");
            btn.className += " simoder-keybind-capturing";
            const onKey = function (e: any) {
                const c = e ? (e.keyCode || e.which) : 0;
                if (c === 16 || c === 17 || c === 18 || c === 91 || c === 92) {
                    if (e && e.preventDefault) { e.preventDefault(); }
                    if (e && e.stopPropagation) { e.stopPropagation(); }
                    return;
                }
                if (e && e.preventDefault) { e.preventDefault(); }
                if (e && e.stopPropagation) { e.stopPropagation(); }
                if (e && e.stopImmediatePropagation) { e.stopImmediatePropagation(); }
                doc.removeEventListener("keydown", onKey, true);
                host.keybindCaptureActive = false;
                btn.className = String(btn.className || "").replace(/\s*simoder-keybind-capturing/g, "");
                if (c === 27) {
                    setChordText(displayChord);
                    return;
                }
                if (c === 8 && !e.ctrlKey && !e.altKey && !e.shiftKey) {
                    setChordText(node.placeholder || "Unbound");
                    pushEvent(host, patchId, node.action || "rebind_key", node.id, "");
                    return;
                }
                const tok = keyTokenFromEvent(e);
                if (!tok) {
                    setChordText(displayChord);
                    return;
                }
                const parts: string[] = [];
                if (e.ctrlKey) { parts.push("Ctrl"); }
                if (e.altKey) { parts.push("Alt"); }
                if (e.shiftKey) { parts.push("Shift"); }
                parts.push(tok);
                const chord = parts.join("+");
                setChordText(chord);
                pushEvent(host, patchId, node.action || "rebind_key", node.id, chord);
            };
            doc.addEventListener("keydown", onKey, true);
        };
        if (!native) { btn.onclick = beginCapture; }
        el = btn;
    } else if (kind === "divider") {
        el = doc.createElement("div");
        el.className = "simoder-divider HUD_Palette_Divider";
    } else if (kind === "badge") {
        el = doc.createElement("span");
        el.className = "simoder-badge" + (node.tone === "primary" ? " simoder-badge-ok" : (node.tone === "muted" ? " simoder-badge-muted" : ""));
        el.textContent = node.label || node.text || "";
    } else if (kind === "text") {
        const isSelectable = node.selectable === true;
        el = doc.createElement("div");
        el.className = (node.tone === "muted" ? "simoder-text-muted Body_10_LT_Vmid_Grey"
            : node.tone === "title" ? "simoder-text-title achievementModuleTitle"
            : node.tone === "danger" ? "simoder-text simoder-text-danger"
            : "simoder-text textPalettePanelinfoTextDark") + (isSelectable ? " simoder-text-selectable" : "");
        el.textContent = node.text || node.label || "";
    } else if (kind === "modal" || kind === "window") {
        el = doc.createElement("div");
        const isWindow = kind === "window";
        el.className = (isWindow ? "simoder-window" : "simoder-modal") + " Panel_Background_AllRounded";
        if (!isWindow && el.style) {
            const vw = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
            const vh = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 720;
            if (vw > 0) {
                const modalW = Math.min(620, Math.max(300, vw - 48));
                el.style.width = modalW + "px";
                el.style.left = Math.round((vw - modalW) / 2) + "px";
                el.style.marginLeft = "0";
            }
            if (vh > 0) {
                const modalH = Math.min(520, Math.max(320, vh - 52));
                el.style.height = modalH + "px";
                el.style.top = Math.round((vh - modalH) / 2) + "px";
                el.style.bottom = "auto";
            }
        }
        const hdrBar = doc.createElement("div");
        hdrBar.className = (isWindow ? "simoder-window-header" : "simoder-modal-header") + " Panel_Header";
        const showClose = isWindow ? (node.closable !== false && !!node.action) : !!node.action;
        if (showClose) {
            const closeEl = createNativeCloseButton(host, doc, {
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
        const titleSpan = doc.createElement("span");
        const isTitleSelectable = node.selectable === true;
        titleSpan.className = "simoder-modal-title textRegionHeader" + (isTitleSelectable ? " simoder-modal-title-selectable" : "");
        titleSpan.textContent = node.label || "";
        hdrBar.appendChild(titleSpan);
        el.appendChild(hdrBar);
        childHost = doc.createElement("div");
        childHost.className = (isWindow ? "simoder-window-body" : "simoder-modal-body") + " Panel_Background";
        el.appendChild(childHost);
        if (node.minimizable === true) {
            const targetBody = childHost;
            const minEl = createNativeIconButton(host, doc, {
                variant: "minimize",
                placement: "top-right",
                className: "simoder-minimize-btn",
                tooltip: "Minimize",
                onActivate: function () {
                    if (isWindow && targetBody && targetBody.style) {
                        targetBody.style.display = targetBody.style.display === "none" ? "" : "none";
                    }
                    pushEvent(host, patchId, "minimize", node.id || "window_minimize", null);
                },
            });
            hdrBar.appendChild(minEl);
        }
    } else if (kind === "row" && node.tone === "pagination-dots") {
        el = doc.createElement("div");
        el.className = "simoder-pagination-dots";
        const opts = node.options || [];
        const activeVal = node.value !== undefined && node.value !== null ? String(node.value) : "0";
        if (opts.length > 0 && (!node.children || node.children.length === 0)) {
            skipDefaultChildren = true;
            for (let di = 0; di < opts.length; di += 1) {
                const dotOpt = opts[di];
                const dotVal = dotOpt && dotOpt.value !== undefined ? String(dotOpt.value) : String(di);
                const dotBtn = doc.createElement("button");
                dotBtn.type = "button";
                dotBtn.className = "simoder-dot-btn" + (dotVal === activeVal ? " simoder-dot-btn-active" : "");
                if (dotOpt && dotOpt.label && dotBtn.setAttribute) {
                    dotBtn.setAttribute("title", String(dotOpt.label));
                    dotBtn.setAttribute("aria-label", String(dotOpt.label));
                }
                dotBtn.onmouseover = function () { playNativeSound(host, "hover"); };
                dotBtn.onclick = (function (val: string, idx: number) {
                    return function () {
                        playNativeSound(host, "down");
                        pushEvent(host, patchId, node.action || "select_slide", node.id || ("dot_" + idx), val);
                    };
                })(dotVal, di);
                el.appendChild(dotBtn);
            }
        }
    } else {
        el = doc.createElement("div");
        if (kind === "row" && node.tone === "window-controls") { el.className = "simoder-window-controls"; }
        else if (kind === "row") { el.className = "simoder-row"; }
        else if (kind === "hud_dock") { el.className = "simoder-hud-dock Panel_Background_AllRounded"; }
        else if (node.tone === "scroll") { el.className = "simoder-panel simoder-panel-scroll Panel_Recessed_Background"; }
        else if (node.tone === "danger") { el.className = "simoder-panel simoder-panel-danger Critical_Red"; }
        else { el.className = "simoder-panel BuildingRollover_Background_White"; }
        const isSelectable = node.selectable === true;
        const textClass = isSelectable ? " simoder-text-selectable" : "";
        if (node.label) {
            const hdr = doc.createElement("div");
            hdr.className = "simoder-text-title achievementModuleTitle" + textClass;
            hdr.textContent = node.label;
            el.appendChild(hdr);
        }
        if (node.text) {
            const bodyTxt = doc.createElement("div");
            bodyTxt.className = "simoder-text textPalettePanelinfoTextDark" + textClass;
            bodyTxt.textContent = node.text;
            el.appendChild(bodyTxt);
        }
        if (node.drawable && node.drawable.states && node.drawable.states.length > 0) {
            attachGameDrawable(doc, el, {
                kind: node.drawable.kind,
                states: node.drawable.states,
                borderWidth: node.drawable.borderWidth,
                disabled: node.disabled === true,
                selected: node.checked === true,
                host: host,
            });
        }
    }

    if (node.id && el.setAttribute) {
        el.setAttribute("data-simoder-target", String(node.id));
    }
    appendSafeClassName(el, node.className);

    const children = skipDefaultChildren ? [] : (node.children || []);
    for (let i = 0; i < children.length; i += 1) {
        const ch = children[i];
        const rendered = renderDeclarativeNode(host, doc, patchId, ch);
        if (kind === "modal" && ch && ch.tone === "footer") {
            if (!footerHost) {
                footerHost = doc.createElement("div");
                footerHost.className = "simoder-modal-footer Panel_Footer";
                el.appendChild(footerHost);
            }
            footerHost.appendChild(rendered);
        } else {
            const mountTarget = childHost || el;
            if (ch && ch.kind === "button" && ch.tone === "close" && mountTarget.className.indexOf("simoder-has-close-btn") === -1) {
                mountTarget.className += " simoder-has-close-btn";
            }
            mountTarget.appendChild(rendered);
        }
    }
    if (kind === "modal" && childHost && !footerHost) {
        childHost.className += " simoder-modal-body-nofooter";
    }
    return el;
}
