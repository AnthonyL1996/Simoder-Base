/**
 * Scalable `Custom` buttons (`RoundButton`, `Button`, `WindowControls`, `AppBar`)
 * with 1:1 Vanilla fidelity at baseline dimensions and crisp 9-slice/vector scaling.
 * Strict ES5 runtime compatibility.
 */

import { cx } from "../utils/cva";
import type { PatchEventWriter } from "../patch-events";
import {
    NineSliceInsets,
    attachCleanRoundButtonDrawable,
    attachScalableImageStates,
    resolveGameAssetUrl,
} from "./drawable";

const STATE_GLYPH_COLORS: string[] = [
    "rgb(94, 94, 102)",
    "#ffffff",
    "#ffffff",
    "rgb(195, 195, 195)",
];

const ICON_GLYPH_MAP: { [name: string]: { glyph: string; label: string } } = {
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

const STANDARD_BUTTON_IMAGES: string[] = [
    "Graphics/Common/Buttons/Button_Standard_Medium_Normal.png",
    "Graphics/Common/Buttons/Button_Standard_Medium_Highlighted.png",
    "Graphics/Common/Buttons/Button_Standard_Medium_Selected.png",
    "Graphics/Common/Buttons/Button_Standard_Medium_Disabled.png",
];

const PLAY_BUTTON_IMAGES: string[] = [
    "Graphics/Common/Buttons/Button_HUB_Main_Normal.png",
    "Graphics/Common/Buttons/Button_HUB_Main_Highlighted.png",
    "Graphics/Common/Buttons/Button_HUB_Main_Highlighted.png",
    "Graphics/Common/Buttons/Button_HUB_Main_Normal.png",
];


interface ButtonPreset {
    images: string[];
    baseW: number;
    baseH: number;
    insets: NineSliceInsets;
    textClass: string;
    normalColor: string;
    downColor: string;
    disabledColor: string;
    audioOn: string;
    audioDown: string;
}

export function getButtonPreset(variant: string): ButtonPreset {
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

function measureTextPx(doc: Document, text: string, font: string): number {
    if (!text) {
        return 0;
    }
    try {
        const canvas = doc.createElement("canvas") as HTMLCanvasElement;
        const ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
        if (ctx) {
            ctx.font = font;
            return Math.ceil(ctx.measureText(text).width);
        }
    } catch (_e) {}
    return Math.ceil(text.length * 7.5);
}

function drawVectorGlyph(ctx: CanvasRenderingContext2D, icon: string, size: number, color: string): boolean {
    const s = size;
    const mid = s / 2;
    const stroke = Math.max(1.4, s * 0.085);
    ctx.clearRect(0, 0, s, s);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = stroke;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (icon === "close") {
        const r = s * 0.22;
        ctx.beginPath();
        ctx.moveTo(mid - r, mid - r);
        ctx.lineTo(mid + r, mid + r);
        ctx.moveTo(mid + r, mid - r);
        ctx.lineTo(mid - r, mid + r);
        ctx.stroke();
        return true;
    }
    if (icon === "minimize") {
        const r = s * 0.24;
        const y = Math.round(mid + s * 0.08) + 0.5;
        ctx.beginPath();
        ctx.moveTo(mid - r, y);
        ctx.lineTo(mid + r, y);
        ctx.stroke();
        return true;
    }
    if (icon === "maximize") {
        const pad = Math.round(s * 0.28) + 0.5;
        const box = Math.max(4, s - pad * 2);
        ctx.strokeRect(pad, pad, box, box);
        ctx.fillRect(pad, pad, box, Math.max(1.5, Math.round(s * 0.1)));
        return true;
    }
    if (icon === "restore") {
        const p = Math.round(s * 0.25) + 0.5;
        const box = Math.max(4, Math.round(s * 0.38));
        const shift = Math.max(2, Math.round(s * 0.12));
        ctx.strokeRect(p + shift, p, box, box);
        ctx.strokeRect(p, p + shift, box, box);
        ctx.fillRect(p, p + shift, box, Math.max(1.5, Math.round(s * 0.08)));
        return true;
    }
    if (icon === "chevron-up" || icon === "chevron-down" || icon === "chevron-left" || icon === "chevron-right") {
        const dx = s * 0.2;
        const dy = s * 0.14;
        ctx.beginPath();
        if (icon === "chevron-down") {
            ctx.moveTo(mid - dx, mid - dy * 0.6);
            ctx.lineTo(mid, mid + dy);
            ctx.lineTo(mid + dx, mid - dy * 0.6);
        } else if (icon === "chevron-up") {
            ctx.moveTo(mid - dx, mid + dy * 0.6);
            ctx.lineTo(mid, mid - dy);
            ctx.lineTo(mid + dx, mid + dy * 0.6);
        } else if (icon === "chevron-left") {
            ctx.moveTo(mid + dy * 0.6, mid - dx);
            ctx.lineTo(mid - dy, mid);
            ctx.lineTo(mid + dy * 0.6, mid + dx);
        } else {
            ctx.moveTo(mid - dy * 0.6, mid - dx);
            ctx.lineTo(mid + dy, mid);
            ctx.lineTo(mid - dy * 0.6, mid + dx);
        }
        ctx.stroke();
        return true;
    }
    if (icon === "plus") {
        const r = s * 0.23;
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

export function renderCustomGlyph(
    doc: Document,
    icon: string | null | undefined,
    sizePx: number
): { el: HTMLElement; updateState: (idx: 0 | 1 | 2 | 3) => void } | null {
    if (!icon) {
        return null;
    }
    const key = String(icon);
    if (key.indexOf("/") !== -1 || key.indexOf("data:") === 0) {
        const img = doc.createElement("img") as HTMLImageElement;
        img.className = "simoder-custom-glyph-img";
        img.src = resolveGameAssetUrl(key);
        if (img.setAttribute) {
            img.setAttribute("alt", "");
            img.setAttribute("draggable", "false");
            img.setAttribute("data-simoder-icon", key);
        }
        if (img.style) {
            const dim = Math.max(10, Math.round(sizePx * 0.58));
            img.style.width = dim + "px";
            img.style.height = dim + "px";
            img.style.position = "absolute";
            img.style.left = Math.round((sizePx - dim) / 2) + "px";
            img.style.top = Math.round((sizePx - dim) / 2) + "px";
            img.style.pointerEvents = "none";
        }
        return {
            el: img,
            updateState: function (idx: 0 | 1 | 2 | 3) {
                if (img.style) {
                    img.style.opacity = idx === 3 ? "0.45" : "1";
                }
            },
        };
    }

    const canvas = doc.createElement("canvas") as HTMLCanvasElement;
    const ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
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
            updateState: function (idx: 0 | 1 | 2 | 3) {
                drawVectorGlyph(ctx, key, sizePx, STATE_GLYPH_COLORS[idx] || STATE_GLYPH_COLORS[0]);
            },
        };
    }

    const span = doc.createElement("span");
    span.className = "simoder-custom-glyph";
    if (span.setAttribute) {
        span.setAttribute("data-simoder-icon", key);
    }
    const entry = ICON_GLYPH_MAP[key];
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
        updateState: function (idx: 0 | 1 | 2 | 3) {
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
export function renderCustomRoundButtonNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const size = String(node.size || "md");
    const defaultSize = size === "sm" ? 18 : (size === "lg" ? 28 : 22);
    const sizePx = typeof node.width === "number" && node.width > 0
        ? Math.round(node.width)
        : (typeof node.height === "number" && node.height > 0 ? Math.round(node.height) : defaultSize);
    const shape = node.shape === "square" ? "square" : "round";
    const placement = node.placement === "top-right" ? "top-right" : "inline";
    const isDisabled = node.disabled === true;
    const iconKey = node.icon !== undefined && node.icon !== null && String(node.icon).length > 0
        ? String(node.icon)
        : null;

    const root = doc.createElement("div");
    root.className = cx(
        "simoder-custom-round-btn",
        shape === "round" ? "simoder-icon-btn-round" : "simoder-icon-btn-square",
        placement === "top-right" ? "simoder-close-btn" : "simoder-close-btn simoder-close-btn-inline",
        isDisabled ? "simoder-close-btn-disabled" : undefined
    );
    if (root.setAttribute) {
        root.setAttribute("role", "button");
        root.setAttribute("tabindex", isDisabled ? "-1" : "0");
        const reg = iconKey ? ICON_GLYPH_MAP[iconKey] : null;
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

    const glyph = renderCustomGlyph(doc, iconKey, sizePx);
    if (glyph) {
        root.appendChild(glyph.el);
    }

    const children = Array.isArray(node.children) ? node.children : [];
    for (let i = 0; i < children.length; i += 1) {
        root.appendChild(renderChild(children[i]));
    }

    const onActivate = function () {
        if (isDisabled) {
            return;
        }
        if (node.nativeMaximize === true && typeof window !== "undefined") {
            const wh = (window as any).__simoderWindowHost;
            if (wh && typeof wh.toggleMaximize === "function") {
                wh.toggleMaximize();
            }
        }
        pushEvent(host, patchId, node.action || "click", node.id || "round_btn", null);
    };

    return attachCleanRoundButtonDrawable(doc, root, {
        sizePx: sizePx,
        disabled: isDisabled,
        selected: node.selected === true || node.checked === true,
        host: host,
        audio: {
            on: "play_rolloverb",
            down: iconKey === "close" ? "play_close" : "play_clickb",
        },
        onActivate: onActivate,
        onStateChange: function (idx: 0 | 1 | 2 | 3) {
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
export function renderCustomButtonNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const variant = String(node.variant || node.tone || "standard");
    const preset = getButtonPreset(variant);
    const isDisabled = node.disabled === true;
    const labelText = String(node.label || "") + (node.badge ? " (" + String(node.badge) + ")" : "");
    const targetH = typeof node.height === "number" && node.height > 0
        ? Math.round(node.height)
        : (node.appearance && typeof node.appearance.height === "number" && node.appearance.height > 0
            ? Math.round(node.appearance.height)
            : preset.baseH);

    let targetW = typeof node.width === "number" && node.width > 0 ? Math.round(node.width) : preset.baseW;
    if (node.width === undefined && labelText) {
        const measured = measureTextPx(doc, labelText.toUpperCase(), "bold 12px EAAGSimCityStdBk, Arial, sans-serif");
        const iconPad = node.icon ? 20 : 0;
        if (measured + 28 + iconPad > targetW) {
            targetW = measured + 28 + iconPad;
        }
    }

    const root = doc.createElement("div");
    root.className = cx("simoder-btn simoder-custom-btn", isDisabled ? "simoder-custom-btn-disabled" : undefined);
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

    let glyph: { el: HTMLElement; updateState: (idx: 0 | 1 | 2 | 3) => void } | null = null;
    if (node.icon) {
        const gSize = Math.max(12, Math.min(20, targetH - 6));
        glyph = renderCustomGlyph(doc, String(node.icon), gSize);
        if (glyph) {
            if (glyph.el.style) {
                glyph.el.style.left = "10px";
                glyph.el.style.top = Math.round((targetH - gSize) / 2) + "px";
            }
            root.appendChild(glyph.el);
        }
    }

    const lbl = doc.createElement("span");
    lbl.className = cx("simoder-custom-btn-label", preset.textClass);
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

    const children = Array.isArray(node.children) ? node.children : [];
    for (let i = 0; i < children.length; i += 1) {
        root.appendChild(renderChild(children[i]));
    }

    const activate = function () {
        if (isDisabled) {
            return;
        }
        if (node.text && typeof (window as any).__simoderCopyText === "function") {
            (window as any).__simoderCopyText(String(node.text));
        }
        pushEvent(host, patchId, node.action || "click", node.id || "custom_btn", null);
    };

    (root as any).__simoderTriggerLabel = String(node.label || "");
    (root as any).__simoderTriggerBadge = String(node.badge || "");
    (root as any).__simoderActivate = activate;

    return attachScalableImageStates(doc, root, {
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
        onStateChange: function (idx: 0 | 1 | 2 | 3) {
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
