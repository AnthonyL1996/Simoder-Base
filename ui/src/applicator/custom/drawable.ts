/**
 * Scalable 4/8-state image, 9-slice, and clean round-button drawable engine
 * for `Simoder-Base` custom UI primitives (strict ES5 compatible).
 */

import { NativeSoundId, playNativeSound, playSoundById } from "../scrui-adapter";

export interface NineSliceInsets {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

export interface DrawableAudioSpec {
    on?: NativeSoundId | null;
    off?: NativeSoundId | null;
    down?: NativeSoundId | null;
    up?: NativeSoundId | null;
}

export interface ScalableImageSpec {
    states: string[];
    baselineWidth: number;
    baselineHeight: number;
    targetWidth: number;
    targetHeight: number;
    insets?: NineSliceInsets;
    selected?: boolean;
    disabled?: boolean;
    interactive?: boolean;
    host?: any;
    audio?: DrawableAudioSpec | null;
    onActivate?: () => void;
    onStateChange?: (idx: 0 | 1 | 2 | 3) => void;
}

export interface CleanRoundButtonSpec {
    sizePx: number;
    disabled?: boolean;
    selected?: boolean;
    host?: any;
    audio?: DrawableAudioSpec | null;
    onActivate?: () => void;
    onStateChange?: (idx: 0 | 1 | 2 | 3) => void;
}

const CLOSE_STATE_IMAGES: string[] = [
    "Graphics/Common/Buttons/Button_Close_Window_Normal.png",
    "Graphics/Common/Buttons/Button_Close_Window_Highlight.png",
    "Graphics/Common/Buttons/Button_Close_Window_Selected.png",
    "Graphics/Common/Buttons/Button_Close_Window_Disabled.png",
];

const MINIMIZE_STATE_IMAGES: string[] = [
    "Graphics/Common/Buttons/Button_Minimize_Window_Normal.png",
    "Graphics/Common/Buttons/Button_Minimize_Window_Highlight.png",
    "Graphics/Common/Buttons/Button_Minimize_Window_Selected.png",
    "Graphics/Common/Buttons/Button_Minimize_Window_Disabled.png",
];

const MAX_CACHE_ENTRIES = 256;

export function resolveGameAssetUrl(raw: string): string {
    if (!raw || String(raw).toLowerCase() === "none") {
        return "";
    }
    const str = String(raw);
    if (str.indexOf("data:") === 0 || str.indexOf("/game/asset/") === 0) {
        return str;
    }
    const clean = str.replace(/^(\.\.\/)+/, "").replace(/^\/+/, "");
    if (typeof window !== "undefined" && (window as any).__simoderMockPhase === "app.window") {
        return "/game/asset/" + clean;
    }
    return clean;
}

function getCache(host: any, prop: string): { keys: string[]; map: { [k: string]: any } } {
    if (!host) {
        return { keys: [], map: {} };
    }
    if (!host[prop]) {
        host[prop] = { keys: [], map: {} };
    }
    return host[prop];
}

function cacheSet(cache: { keys: string[]; map: { [k: string]: any } }, key: string, val: any): void {
    if (cache.map[key] === undefined) {
        if (cache.keys.length >= MAX_CACHE_ENTRIES) {
            const oldest = cache.keys.shift();
            if (oldest !== undefined) {
                delete cache.map[oldest];
            }
        }
        cache.keys.push(key);
    }
    cache.map[key] = val;
}

function loadCachedImage(host: any, url: string, onLoad: (img: HTMLImageElement) => void): HTMLImageElement | null {
    if (!url || typeof Image === "undefined") {
        return null;
    }
    const cache = getCache(host, "__simoderCustomImageCache");
    const existing = cache.map[url];
    if (existing) {
        if (existing.complete && existing.naturalWidth > 0) {
            return existing;
        }
        if (existing.__waiters) {
            existing.__waiters.push(onLoad);
        }
        return null;
    }
    const img = new Image() as any;
    img.__waiters = [onLoad];
    img.onload = function () {
        const waiters = img.__waiters || [];
        img.__waiters = null;
        for (let i = 0; i < waiters.length; i += 1) {
            try { waiters[i](img); } catch (_e) {}
        }
    };
    img.onerror = function () {
        img.__waiters = null;
    };
    cacheSet(cache, url, img);
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
        img.__waiters = null;
        return img;
    }
    return null;
}

function clampStateIndex(stateIdx: number, len: number, selected: boolean): number {
    if (len <= 0) {
        return 0;
    }
    let target = stateIdx;
    if (selected) {
        if (stateIdx === 1) { target = 5; }
        else if (stateIdx === 2) { target = 6; }
        else if (stateIdx === 3) { target = 7; }
        else { target = 4; }
    }
    if (target >= len) {
        target = selected && len > 4 ? 4 : Math.min(stateIdx, len - 1);
    }
    return Math.max(0, Math.min(target, len - 1));
}

function clearSlicePieces(el: HTMLElement): void {
    if (!el || !el.childNodes) {
        return;
    }
    for (let i = el.childNodes.length - 1; i >= 0; i -= 1) {
        const ch = el.childNodes[i] as HTMLElement;
        if (ch && ch.getAttribute && ch.getAttribute("data-simoder-slice-piece") !== null) {
            el.removeChild(ch);
        }
    }
}

function clampInsets(insets: NineSliceInsets, w: number, h: number): NineSliceInsets {
    let left = Math.max(0, Math.round(insets.left));
    let right = Math.max(0, Math.round(insets.right));
    let top = Math.max(0, Math.round(insets.top));
    let bottom = Math.max(0, Math.round(insets.bottom));
    if (left + right > w) {
        const halfW = Math.floor(w / 2);
        left = Math.min(left, halfW);
        right = Math.min(right, w - left);
    }
    if (top + bottom > h) {
        const halfH = Math.floor(h / 2);
        top = Math.min(top, halfH);
        bottom = Math.min(bottom, h - top);
    }
    return { top: top, right: right, bottom: bottom, left: left };
}

function renderNineSliceCanvasDataUrl(
    doc: Document,
    host: any,
    img: HTMLImageElement,
    url: string,
    baseW: number,
    baseH: number,
    targetW: number,
    targetH: number,
    insets: NineSliceInsets
): string | null {
    const cache = getCache(host, "__simoderNineSliceUrlCache");
    const key = [url, targetW, targetH, insets.top, insets.right, insets.bottom, insets.left].join("|");
    if (cache.map[key]) {
        return cache.map[key];
    }
    try {
        const canvas = doc.createElement("canvas") as HTMLCanvasElement;
        if (!canvas || typeof canvas.getContext !== "function") {
            return null;
        }
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx || typeof ctx.drawImage !== "function") {
            return null;
        }
        const natW = img.naturalWidth || baseW;
        const natH = img.naturalHeight || baseH;
        const sxScale = baseW > 0 ? natW / baseW : 1;
        const syScale = baseH > 0 ? natH / baseH : 1;

        const srcL = Math.max(0, Math.min(Math.floor(natW / 2), Math.round(insets.left * sxScale)));
        const srcR = Math.max(0, Math.min(Math.floor(natW / 2), Math.round(insets.right * sxScale)));
        const srcT = Math.max(0, Math.min(Math.floor(natH / 2), Math.round(insets.top * syScale)));
        const srcB = Math.max(0, Math.min(Math.floor(natH / 2), Math.round(insets.bottom * syScale)));
        const srcMidW = Math.max(1, natW - srcL - srcR);
        const srcMidH = Math.max(1, natH - srcT - srcB);

        const dst = clampInsets(insets, targetW, targetH);
        const dstMidW = Math.max(0, targetW - dst.left - dst.right);
        const dstMidH = Math.max(0, targetH - dst.top - dst.bottom);

        const sx = [0, srcL, natW - srcR];
        const sw = [srcL, srcMidW, srcR];
        const sy = [0, srcT, natH - srcB];
        const sh = [srcT, srcMidH, srcB];

        const dx = [0, dst.left, targetW - dst.right];
        const dw = [dst.left, dstMidW, dst.right];
        const dy = [0, dst.top, targetH - dst.bottom];
        const dh = [dst.top, dstMidH, dst.bottom];

        for (let r = 0; r < 3; r += 1) {
            if (sh[r] <= 0 || dh[r] <= 0) { continue; }
            for (let c = 0; c < 3; c += 1) {
                if (sw[c] <= 0 || dw[c] <= 0) { continue; }
                ctx.drawImage(img, sx[c], sy[r], sw[c], sh[r], dx[c], dy[r], dw[c], dh[r]);
            }
        }
        const dataUrl = canvas.toDataURL("image/png");
        cacheSet(cache, key, dataUrl);
        return dataUrl;
    } catch (_e) {
        return null;
    }
}

function renderNineSliceDomFallback(
    doc: Document,
    el: HTMLElement,
    url: string,
    baseW: number,
    baseH: number,
    targetW: number,
    targetH: number,
    insets: NineSliceInsets
): void {
    clearSlicePieces(el);
    if (!url) {
        return;
    }
    const dst = clampInsets(insets, targetW, targetH);
    const dstMidW = Math.max(0, targetW - dst.left - dst.right);
    const dstMidH = Math.max(0, targetH - dst.top - dst.bottom);
    const srcMidW = Math.max(1, baseW - insets.left - insets.right);
    const srcMidH = Math.max(1, baseH - insets.top - insets.bottom);
    const scaleX = dstMidW > 0 ? dstMidW / srcMidW : 1;
    const scaleY = dstMidH > 0 ? dstMidH / srcMidH : 1;

    const dx = [0, dst.left, targetW - dst.right];
    const dw = [dst.left, dstMidW, dst.right];
    const dy = [0, dst.top, targetH - dst.bottom];
    const dh = [dst.top, dstMidH, dst.bottom];

    const firstNonSlice = el.firstChild || null;
    let idx = 0;
    for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
            if (dw[c] <= 0 || dh[r] <= 0) {
                idx += 1;
                continue;
            }
            const piece = doc.createElement("div");
            if (piece.setAttribute) {
                piece.setAttribute("data-simoder-slice-piece", String(idx));
            }
            if (piece.style) {
                piece.style.position = "absolute";
                piece.style.left = dx[c] + "px";
                piece.style.top = dy[r] + "px";
                piece.style.width = dw[c] + "px";
                piece.style.height = dh[r] + "px";
                piece.style.pointerEvents = "none";
                piece.style.backgroundImage = "url('" + url + "')";
                piece.style.backgroundRepeat = "no-repeat";
                const bgW = c === 1 ? Math.round(baseW * scaleX) : baseW;
                const bgH = r === 1 ? Math.round(baseH * scaleY) : baseH;
                const bgX = c === 0 ? 0 : (c === 1 ? -Math.round(insets.left * scaleX) : -(baseW - dst.right));
                const bgY = r === 0 ? 0 : (r === 1 ? -Math.round(insets.top * scaleY) : -(baseH - dst.bottom));
                piece.style.backgroundSize = bgW + "px " + bgH + "px";
                piece.style.backgroundPosition = bgX + "px " + bgY + "px";
            }
            if (firstNonSlice) {
                el.insertBefore(piece, firstNonSlice);
            } else {
                el.appendChild(piece);
            }
            idx += 1;
        }
    }
}

function playDrawableAudio(host: any, audio: DrawableAudioSpec | null | undefined, kind: "on" | "off" | "down" | "up"): void {
    if (audio) {
        const direct = kind === "on"
            ? audio.on
            : (kind === "off" ? audio.off : (kind === "down" ? audio.down : audio.up));
        if (playSoundById(direct || null)) {
            return;
        }
    }
    if (host) {
        if (kind === "on") {
            playNativeSound(host, "hover");
        } else if (kind === "down") {
            playNativeSound(host, "down");
        }
    }
}

function attachButtonInputHandlers(
    el: HTMLElement,
    disabled: boolean,
    host: any,
    audio: DrawableAudioSpec | null | undefined,
    paint: (idx: 0 | 1 | 2 | 3) => void,
    onActivate?: () => void
): void {
    if (disabled) {
        paint(3);
        return;
    }
    paint(0);
    el.onmouseover = function () {
        if ((el as any).__simoderHover) {
            return;
        }
        (el as any).__simoderHover = true;
        playDrawableAudio(host, audio, "on");
        paint((el as any).__simoderDown ? 2 : 1);
    };
    el.onmouseout = function (e: any) {
        const rel = e ? (e.relatedTarget || e.toElement) : null;
        if (rel && el.contains && (rel === el || el.contains(rel))) {
            return;
        }
        if ((el as any).__simoderHover) {
            (el as any).__simoderHover = false;
            (el as any).__simoderDown = false;
            playDrawableAudio(host, audio, "off");
            paint(0);
        }
    };
    el.onmousedown = function (e: any) {
        if (e && typeof e.button === "number" && e.button !== 0) {
            return;
        }
        (el as any).__simoderDown = true;
        (el as any).__simoderPlayedDown = true;
        playDrawableAudio(host, audio, "down");
        paint(2);
    };
    el.onmouseup = function () {
        if ((el as any).__simoderDown) {
            (el as any).__simoderDown = false;
            playDrawableAudio(host, audio, "up");
            paint((el as any).__simoderHover ? 1 : 0);
        }
    };
    if (typeof onActivate === "function") {
        el.onclick = function () {
            if (!(el as any).__simoderPlayedDown) {
                playDrawableAudio(host, audio, "down");
            }
            (el as any).__simoderPlayedDown = false;
            onActivate();
            if (typeof (el as any).blur === "function") {
                try { (el as any).blur(); } catch (_e) {}
            }
        };
        el.onkeydown = function (e: any) {
            const code = e ? (e.keyCode || e.which) : 0;
            if (code === 13 || code === 32) {
                if (e && e.preventDefault) { e.preventDefault(); }
                playDrawableAudio(host, audio, "down");
                onActivate();
            }
        };
    }
}

/**
 * Attach a 4/8-state game image onto `el` using strict 1:1 rendering at Vanilla dimensions
 * and automatic 9-slice scaling when `targetWidth` or `targetHeight` differs.
 */
export function attachScalableImageStates(doc: Document, el: HTMLElement, spec: ScalableImageSpec): HTMLElement {
    const states = spec.states || [];
    const baseW = Math.max(1, Math.round(spec.baselineWidth));
    const baseH = Math.max(1, Math.round(spec.baselineHeight));
    const targetW = Math.max(1, Math.round(spec.targetWidth || baseW));
    const targetH = Math.max(1, Math.round(spec.targetHeight || baseH));
    const isOneToOne = targetW === baseW && targetH === baseH;
    const defaultCap = Math.max(4, Math.floor(Math.min(baseW, baseH) * 0.42));
    const insets: NineSliceInsets = spec.insets || {
        top: defaultCap,
        right: defaultCap,
        bottom: defaultCap,
        left: defaultCap,
    };

    if (el.setAttribute) {
        el.setAttribute("data-simoder-slice-mode", isOneToOne ? "1to1" : "9slice");
    }
    if (el.style) {
        el.style.outline = "none";
        if (!el.style.position || el.style.position === "static") {
            el.style.position = "relative";
        }
    }

    let currentEffective: 0 | 1 | 2 | 3 = spec.disabled ? 3 : 0;

    const paint = function (rawIdx: 0 | 1 | 2 | 3) {
        const effective: 0 | 1 | 2 | 3 = spec.disabled ? 3 : rawIdx;
        currentEffective = effective;
        const idx = clampStateIndex(effective, states.length, spec.selected === true);
        const url = resolveGameAssetUrl(states[idx] || states[0] || "");
        if (typeof spec.onStateChange === "function") {
            spec.onStateChange(effective);
        }
        if (isOneToOne || !url) {
            clearSlicePieces(el);
            if (el.style) {
                el.style.backgroundImage = url ? "url('" + url + "')" : "none";
                el.style.backgroundSize = "100% 100%";
                el.style.backgroundRepeat = "no-repeat";
                el.style.backgroundPosition = "0 0";
            }
            return;
        }
        const loaded = loadCachedImage(spec.host, url, function () {
            if (currentEffective === effective) {
                paint(effective);
            }
        });
        if (loaded) {
            const slicedUrl = renderNineSliceCanvasDataUrl(doc, spec.host, loaded, url, baseW, baseH, targetW, targetH, insets);
            if (slicedUrl && el.style) {
                clearSlicePieces(el);
                el.style.backgroundImage = "url('" + slicedUrl + "')";
                el.style.backgroundSize = "100% 100%";
                el.style.backgroundRepeat = "no-repeat";
                el.style.backgroundPosition = "0 0";
                return;
            }
        }
        if (el.style) {
            el.style.backgroundImage = "none";
        }
        renderNineSliceDomFallback(doc, el, url, baseW, baseH, targetW, targetH, insets);
    };

    const interactive = spec.interactive !== undefined
        ? spec.interactive
        : (typeof spec.onActivate === "function" || states.length > 1);
    if (!interactive) {
        paint(spec.disabled ? 3 : 0);
        return el;
    }

    attachButtonInputHandlers(el, spec.disabled === true, spec.host, spec.audio, paint, spec.onActivate);
    return el;
}

function buildCleanRoundDataUrl(
    doc: Document,
    host: any,
    closeImg: HTMLImageElement,
    minImg: HTMLImageElement,
    stateIdx: number,
    targetSize: number
): string | null {
    const cache = getCache(host, "__simoderCleanRoundCache");
    const key = String(stateIdx) + ":" + String(targetSize);
    if (cache.map[key]) {
        return cache.map[key];
    }
    try {
        const w = 55;
        const h = 55;
        const tmpC = doc.createElement("canvas") as HTMLCanvasElement;
        const tmpM = doc.createElement("canvas") as HTMLCanvasElement;
        const out = doc.createElement("canvas") as HTMLCanvasElement;
        if (!tmpC || !tmpM || !out || typeof tmpC.getContext !== "function") {
            return null;
        }
        tmpC.width = w; tmpC.height = h;
        tmpM.width = w; tmpM.height = h;
        const ctxC = tmpC.getContext("2d");
        const ctxM = tmpM.getContext("2d");
        const ctxOut = out.getContext("2d");
        if (!ctxC || !ctxM || !ctxOut || typeof ctxC.getImageData !== "function") {
            return null;
        }
        ctxC.drawImage(closeImg, 0, 0, w, h);
        ctxM.drawImage(minImg, 0, 0, w, h);
        const pxC = ctxC.getImageData(0, 0, w, h).data;
        const pxM = ctxM.getImageData(0, 0, w, h).data;
        const cleanImg = ctxC.createImageData(w, h);
        const dst = cleanImg.data;

        for (let y = 0; y < h; y += 1) {
            for (let x = 0; x < w; x += 1) {
                const off = (y * w + x) * 4;
                if (y < 29 || y > 34) {
                    dst[off] = pxM[off];
                    dst[off + 1] = pxM[off + 1];
                    dst[off + 2] = pxM[off + 2];
                    dst[off + 3] = pxM[off + 3];
                } else if (x < 12 || x > 42 || Math.abs(Math.abs(x - 27) - (y - 27)) > 4) {
                    dst[off] = pxC[off];
                    dst[off + 1] = pxC[off + 1];
                    dst[off + 2] = pxC[off + 2];
                    dst[off + 3] = pxC[off + 3];
                } else {
                    const t = (y - 28) / 7;
                    const topOff = (28 * w + x) * 4;
                    const botOff = (35 * w + x) * 4;
                    dst[off] = Math.round(pxM[topOff] + (pxM[botOff] - pxM[topOff]) * t);
                    dst[off + 1] = Math.round(pxM[topOff + 1] + (pxM[botOff + 1] - pxM[topOff + 1]) * t);
                    dst[off + 2] = Math.round(pxM[topOff + 2] + (pxM[botOff + 2] - pxM[topOff + 2]) * t);
                    dst[off + 3] = Math.round(pxM[topOff + 3] + (pxM[botOff + 3] - pxM[topOff + 3]) * t);
                }
            }
        }
        ctxC.putImageData(cleanImg, 0, 0);
        out.width = targetSize;
        out.height = targetSize;
        ctxOut.drawImage(tmpC, 0, 0, targetSize, targetSize);
        const url = out.toDataURL("image/png");
        cacheSet(cache, key, url);
        return url;
    } catch (_e) {
        return null;
    }
}

/**
 * Attach a 4-state generic round button sphere reconstructed cleanly without `'×'` or `'−'`.
 * At `22px` it matches Vanilla `Close` 1:1; at any other size it scales crisply in canvas.
 */
export function attachCleanRoundButtonDrawable(doc: Document, el: HTMLElement, spec: CleanRoundButtonSpec): HTMLElement {
    const sizePx = Math.max(12, Math.round(spec.sizePx || 22));
    const isOneToOne = sizePx === 22;
    if (el.setAttribute) {
        el.setAttribute("data-simoder-slice-mode", isOneToOne ? "1to1" : "scaled");
    }
    if (el.style) {
        el.style.outline = "none";
        el.style.width = sizePx + "px";
        el.style.height = sizePx + "px";
    }

    let currentEffective: 0 | 1 | 2 | 3 = spec.disabled ? 3 : 0;

    const paint = function (rawIdx: 0 | 1 | 2 | 3) {
        const effective: 0 | 1 | 2 | 3 = spec.disabled ? 3 : rawIdx;
        currentEffective = effective;
        if (typeof spec.onStateChange === "function") {
            spec.onStateChange(effective);
        }
        const closeUrl = resolveGameAssetUrl(CLOSE_STATE_IMAGES[effective]);
        const minUrl = resolveGameAssetUrl(MINIMIZE_STATE_IMAGES[effective]);

        const triggerRepaint = function () {
            if (currentEffective === effective) {
                paint(effective);
            }
        };
        const closeImg = loadCachedImage(spec.host, closeUrl, triggerRepaint);
        const minImg = loadCachedImage(spec.host, minUrl, triggerRepaint);
        if (closeImg && minImg) {
            const cleanUrl = buildCleanRoundDataUrl(doc, spec.host, closeImg, minImg, effective, sizePx);
            if (cleanUrl && el.style) {
                el.style.backgroundImage = "url('" + cleanUrl + "')";
                el.style.backgroundSize = "100% 100%";
                el.style.backgroundRepeat = "no-repeat";
                return;
            }
        }
        if (el.style) {
            el.style.backgroundImage = minUrl ? "url('" + minUrl + "')" : "none";
            el.style.backgroundSize = "100% 100%";
            el.style.backgroundRepeat = "no-repeat";
        }
    };

    attachButtonInputHandlers(el, spec.disabled === true, spec.host, spec.audio, paint, spec.onActivate);
    return el;
}
