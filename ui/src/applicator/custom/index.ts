/**
 * Router and layout synchronizer for `Simoder-Base` `Custom.*` components
 * (strict ES5 compatible).
 */

import type { PatchEventWriter } from "../patch-events";
import { renderCustomButtonNode, renderCustomRoundButtonNode } from "./buttons";
import { renderCustomAppBarNode, renderCustomWindowControlsNode } from "./chrome";
import {
    closeCustomComboPortal,
    positionCustomComboPortal,
    renderCustomComboBoxNode,
    renderCustomKeybindNode,
    renderCustomSliderNode,
} from "./forms";
import {
    renderCustomCarouselNode,
    renderCustomNotificationIndicatorNode,
    renderCustomPaginationDotsNode,
    renderCustomProgressBarNode,
} from "./indicators";
import { renderCustomTabsNode } from "./tabs";
import { renderCustomTreeTableNode } from "./treetable";
import { renderCustomAccordionNode } from "./accordion";

export {
    closeCustomComboPortal,
    positionCustomComboPortal,
    renderCustomAppBarNode,
    renderCustomButtonNode,
    renderCustomRoundButtonNode,
    renderCustomWindowControlsNode,
    renderCustomComboBoxNode,
    renderCustomKeybindNode,
    renderCustomSliderNode,
    renderCustomProgressBarNode,
    renderCustomNotificationIndicatorNode,
    renderCustomPaginationDotsNode,
    renderCustomCarouselNode,
    renderCustomTabsNode,
    renderCustomTreeTableNode,
    renderCustomAccordionNode,
};

function renderLauncherShellNode(
    doc: Document,
    node: any,
    renderChild: (childNode: any) => HTMLElement
): HTMLElement {
    const shell = doc.createElement("div");
    shell.className = "simoder-launcher-shell Panel_Background_AllSharp";

    const barSpec = node.appBar || null;
    const kids = Array.isArray(node.children) ? node.children : [];
    const headerNode = barSpec || kids[0] || null;
    const bodyNodes = barSpec ? kids : kids.slice(1);

    let barEl: HTMLElement | null = null;
    if (headerNode) {
        barEl = renderChild(headerNode);
        shell.appendChild(barEl);
    }

    const bodyWrap = doc.createElement("div");
    bodyWrap.className = "simoder-launcher-shell-body";
    if (bodyWrap.setAttribute) {
        bodyWrap.setAttribute("data-simoder-shell-body", "1");
    }
    const defaultTop = headerNode && (Array.isArray(headerNode.toolbar) && headerNode.toolbar.length > 0 || Array.isArray(headerNode.children) && headerNode.children.length > 0)
        ? 70
        : 34;
    if (bodyWrap.style) {
        bodyWrap.style.top = (barEl && barEl.offsetHeight > 0 ? barEl.offsetHeight : defaultTop) + "px";
    }
    for (let i = 0; i < bodyNodes.length; i += 1) {
        bodyWrap.appendChild(renderChild(bodyNodes[i]));
    }
    shell.appendChild(bodyWrap);
    return shell;
}

/**
 * Render a `Custom.*` declarative node if `node.kind` belongs to the custom suite.
 * Returns `null` for standard Vanilla/modal nodes.
 */
export function renderCustomWidgetNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): { el: HTMLElement; skipDefaultChildren: boolean } | null {
    const kind = node && node.kind ? String(node.kind) : "";
    if (!kind) {
        return null;
    }

    if (kind === "custom_round_button" || kind === "custom_icon_button") {
        return {
            el: renderCustomRoundButtonNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_button") {
        return {
            el: renderCustomButtonNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_window_controls") {
        return {
            el: renderCustomWindowControlsNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_app_bar" || kind === "app_bar") {
        return {
            el: renderCustomAppBarNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_combo_box" || kind === "combo_box") {
        return {
            el: renderCustomComboBoxNode(host, doc, patchId, node, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_slider") {
        return {
            el: renderCustomSliderNode(host, doc, patchId, node, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_keybind") {
        return {
            el: renderCustomKeybindNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_progress" || kind === "custom_progress_bar") {
        return {
            el: renderCustomProgressBarNode(doc, node),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_notification_indicator") {
        return {
            el: renderCustomNotificationIndicatorNode(doc, node),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_pagination_dots") {
        return {
            el: renderCustomPaginationDotsNode(host, doc, patchId, node, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_carousel") {
        return {
            el: renderCustomCarouselNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "custom_tabs" || kind === "custom_palette_tabs") {
        return {
            el: renderCustomTabsNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "tree_table" || kind === "custom_tree_table") {
        return {
            el: renderCustomTreeTableNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "accordion" || kind === "custom_accordion") {
        return {
            el: renderCustomAccordionNode(host, doc, patchId, node, renderChild, pushEvent),
            skipDefaultChildren: true,
        };
    }
    if (kind === "launcher_shell" || kind === "app_shell") {
        return {
            el: renderLauncherShellNode(doc, node, renderChild),
            skipDefaultChildren: true,
        };
    }

    return null;
}

/**
 * Synchronize pinned `launcher_shell` body top offsets, `.simoder-nav-drawer` `TreeTable`
 * top offsets, and any open `ComboBox` portal.
 */
export function syncCustomLayouts(host: any, doc: Document): void {
    if (!doc || !doc.querySelectorAll) {
        return;
    }
    const shells = doc.querySelectorAll(".simoder-launcher-shell");
    for (let i = 0; i < shells.length; i += 1) {
        const shell = shells[i] as HTMLElement;
        const kids = shell.children;
        if (!kids || kids.length < 2) { continue; }
        const bar = kids[0] as HTMLElement;
        const body = kids[1] as HTMLElement;
        if (bar && body && body.style) {
            const h = bar.offsetHeight || (typeof bar.getBoundingClientRect === "function" ? Math.round(bar.getBoundingClientRect().height) : 0);
            if (h > 0) {
                body.style.top = h + "px";
            }
        }
    }
    const drawers = doc.querySelectorAll(".simoder-nav-drawer");
    for (let i = 0; i < drawers.length; i += 1) {
        const drawer = drawers[i] as HTMLElement;
        if (!drawer || !drawer.querySelector) { continue; }
        const field = drawer.querySelector(".simoder-field") as HTMLElement | null;
        const tt = drawer.querySelector(".simoder-treetable") as HTMLElement | null;
        if (field && tt && tt.style) {
            const fh = field.offsetHeight || (typeof field.getBoundingClientRect === "function" ? Math.round(field.getBoundingClientRect().height) : 0);
            if (fh > 0) {
                const topPx = (typeof field.offsetTop === "number" ? field.offsetTop : 6) + fh + 6;
                tt.style.top = topPx + "px";
            }
        }
    }
    positionCustomComboPortal(host, doc);
}
