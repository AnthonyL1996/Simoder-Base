/**
 * Clean-room runtime adapter for SimCity's `scrui` UI manager.
 * Extracts audio IDs, button styles, and control templates dynamically from
 * live `EAWebKit` / `gUIManager` memory without storing game assets, styles, or code in source.
 */

import {
    NativeButtonTemplateVariant,
    NativeCloseButtonTemplate,
    NativeSoundId,
    NativeTabTemplate,
    resolveNativeButtonTemplate,
    resolveNativeTabTemplate,
} from "./native-templates";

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

export function playSoundById(soundId: NativeSoundId | null): boolean {
    if (!soundId) {
        return false;
    }
    const scrui = (window as any).scrui;
    if (!scrui || typeof scrui.Play2DSound !== "function") {
        return false;
    }
    try {
        scrui.Play2DSound(soundId);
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

/**
 * Convenience wrapper for resolving the native close-button template.
 */
export function resolveNativeCloseTemplate(host: any, doc: Document): NativeCloseButtonTemplate | null {
    return resolveNativeButtonTemplate(host, doc, "close");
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
    NativeSoundId,
    NativeCloseButtonTemplate,
    NativeTabTemplate,
    NativeButtonTemplateVariant,
    resolveNativeButtonTemplate,
    resolveNativeTabTemplate,
};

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
