/**
 * Dynamic runtime discovery of native `scrui` button (`close`, `minimize`, `pill`)
 * and `Palette_tab` 8-state control templates from live EAWebKit / `gUIManager` memory.
 */

export type NativeSoundId = number | string;

export interface NativeCloseButtonTemplate {
    states: [string, string, string, string];
    wrapperClassName: string;
    imageClassName: string;
    width: number;
    height: number;
    audioOn: NativeSoundId | null;
    audioOff: NativeSoundId | null;
    audioDown: NativeSoundId | null;
    audioUp: NativeSoundId | null;
}

export interface NativeTabTemplate {
    states: [string, string, string, string, string, string, string, string];
    audioOn: NativeSoundId | null;
    audioOff: NativeSoundId | null;
    audioDown: NativeSoundId | null;
    audioUp: NativeSoundId | null;
}

export type NativeButtonTemplateVariant = "close" | "minimize" | "pill";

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

function getUiManager(): any {
    const w = window as any;
    return w.gUIManager || (w.scrui && w.scrui.gUIManager) || null;
}

function forEachControl(mgr: any, visitor: (ctrl: any) => boolean | void): void {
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

function scoreButtonRef(ref: string | null, variant: NativeButtonTemplateVariant): number {
    if (!ref) {
        return 0;
    }
    const lower = ref.toLowerCase();
    if (variant === "minimize") {
        if (lower.indexOf("minimize") !== -1 || lower.indexOf("min_window") !== -1) {
            return 2;
        }
        if (lower.indexOf("button_min") !== -1 || lower.indexOf("/min") !== -1) {
            return 1;
        }
        return 0;
    }
    if (variant === "pill") {
        if (lower.indexOf("button_standard_medium") !== -1 || lower.indexOf("button_standard_long") !== -1) {
            return 3;
        }
        if (lower.indexOf("button_standard_short") !== -1 || lower.indexOf("button_hub_main") !== -1) {
            return 2;
        }
        return 0;
    }
    if (lower.indexOf("close_window") !== -1 || lower.indexOf("close-window") !== -1) {
        return 2;
    }
    if (lower.indexOf("button_close") !== -1 || lower.indexOf("/close") !== -1) {
        return 1;
    }
    return 0;
}

function deriveStateUri(normalUri: string, stateSuffix: string): string {
    if (normalUri.indexOf("_Normal.") !== -1) {
        return normalUri.replace("_Normal.", "_" + stateSuffix + ".");
    }
    if (normalUri.indexOf("_normal.") !== -1) {
        return normalUri.replace("_normal.", "_" + stateSuffix.toLowerCase() + ".");
    }
    return normalUri;
}

function measureButtonDimension(ctrl: any, variant: NativeButtonTemplateVariant, imgEl?: HTMLImageElement | null): { width: number; height: number } {
    if (variant === "pill") {
        if (ctrl && typeof ctrl.mWidth === "number" && typeof ctrl.mHeight === "number" && ctrl.mWidth >= 48 && ctrl.mHeight >= 20) {
            return { width: Math.round(ctrl.mWidth), height: Math.round(ctrl.mHeight) };
        }
        return { width: 110, height: 28 };
    }
    const rootEl = ctrl && ctrl.mRootElement ? (ctrl.mRootElement as HTMLElement) : null;
    if (rootEl && typeof rootEl.getBoundingClientRect === "function") {
        const r = rootEl.getBoundingClientRect();
        if (r && r.width >= 12 && r.width <= 48 && r.height >= 12 && r.height <= 48) {
            return { width: Math.round(r.width), height: Math.round(r.height) };
        }
    }
    const checkImg = imgEl || (ctrl && ctrl.mImageElement ? (ctrl.mImageElement as HTMLImageElement) : null);
    if (checkImg) {
        const nw = (checkImg as any).naturalWidth || checkImg.width || 0;
        const nh = (checkImg as any).naturalHeight || checkImg.height || 0;
        if (nw >= 12 && nw <= 48 && nh >= 12 && nh <= 48) {
            return { width: Math.round(nw), height: Math.round(nh) };
        }
    }
    if (ctrl && typeof ctrl.mWidth === "number" && typeof ctrl.mHeight === "number" && ctrl.mWidth >= 12 && ctrl.mWidth <= 48 && ctrl.mHeight >= 12 && ctrl.mHeight <= 48) {
        return { width: Math.round(ctrl.mWidth), height: Math.round(ctrl.mHeight) };
    }
    return { width: 22, height: 22 };
}

function isImageStyleUri(raw: string | null): boolean {
    if (!raw) {
        return false;
    }
    return raw.indexOf("/") !== -1 || /\.(png|jpg|jpeg|dds)$/i.test(raw);
}

function buildButtonTemplateFromControl(
    ctrl: any,
    variant: NativeButtonTemplateVariant,
    fallbackSrc?: string | null,
    fallbackImgCls?: string | null,
    fallbackImgEl?: HTMLImageElement | null
): NativeCloseButtonTemplate | null {
    const styleList = ctrl && Array.isArray(ctrl.mStyleList) ? ctrl.mStyleList : null;
    const s0 = nonEmptyString(styleList && styleList[0]) || nonEmptyString(fallbackSrc);
    if (!s0 || (variant === "pill" && !isImageStyleUri(s0))) {
        return null;
    }
    const hoverSuffix = variant === "pill" ? "Highlighted" : "Highlight";
    const s1 = nonEmptyString(styleList && styleList[1]) || deriveStateUri(s0, hoverSuffix);
    const s2 = nonEmptyString(styleList && styleList[2]) || deriveStateUri(s0, "Selected");
    const s3 = nonEmptyString(styleList && styleList[3]) || deriveStateUri(s0, "Disabled");

    let imgCls = "windowImage";
    if (ctrl && ctrl.mImageElement && typeof ctrl.mImageElement.className === "string" && ctrl.mImageElement.className) {
        imgCls = String(ctrl.mImageElement.className).replace(/^\s+|\s+$/g, "") || "windowImage";
    } else if (fallbackImgCls) {
        imgCls = String(fallbackImgCls).replace(/^\s+|\s+$/g, "") || "windowImage";
    }

    const dims = measureButtonDimension(ctrl, variant, fallbackImgEl);

    return {
        states: [s0, s1, s2, s3],
        wrapperClassName: "cButton cButtonNormal",
        imageClassName: imgCls,
        width: dims.width,
        height: dims.height,
        audioOn: ctrl ? validSoundId(ctrl.mAudioMouseOnID) : null,
        audioOff: ctrl ? validSoundId(ctrl.mAudioMouseOffID) : null,
        audioDown: ctrl ? validSoundId(ctrl.mAudioMouseDownID) : null,
        audioUp: ctrl ? validSoundId(ctrl.mAudioMouseUpID) : null,
    };
}

/**
 * Dynamically discover a native button descriptor (`"close"`, `"minimize"`, or `"pill"`)
 * from live `gUIManager` controls or DOM elements in memory, caching per `(variant, phase, reloadGen)`.
 */
export function resolveNativeButtonTemplate(
    host: any,
    doc: Document,
    variant: NativeButtonTemplateVariant
): NativeCloseButtonTemplate | null {
    const curGen = host && typeof host.reloadGen === "number" ? host.reloadGen : 0;
    const curPhase = host && typeof host.lastPhase === "string" ? host.lastPhase : "";
    const cacheKey = variant + ":" + curPhase;
    if (
        host &&
        host.nativeButtonTemplates &&
        host.nativeButtonTemplatesGen === curGen &&
        Object.prototype.hasOwnProperty.call(host.nativeButtonTemplates, cacheKey)
    ) {
        return host.nativeButtonTemplates[cacheKey] as NativeCloseButtonTemplate | null;
    }

    const cacheResult = (built: NativeCloseButtonTemplate | null): NativeCloseButtonTemplate | null => {
        if (host) {
            if (host.nativeButtonTemplatesGen !== curGen || !host.nativeButtonTemplates) {
                host.nativeButtonTemplates = {};
                host.nativeButtonTemplatesGen = curGen;
            }
            host.nativeButtonTemplates[cacheKey] = built;
        }
        return built;
    };

    const mgr = getUiManager();
    let bestCtrl: any = null;
    let bestScore = 0;

    if (mgr && typeof mgr.FindControlByID === "function") {
        const probeIds =
            variant === "minimize"
                ? [245250678]
                : variant === "pill"
                  ? [240329402, 212665064, 239986074, 237051648]
                  : [245250668, 242932892];
        for (let pi = 0; pi < probeIds.length; pi += 1) {
            const probed = mgr.FindControlByID(probeIds[pi]);
            if (probed) {
                const built = buildButtonTemplateFromControl(probed, variant, null, null, null);
                if (built) {
                    return cacheResult(built);
                }
            }
        }
    }

    if (mgr) {
        forEachControl(mgr, function (ctrl: any) {
            const styles = ctrl && Array.isArray(ctrl.mStyleList) ? ctrl.mStyleList : null;
            if (!styles || styles.length === 0) {
                return false;
            }
            let score = scoreButtonRef(nonEmptyString(styles[0]), variant);
            if (score <= 0) {
                return false;
            }
            const rootEl = ctrl.mRootElement as HTMLElement | undefined;
            if (rootEl && typeof rootEl.getBoundingClientRect === "function") {
                const r = rootEl.getBoundingClientRect();
                if (variant === "pill") {
                    if (r && r.width >= 60 && r.height >= 20 && r.height <= 48) {
                        score += 2;
                    }
                } else if (r && r.width >= 12 && r.width <= 48 && r.height >= 12 && r.height <= 48) {
                    score += 2;
                }
            }
            if (score > bestScore) {
                bestScore = score;
                bestCtrl = ctrl;
                if (score >= 4 && nonEmptyString(styles[1])) {
                    return true;
                }
            }
            return false;
        });
    }

    if (bestCtrl) {
        const built = buildButtonTemplateFromControl(bestCtrl, variant, null, null, null);
        if (built) {
            return cacheResult(built);
        }
    }

    if (doc && doc.querySelectorAll) {
        const scrui = (window as any).scrui;
        const imgs = doc.querySelectorAll("img.windowImage, img");
        for (let i = 0; i < imgs.length; i += 1) {
            const img = imgs[i] as HTMLImageElement;
            const attrSrc = img && typeof img.getAttribute === "function" ? img.getAttribute("src") : null;
            const rawSrc = nonEmptyString(attrSrc) || nonEmptyString(img && img.src);
            if (scoreButtonRef(rawSrc, variant) <= 0) {
                continue;
            }
            const parentEl = img.parentNode as any;
            const ctrl = parentEl
                ? (parentEl.mControl || (scrui && typeof scrui.GetControlFromElement === "function" ? scrui.GetControlFromElement(parentEl) : null))
                : null;
            const built = buildButtonTemplateFromControl(ctrl, variant, rawSrc, img.className, img);
            if (built) {
                return cacheResult(built);
            }
        }
    }

    return cacheResult(null);
}

/**
 * Dynamically discover the native 8-state `Palette_tab` radio-button template
 * (`Button_Standard_Short_*`) from live `gUIManager` controls.
 */
export function resolveNativeTabTemplate(host: any, _doc: Document): NativeTabTemplate | null {
    const curGen = host && typeof host.reloadGen === "number" ? host.reloadGen : 0;
    const curPhase = host && typeof host.lastPhase === "string" ? host.lastPhase : "";
    const cacheKey = "tab:" + curPhase;
    if (
        host &&
        host.nativeTabTemplates &&
        host.nativeTabTemplatesGen === curGen &&
        Object.prototype.hasOwnProperty.call(host.nativeTabTemplates, cacheKey)
    ) {
        return host.nativeTabTemplates[cacheKey] as NativeTabTemplate | null;
    }

    const cacheTab = (tpl: NativeTabTemplate | null): NativeTabTemplate | null => {
        if (host) {
            if (host.nativeTabTemplatesGen !== curGen || !host.nativeTabTemplates) {
                host.nativeTabTemplates = {};
                host.nativeTabTemplatesGen = curGen;
            }
            host.nativeTabTemplates[cacheKey] = tpl;
        }
        return tpl;
    };

    const mgr = getUiManager();
    let tabCtrl: any = null;
    if (mgr && typeof mgr.FindControlByID === "function") {
        tabCtrl = mgr.FindControlByID(204051110);
    }
    if (!tabCtrl && mgr) {
        forEachControl(mgr, function (ctrl: any) {
            const styles = ctrl && Array.isArray(ctrl.mStyleList) ? ctrl.mStyleList : null;
            const s0 = nonEmptyString(styles && styles[0]);
            if (s0 && s0.toLowerCase().indexOf("button_standard_short") !== -1) {
                tabCtrl = ctrl;
                return true;
            }
            return false;
        });
    }

    const styles = tabCtrl && Array.isArray(tabCtrl.mStyleList) ? tabCtrl.mStyleList : null;
    const s0 = nonEmptyString(styles && styles[0]);
    if (!s0 || !isImageStyleUri(s0)) {
        return cacheTab(null);
    }

    const s1 = nonEmptyString(styles && styles[1]) || deriveStateUri(s0, "Highlighted");
    const s2 = nonEmptyString(styles && styles[2]) || s0;
    const s3 = nonEmptyString(styles && styles[3]) || deriveStateUri(s0, "Disabled");
    const s4 = nonEmptyString(styles && styles[4]) || deriveStateUri(s0, "Selected");
    const s5 = nonEmptyString(styles && styles[5]) || deriveStateUri(s0, "SelectedHigh");
    const s6 = nonEmptyString(styles && styles[6]) || s4;
    const s7 = nonEmptyString(styles && styles[7]) || s3;

    return cacheTab({
        states: [s0, s1, s2, s3, s4, s5, s6, s7],
        audioOn: tabCtrl ? validSoundId(tabCtrl.mAudioMouseOnID) : null,
        audioOff: tabCtrl ? validSoundId(tabCtrl.mAudioMouseOffID) : null,
        audioDown: tabCtrl ? validSoundId(tabCtrl.mAudioMouseDownID) : null,
        audioUp: tabCtrl ? validSoundId(tabCtrl.mAudioMouseUpID) : null,
    });
}
