/**
 * Tabular `Custom.TreeTable` (`kind: "tree_table"` / `"custom_tree_table"`)
 * with sticky column headers, visible vertical/horizontal grid lines, inline expand chevrons,
 * aligned secondary columns, and keyboard navigation (EAWebKit-2011-safe).
 */

import { cx } from "../utils/cva";
import { playSoundById } from "../scrui-adapter";
import type { PatchEventWriter } from "../patch-events";
import { renderCustomGlyph } from "./buttons";

interface TreeTableCol {
    key: string;
    label: string;
    width?: number | string;
    align?: string;
}

interface FlatRowMeta {
    tr: HTMLElement;
    id: string;
    hasKids: boolean;
    expanded: boolean;
    selectable: boolean;
    action: string;
    expandAction: string;
}

function normalizeColumns(node: any): TreeTableCol[] {
    const raw = Array.isArray(node.columns) ? node.columns : [];
    if (raw.length === 0) {
        return [{ key: "name", label: String(node.label || "Name"), align: "left" }];
    }
    const out: TreeTableCol[] = [];
    for (let i = 0; i < raw.length; i += 1) {
        const col = raw[i];
        if (typeof col === "string") {
            out.push({ key: "col_" + i, label: col, align: "left" });
        } else if (col && typeof col === "object") {
            out.push({
                key: String(col.key || ("col_" + i)),
                label: String(col.label || col.title || col.key || ""),
                width: col.width,
                align: col.align ? String(col.align) : "left",
            });
        }
    }
    return out.length > 0 ? out : [{ key: "name", label: "Name", align: "left" }];
}

function buildColGroup(doc: Document, cols: TreeTableCol[]): HTMLElement {
    const cg = doc.createElement("colgroup");
    for (let i = 0; i < cols.length; i += 1) {
        const colEl = doc.createElement("col");
        if (colEl.style && cols[i].width !== undefined && cols[i].width !== null) {
            colEl.style.width = typeof cols[i].width === "number" ? cols[i].width + "px" : String(cols[i].width);
        }
        cg.appendChild(colEl);
    }
    return cg;
}

/**
 * Render `Custom.TreeTable` (`kind: "tree_table"` / `"custom_tree_table"`).
 */
export function renderCustomTreeTableNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const cols = normalizeColumns(node);
    const showHeader = node.showHeader !== false;
    const selectedId = node.selectedId !== undefined && node.selectedId !== null
        ? String(node.selectedId)
        : (node.value !== undefined && node.value !== null ? String(node.value) : "");
    const defaultRowAction = String(node.action || "tree_select");
    const defaultExpandAction = String(node.expandAction || "tree_toggle");

    const root = doc.createElement("div");
    root.className = "simoder-treetable Panel_Recessed_Empty_Background_Square";
    if (root.setAttribute) {
        root.setAttribute("role", "treegrid");
        root.setAttribute("tabindex", "0");
    }
    if (root.style) {
        if (typeof node.width === "number" && node.width > 0) {
            root.style.width = Math.round(node.width) + "px";
        }
        if (typeof node.height === "number" && node.height > 0) {
            root.style.height = Math.round(node.height) + "px";
        }
    }

    const bodyWrap = doc.createElement("div");
    bodyWrap.className = "simoder-treetable-body";
    if (bodyWrap.setAttribute) {
        bodyWrap.setAttribute("data-simoder-treetable-body", JSON.stringify([patchId, String(node.id || "treetable")]));
    }
    if (bodyWrap.style && typeof node.maxHeight === "number" && node.maxHeight > 0) {
        bodyWrap.style.maxHeight = Math.round(node.maxHeight) + "px";
    }

    const bodyTable = doc.createElement("table");
    bodyTable.className = "simoder-treetable-grid";
    bodyTable.appendChild(buildColGroup(doc, cols));

    if (showHeader) {
        const thead = doc.createElement("thead");
        thead.className = "simoder-treetable-thead Panel_Header";
        const tr = doc.createElement("tr");
        for (let i = 0; i < cols.length; i += 1) {
            const th = doc.createElement("th");
            th.className = "simoder-treetable-th achievementModuleTitle";
            th.textContent = cols[i].label;
            if (th.style && cols[i].align) {
                th.style.textAlign = cols[i].align!;
            }
            tr.appendChild(th);
        }
        thead.appendChild(tr);
        bodyTable.appendChild(thead);
    }

    const tbody = doc.createElement("tbody");

    const flatRows: FlatRowMeta[] = [];
    let focusedIdx = -1;

    const appendRow = function (row: any, depth: number) {
        if (!row || typeof row !== "object") {
            return;
        }
        const rowId = String(row.id || "");
        const kids = Array.isArray(row.children) ? row.children : [];
        const hasKids = kids.length > 0 || row.expandable === true;
        const expanded = row.expanded !== undefined ? row.expanded === true : row.checked !== false;
        const isActive = row.active === true || row.selected === true || (selectedId !== "" && rowId === selectedId);
        const rowAction = String(row.action || defaultRowAction);
        const expandAction = String(row.expandAction || defaultExpandAction);
        const selectable = row.selectable !== false;

        const tr = doc.createElement("tr");
        tr.className = cx(
            "simoder-treetable-row",
            isActive ? "simoder-treetable-row-active Tab_Btm_On" : undefined,
            row.disabled === true ? "simoder-treetable-row-disabled" : undefined
        );
        if (tr.setAttribute) {
            tr.setAttribute("role", "row");
            tr.setAttribute("aria-level", String(depth + 1));
            if (hasKids) {
                tr.setAttribute("aria-expanded", expanded ? "true" : "false");
            }
            if (rowId) {
                tr.setAttribute("data-simoder-row-id", rowId);
            }
        }

        const rowIndex = flatRows.length;
        if (isActive) {
            focusedIdx = rowIndex;
        }
        flatRows.push({
            tr: tr,
            id: rowId,
            hasKids: hasKids,
            expanded: expanded,
            selectable: selectable,
            action: rowAction,
            expandAction: expandAction,
        });

        const hasBadge = row.badge !== undefined && row.badge !== null && String(row.badge) !== "";
        const labelText = String(row.label || row.text || "");
        const resolvedTooltip = row.tooltip
            ? String(row.tooltip)
            : (hasBadge ? labelText + " (" + String(row.badge) + ")" : labelText);
        if (resolvedTooltip && tr.setAttribute) {
            tr.setAttribute("title", resolvedTooltip);
        }

        // First column: tree indent + inline chevron + optional icon + label + optional badge
        const td0 = doc.createElement("td");
        td0.className = "simoder-treetable-cell simoder-treetable-cell-tree";
        if (resolvedTooltip && td0.setAttribute) {
            td0.setAttribute("title", resolvedTooltip);
        }
        const treeLine = doc.createElement("div");
        treeLine.className = "simoder-treetable-tree-line";
        if (treeLine.style) {
            treeLine.style.paddingLeft = Math.min(depth * 14, 98) + "px";
            if (hasBadge) {
                treeLine.style.position = "relative";
                treeLine.style.paddingRight = "30px";
            }
        }

        const expSlot = doc.createElement("span");
        expSlot.className = "simoder-treetable-expander";
        if (hasKids) {
            const chev = renderCustomGlyph(doc, expanded ? "chevron-down" : "chevron-right", 14);
            if (chev) {
                if (chev.el.style) {
                    chev.el.style.position = "relative";
                    chev.el.style.display = "inline-block";
                    chev.el.style.verticalAlign = "middle";
                }
                expSlot.appendChild(chev.el);
            }
            if (expSlot.setAttribute) {
                expSlot.setAttribute("role", "button");
                expSlot.setAttribute("aria-label", expanded ? "Collapse" : "Expand");
            }
            expSlot.onclick = function (e: any) {
                if (e && e.stopPropagation) { e.stopPropagation(); }
                if (row.disabled === true) { return; }
                playSoundById("play_clickd");
                pushEvent(host, patchId, expandAction, rowId, String(!expanded));
            };
        } else {
            expSlot.className += " simoder-treetable-expander-empty";
        }
        treeLine.appendChild(expSlot);

        if (row.icon) {
            const ic = renderCustomGlyph(doc, String(row.icon), 14);
            if (ic) {
                if (ic.el.style) {
                    ic.el.style.position = "relative";
                    ic.el.style.display = "inline-block";
                    ic.el.style.verticalAlign = "middle";
                    ic.el.style.marginRight = "4px";
                }
                treeLine.appendChild(ic.el);
            }
        }

        const lbl = doc.createElement("span");
        lbl.className = "simoder-treetable-label";
        lbl.textContent = labelText;
        if (lbl.style) {
            lbl.style.display = "inline-block";
            lbl.style.maxWidth = row.icon ? "calc(100% - 40px)" : "calc(100% - 22px)";
            lbl.style.overflow = "hidden";
            lbl.style.textOverflow = "ellipsis";
            lbl.style.whiteSpace = "nowrap";
            lbl.style.verticalAlign = "middle";
        }
        if (resolvedTooltip && lbl.setAttribute) {
            lbl.setAttribute("title", resolvedTooltip);
        }
        treeLine.appendChild(lbl);

        if (hasBadge) {
            const b = doc.createElement("span");
            b.className = "simoder-badge simoder-badge-muted simoder-treetable-badge";
            b.textContent = String(row.badge);
            treeLine.appendChild(b);
        }

        td0.appendChild(treeLine);
        tr.appendChild(td0);

        const cells = Array.isArray(row.cells) ? row.cells : [];
        for (let ci = 1; ci < cols.length; ci += 1) {
            const td = doc.createElement("td");
            td.className = "simoder-treetable-cell";
            if (td.style && cols[ci].align) {
                td.style.textAlign = cols[ci].align!;
            }
            const cellVal = cells[ci - 1];
            if (cellVal && typeof cellVal === "object" && cellVal.kind) {
                td.appendChild(renderChild(cellVal));
            } else if (cellVal !== undefined && cellVal !== null) {
                const cellStr = String(cellVal);
                if (cellStr !== "" && td.setAttribute) {
                    td.setAttribute("title", cellStr);
                }
                const span = doc.createElement("span");
                span.className = "simoder-treetable-cell-text";
                span.textContent = cellStr;
                td.appendChild(span);
            }
            tr.appendChild(td);
        }

        if (row.disabled !== true) {
            tr.onclick = function () {
                playSoundById("play_clickd");
                if (!selectable && hasKids) {
                    pushEvent(host, patchId, expandAction, rowId, String(!expanded));
                } else {
                    pushEvent(host, patchId, rowAction, rowId, null);
                }
            };
        }

        tbody.appendChild(tr);

        if (hasKids && expanded) {
            for (let ki = 0; ki < kids.length; ki += 1) {
                appendRow(kids[ki], depth + 1);
            }
        }
    };

    const topRows = Array.isArray(node.rows) ? node.rows : (Array.isArray(node.children) ? node.children : []);
    for (let i = 0; i < topRows.length; i += 1) {
        appendRow(topRows[i], 0);
    }

    root.onkeydown = function (e: any) {
        if (flatRows.length === 0) {
            return;
        }
        const code = e ? (e.keyCode || e.which) : 0;
        if (code === 40) {
            if (e && e.preventDefault) { e.preventDefault(); }
            focusedIdx = Math.min(flatRows.length - 1, focusedIdx + 1);
            const target = flatRows[focusedIdx];
            if (target) {
                playSoundById("play_rolloverd");
                pushEvent(host, patchId, target.action, target.id, null);
            }
        } else if (code === 38) {
            if (e && e.preventDefault) { e.preventDefault(); }
            focusedIdx = Math.max(0, focusedIdx <= 0 ? 0 : focusedIdx - 1);
            const target = flatRows[focusedIdx];
            if (target) {
                playSoundById("play_rolloverd");
                pushEvent(host, patchId, target.action, target.id, null);
            }
        } else if (code === 39 && focusedIdx >= 0) {
            const cur = flatRows[focusedIdx];
            if (cur && cur.hasKids && !cur.expanded) {
                if (e && e.preventDefault) { e.preventDefault(); }
                pushEvent(host, patchId, cur.expandAction, cur.id, "true");
            }
        } else if (code === 37 && focusedIdx >= 0) {
            const cur = flatRows[focusedIdx];
            if (cur && cur.hasKids && cur.expanded) {
                if (e && e.preventDefault) { e.preventDefault(); }
                pushEvent(host, patchId, cur.expandAction, cur.id, "false");
            }
        } else if (code === 13 && focusedIdx >= 0) {
            const cur = flatRows[focusedIdx];
            if (cur) {
                if (e && e.preventDefault) { e.preventDefault(); }
                pushEvent(host, patchId, cur.action, cur.id, null);
            }
        }
    };

    bodyTable.appendChild(tbody);
    bodyWrap.appendChild(bodyTable);
    root.appendChild(bodyWrap);
    return root;
}
