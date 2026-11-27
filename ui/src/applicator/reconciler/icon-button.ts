/**
 * Reusable round/square `IconButton` & `CloseButton` renderer backed by `cva` variants,
 * live `scrui` 4-state templates (`close` / `minimize`), and native UI audio events.
 */

import { cva } from "../utils/cva";
import {
    NativeSoundId,
    playNativeSound,
    playSoundById,
    resolveNativeButtonTemplate,
} from "../scrui-adapter";

export type IconButtonShape = "round" | "square";
export type IconButtonSize = "sm" | "md" | "lg";
export type IconButtonPlacement = "top-right" | "inline";
export type IconButtonVariant = "close" | "minimize" | "custom";

export interface IconButtonOptions {
    onActivate: () => void;
    variant?: IconButtonVariant;
    icon?: string | null;
    shape?: IconButtonShape;
    size?: IconButtonSize;
    placement?: IconButtonPlacement;
    inline?: boolean;
    disabled?: boolean;
    tooltip?: string | null;
    className?: string | null;
}

export interface CloseButtonOptions {
    onActivate: () => void;
    inline?: boolean;
    disabled?: boolean;
    tooltip?: string | null;
    className?: string | null;
}

export const ICON_REGISTRY: { [name: string]: { glyph: string; label: string } } = {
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

export const iconButtonVariants = cva("simoder-icon-btn", {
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

export interface NativeButtonBehaviorOptions {
    host: any;
    disabled?: boolean;
    onActivate: () => void;
    onStateChange?: (idx: 0 | 1 | 2 | 3) => void;
    audio?: {
        on?: NativeSoundId | null;
        off?: NativeSoundId | null;
        down?: NativeSoundId | null;
        up?: NativeSoundId | null;
    } | null;
}

/**
 * Attach shared 4-state (`Normal`, `Rollover`, `Down`, `Disabled`) mouse, keyboard,
 * and `scrui` audio behavior to any interactive button element.
 */
export function attachNativeButtonBehavior(root: HTMLElement, opts: NativeButtonBehaviorOptions): HTMLElement {
    const isDisabled = opts.disabled === true;
    if (root && root.style) {
        root.style.outline = "none";
    }
    const setState = function (idx: 0 | 1 | 2 | 3) {
        const stCls = idx === 3
            ? "cButtonDisabled"
            : (idx === 2 ? "cButtonDown" : (idx === 1 ? "cButtonRollover" : "cButtonNormal"));
        let nextCls = String(root.className || "").replace(/\bcButton(Normal|Rollover|Down|Disabled)\b/g, stCls);
        if (nextCls.indexOf(stCls) === -1) {
            nextCls += " " + stCls;
        }
        root.className = nextCls;
        if (opts.onStateChange) {
            opts.onStateChange(idx);
        }
    };

    const playSound = function (kind: "on" | "off" | "down" | "up") {
        if (opts.audio) {
            const direct = kind === "on"
                ? opts.audio.on
                : (kind === "off" ? opts.audio.off : (kind === "down" ? opts.audio.down : opts.audio.up));
            if (playSoundById(direct || null)) {
                return;
            }
        }
        if (kind === "on") {
            playNativeSound(opts.host, "hover");
        } else if (kind === "down") {
            playNativeSound(opts.host, "down");
        }
    };

    if (isDisabled) {
        setState(3);
        return root;
    }

    root.onmouseover = function () {
        if (!(root as any).__simoderHover) {
            (root as any).__simoderHover = true;
            playSound("on");
        }
        setState((root as any).__simoderDown ? 2 : 1);
    };
    root.onmouseout = function (e: any) {
        const rel = e ? (e.relatedTarget || e.toElement) : null;
        if (rel && root.contains && (rel === root || root.contains(rel))) {
            return;
        }
        if ((root as any).__simoderHover) {
            (root as any).__simoderHover = false;
            (root as any).__simoderDown = false;
            playSound("off");
            setState(0);
        }
    };
    root.onmousedown = function (e: any) {
        if (e && typeof e.button === "number" && e.button !== 0) {
            return;
        }
        (root as any).__simoderDown = true;
        (root as any).__simoderPlayedDown = true;
        playSound("down");
        setState(2);
    };
    root.onmouseup = function () {
        if ((root as any).__simoderDown) {
            (root as any).__simoderDown = false;
            playSound("up");
            setState((root as any).__simoderHover ? 1 : 0);
        }
    };
    root.onclick = function () {
        if (!(root as any).__simoderPlayedDown) {
            playSound("down");
        }
        (root as any).__simoderPlayedDown = false;
        opts.onActivate();
        if (typeof (root as any).blur === "function") {
            try { (root as any).blur(); } catch (_e) {}
        }
    };
    root.onkeydown = function (e: any) {
        const code = e ? (e.keyCode || e.which) : 0;
        if (code === 13 || code === 32) {
            if (e && e.preventDefault) { e.preventDefault(); }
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
export function createNativeIconButton(host: any, doc: Document, options: IconButtonOptions): HTMLElement {
    const rawCls = options.className ? String(options.className) : "";
    const variant: IconButtonVariant = options.variant || "custom";
    const shape: IconButtonShape = options.shape
        || (rawCls.indexOf("simoder-icon-btn-square") !== -1 ? "square" : "round");
    const size: IconButtonSize = options.size
        || (rawCls.indexOf("simoder-icon-btn-sm") !== -1 ? "sm" : (rawCls.indexOf("simoder-icon-btn-lg") !== -1 ? "lg" : "md"));
    const placement: IconButtonPlacement = options.placement
        || (options.inline || rawCls.indexOf("simoder-close-btn-inline") !== -1 ? "inline" : "top-right");

    const useNativeTpl = (variant === "close" || variant === "minimize") && (!options.icon || options.icon === variant);
    const tpl = useNativeTpl ? resolveNativeButtonTemplate(host, doc, variant as "close" | "minimize") : null;
    const isDisabled = options.disabled === true;

    const root = doc.createElement("div");
    const baseCls = tpl ? tpl.wrapperClassName : "cButton cButtonNormal";
    root.className = iconButtonVariants({
        shape,
        size,
        placement,
        className: [
            baseCls,
            !tpl ? "simoder-close-btn-fallback" : "",
            isDisabled ? "simoder-close-btn-disabled" : "",
            rawCls,
        ].join(" "),
    });

    const iconKey = options.icon || (variant === "minimize" ? "minimize" : (variant === "close" ? "close" : ""));
    const regEntry = iconKey && ICON_REGISTRY[iconKey] ? ICON_REGISTRY[iconKey] : null;
    const ariaLabel = options.tooltip || (regEntry ? regEntry.label : (iconKey || "Button"));

    if (root.setAttribute) {
        root.setAttribute("role", "button");
        root.setAttribute("tabindex", isDisabled ? "-1" : "0");
        root.setAttribute("aria-label", String(ariaLabel));
        if (options.tooltip) {
            root.setAttribute("title", String(options.tooltip));
        }
    }

    const sizePx = size === "sm" ? 18 : (size === "lg" ? 28 : 22);
    if (root.style) {
        root.style.width = (tpl ? tpl.width : sizePx) + "px";
        root.style.height = (tpl ? tpl.height : sizePx) + "px";
        if (shape === "round") {
            root.style.borderRadius = "9999px";
        } else {
            root.style.borderRadius = "4px";
        }
    }

    let imgEl: HTMLImageElement | null = null;
    if (tpl) {
        imgEl = doc.createElement("img") as HTMLImageElement;
        imgEl.className = tpl.imageClassName;
        imgEl.src = isDisabled ? tpl.states[3] : tpl.states[0];
        if (imgEl.setAttribute) {
            imgEl.setAttribute("alt", "");
            imgEl.setAttribute("draggable", "false");
        }
        if (imgEl.style) {
            imgEl.style.display = "block";
            imgEl.style.position = "absolute";
            imgEl.style.top = "0";
            imgEl.style.left = "0";
            imgEl.style.width = "100%";
            imgEl.style.height = "100%";
            imgEl.style.pointerEvents = "none";
        }
        root.appendChild(imgEl);
    } else if (options.icon && (options.icon.indexOf("/") !== -1 || options.icon.indexOf("data:") === 0)) {
        imgEl = doc.createElement("img") as HTMLImageElement;
        imgEl.className = "simoder-icon-btn-img";
        imgEl.src = options.icon;
        if (imgEl.setAttribute) {
            imgEl.setAttribute("alt", "");
            imgEl.setAttribute("draggable", "false");
        }
        root.appendChild(imgEl);
    } else {
        const glyph = doc.createElement("span");
        glyph.className = "simoder-close-btn-glyph simoder-icon-btn-glyph";
        glyph.textContent = regEntry ? regEntry.glyph : (options.icon || "\u00D7");
        root.appendChild(glyph);
    }

    return attachNativeButtonBehavior(root, {
        host,
        disabled: isDisabled,
        onActivate: options.onActivate,
        audio: tpl ? { on: tpl.audioOn, off: tpl.audioOff, down: tpl.audioDown, up: tpl.audioUp } : null,
        onStateChange: function (idx) {
            if (imgEl && tpl && tpl.states[idx]) {
                imgEl.src = tpl.states[idx];
            }
        },
    });
}

/**
 * Construct a reusable native-styled close button backed by live in-memory `scrui`
 * 4-state images (`Normal`, `Highlight`, `Selected`, `Disabled`) and UI audio events.
 */
export function createNativeCloseButton(host: any, doc: Document, options: CloseButtonOptions): HTMLElement {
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
