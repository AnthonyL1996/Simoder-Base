/**
 * Scalable `Custom.Tabs` (`kind: "custom_tabs"`) backed by 9-slice `Custom.Button` tabs
 * (zero image stretching) for `Simoder-Base` (strict ES5 compatible).
 */

import { cx } from "../utils/cva";
import type { PatchEventWriter } from "../patch-events";
import { renderCustomButtonNode } from "./buttons";
import { renderCustomNotificationIndicatorNode } from "./indicators";

/**
 * Render `Custom.Tabs` (`kind: "custom_tabs"`).
 */
export function renderCustomTabsNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const variant = String(node.tone || node.variant || "palette");
    const root = doc.createElement("div");
    root.className = cx("simoder-tabs simoder-custom-tabs", variant === "palette" ? "simoder-custom-tabs-palette" : "simoder-custom-tabs-horizontal");

    const tabBar = doc.createElement("div");
    tabBar.className = variant === "palette"
        ? "simoder-tab-bar simoder-custom-tabs-bar Panel_Recessed_Background"
        : "simoder-tab-bar simoder-custom-tabs-bar";
    if (tabBar.setAttribute) {
        tabBar.setAttribute("role", "tablist");
    }
    if (tabBar.style) {
        tabBar.style.display = "block";
        tabBar.style.padding = variant === "palette" ? "5px 6px" : "2px 0";
        tabBar.style.boxSizing = "border-box";
    }

    const rawKids = Array.isArray(node.tabs) ? node.tabs : (Array.isArray(node.children) ? node.children : []);
    const tabs: any[] = [];
    for (let i = 0; i < rawKids.length; i += 1) {
        const ch = rawKids[i];
        if (ch && ch.kind !== "game_layout") {
            tabs.push(ch);
        }
    }

    const activeId = (node && node.value !== undefined && node.value !== null)
        ? String(node.value)
        : (tabs[0] && tabs[0].id ? String(tabs[0].id) : "");
    let activeTab = tabs[0] || null;
    for (let i = 0; i < tabs.length; i += 1) {
        if (tabs[i] && String(tabs[i].id || "") === activeId) {
            activeTab = tabs[i];
            break;
        }
    }

    const tabHeight = typeof node.height === "number" && node.height >= 20 ? Math.round(node.height) : 28;
    const minTabW = typeof node.width === "number" && node.width >= 60 ? Math.round(node.width) : 136;

    for (let i = 0; i < tabs.length; i += 1) {
        const tn = tabs[i];
        if (!tn) {
            continue;
        }
        const tId = String(tn.id || ("tab_" + i));
        const isActive = tn === activeTab;
        const tabBtn = renderCustomButtonNode(host, doc, patchId, {
            id: tId,
            label: String(tn.label || tId),
            variant: isActive ? "confirm" : "standard",
            selected: isActive,
            disabled: tn.disabled === true,
            width: typeof tn.width === "number" && tn.width > 40 ? tn.width : minTabW,
            height: tabHeight,
            action: (node && node.action) || tn.action || "switch_tab",
        }, renderChild, function (evHost, evPatch, evAction, targetId) {
            pushEvent(evHost, evPatch, evAction, targetId, tId);
        });

        tabBtn.className = cx(tabBtn.className, "simoder-custom-tab", isActive ? "simoder-custom-tab-active" : undefined);
        if (tabBtn.setAttribute) {
            tabBtn.setAttribute("role", "tab");
            tabBtn.setAttribute("aria-selected", isActive ? "true" : "false");
        }
        if (tabBtn.style) {
            tabBtn.style.display = "inline-block";
            tabBtn.style.verticalAlign = "middle";
            tabBtn.style.marginRight = "6px";
            tabBtn.style.marginBottom = "2px";
            tabBtn.style.overflow = "visible";
        }

        if (tn.badge !== undefined && tn.badge !== null && String(tn.badge) !== "") {
            const badgeEl = renderCustomNotificationIndicatorNode(doc, {
                count: tn.badge,
                height: 14,
                width: 14,
            });
            tabBtn.appendChild(badgeEl);
        }

        tabBar.appendChild(tabBtn);
    }

    root.appendChild(tabBar);

    const tabBody = doc.createElement("div");
    tabBody.className = "simoder-tab-body";
    if (activeTab && Array.isArray(activeTab.children)) {
        for (let i = 0; i < activeTab.children.length; i += 1) {
            tabBody.appendChild(renderChild(activeTab.children[i]));
        }
    }
    root.appendChild(tabBody);
    return root;
}
