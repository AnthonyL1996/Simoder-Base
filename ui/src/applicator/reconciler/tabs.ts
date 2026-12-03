/**
 * Native SimCity `Tabs` renderer (`PaletteTab` `0xBA64B338#204051110` + `PaletteTabStrip`
 * `0xE99FFF56#5` and `HorizontalTab` `0x14AB4FC4#242222015`) backed strictly by `.layout` / `window.scrui`.
 */

import { renderGameLayoutNode } from "./scrui-layout";

function findInstance(tree: any, id: string): any {
    if (!tree || typeof tree !== "object") {
        return null;
    }
    if (String(tree.instanceID) === id) {
        return tree;
    }
    const nested = tree.children || [];
    for (let i = 0; i < nested.length; i += 1) {
        const found = findInstance(nested[i], id);
        if (found) {
            return found;
        }
    }
    return null;
}

export function renderNativeTabsNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: (host: any, patchId: string, action: string, targetId?: string | null, value?: string | null) => void
): HTMLElement {
    const el = doc.createElement("div");
    el.className = "simoder-tabs";

    const tabBar = doc.createElement("div");
    tabBar.className = "simoder-tab-bar";
    tabBar.setAttribute("role", "tablist");
    let tabItems = tabBar;

    const tabBody = doc.createElement("div");
    tabBody.className = "simoder-tab-body";

    const children = (node && node.children) || [];
    const tabs: any[] = [];
    let background: any = null;
    for (let i = 0; i < children.length; i += 1) {
        if (children[i] && children[i].kind === "game_layout" && children[i].id === "__simoder_tab_background") {
            background = children[i];
        } else {
            tabs.push(children[i]);
        }
    }

    const tabSource = (node && node.source) || "0xBA64B338#204051110";

    if (background && host && host.gameLayouts && host.gameLayouts[background.value]) {
        const original = findInstance(host.gameLayouts[background.value], String(background.label));
        if (original) {
            const decor = renderGameLayoutNode(
                host,
                doc,
                patchId,
                { value: background.value, tone: "native", nativeDecor: true, __nativeRawTree: original },
                pushEvent
            );
            tabBar.style.position = "relative";
            decor.style.position = "absolute";
            decor.style.left = "0";
            decor.style.top = "0";
            decor.style.height = "100%";
            decor.style.pointerEvents = "none";
            decor.style.overflow = "hidden";
            decor.style.borderRadius = "14px";
            (decor.style as any).webkitBorderRadius = "14px";
            decor.style.opacity = "0.35";
            const backgroundControl = (decor as any).__nativeControl;
            if (backgroundControl) {
                backgroundControl.__simoderFillHeight = true;
                backgroundControl.mRootElement.style.webkitBorderRadius = "14px";
                backgroundControl.mRootElement.style.overflow = "hidden";
            }
            tabBar.appendChild(decor);
            tabBar.style.padding = "3px 0";
            tabItems = doc.createElement("div");
            tabItems.style.position = "relative";
            tabItems.style.margin = "0 6px";
            tabBar.appendChild(tabItems);
        }
    }

    const activeId = (node && node.value) || (tabs[0] && tabs[0].id) || "";
    let activeTab = tabs[0] || null;
    for (let i = 0; i < tabs.length; i += 1) {
        if (tabs[i] && tabs[i].id === activeId) {
            activeTab = tabs[i];
        }
    }

    for (let i = 0; i < tabs.length; i += 1) {
        const tn = tabs[i];
        if (!tn) {
            continue;
        }
        const isActive = tn === activeTab;
        const nativeTab = renderGameLayoutNode(
            host,
            doc,
            patchId,
            {
                value: tabSource,
                tone: "native",
                nativeTab: true,
                height: 28,
                tabCount: tabs.length,
                selected: isActive,
                id: tn.id,
                label: tn.label || tn.id || ("Tab " + (i + 1)),
                badge: tn.badge,
                action: (node && node.action) || tn.action || "switch_tab",
            },
            function (eventHost, eventPatch, eventAction, targetId) {
                pushEvent(eventHost, eventPatch, eventAction, targetId, targetId);
            }
        );
        tabItems.appendChild(nativeTab);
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
