/**
 * Scalable `Custom` indicator widgets (`ProgressBar`, `NotificationIndicator`,
 * `PaginationDots`, `Carousel`) for `Simoder-Base` (strict ES5 compatible).
 */

import { cx } from "../utils/cva";
import type { PatchEventWriter } from "../patch-events";
import { attachScalableImageStates } from "./drawable";

const CAROUSEL_DOT_IMAGES: string[] = [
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
export function renderCustomProgressBarNode(doc: Document, node: any): HTMLElement {
    const pMin = typeof node.min === "number" ? node.min : 0;
    const pMax = typeof node.max === "number" && node.max > pMin ? node.max : pMin + 100;
    let pCur = Number(node.value !== undefined && node.value !== null ? node.value : pMin);
    if (isNaN(pCur)) { pCur = pMin; }
    const ratio = Math.max(0, Math.min(1, (pCur - pMin) / (pMax - pMin)));
    const pct = Math.round(ratio * 100);
    const barW = typeof node.width === "number" && node.width > 30 ? Math.round(node.width) : 260;
    const barH = typeof node.height === "number" && node.height >= 6 ? Math.round(node.height) : 15;
    const isOneToOne = barW === 260 && barH === 15;

    const outer = doc.createElement("div");
    outer.className = "simoder-field simoder-custom-progress";
    if (outer.setAttribute) {
        outer.setAttribute("data-simoder-slice-mode", isOneToOne ? "1to1" : "scaled");
    }

    if (node.label) {
        const lbl = doc.createElement("div");
        lbl.className = "simoder-field-label achievementModuleTitle";
        lbl.textContent = String(node.label) + " (" + pct + "%)";
        outer.appendChild(lbl);
    }

    const track = doc.createElement("div");
    track.className = "GreatWorks_ProgressBarBackdrop simoder-custom-progress-track";
    if (track.style) {
        track.style.position = "relative";
        track.style.width = barW + "px";
        track.style.height = barH + "px";
        track.style.overflow = "hidden";
        track.style.borderRadius = Math.round(barH / 2) + "px";
        track.style.boxSizing = "border-box";
    }

    const fill = doc.createElement("div");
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
export function renderCustomNotificationIndicatorNode(doc: Document, node: any): HTMLElement {
    const rawCount = node.count !== undefined && node.count !== null ? String(node.count) : "";
    const text = String(node.label || node.text || node.badge || rawCount);
    const h = typeof node.height === "number" && node.height >= 10 ? Math.round(node.height) : 14;
    const minW = typeof node.width === "number" && node.width >= 10 ? Math.round(node.width) : h;

    const badge = doc.createElement("span");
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
export function renderCustomPaginationDotsNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    pushEvent: PatchEventWriter
): HTMLElement {
    const opts: Array<{ value: string; label: string }> = Array.isArray(node.options) ? node.options : [];
    const activeVal = node.value !== undefined && node.value !== null ? String(node.value) : "0";
    const dotSize = typeof node.dotSize === "number" && node.dotSize >= 8
        ? Math.round(node.dotSize)
        : (typeof node.height === "number" && node.height >= 8 ? Math.round(node.height) : 16);

    const row = doc.createElement("div");
    row.className = "simoder-pagination-dots simoder-custom-pagination-dots";
    if (row.setAttribute) {
        row.setAttribute("data-simoder-slice-mode", dotSize === 16 ? "1to1" : "scaled");
    }

    for (let i = 0; i < opts.length; i += 1) {
        const dVal = String(opts[i].value !== undefined ? opts[i].value : i);
        const dLbl = String(opts[i].label || ("Slide " + (i + 1)));
        const isActive = dVal === activeVal;
        const dot = doc.createElement("div");
        dot.className = cx("simoder-custom-dot", isActive ? "simoder-custom-dot-active" : undefined);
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
        (function (capturedVal: string) {
            attachScalableImageStates(doc, dot, {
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
    }

    return row;
}

/**
 * Render `Custom.Carousel` (`kind: "custom_carousel"`).
 */
export function renderCustomCarouselNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const panel = doc.createElement("div");
    panel.className = "simoder-panel BuildingRollover_Background_White simoder-sharp-surface";

    if (node.label) {
        const title = doc.createElement("div");
        title.className = "simoder-text-title achievementModuleTitle";
        title.textContent = String(node.label);
        panel.appendChild(title);
    }

    const slides = Array.isArray(node.slides) && node.slides.length > 0
        ? node.slides
        : (Array.isArray(node.children) ? node.children : []);
    const activeIndex = typeof node.activeIndex === "number"
        ? node.activeIndex
        : (node.value !== undefined ? Number(node.value) || 0 : 0);
    const activeSlide = slides[activeIndex] || slides[0];
    if (activeSlide) {
        panel.appendChild(renderChild(activeSlide));
    }

    const dotOpts: Array<{ value: string; label: string }> = [];
    for (let i = 0; i < slides.length; i += 1) {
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
