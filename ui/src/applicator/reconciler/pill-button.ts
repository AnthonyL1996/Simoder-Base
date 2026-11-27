/**
 * Unified single-container Vanilla SimCity pill button renderer (`MODS` in Launcher + Modal actions)
 * with native cursor preservation, hover GROW tween, and `scrui.Play2DSound` feedback.
 */

import { cva } from "../utils/cva";
import { resolveNativeButtonTemplate } from "../scrui-adapter";
import { attachGameDrawable, GameDrawableKind } from "./drawable";

export type PillButtonTone = "default" | "primary" | "warning" | "danger" | "info";

export interface PillButtonOptions {
    id?: string | null;
    label?: string | null;
    badge?: string | null;
    tone?: PillButtonTone | string | null;
    tooltip?: string | null;
    disabled?: boolean;
    isToggle?: boolean;
    checked?: boolean;
    drawable?: {
        kind: GameDrawableKind;
        states: string[];
        borderWidth?: number;
    } | null;
    onActivate: () => void;
}

export const pillButtonVariants = cva("simoder-btn simoder-pill-btn cButton cButtonNormal", {
    variants: {
        tone: {
            default: "",
            primary: "simoder-btn-primary",
            warning: "simoder-btn-warning",
            danger: "simoder-btn-danger",
            info: "simoder-btn-info",
        },
    },
    defaultVariants: {
        tone: "default",
    },
});

function normalizeTone(raw?: string | null): PillButtonTone {
    if (raw === "primary" || raw === "warning" || raw === "danger" || raw === "info") {
        return raw;
    }
    return "default";
}

function nativeStatesForTone(tone: PillButtonTone): string[] {
    if (tone === "primary") {
        return ["GageButton_Green Head_12_Cr_Vmid_UC", "GageButton_Green Head_12_Cr_Vmid_UC", "GageButton_Green Head_12_Cr_Vmid_UC", "Tab_Btm_Off_Rounded Head_12_Cr_Vmid_UC"];
    }
    if (tone === "warning") {
        return ["Progress_Orange Head_12_Cr_Vmid_UC", "Progress_Orange Head_12_Cr_Vmid_UC", "Progress_Orange Head_12_Cr_Vmid_UC", "Tab_Btm_Off_Rounded Head_12_Cr_Vmid_UC"];
    }
    if (tone === "danger") {
        return ["GageButton_Red Head_12_Cr_Vmid_UC", "HUDMenuButtonRtSquareRed Head_12_Cr_Vmid_UC", "HUDMenuButtonRtSquareRed Head_12_Cr_Vmid_UC", "Tab_Btm_Off_Rounded Head_12_Cr_Vmid_UC"];
    }
    if (tone === "info") {
        return ["Tab_Btm_On_Rounded Head_12_Cr_Vmid_UC", "Tab_Btm_On_Over_Rounded Head_12_Cr_Vmid_UC", "HUDMenuButtonSelect Head_12_Cr_Vmid_UC", "Tab_Btm_Off_Rounded Head_12_Cr_Vmid_UC"];
    }
    return ["HUDMenuButton textNavBarHeaderBold", "HUDMenuButtonHover textNavBarHeaderBold", "HUDMenuButtonSelect Head_12_Cr_Vmid_UC", "Tab_Btm_Off_Rounded textNavBarHeaderBold"];
}

/**
 * Construct a single-container Vanilla pill `<button>` backed by `attachGameDrawable`,
 * native `scrui` audio feedback, native cursor, and hover GROW scale tween.
 */
export function createNativePillButton(host: any, doc: Document, options: PillButtonOptions): HTMLElement {
    const tone = normalizeTone(options.tone);
    const isDisabled = options.disabled === true;
    const btn = doc.createElement("button") as HTMLButtonElement;
    btn.type = "button";
    btn.className = pillButtonVariants({ tone });
    btn.disabled = isDisabled;

    if (options.tooltip && btn.setAttribute) {
        btn.setAttribute("title", String(options.tooltip));
    }
    if (btn.style) {
        btn.style.cursor = "";
    }

    const tpl = resolveNativeButtonTemplate(host, doc, "pill");

    const span = doc.createElement("span");
    span.className = "simoder-btn-label";
    let lbl = options.label ? String(options.label) : "";
    if (options.isToggle) {
        lbl += options.checked ? " [ON]" : " [OFF]";
    }
    span.textContent = lbl;
    btn.appendChild(span);

    if (options.badge) {
        const b = doc.createElement("span");
        b.className = "simoder-badge";
        b.textContent = String(options.badge);
        btn.appendChild(b);
    }

    const dr = options.drawable && options.drawable.states && options.drawable.states.length > 0
        ? options.drawable
        : { kind: "css" as GameDrawableKind, states: nativeStatesForTone(tone) };

    return attachGameDrawable(doc, btn, {
        kind: dr.kind,
        states: dr.states,
        borderWidth: dr.borderWidth,
        selected: options.isToggle ? options.checked === true : false,
        disabled: isDisabled,
        hoverScale: 1.04,
        host: host,
        audio: tpl ? { on: tpl.audioOn, off: tpl.audioOff, down: tpl.audioDown, up: tpl.audioUp } : null,
        onActivate: options.onActivate,
    });
}
