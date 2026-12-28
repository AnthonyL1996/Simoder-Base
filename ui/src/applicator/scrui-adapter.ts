/**
 * Clean-room runtime adapter for SimCity's `scrui` UI manager.
 * Extracts audio IDs, button styles, and control templates dynamically from
 * live `EAWebKit` / `gUIManager` memory without storing game assets, styles, or code in source.
 */

export type NativeSoundId = number | string;

export interface NativeAudioIds {
    hover: NativeSoundId | null;
    down: NativeSoundId | null;
}

function validSoundId(raw: any): NativeSoundId | null {
    if (typeof raw === "number" && raw !== 0 && !isNaN(raw)) {
        return raw;
    }
    if (typeof raw === "string" && raw.length > 0 && raw !== "0") {
        return raw;
    }
    return null;
}

function nonEmptyString(raw: any): string | null {
    if (typeof raw === "string" && raw.length > 0) {
        return raw;
    }
    return null;
}

export function getUiManager(): any {
    const w = window as any;
    return w.gUIManager || (w.scrui && w.scrui.gUIManager) || null;
}

/**
 * Resolve SimCity's live retail `scrui` tooltip manager from memory, when exposed.
 */
export function getTooltipManager(): any {
    const w = window as any;
    const mgr = getUiManager();
    return (
        (mgr && (mgr.mTooltipManager || mgr.mToolTipManager || mgr.mTooltip)) ||
        w.gTooltipManager ||
        w.gToolTipManager ||
        (w.scrui && (w.scrui.gTooltipManager || w.scrui.cTooltipManager)) ||
        null
    );
}

/**
 * Apply tooltip text directly to a live `scrui` control through its native `SetTooltipText` API.
 */
export function setNativeControlTooltip(ctrl: any, text: string | null | undefined): boolean {
    if (!ctrl || typeof ctrl.SetTooltipText !== "function") {
        return false;
    }
    try {
        ctrl.SetTooltipText(text ? String(text) : "");
        return true;
    } catch (_e) {
        return false;
    }
}

/**
 * Bind SimCity's retail tooltip system to a DOM element (without custom CSS popups):
 * uses `ctrl.SetTooltipText` when `el.mControl` is a `scrui` control, or routes hover
 * enter/leave through the live retail tooltip manager when present.
 */
export function attachNativeTooltip(el: HTMLElement, text: string | null | undefined): void {
    if (!el) {
        return;
    }
    const label = text ? String(text) : "";
    const anyEl = el as any;
    anyEl.__simoderTooltipText = label;

    // 1. Direct `scrui` control binding if attached.
    if (anyEl.mControl && setNativeControlTooltip(anyEl.mControl, label)) {
        return;
    }

    // 2. Retail tooltip manager hover bridge (no duplicate listeners on re-sync).
    if (anyEl.__simoderTooltipBound) {
        return;
    }
    anyEl.__simoderTooltipBound = true;

    const show = function () {
        const current = anyEl.__simoderTooltipText;
        if (!current) {
            return;
        }
        const tipMgr = getTooltipManager();
        if (!tipMgr) {
            return;
        }
        try {
            if (typeof tipMgr.ShowTooltip === "function") {
                tipMgr.ShowTooltip(current, el);
            } else if (typeof tipMgr.SetTooltipText === "function") {
                tipMgr.SetTooltipText(current);
                if (typeof tipMgr.Show === "function") {
                    tipMgr.Show(el);
                }
            }
        } catch (_e) {
            // Retail tooltip manager API differs in this view; never fall back to fake CSS.
        }
    };

    const hide = function () {
        const tipMgr = getTooltipManager();
        if (!tipMgr) {
            return;
        }
        try {
            if (typeof tipMgr.HideTooltip === "function") {
                tipMgr.HideTooltip();
            } else if (typeof tipMgr.Hide === "function") {
                tipMgr.Hide();
            }
        } catch (_e) {
            // Ignore hide errors from detached tooltip manager.
        }
    };

    if (typeof el.addEventListener === "function") {
        el.addEventListener("mouseover", show, false);
        el.addEventListener("mouseout", hide, false);
    }
}

/**
 * Walk live `scrui` controls in memory (including hidden dialog/window controls)
 * bounded to prevent unbounded traversal on cyclic mocks.
 */
export function forEachControl(mgr: any, visitor: (ctrl: any) => boolean | void): void {
    if (!mgr) {
        return;
    }
    const queue: any[] = [];
    const rootWin = typeof mgr.GetRootWindow === "function" ? mgr.GetRootWindow() : (mgr.mRootWindow || mgr.mRootControl || null);
    if (rootWin) {
        queue.push(rootWin);
    }
    if (Array.isArray(mgr.mRootWindows)) {
        for (let i = 0; i < mgr.mRootWindows.length; i += 1) {
            if (mgr.mRootWindows[i]) {
                queue.push(mgr.mRootWindows[i]);
            }
        }
    }
    let visited = 0;
    while (queue.length > 0 && visited < 768) {
        const cur = queue.shift();
        if (!cur || typeof cur !== "object") {
            continue;
        }
        visited += 1;
        if (visitor(cur) === true) {
            return;
        }
        const children = cur.mChildren;
        if (Array.isArray(children)) {
            for (let k = 0; k < children.length; k += 1) {
                if (children[k]) {
                    queue.push(children[k]);
                }
            }
        }
    }
}

export function extractNativeAudioIds(host: any): NativeAudioIds {
    if (host.nativeAudioIds && host.nativeAudioIds.hover && host.nativeAudioIds.down) {
        return host.nativeAudioIds;
    }
    const ids: NativeAudioIds = {
        hover: (host.nativeAudioIds && host.nativeAudioIds.hover) || null,
        down: (host.nativeAudioIds && host.nativeAudioIds.down) || null,
    };
    const mgr = getUiManager();
    if (mgr && typeof mgr.FindControlByID === "function") {
        const probe = mgr.FindControlByID(212665064) || mgr.FindControlByID(237051648);
        if (probe) {
            ids.hover = ids.hover || validSoundId(probe.mAudioMouseOnID);
            ids.down = ids.down || validSoundId(probe.mAudioMouseDownID);
        }
    }
    if ((!ids.hover || !ids.down) && mgr) {
        forEachControl(mgr, function (ctrl: any) {
            const onId = validSoundId(ctrl.mAudioMouseOnID);
            const downId = validSoundId(ctrl.mAudioMouseDownID);
            if (onId && !ids.hover) { ids.hover = onId; }
            if (downId && !ids.down) { ids.down = downId; }
            return !!(ids.hover && ids.down);
        });
    }
    if (!ids.hover || !ids.down) {
        const doc = window.document;
        const scrui = (window as any).scrui;
        if (doc && doc.querySelectorAll) {
            const btns = doc.querySelectorAll(".cButton");
            for (let i = 0; i < btns.length; i += 1) {
                const el = btns[i] as any;
                const ctrl = el.mControl || (scrui && typeof scrui.GetControlFromElement === "function" ? scrui.GetControlFromElement(el) : null);
                if (ctrl) {
                    const onId = validSoundId(ctrl.mAudioMouseOnID);
                    const downId = validSoundId(ctrl.mAudioMouseDownID);
                    if (onId && !ids.hover) { ids.hover = onId; }
                    if (downId && !ids.down) { ids.down = downId; }
                    if (ids.hover && ids.down) { break; }
                }
            }
        }
    }
    if (ids.hover || ids.down) {
        host.nativeAudioIds = ids;
    }
    return ids;
}

function fnv1Lower(raw: string): number {
    const str = String(raw || "").toLowerCase();
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i += 1) {
        h = (((h * 0x01000193) >>> 0) ^ str.charCodeAt(i)) >>> 0;
    }
    return h >>> 0;
}

export function playSoundById(soundId: NativeSoundId | null): boolean {
    if (!soundId) {
        return false;
    }
    const scrui = (window as any).scrui;
    if (!scrui || typeof scrui.Play2DSound !== "function") {
        return false;
    }
    try {
        let resolved: any = soundId;
        if (typeof soundId === "string") {
            resolved = typeof scrui.IDFromName === "function" ? scrui.IDFromName(soundId) : fnv1Lower(soundId);
        }
        if (!resolved || resolved === 0) {
            return false;
        }
        scrui.Play2DSound(resolved);
        return true;
    } catch (_e) {
        return false;
    }
}

export function playNativeSound(host: any, kind: "hover" | "down"): void {
    const ids = extractNativeAudioIds(host);
    const soundId = kind === "down" ? ids.down : ids.hover;
    playSoundById(soundId);
}

export function installCameraInputGuard(): void {
    const scrui = (window as any).scrui;
    if (!scrui || !scrui.cUIManager || !scrui.cUIManager.prototype) {
        return;
    }
    const proto = scrui.cUIManager.prototype;
    if (proto.__simoderCameraGuardInstalled) {
        return;
    }
    proto.__simoderCameraGuardInstalled = true;

    const isSimoderBlockingVisible = (): boolean => {
        const doc = window.document;
        if (!doc || !doc.querySelectorAll) {
            return false;
        }
        const modals = doc.querySelectorAll(".simoder-modal-slot");
        for (let i = 0; i < modals.length; i += 1) {
            const el = modals[i] as HTMLElement;
            if (el && el.style && el.style.display !== "none") {
                return true;
            }
        }
        return false;
    };

    const origIsMouseInUI = proto.IsMouseInUI;
    if (typeof origIsMouseInUI === "function") {
        proto.IsMouseInUI = function () {
            if (isSimoderBlockingVisible()) {
                return true;
            }
            return origIsMouseInUI.apply(this, arguments);
        };
    }

    const origIsPointInUI = proto.IsPointInUI;
    if (typeof origIsPointInUI === "function") {
        proto.IsPointInUI = function (x: number, y: number) {
            if (isSimoderBlockingVisible()) {
                return true;
            }
            const doc = window.document;
            if (doc && typeof doc.elementFromPoint === "function") {
                const hit = doc.elementFromPoint(x, y) as HTMLElement | null;
                let cur: Node | null = hit;
                while (cur && (cur as HTMLElement).getAttribute) {
                    const cls = (cur as HTMLElement).className || "";
                    if (cls.indexOf("simoder-window") !== -1 || cls.indexOf("simoder-hud-dock") !== -1) {
                        return true;
                    }
                    cur = cur.parentNode;
                }
            }
            return origIsPointInUI.apply(this, arguments);
        };
    }
}

export function attachModalSentinel(container: HTMLElement): void {
    const mgr = getUiManager();
    (container as any).mControl = {
        __simoderModalSentinel: true,
        mSelectable: true,
        mPrivate_IsDestroyed: false,
        ConvertAbsoluteToLocalSpace: function (x: number, y: number) {
            return [x, y];
        },
        Private_OnMouseDown: function () {
            if (mgr) { mgr.mAllowDefaultMouseBehavior = true; }
        },
        Private_OnMouseUp: function () {
            if (mgr) { mgr.mAllowDefaultMouseBehavior = true; }
        },
        Private_OnMouseMove: function () {
            if (mgr) { mgr.mAllowDefaultMouseBehavior = true; }
        },
        Private_OnGainFocus: function () {},
        Private_OnLoseFocus: function () {},
    };
}

export {
    ICON_REGISTRY,
    IconButtonShape,
    IconButtonSize,
    IconButtonPlacement,
    IconButtonVariant,
    IconButtonOptions,
    CloseButtonOptions,
    NativeButtonBehaviorOptions,
    iconButtonVariants,
    attachNativeButtonBehavior,
    createNativeIconButton,
    createNativeCloseButton,
} from "./reconciler/icon-button";
