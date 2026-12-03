/**
 * Game-styled `Custom.Accordion` & `Custom.AccordionItem` (`kind: "accordion"` / `"custom_accordion"`)
 * backed by SimCity `FE_Accordion_*` CSS states, rotating chevrons, single/multiple modes,
 * nesting, and `play_entry_open` / `play_entry_close` audio.
 */

import { cx } from "../utils/cva";
import { attachGameDrawable } from "../reconciler/drawable";
import type { PatchEventWriter } from "../patch-events";
import { renderCustomGlyph } from "./buttons";

const ACCORDION_STATES: string[] = [
    "FE_Accordion_Off_Normal",
    "FE_Accordion_Off_Over",
    "FE_Accordion_Off_Normal",
    "FE_Accordion_Off_Normal",
    "FE_Accordion_On_Normal",
    "FE_Accordion_On_Over",
    "FE_Accordion_On_Normal",
    "FE_Accordion_On_Normal",
];

function getAccordionMemory(host: any, key: string): { [itemId: string]: boolean } {
    if (!host) {
        return {};
    }
    if (!host.__simoderAccordionState) {
        host.__simoderAccordionState = {};
    }
    if (!host.__simoderAccordionState[key]) {
        host.__simoderAccordionState[key] = {};
    }
    return host.__simoderAccordionState[key];
}

function arrayContains(arr: any[], val: string): boolean {
    for (let i = 0; i < arr.length; i += 1) {
        if (String(arr[i]) === val) {
            return true;
        }
    }
    return false;
}

/**
 * Render `Custom.Accordion` (`kind: "accordion"` / `"custom_accordion"`).
 */
export function renderCustomAccordionNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const multiple = node.multiple === true;
    const items = Array.isArray(node.items) ? node.items : (Array.isArray(node.children) ? node.children : []);
    const accKey = patchId + ":" + String(node.id || "accordion");
    const mem = getAccordionMemory(host, accKey);
    const hasExpandedList = Array.isArray(node.expandedIds);
    const singleControlledId = node.value !== undefined && node.value !== null ? String(node.value) : null;

    const root = doc.createElement("div");
    root.className = "simoder-accordion";
    if (root.style && typeof node.width === "number" && node.width > 0) {
        root.style.width = Math.round(node.width) + "px";
    }

    const itemRefs: Array<{
        id: string;
        header: HTMLElement;
        body: HTMLElement;
        chevronEl: HTMLElement | null;
        expanded: boolean;
    }> = [];

    const applyVisualState = function (entry: {
        header: HTMLElement;
        body: HTMLElement;
        chevronEl: HTMLElement | null;
        expanded: boolean;
    }) {
        if (entry.header.setAttribute) {
            entry.header.setAttribute("aria-expanded", entry.expanded ? "true" : "false");
        }
        entry.body.style.display = entry.expanded ? "block" : "none";
        if (entry.chevronEl && entry.chevronEl.style) {
            (entry.chevronEl.style as any).webkitTransform = entry.expanded ? "rotate(180deg)" : "rotate(0deg)";
            (entry.chevronEl.style as any).transform = entry.expanded ? "rotate(180deg)" : "rotate(0deg)";
        }
    };

    for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (!item || typeof item !== "object") {
            continue;
        }
        const itemId = String(item.id || ("item_" + i));
        let isExpanded = false;
        if (item.expanded !== undefined) {
            isExpanded = item.expanded === true;
        } else if (item.checked !== undefined) {
            isExpanded = item.checked === true;
        } else if (hasExpandedList) {
            isExpanded = arrayContains(node.expandedIds, itemId);
        } else if (singleControlledId !== null) {
            isExpanded = singleControlledId === itemId;
        } else if (mem[itemId] !== undefined) {
            isExpanded = mem[itemId] === true;
        } else if (item.defaultExpanded === true) {
            isExpanded = true;
            mem[itemId] = true;
        }

        const itemWrap = doc.createElement("div");
        itemWrap.className = "simoder-accordion-item";

        const header = doc.createElement("div");
        header.className = cx(
            "simoder-accordion-header",
            item.disabled === true ? "simoder-accordion-header-disabled" : undefined
        );
        if (header.setAttribute) {
            header.setAttribute("role", "button");
            header.setAttribute("tabindex", item.disabled === true ? "-1" : "0");
            header.setAttribute("data-simoder-accordion-id", itemId);
        }

        if (item.icon) {
            const ic = renderCustomGlyph(doc, String(item.icon), 14);
            if (ic) {
                if (ic.el.style) {
                    ic.el.style.position = "relative";
                    ic.el.style.display = "inline-block";
                    ic.el.style.verticalAlign = "middle";
                    ic.el.style.marginRight = "6px";
                }
                header.appendChild(ic.el);
            }
        }

        const titleSpan = doc.createElement("span");
        titleSpan.className = "simoder-accordion-title Header_12_Center_Lower";
        titleSpan.textContent = String(item.label || item.title || itemId);
        header.appendChild(titleSpan);

        if (item.badge !== undefined && item.badge !== null && String(item.badge) !== "") {
            const badge = doc.createElement("span");
            badge.className = "simoder-badge simoder-badge-muted";
            badge.textContent = String(item.badge);
            header.appendChild(badge);
        }

        const chevron = renderCustomGlyph(doc, "chevron-down", 14);
        if (chevron) {
            if (chevron.el.style) {
                chevron.el.style.left = "auto";
                chevron.el.style.right = "8px";
                chevron.el.style.top = "6px";
            }
            header.appendChild(chevron.el);
        }

        const body = doc.createElement("div");
        body.className = "simoder-accordion-body BuildingRollover_Background_White simoder-sharp-surface";
        const bodyKids = Array.isArray(item.children) ? item.children : [];
        for (let ci = 0; ci < bodyKids.length; ci += 1) {
            body.appendChild(renderChild(bodyKids[ci]));
        }

        const entry = {
            id: itemId,
            header: header,
            body: body,
            chevronEl: chevron ? chevron.el : null,
            expanded: isExpanded,
        };
        itemRefs.push(entry);
        applyVisualState(entry);

        const toggleItem = function () {
            if (item.disabled === true) {
                return;
            }
            const nextExpanded = !entry.expanded;
            if (!multiple && nextExpanded) {
                for (let j = 0; j < itemRefs.length; j += 1) {
                    if (itemRefs[j] !== entry) {
                        itemRefs[j].expanded = false;
                        mem[itemRefs[j].id] = false;
                        applyVisualState(itemRefs[j]);
                    }
                }
            }
            entry.expanded = nextExpanded;
            mem[itemId] = nextExpanded;
            applyVisualState(entry);
            pushEvent(
                host,
                patchId,
                item.action || node.action || "accordion_toggle",
                itemId,
                String(nextExpanded)
            );
        };

        attachGameDrawable(doc, header, {
            kind: "css",
            states: ACCORDION_STATES,
            selected: isExpanded,
            disabled: item.disabled === true,
            host: host,
            audio: {
                on: "play_entry_rollover",
                down: isExpanded ? "play_entry_close" : "play_entry_open",
            },
            onActivate: toggleItem,
        });

        header.onkeydown = function (e: any) {
            const code = e ? (e.keyCode || e.which) : 0;
            if (code === 13 || code === 32) {
                if (e && e.preventDefault) { e.preventDefault(); }
                toggleItem();
            }
        };

        itemWrap.appendChild(header);
        itemWrap.appendChild(body);
        root.appendChild(itemWrap);
    }

    return root;
}
