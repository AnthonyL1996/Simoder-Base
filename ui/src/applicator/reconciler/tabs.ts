/**
 * Single-container SimCity `Tabs` renderer supporting `palette` (default),
 * `rounded`, `segmented`, and `underline` variants via `cva`, without injecting
 * raw `scrui` absolute-layout classes onto flow-layout tab elements.
 */

import { cva } from "../utils/cva";
import { resolveNativeTabTemplate } from "../scrui-adapter";
import { attachGameDrawable } from "./drawable";
import { renderGameLayoutNode } from "./scrui-layout";

export type TabBarVariant = "palette" | "rounded" | "segmented" | "underline";

export const tabsVariants = cva("simoder-tabs", {
    variants: {
        variant: {
            palette: "simoder-tabs-palette",
            rounded: "simoder-tabs-rounded",
            segmented: "simoder-tabs-segmented",
            underline: "simoder-tabs-underline",
        },
    },
    defaultVariants: {
        variant: "palette",
    },
});

function resolveTabVariant(node: any): TabBarVariant {
    const tone = node && typeof node.tone === "string" ? node.tone : "";
    const cls = node && typeof node.className === "string" ? node.className : "";
    const combined = tone + " " + cls;
    if (combined.indexOf("rounded") !== -1) {
        return "rounded";
    }
    if (combined.indexOf("segmented") !== -1) {
        return "segmented";
    }
    if (combined.indexOf("underline") !== -1) {
        return "underline";
    }
    return "palette";
}

function tabStatesForVariant(variant: TabBarVariant): string[] {
    if (variant === "rounded") {
        return [
            "Tab_Normal textNavBarHeaderBold",
            "Tab_Over textNavBarHeaderBold",
            "Tab_On2 Head_12_Cr_Vmid_UC",
            "Tab_Normal textNavBarHeaderBold",
            "Tab_On2 Head_12_Cr_Vmid_UC",
            "Tab_On2 Head_12_Cr_Vmid_UC",
            "Tab_On2 Head_12_Cr_Vmid_UC",
            "Tab_Normal textNavBarHeaderBold",
        ];
    }
    if (variant === "segmented") {
        return [
            "textNavBarHeaderBold",
            "Tab_Btm_Over_Rounded textNavBarHeaderBold",
            "Tab_Btm_On_Rounded Head_12_Cr_Vmid_UC",
            "Tab_Btm_Off_Rounded textNavBarHeaderBold",
            "Tab_Btm_On_Rounded Head_12_Cr_Vmid_UC",
            "Tab_Btm_On_Over_Rounded Head_12_Cr_Vmid_UC",
            "Tab_Btm_On_Rounded Head_12_Cr_Vmid_UC",
            "Tab_Btm_Off_Rounded textNavBarHeaderBold",
        ];
    }
    if (variant === "underline") {
        return [
            "textNavBarHeaderBold",
            "textNavBarHeaderBold",
            "textNavBarHeaderBold",
            "textNavBarHeaderBold",
            "textNavBarHeaderBold",
            "textNavBarHeaderBold",
            "textNavBarHeaderBold",
            "textNavBarHeaderBold",
        ];
    }
    return [
        "Tab_Btm_Normal_Rounded textNavBarHeaderBold",
        "Tab_Btm_Over_Rounded textNavBarHeaderBold",
        "Tab_Btm_On_Rounded Head_12_Cr_Vmid_UC",
        "Tab_Btm_Off_Rounded textNavBarHeaderBold",
        "Tab_Btm_On_Rounded Head_12_Cr_Vmid_UC",
        "Tab_Btm_On_Over_Rounded Head_12_Cr_Vmid_UC",
        "Tab_Btm_On_Rounded Head_12_Cr_Vmid_UC",
        "Tab_Btm_Off_Rounded textNavBarHeaderBold",
    ];
}

function tabButtonClass(_variant: TabBarVariant, isActive: boolean): string {
    return "simoder-tab-btn cButton " + (isActive ? "cButtonSelectedNormal simoder-tab-btn-active" : "cButtonNormal");
}

export function renderNativeTabsNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: (host: any, patchId: string, action: string, targetId?: string | null, value?: string | null) => void
): HTMLElement {
    const variant = resolveTabVariant(node);
    const el = doc.createElement("div");
    el.className = tabsVariants({ variant });

    const tabBar = doc.createElement("div");
    if (node && node.source) {
        tabBar.className = "simoder-tab-bar";
        tabBar.setAttribute("role", "tablist");
    } else if (variant === "palette") {
        tabBar.className = "simoder-tab-bar simoder-tab-bar-palette Palette_tab";
    } else if (variant === "underline") {
        tabBar.className = "simoder-tab-bar simoder-tab-bar-underline";
    } else if (variant === "segmented") {
        tabBar.className = "simoder-tab-bar simoder-tab-bar-segmented Palette_tab";
    } else {
        tabBar.className = "simoder-tab-bar simoder-tab-bar-rounded";
    }

    const tabBody = doc.createElement("div");
    tabBody.className = "simoder-tab-body";

    const tabs = (node && node.children) || [];
    const activeId = (node && node.value) || (tabs[0] && tabs[0].id) || "";
    let activeTab = tabs[0] || null;
    for (let i = 0; i < tabs.length; i += 1) {
        if (tabs[i] && tabs[i].id === activeId) {
            activeTab = tabs[i];
        }
    }

    const tabTpl = !(node && node.source) && variant === "palette" ? resolveNativeTabTemplate(host, doc) : null;
    const tabStates = tabStatesForVariant(variant);

    for (let i = 0; i < tabs.length; i += 1) {
        const tn = tabs[i];
        if (!tn) {
            continue;
        }
        const isActive = tn === activeTab;
        if (node && node.source) {
            const nativeTab = renderGameLayoutNode(host, doc, patchId, {
                value: node.source, tone: "native", nativeTab: true, tabCount: tabs.length,
                selected: isActive, id: tn.id, label: tn.label || tn.id || ("Tab " + (i + 1)), badge: tn.badge,
                action: (node && node.action) || tn.action || "switch_tab",
            }, function (eventHost, eventPatch, eventAction, targetId) {
                pushEvent(eventHost, eventPatch, eventAction, targetId, targetId);
            });
            tabBar.appendChild(nativeTab);
            continue;
        }
        const tBtn = doc.createElement("button") as HTMLButtonElement;
        tBtn.type = "button";
        tBtn.className = tabButtonClass(variant, isActive);
        if (i === 0 && variant === "segmented") {
            tBtn.className += " simoder-tab-seg-first";
        }
        if (i === tabs.length - 1 && variant === "segmented") {
            tBtn.className += " simoder-tab-seg-last";
        }

        const lblSpan = doc.createElement("span");
        lblSpan.className = "simoder-tab-label";
        lblSpan.textContent = tn.label || tn.id || ("Tab " + (i + 1));
        tBtn.appendChild(lblSpan);

        if (tn.badge) {
            const badgeEl = doc.createElement("span");
            badgeEl.className = "simoder-badge simoder-tab-badge";
            badgeEl.textContent = String(tn.badge);
            tBtn.appendChild(badgeEl);
        }

        attachGameDrawable(doc, tBtn, {
            kind: "css",
            states: tabStates,
            selected: isActive,
            host: host,
            audio: tabTpl ? { on: tabTpl.audioOn, off: tabTpl.audioOff, down: tabTpl.audioDown, up: tabTpl.audioUp } : null,
            onActivate: function () {
                pushEvent(host, patchId, (node && node.action) || tn.action || "switch_tab", tn.id, tn.id);
            },
        });

        tabBar.appendChild(tBtn);
    }

    el.appendChild(tabBar);
    if (activeTab && activeTab.children) {
        for (let i = 0; i < activeTab.children.length; i += 1) {
            tabBody.appendChild(renderChild(activeTab.children[i]));
        }
    }
    el.appendChild(tabBody);
    return el;
}
