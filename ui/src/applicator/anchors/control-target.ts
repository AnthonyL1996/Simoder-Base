/**
 * Tier-2 anchor resolution (`control:<id>`, `selector:<css>`, `patch:<id>`) and
 * reversible `modify_props` mutations on existing game controls.
 */

import { getUiManager } from "../scrui-adapter";

export interface TargetResolution {
    element: HTMLElement | null;
    control: any | null;
}

export function resolvePatchTarget(doc: Document, targetSpec?: string | null): TargetResolution {
    if (!targetSpec || typeof targetSpec !== "string") {
        return { element: null, control: null };
    }
    if (targetSpec.indexOf("control:") === 0) {
        const rawId = Number(targetSpec.slice(8));
        const mgr = getUiManager();
        if (!isNaN(rawId) && mgr && typeof mgr.FindControlByID === "function") {
            const ctrl = mgr.FindControlByID(rawId);
            if (ctrl && ctrl.mRootElement) {
                return { element: ctrl.mRootElement as HTMLElement, control: ctrl };
            }
        }
        return { element: null, control: null };
    }
    if (targetSpec.indexOf("selector:") === 0 && doc.querySelector) {
        const sel = targetSpec.slice(9);
        try {
            const found = doc.querySelector(sel) as HTMLElement | null;
            return { element: found, control: found ? (found as any).mControl || null : null };
        } catch (_e) {
            return { element: null, control: null };
        }
    }
    if (doc.querySelector) {
        const clean = targetSpec.replace(/[^A-Za-z0-9_.-]/g, "");
        const el = doc.querySelector("[data-simoder-target='" + clean + "']") as HTMLElement | null;
        return { element: el, control: null };
    }
    return { element: null, control: null };
}

export function applyModifyProps(target: TargetResolution, node: any): void {
    const el = target.element;
    if (!el || !node) {
        return;
    }
    if (typeof node.visible === "boolean" && el.style) {
        el.style.display = node.visible ? "" : "none";
    }
    if (typeof node.disabled === "boolean") {
        (el as any).disabled = node.disabled;
    }
    if (typeof node.label === "string" && el.textContent !== undefined) {
        el.textContent = node.label;
    } else if (typeof node.text === "string" && el.textContent !== undefined) {
        el.textContent = node.text;
    }
    if (typeof node.className === "string" && node.className.length > 0) {
        const safe = node.className.replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 256);
        if (safe && String(el.className || "").indexOf(safe) === -1) {
            el.className = (el.className ? el.className + " " : "") + safe;
        }
    }
}
