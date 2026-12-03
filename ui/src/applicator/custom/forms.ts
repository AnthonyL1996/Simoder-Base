/**
 * Scalable `Custom` form widgets (`ComboBox` with portal, standalone `Slider`,
 * and `Keybind` capture) for `Simoder-Base` (strict ES5 compatible).
 */

import { cx } from "../utils/cva";
import { attachLiveSliderBehavior } from "../utils/slider-drag";
import { playSoundById } from "../scrui-adapter";
import type { PatchEventWriter } from "../patch-events";
import { getButtonPreset, renderCustomButtonNode, renderCustomGlyph } from "./buttons";
import { attachScalableImageStates, resolveGameAssetUrl } from "./drawable";

export function closeCustomComboPortal(host: any, doc: Document): void {
    if (host) {
        host.__simoderOpenComboId = null;
        host.__simoderOpenComboTrigger = null;
    }
    if (!doc) {
        return;
    }
    const portal = doc.getElementById("simoder-combobox-portal");
    if (portal && portal.parentNode) {
        portal.parentNode.removeChild(portal);
    }
    if (host && host.__simoderComboOutsideHandler && doc.removeEventListener) {
        doc.removeEventListener("mousedown", host.__simoderComboOutsideHandler, true);
        host.__simoderComboOutsideHandler = null;
    }
}

export function positionCustomComboPortal(host: any, doc: Document): void {
    if (!host || !doc) {
        return;
    }
    const portal = doc.getElementById("simoder-combobox-portal") as HTMLElement | null;
    const trigger = host.__simoderOpenComboTrigger as HTMLElement | null;
    if (!portal || !trigger || typeof trigger.getBoundingClientRect !== "function" || !portal.style) {
        return;
    }
    const rect = trigger.getBoundingClientRect();
    const vh = (typeof window !== "undefined" && window.innerHeight) || (doc.documentElement && doc.documentElement.clientHeight) || 720;
    const vw = (typeof window !== "undefined" && window.innerWidth) || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
    const width = Math.max(120, Math.round(rect.width || 195));
    const estH = Math.min(240, Math.max(32, portal.children ? portal.children.length * 26 + 4 : 120));
    const openAbove = rect.bottom + estH > vh - 8 && rect.top > estH + 8;

    portal.style.left = Math.max(4, Math.min(vw - width - 4, Math.round(rect.left))) + "px";
    portal.style.width = width + "px";
    if (openAbove) {
        portal.style.top = "auto";
        portal.style.bottom = Math.max(4, Math.round(vh - rect.top + 2)) + "px";
    } else {
        portal.style.bottom = "auto";
        portal.style.top = Math.round(rect.bottom + 2) + "px";
    }
}

/**
 * Render `Custom.ComboBox` (`kind: "custom_combo_box"` / `"combo_box"`) built on top of
 * `Custom.Button` (`130x28` standard preset) with 9-slice scaling, etched bevel divider,
 * rotating chevron, and a `document.body` floating portal.
 */
export function renderCustomComboBoxNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    pushEvent: PatchEventWriter
): HTMLElement {
    const isDisabled = node.disabled === true;
    const opts: Array<{ value: string; label: string }> = Array.isArray(node.options) ? node.options : [];
    const curVal = node.value !== undefined && node.value !== null ? String(node.value) : "";
    const comboKey = patchId + ":" + String(node.id || "combobox");
    const boxW = typeof node.width === "number" && node.width > 60 ? Math.round(node.width) : 195;
    const boxH = typeof node.height === "number" && node.height > 18 ? Math.round(node.height) : 28;
    const btnPreset = getButtonPreset("standard");

    let selectedIdx = -1;
    let displayLabel = String(node.placeholder || "");
    for (let i = 0; i < opts.length; i += 1) {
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

    const outer = doc.createElement("div");
    outer.className = cx("simoder-field simoder-custom-combobox", isDisabled ? "simoder-custom-combobox-disabled" : undefined);
    if (outer.style) {
        outer.style.display = node.label ? "block" : "inline-block";
        outer.style.verticalAlign = "middle";
        outer.style.width = boxW + "px";
    }

    if (node.label) {
        const lbl = doc.createElement("div");
        lbl.className = "simoder-field-label achievementModuleTitle";
        lbl.textContent = String(node.label);
        outer.appendChild(lbl);
    }

    const trigger = doc.createElement("div");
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

    const textEl = doc.createElement("span");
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

    const divLine1 = doc.createElement("div");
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

    const divLine2 = doc.createElement("div");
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

    const chevSize = Math.max(14, Math.min(22, boxH - 6));
    const chevron = renderCustomGlyph(doc, "chevron-down", chevSize);
    if (chevron) {
        if (chevron.el.style) {
            chevron.el.style.left = "auto";
            chevron.el.style.right = "4px";
            chevron.el.style.top = Math.round((boxH - chevSize) / 2) + "px";
            chevron.el.style.zIndex = "2";
        }
        trigger.appendChild(chevron.el);
    }

    let highlightIdx = selectedIdx >= 0 ? selectedIdx : 0;

    const setExpandedVisual = function (open: boolean) {
        if (trigger.setAttribute) {
            trigger.setAttribute("aria-expanded", open ? "true" : "false");
        }
        if (chevron && chevron.el && chevron.el.style) {
            (chevron.el.style as any).webkitTransform = open ? "rotate(180deg)" : "rotate(0deg)";
            (chevron.el.style as any).transform = open ? "rotate(180deg)" : "rotate(0deg)";
        }
    };

    const selectOption = function (idx: number) {
        const opt = opts[idx];
        if (!opt) {
            return;
        }
        playSoundById("play_clickb");
        textEl.textContent = String(opt.label || opt.value || "");
        setExpandedVisual(false);
        closeCustomComboPortal(host, doc);
        pushEvent(host, patchId, node.action || "change", node.id || "combobox", String(opt.value));
    };

    const openMenu = function () {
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

        const portal = doc.createElement("div");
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

        const rowEls: HTMLElement[] = [];
        const refreshHighlight = function () {
            for (let ri = 0; ri < rowEls.length; ri += 1) {
                const isSel = ri === selectedIdx;
                const isHi = ri === highlightIdx;
                rowEls[ri].className = cx(
                    "simoder-combobox-option",
                    isSel ? "simoder-combobox-option-selected" : undefined,
                    isHi ? "simoder-combobox-option-active" : undefined
                );
            }
        };

        for (let i = 0; i < opts.length; i += 1) {
            const item = doc.createElement("div");
            item.className = "simoder-combobox-option";
            item.textContent = String(opts[i].label || opts[i].value || "");
            if (item.setAttribute) {
                item.setAttribute("role", "option");
                item.setAttribute("data-simoder-option-value", String(opts[i].value));
                item.setAttribute("aria-selected", i === selectedIdx ? "true" : "false");
            }
            (function (idx: number) {
                item.onmouseover = function () {
                    highlightIdx = idx;
                    playSoundById("play_rolloverb");
                    refreshHighlight();
                };
                item.onmousedown = function (e: any) {
                    if (e && e.stopPropagation) { e.stopPropagation(); }
                    selectOption(idx);
                };
            })(i);
            rowEls.push(item);
            portal.appendChild(item);
        }

        refreshHighlight();
        doc.body.appendChild(portal);
        positionCustomComboPortal(host, doc);

        if (doc.addEventListener && host) {
            const onOutside = function (e: any) {
                const tgt = e ? (e.target || e.srcElement) : null;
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

    attachScalableImageStates(doc, trigger, {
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
        onStateChange: function (idx: 0 | 1 | 2 | 3) {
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

    trigger.onkeydown = function (e: any) {
        if (isDisabled) {
            return;
        }
        const code = e ? (e.keyCode || e.which) : 0;
        const isOpen = host && host.__simoderOpenComboId === comboKey;
        if (code === 40) {
            if (e && e.preventDefault) { e.preventDefault(); }
            if (!isOpen) {
                openMenu();
            } else if (opts.length > 0) {
                highlightIdx = Math.min(opts.length - 1, highlightIdx + 1);
                const portal = doc.getElementById("simoder-combobox-portal");
                if (portal && portal.children) {
                    for (let i = 0; i < portal.children.length; i += 1) {
                        (portal.children[i] as HTMLElement).className = cx(
                            "simoder-combobox-option",
                            i === selectedIdx ? "simoder-combobox-option-selected" : undefined,
                            i === highlightIdx ? "simoder-combobox-option-active" : undefined
                        );
                    }
                }
            }
        } else if (code === 38) {
            if (e && e.preventDefault) { e.preventDefault(); }
            if (isOpen && opts.length > 0) {
                highlightIdx = Math.max(0, highlightIdx - 1);
                const portal = doc.getElementById("simoder-combobox-portal");
                if (portal && portal.children) {
                    for (let i = 0; i < portal.children.length; i += 1) {
                        (portal.children[i] as HTMLElement).className = cx(
                            "simoder-combobox-option",
                            i === selectedIdx ? "simoder-combobox-option-selected" : undefined,
                            i === highlightIdx ? "simoder-combobox-option-active" : undefined
                        );
                    }
                }
            }
        } else if (code === 13 || code === 32) {
            if (e && e.preventDefault) { e.preventDefault(); }
            if (isOpen && opts[highlightIdx]) {
                selectOption(highlightIdx);
            } else {
                openMenu();
            }
        } else if (code === 27 && isOpen) {
            if (e && e.preventDefault) { e.preventDefault(); }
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
export function renderCustomSliderNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    pushEvent: PatchEventWriter
): HTMLElement {
    const isDisabled = node.disabled === true;
    const min = typeof node.min === "number" ? node.min : 0;
    const max = typeof node.max === "number" && node.max > min ? node.max : min + 100;
    const step = typeof node.step === "number" && node.step > 0 ? node.step : 1;
    let currentVal = Number(node.value !== undefined && node.value !== null ? node.value : min);
    if (isNaN(currentVal)) { currentVal = min; }
    currentVal = Math.max(min, Math.min(max, currentVal));

    const trackW = typeof node.width === "number" && node.width > 40 ? Math.round(node.width) : 195;
    const trackH = typeof node.height === "number" && node.height >= 6 ? Math.round(node.height) : 11;
    const knobSize = Math.max(16, Math.round(trackH * (27 / 11)));
    const wrapH = Math.max(28, knobSize + 2);

    const outer = doc.createElement("div");
    outer.className = cx("simoder-field simoder-custom-slider", isDisabled ? "simoder-custom-slider-disabled" : undefined);
    if (outer.style) {
        outer.style.width = trackW + "px";
        outer.style.textAlign = "left";
    }

    let labelEl: HTMLElement | null = null;
    if (node.label) {
        labelEl = doc.createElement("div");
        labelEl.className = "simoder-field-label achievementModuleTitle";
        labelEl.textContent = String(node.label) + ": " + String(currentVal);
        outer.appendChild(labelEl);
    }

    const controlBox = doc.createElement("div");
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

    const track = doc.createElement("div");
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

    const fill = doc.createElement("div");
    fill.className = "simoder-custom-slider-fill";
    if (fill.style) {
        fill.style.position = "absolute";
        fill.style.left = "0px";
        fill.style.top = "0px";
        fill.style.height = trackH + "px";
    }
    track.appendChild(fill);
    controlBox.appendChild(track);

    const knob = doc.createElement("div");
    knob.className = "simoder-custom-slider-knob";
    if (knob.style) {
        knob.style.position = "absolute";
        knob.style.top = Math.round((wrapH - knobSize) / 2) + "px";
        knob.style.width = knobSize + "px";
        knob.style.height = knobSize + "px";
        knob.style.backgroundImage = "url('" + resolveGameAssetUrl("Graphics/Common/Buttons/Button_Slider.png") + "')";
        knob.style.backgroundSize = "100% 100%";
        knob.style.backgroundRepeat = "no-repeat";
        knob.style.pointerEvents = "none";
    }
    controlBox.appendChild(knob);

    const syncVisual = function (val: number) {
        const ratio = max > min ? Math.max(0, Math.min(1, (val - min) / (max - min))) : 0;
        const travel = Math.max(1, trackW - knobSize);
        const knobX = Math.round(ratio * travel);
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
    attachLiveSliderBehavior({
        host,
        doc,
        patchId,
        sliderId: node.id || "slider",
        action: node.action || "change",
        min,
        max,
        step,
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
            const knobRect = typeof knob.getBoundingClientRect === "function" ? knob.getBoundingClientRect() : null;
            return knobRect ? knobRect.width : knobSize;
        },
        syncVisual,
        pushEvent,
    });

    outer.appendChild(controlBox);
    return outer;
}

function keyTokenFromEvent(e: any): string | null {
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
        190: "Period", 191: "Slash", 220: "Backslash",
    };
    return map[c] || null;
}

/**
 * Render `Custom.Keybind` (`kind: "custom_keybind"` / `"keybind"`) with optional
 * field label, `Custom.Button` chord display, and live keyboard chord capture.
 */
export function renderCustomKeybindNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const isDisabled = node.disabled === true;
    const unboundText = String(node.placeholder || "Unbound");
    const displayChord = (node.value && String(node.value).length > 0) ? String(node.value) : unboundText;
    const kbKey = patchId + ":" + String(node.id || "keybind");
    const isCapturing = !!(host && host.keybindCaptureActive === kbKey);

    const outer = doc.createElement("div");
    outer.className = "simoder-field simoder-custom-keybind";
    if (node.label) {
        const lbl = doc.createElement("div");
        lbl.className = "simoder-field-label achievementModuleTitle";
        lbl.textContent = String(node.label);
        outer.appendChild(lbl);
    }

    const btn = renderCustomButtonNode(host, doc, patchId, {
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
        const lblSpan = btn.querySelector ? (btn.querySelector(".simoder-custom-btn-label") as HTMLElement | null) : null;
        const setChordText = function (val: string) {
            if (lblSpan) {
                lblSpan.textContent = val;
            }
        };
        setChordText("Press key...");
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
        if (doc.addEventListener) {
            doc.addEventListener("keydown", onKey, true);
        }
    });

    outer.appendChild(btn);
    return outer;
}
