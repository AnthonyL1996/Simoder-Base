import type { PatchEventWriter } from "../patch-events";
import { playSoundById } from "../scrui-adapter";

export interface LiveSliderConfig {
    host: any;
    doc: Document;
    patchId: string;
    sliderId: string;
    action: string;
    min: number;
    max: number;
    step: number;
    initialValue: number;
    disabled: boolean;
    fallbackTrackWidth: number;
    fallbackKnobWidth: number;
    interactiveEl: HTMLElement;
    getTrackRect: () => { left: number; width: number };
    getKnobWidth: () => number;
    syncVisual: (val: number) => void;
    pushEvent: PatchEventWriter;
}

/**
 * Attach throttled live-emit pointer dragging and keyboard stepping to a native or custom slider.
 * Rebinds `syncVisual` across mid-drag DOM reconciliations so holding LPM updates both visuals and Luau state live.
 */
export function attachLiveSliderBehavior(cfg: LiveSliderConfig): void {
    const dragKey = String(cfg.patchId) + "::" + String(cfg.sliderId || "slider");
    let currentVal = cfg.initialValue;

    if (cfg.host && cfg.host.activeSliderDrag && cfg.host.activeSliderDrag.key === dragKey) {
        currentVal = cfg.host.activeSliderDrag.value;
        cfg.host.activeSliderDrag.syncVisual = cfg.syncVisual;
    }
    cfg.syncVisual(currentVal);

    if (cfg.disabled) {
        return;
    }

    const snapValue = function (raw: number): number {
        const clamped = Math.max(cfg.min, Math.min(cfg.max, raw));
        const steps = Math.round((clamped - cfg.min) / cfg.step);
        return Math.max(cfg.min, Math.min(cfg.max, Number((cfg.min + steps * cfg.step).toFixed(4))));
    };

    cfg.interactiveEl.onmousedown = function (e: any) {
        if (e && typeof e.button === "number" && e.button !== 0) {
            return;
        }
        if (e && e.preventDefault) {
            e.preventDefault();
        }
        const startRect = cfg.getTrackRect();
        const boxLeft = startRect.left;
        const boxW = startRect.width > 0 ? startRect.width : cfg.fallbackTrackWidth;
        const rawKnobW = cfg.getKnobWidth();
        const effKnobW = rawKnobW > 4 ? rawKnobW : cfg.fallbackKnobWidth;

        const valueFromClientX = function (clientX: number): number {
            const rel = (clientX - boxLeft - effKnobW / 2) / Math.max(1, boxW - effKnobW);
            return cfg.min + Math.max(0, Math.min(1, rel)) * (cfg.max - cfg.min);
        };

        const dragState = {
            key: dragKey,
            value: currentVal,
            syncVisual: cfg.syncVisual,
        };
        if (cfg.host) {
            cfg.host.activeSliderDrag = dragState;
        }

        let lastEmittedVal = currentVal;
        let lastEmitMs = 0;
        let trailingTimer: any = null;

        const emitNow = function (val: number) {
            if (trailingTimer && typeof clearTimeout === "function") {
                clearTimeout(trailingTimer);
                trailingTimer = null;
            }
            if (val === lastEmittedVal) {
                return;
            }
            lastEmittedVal = val;
            lastEmitMs = Date.now();
            cfg.pushEvent(cfg.host, cfg.patchId, cfg.action, cfg.sliderId, String(val));
        };

        const updateFromPointer = function (clientX: number, immediate: boolean) {
            const snapped = snapValue(valueFromClientX(clientX));
            currentVal = snapped;
            dragState.value = snapped;
            dragState.syncVisual(snapped);
            if (snapped === lastEmittedVal) {
                return;
            }
            const elapsed = Date.now() - lastEmitMs;
            if (immediate || elapsed >= 24 || typeof setTimeout !== "function") {
                emitNow(snapped);
            } else if (!trailingTimer) {
                trailingTimer = setTimeout(function () {
                    trailingTimer = null;
                    emitNow(dragState.value);
                }, Math.max(8, 24 - elapsed));
            }
        };

        playSoundById("play_clickd");
        updateFromPointer(e ? e.clientX : 0, true);
        if (!cfg.doc.addEventListener) {
            return;
        }
        const onMove = function (me: any) {
            updateFromPointer(me ? me.clientX : 0, false);
        };
        const onUp = function (ue: any) {
            cfg.doc.removeEventListener("mousemove", onMove, true);
            cfg.doc.removeEventListener("mouseup", onUp, true);
            if (trailingTimer && typeof clearTimeout === "function") {
                clearTimeout(trailingTimer);
                trailingTimer = null;
            }
            const finalVal = snapValue(valueFromClientX(ue ? ue.clientX : 0));
            currentVal = finalVal;
            dragState.value = finalVal;
            dragState.syncVisual(finalVal);
            if (cfg.host && cfg.host.activeSliderDrag === dragState) {
                cfg.host.activeSliderDrag = null;
            }
            playSoundById("play_clickc");
            emitNow(finalVal);
        };
        cfg.doc.addEventListener("mousemove", onMove, true);
        cfg.doc.addEventListener("mouseup", onUp, true);
    };

    cfg.interactiveEl.onkeydown = function (e: any) {
        const code = e ? (e.keyCode || e.which) : 0;
        let next: number | null = null;
        if (code === 37 || code === 40) {
            next = snapValue(currentVal - cfg.step);
        } else if (code === 39 || code === 38) {
            next = snapValue(currentVal + cfg.step);
        } else if (code === 36) {
            next = cfg.min;
        } else if (code === 35) {
            next = cfg.max;
        }
        if (next === null) {
            return;
        }
        if (e && e.preventDefault) {
            e.preventDefault();
        }
        playSoundById("play_clickc");
        currentVal = next;
        cfg.syncVisual(next);
        cfg.pushEvent(cfg.host, cfg.patchId, cfg.action, cfg.sliderId, String(next));
    };
}
