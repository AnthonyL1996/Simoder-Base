/**
 * Native SimCity collapsible folder headers (`0x99664CD5#240602255` `FE_Accordion_*` + `icn_arrow_expand.png`)
 * and selectable tree/drawer items (`0x21B0EFBC#246360711` `Tab_Btm_*_Rounded`)
 * instantiated via `window.scrui.cControlBase.Deserialize`.
 */

import { cx } from "../utils/cva";
import { renderGameLayoutNode } from "./scrui-layout";

/** Render a collapsible folder row + nested child container for `NavigationDrawer` and trees. */
export function renderTreeFolderNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: (host: any, patchId: string, action: string, targetId?: string | null, value?: string | null) => void
): HTMLElement {
    const expanded = node.checked !== false;
    const depth = typeof node.min === "number" && node.min > 0 ? node.min : 0;
    const indentPx = Math.min(depth * 10, 70);
    const sourceRef = String(node.source || "0x99664CD5#240602255");

    const wrap = doc.createElement("div");
    wrap.className = cx("simoder-tree-folder", node.className);
    if (wrap.style) {
        wrap.style.marginLeft = indentPx + "px";
    }

    const rowWrap = doc.createElement("div");
    rowWrap.className = "simoder-tree-folder-header";
    if (rowWrap.style) {
        rowWrap.style.position = "relative";
        rowWrap.style.height = "26px";
        rowWrap.style.marginBottom = "3px";
    }

    const headerBtn = renderGameLayoutNode(
        host,
        doc,
        patchId,
        {
            value: sourceRef,
            tone: "native",
            nativeTreeFolder: true,
            selected: false,
            id: node.id,
            label: node.label || node.text || "",
            badge: node.badge,
            height: 26,
            action: node.action || "tree_toggle",
        },
        pushEvent
    );
    rowWrap.appendChild(headerBtn);

    wrap.appendChild(rowWrap);

    if (expanded && Array.isArray(node.children) && node.children.length > 0) {
        const kidsWrap = doc.createElement("div");
        kidsWrap.className = "simoder-tree-children";
        for (let i = 0; i < node.children.length; i += 1) {
            kidsWrap.appendChild(renderChild(node.children[i]));
        }
        wrap.appendChild(kidsWrap);
    }

    return wrap;
}

/** Render a selectable `0x21B0EFBC#246360711` leaf/component row with optional subpage toggle. */
export function renderTreeItemNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: (host: any, patchId: string, action: string, targetId?: string | null, value?: string | null) => void
): HTMLElement {
    const active = node.checked === true;
    const depth = typeof node.min === "number" && node.min > 0 ? node.min : 0;
    const indentPx = Math.min(depth * 10, 80);
    const hasSubItems = Array.isArray(node.children) && node.children.length > 0;
    const subExpanded = node.minimizable !== false;
    const sourceRef = String(node.source || "0x21B0EFBC#246360711");

    const wrap = doc.createElement("div");
    wrap.className = cx("simoder-tree-item-wrap", active ? "simoder-tree-item-active" : undefined, node.className);
    if (wrap.style) {
        wrap.style.marginLeft = indentPx + "px";
        wrap.style.marginBottom = "2px";
    }

    const row = doc.createElement("div");
    row.className = "simoder-tree-item-row";
    if (row.style) {
        row.style.position = "relative";
        row.style.height = "26px";
    }

    const itemBtn = renderGameLayoutNode(
        host,
        doc,
        patchId,
        {
            value: sourceRef,
            tone: "native",
            nativeTreeItem: true,
            hasExpander: hasSubItems,
            selected: active,
            disabled: node.disabled === true,
            id: node.id,
            label: node.label || node.text || "",
            badge: node.badge,
            tooltip: node.tooltip || node.label,
            height: 26,
            action: node.action || "nav_select",
        },
        pushEvent
    );
    row.appendChild(itemBtn);
    wrap.appendChild(row);

    if (hasSubItems && node.placeholder !== node.action) {
        // @summary Mount the game's accordion control for a separate examples action.
        wrap.appendChild(renderGameLayoutNode(host, doc, patchId, {
            value: "0x99664CD5#240602255",
            tone: "native",
            nativeTreeFolder: true,
            id: node.id,
            label: subExpanded ? "Collapse examples" : "Expand examples",
            tooltip: subExpanded ? "Collapse examples" : "Expand examples",
            action: node.placeholder || "tree_toggle_sub",
        }, function (eventHost, eventPatch, action, id) {
            pushEvent(eventHost, eventPatch, action, id, String(!subExpanded));
        }));
    }

    if (hasSubItems && subExpanded) {
        const kidsWrap = doc.createElement("div");
        kidsWrap.className = "simoder-tree-sub-children";
        for (let i = 0; i < node.children.length; i += 1) {
            kidsWrap.appendChild(renderChild(node.children[i]));
        }
        wrap.appendChild(kidsWrap);
    }

    return wrap;
}
