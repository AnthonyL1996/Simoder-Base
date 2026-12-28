/**
 * Region view (`MY_GAMES_PANEL`) preview & region-tile anchoring for `region.actions`.
 * Keeps `region.actions` hidden when no region preview/grid is active.
 */

import { attachNativeTooltip, getUiManager } from "../scrui-adapter";
import {
    findRegionWindowRoot,
    hideRegionActions,
    mapCityUids,
    mapRootCandidate,
    mergeCityUids,
    pickRegionRoot,
    regionTemplateName,
    regionSlotPlacement,
    shouldShowRegionActions,
} from "./region-context";
import { resolveMyGamesHandler, resolveMyGamesTab } from "./region-map-claim";
import { createNativeIconButton } from "../reconciler/icon-button";
import { renderGameLayoutNode } from "../reconciler/scrui-layout";
import {
    classifyRegionTileStatus,
    formatRegionTileGearTitle,
    type RegionTileStatus,
} from "../region-upgrade";

/** Crisp GlassBox-matched gear icon (SVG data URI) sized cleanly inside a 22x22 round scrui button. */
const GEAR_ICON_DARK_SVG =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='#2f4d6b'>" +
        "<path d='M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.58.23-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.3.6.22l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.04.24.25.42.5.42h3.84c.25 0 .46-.18.5-.42l.36-2.54c.58-.23 1.13-.55 1.63-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z'/>" +
        "</svg>",
    );

const GEAR_ICON_LIGHT_SVG =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='#ffffff'>" +
        "<path d='M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.58.23-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.3.6.22l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.04.24.25.42.5.42h3.84c.25 0 .46-.18.5-.42l.36-2.54c.58-.23 1.13-.55 1.63-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z'/>" +
        "</svg>",
    );

/** Height offset (px) from the top of the region card frame to the thumbnail photo below the Active banner. */
const FALLBACK_THUMB_TOP_OFFSET_PX = 48;

/**
 * Live region identity from the game's map data, independent of any DOM preview in this view.
 *
 * Used when a sync tick lands in another EAWebKit document (for example the loading panel)
 * that has the game map data but no region preview root to position.
 */
export function findLiveRegionContext(): any | null {
    const sim = (window as any).simcity;
    if (!sim) {
        return null;
    }
    const myGames = resolveMyGamesHandler(sim);
    if (!myGames) {
        return null;
    }
    const tabs = [
        resolveMyGamesTab(myGames, "mContinueTab", "CONTINUE_TAB"),
        resolveMyGamesTab(myGames, "mCreateTab", "CREATE_TAB"),
    ];
    for (let i = 0; i < tabs.length; i += 1) {
        const tab = tabs[i];
        const map = tab && tab.mOverviewMap;
        const reg = map && map.mRegionData;
        if (!reg || !reg.id) {
            continue;
        }
        return {
            regionId: String(reg.id),
            regionName: String(reg.name || ""),
            sandbox: !!(reg.sandbox === true || reg.sandbox === "true"),
            templateName: regionTemplateName(reg),
            cityUids: mapCityUids(reg),
        };
    }
    return null;
}

export function findActiveRegionPreview(doc: Document): {
    rect: ClientRect;
    windowEl: any;
    regionId: string;
    regionName: string;
    sandbox: boolean;
    templateName: string | null;
    cityUids: { [boxId: string]: string };
    viewW: number;
    viewH: number;
} | null {
    const sim = (window as any).simcity;
    if (!sim) {
        return null;
    }
    const viewH = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 720;
    const viewW = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
    const myGames = resolveMyGamesHandler(sim);
    if (!myGames) {
        return null;
    }
    const mgr = getUiManager();
    const tabs = [
        resolveMyGamesTab(myGames, "mContinueTab", "CONTINUE_TAB"),
        resolveMyGamesTab(myGames, "mCreateTab", "CREATE_TAB"),
    ];
    for (let i = 0; i < tabs.length; i += 1) {
        const tab = tabs[i];
        if (!tab || !tab.mOverviewMap || !tab.mOverviewMap.mRegionData) {
            continue;
        }
        const mapCtrl = tab.mOverviewMap;
        const reg = mapCtrl.mRegionData;
        if (!reg.id) {
            continue;
        }
        let mapWin: any = null;
        if (i === 0 && mgr && typeof mgr.FindControlByID === "function") {
            mapWin = mgr.FindControlByID(237389748);
            if (mapWin && typeof mapWin.GetAbsoluteVisibility === "function" && !mapWin.GetAbsoluteVisibility()) {
                continue;
            }
        }
        // The launcher draws the region map inside a parent layout; the map controller has no
        // own root element and the legacy control 237586561 is a hidden template. Check every
        // known root (skipping controls explicitly marked hidden) and keep the first one whose
        // rect is the visible map frame. `regionDetails` is read once by positionRegionSlot.
        const candidates: any[] = [
            mapRootCandidate(mapCtrl.mParentLayout),
            mapRootCandidate(mapCtrl.mParentDivObj),
            mapRootCandidate(mapCtrl),
            mapCtrl.mRootLayout && mapRootCandidate(mapCtrl.mRootLayout),
            mapRootCandidate(mapCtrl.mParentControl),
        ];
        if (i === 0 && mgr && typeof mgr.FindControlByID === "function") {
            candidates.push(mapRootCandidate(mgr.FindControlByID(237586561)));
            if (mapWin) {
                candidates.push(mapRootCandidate(mapWin));
            }
        }
        const picked = pickRegionRoot(candidates, viewW, viewH);
        if (!picked) {
            continue;
        }
        return {
            rect: picked.rect,
            windowEl: findRegionWindowRoot(picked.root, viewW, viewH),
            regionId: String(reg.id),
            regionName: String(reg.name || ""),
            sandbox: !!(reg.sandbox === true || reg.sandbox === "true"),
            templateName: regionTemplateName(reg),
            cityUids: mapCityUids(reg),
            viewW,
            viewH,
        };
    }
    return null;
}

/** Resolve optional region tile status metadata published by the host/bridge on a region entry. */
function resolveRegionTileStatus(reg: any): RegionTileStatus {
    const meta = reg && reg.simoderStatus ? reg.simoderStatus : null;
    if (meta && typeof meta === "object") {
        return classifyRegionTileStatus({
            hasRegionMod: meta.hasRegionMod === true,
            modInstalled: meta.modInstalled !== false,
            modEnabled: meta.modEnabled !== false,
            isStale: meta.isStale === true,
        });
    }
    return "ok";
}

/**
 * Locate the region card's actual thumbnail photo offset relative to `hostEl` so the
 * `region.tile.actions` slot sits inside the photo area (below the title and orange `Active:`
 * banner, never colliding with the card's native red delete `X`).
 */
function measureThumbnailTopOffset(hostEl: any): number {
    if (!hostEl || typeof hostEl.getBoundingClientRect !== "function" || typeof hostEl.querySelectorAll !== "function") {
        return FALLBACK_THUMB_TOP_OFFSET_PX;
    }
    try {
        const hostRect = hostEl.getBoundingClientRect();
        const imgs = hostEl.querySelectorAll("img.windowImage, img");
        let bestTop: number | null = null;
        for (let i = 0; i < imgs.length; i += 1) {
            const img = imgs[i];
            if (!img || typeof img.getBoundingClientRect !== "function") {
                continue;
            }
            const r = img.getBoundingClientRect();
            const relTop = Math.round(r.top - hostRect.top);
            // The region photo is tall (> 100 px) and starts below the title bar / Active banner.
            if (r.height >= 100 && r.width >= 100 && relTop >= 20 && relTop <= 90) {
                if (bestTop === null || relTop < bestTop) {
                    bestTop = relTop;
                }
            }
        }
        return bestTop !== null ? bestTop : FALLBACK_THUMB_TOP_OFFSET_PX;
    } catch (_e) {
        return FALLBACK_THUMB_TOP_OFFSET_PX;
    }
}

/** Guard or clear card-level load clicks when a region's required mod is missing/disabled. */
function syncRegionTileBlock(cardEl: any, blocked: boolean): void {
    if (!cardEl) {
        return;
    }
    if (blocked) {
        cardEl.setAttribute("data-simoder-region-blocked", "true");
        if (!cardEl.__simoderBlockHandler) {
            cardEl.__simoderBlockHandler = function (e: any) {
                const target = e && e.target;
                let cursor: any = target;
                while (cursor && cursor !== cardEl) {
                    const slotAttr = cursor.getAttribute && cursor.getAttribute("data-simoder-slot");
                    if (slotAttr === "region.tile.actions" || slotAttr === "region.tile.btn") {
                        return;
                    }
                    cursor = cursor.parentNode;
                }
                if (e && e.preventDefault) {
                    e.preventDefault();
                }
                if (e && e.stopPropagation) {
                    e.stopPropagation();
                }
                if (e) {
                    e.cancelBubble = true;
                }
            };
            if (typeof cardEl.addEventListener === "function") {
                cardEl.addEventListener("click", cardEl.__simoderBlockHandler, true);
            }
        }
    } else {
        if (typeof cardEl.removeAttribute === "function") {
            cardEl.removeAttribute("data-simoder-region-blocked");
        }
        if (cardEl.__simoderBlockHandler && typeof cardEl.removeEventListener === "function") {
            cardEl.removeEventListener("click", cardEl.__simoderBlockHandler, true);
        }
        cardEl.__simoderBlockHandler = null;
    }
}

export function clearRegionTileButtons(doc: Document): void {
    if (!doc.querySelectorAll) {
        return;
    }
    const staleSlots = doc.querySelectorAll("[data-simoder-slot='region.tile.actions'], [data-simoder-slot='region.tile.btn']");
    for (let i = 0; i < staleSlots.length; i += 1) {
        if (staleSlots[i].parentNode) {
            staleSlots[i].parentNode!.removeChild(staleSlots[i]);
        }
    }
    const blocked = doc.querySelectorAll("[data-simoder-region-blocked='true']");
    for (let i = 0; i < blocked.length; i += 1) {
        syncRegionTileBlock(blocked[i], false);
    }
}

export function syncRegionTileButtons(host: any, doc: Document, container: HTMLElement): void {
    const sim = (window as any).simcity;
    if (!sim || !container || !container.querySelector) {
        clearRegionTileButtons(doc);
        return;
    }
    const mgr = getUiManager();
    const gridWin = mgr && typeof mgr.FindControlByID === "function" ? mgr.FindControlByID(237389708) : null;
    const gridVisible = gridWin && (typeof gridWin.GetAbsoluteVisibility === "function" ? !!gridWin.GetAbsoluteVisibility() : gridWin.mIsVisible === true);
    const myGames = resolveMyGamesHandler(sim);
    const contTab = resolveMyGamesTab(myGames, "mContinueTab", "CONTINUE_TAB");
    const cacheRegs =
        sim.cLauncher3D && sim.cLauncher3D.mDataCache && sim.cLauncher3D.mDataCache.mUserRegions && sim.cLauncher3D.mDataCache.mUserRegions.regions
            ? sim.cLauncher3D.mDataCache.mUserRegions.regions
            : null;
    if (!gridVisible || !contTab || !contTab.mRegionList || !cacheRegs || !cacheRegs.length) {
        clearRegionTileButtons(doc);
        return;
    }

    const wrapper = container.querySelector("[data-simoder-patch]");
    if (!wrapper) {
        clearRegionTileButtons(doc);
        return;
    }
    const patchId = wrapper.getAttribute("data-simoder-patch")!;
    const emit = eventsForGeneration(Number(wrapper.getAttribute("data-simoder-generation")));

    const mountedSlotIds: { [id: string]: boolean } = {};
    for (let idx = 0; idx < cacheRegs.length && idx < contTab.mRegionList.length; idx += 1) {
        const tile = contTab.mRegionList[idx];
        const reg = cacheRegs[idx];
        if (!tile || !reg || !reg.id || typeof tile.FindControlByID !== "function") {
            continue;
        }
        const imgCtrl = tile.FindControlByID(236791249);
        const hostEl = imgCtrl && imgCtrl.mRootElement ? imgCtrl.mRootElement : tile.mRootElement;
        if (!hostEl) {
            continue;
        }
        const tileStatus = resolveRegionTileStatus(reg);
        syncRegionTileBlock(tile.mRootElement || hostEl, tileStatus === "missing-mod");

        // Shared multi-mod slot container anchored to the top-right corner of the photo area
        // (below the title + orange Active banner). Other mods can append native icon buttons here
        // and they will flow side-by-side without overlapping.
        const slotId = "simoder-region-tile-actions-" + String(reg.id);
        mountedSlotIds[slotId] = true;
        let slotEl = doc.getElementById(slotId) as HTMLElement | null;
        if (!slotEl || slotEl.parentNode !== hostEl) {
            if (slotEl && slotEl.parentNode) {
                slotEl.parentNode.removeChild(slotEl);
            }
            slotEl = doc.createElement("div") as HTMLElement;
            slotEl.id = slotId;
            slotEl.className = "simoder-region-tile-actions";
            slotEl.setAttribute("data-simoder-slot", "region.tile.actions");
            slotEl.setAttribute("data-simoder-region-id", String(reg.id));
            hostEl.appendChild(slotEl);
        }
        const thumbTop = measureThumbnailTopOffset(hostEl);
        slotEl.style.top = String(thumbTop) + "px";

        const btnId = "simoder-region-tile-btn-" + String(reg.id);
        const ctxPayload = JSON.stringify({
            regionId: String(reg.id),
            regionName: String(reg.name || ""),
            sandbox: !!(reg.sandbox === true || reg.sandbox === "true"),
            status: tileStatus,
        });
        const existingBtn = doc.getElementById(btnId) as HTMLElement | null;
        const needsRebuild = !existingBtn
            || existingBtn.parentNode !== slotEl
            || existingBtn.getAttribute("data-simoder-region-status") !== tileStatus
            || existingBtn.getAttribute("data-simoder-native-ctrl") !== "v2";
        if (needsRebuild) {
            if (existingBtn && existingBtn.parentNode) {
                existingBtn.parentNode.removeChild(existingBtn);
            }
            const statusClass = "simoder-region-tile-btn simoder-region-tile-btn--" + tileStatus;
            const iconUri = tileStatus === "missing-mod" ? GEAR_ICON_LIGHT_SVG : GEAR_ICON_DARK_SVG;
            const stopEvent = function (e: any) {
                if (e && e.stopPropagation) {
                    e.stopPropagation();
                }
                if (e && typeof e.stopImmediatePropagation === "function") {
                    e.stopImmediatePropagation();
                }
                if (e) {
                    e.cancelBubble = true;
                }
            };
            slotEl.onmousedown = stopEvent;
            slotEl.onmouseup = stopEvent;
            slotEl.onclick = stopEvent;
            slotEl.ondblclick = stopEvent;
            const tooltipText = formatRegionTileGearTitle(tileStatus);
            const activateGear = (function (payload: string, pId: string) {
                return function () {
                    emit(host, pId, "open_region_mods", "mods_region_trigger_btn", payload);
                };
            })(ctxPayload, patchId);
            // Prefer a real deserialized `scrui` round button so SimCity's own retail
            // `SetTooltipText` tooltip renders natively (matching the Close button pill 1:1).
            let tileBtn: HTMLElement | null = null;
            const hasCloseLayout = !!(
                host &&
                host.gameLayouts &&
                (host.gameLayouts["0xC3969E96"] ||
                    host.gameLayouts["C3969E96"] ||
                    host.gameLayouts["c3969e96"] ||
                    host.gameLayouts["0xC3969E96#245250668"])
            );
            const scruiBtn = hasCloseLayout
                ? renderGameLayoutNode(host, doc, "", {
                    value: "0xC3969E96#245250668",
                    tone: "native",
                    width: 22,
                    height: 22,
                    tooltip: tooltipText,
                    action: "activate",
                }, activateGear)
                : null;
            if (scruiBtn && !scruiBtn.getAttribute("data-simoder-native-unavailable")) {
                tileBtn = scruiBtn;
                tileBtn.setAttribute("data-simoder-native-ctrl", "v2");
                tileBtn.className = "simoder-icon-btn simoder-icon-btn-round simoder-icon-btn-md simoder-close-btn-inline " + statusClass;
                tileBtn.style.position = "relative";
                // Hide the internal Close (`X`) sprite images completely so `scrui`'s internal
                // state machine can never flash `X` on hover/press/leave, while preserving the
                // authentic retail `SetTooltipText` tooltip and native click/hover sounds.
                const innerImgs = tileBtn.querySelectorAll ? tileBtn.querySelectorAll("img") : [];
                for (let ii = 0; ii < innerImgs.length; ii += 1) {
                    const img = innerImgs[ii] as HTMLElement;
                    img.style.visibility = "hidden";
                    img.style.display = "none";
                }
                const gearOverlay = doc.createElement("img") as HTMLImageElement;
                gearOverlay.src = iconUri;
                gearOverlay.className = "simoder-region-gear-icon";
                gearOverlay.setAttribute("alt", "");
                gearOverlay.setAttribute("draggable", "false");
                gearOverlay.style.position = "absolute";
                gearOverlay.style.left = "3px";
                gearOverlay.style.top = "3px";
                gearOverlay.style.width = "14px";
                gearOverlay.style.height = "14px";
                gearOverlay.style.pointerEvents = "none";
                tileBtn.appendChild(gearOverlay);
            } else {
                tileBtn = createNativeIconButton(host, doc, {
                    variant: "custom",
                    shape: "round",
                    size: "md",
                    placement: "inline",
                    icon: iconUri,
                    tooltip: tooltipText,
                    className: statusClass,
                    onActivate: activateGear,
                });
                if (typeof tileBtn.removeAttribute === "function") {
                    tileBtn.removeAttribute("title");
                }
                attachNativeTooltip(tileBtn, tooltipText);
            }
            tileBtn.id = btnId;
            tileBtn.setAttribute("data-simoder-slot", "region.tile.btn");
            tileBtn.setAttribute("data-simoder-owner", "simoder.base");
            tileBtn.setAttribute("data-simoder-priority", "100");
            tileBtn.setAttribute("data-simoder-region-status", tileStatus);
            const wrapStop = function (prev: any) {
                return function (e: any) {
                    stopEvent(e);
                    if (typeof prev === "function") {
                        prev.call(tileBtn, e);
                    }
                };
            };
            tileBtn.onmousedown = wrapStop(tileBtn.onmousedown);
            tileBtn.onmouseup = wrapStop(tileBtn.onmouseup);
            tileBtn.onclick = wrapStop(tileBtn.onclick);
            tileBtn.ondblclick = wrapStop(tileBtn.ondblclick);
            const stopBubble = function (e: any) {
                if (e && e.stopPropagation) {
                    e.stopPropagation();
                }
                if (e) {
                    e.cancelBubble = true;
                }
            };
            const wrapStopBubble = function (prev: any) {
                return function (e: any) {
                    stopBubble(e);
                    if (typeof prev === "function") {
                        prev.call(tileBtn, e);
                    }
                };
            };
            tileBtn.onmouseover = wrapStopBubble(tileBtn.onmouseover);
            tileBtn.onmouseout = wrapStopBubble(tileBtn.onmouseout);
            slotEl.appendChild(tileBtn);
        }
    }

    if (doc.querySelectorAll) {
        const allSlots = doc.querySelectorAll("[data-simoder-slot='region.tile.actions']");
        for (let idx = 0; idx < allSlots.length; idx += 1) {
            const el = allSlots[idx] as HTMLElement;
            if (!mountedSlotIds[el.id] && el.parentNode) {
                el.parentNode.removeChild(el);
            }
        }
    }
}

/** Box id -> city slot (`uid`) map of the region whose details were fetched. */
interface RegionDetails {
    templateName: string | null;
    cityUids: { [boxId: string]: string };
}

/**
 * Region template name and box -> city slot map from the same `RequestGameData` channel the
 * DevTool uses.
 *
 * `GetRegionDetails/<regionId>` repeats the canonical template key on the region root
 * (`template.name` / `templateName` / `regionTemplateName`) and on `boxes[0]`; display names
 * such as `template.localizedName` or the region's own `name` are never template keys.
 * `boxes[].id` is the box the player selects and `boxes[].uid` is the city slot whose save
 * directory (`<regionId>/<cityUid>/`) Simoder adopts an environment from.
 */
function regionDetails(regionId: string): RegionDetails | null {
    try {
        const sim = (window as any).simcity;
        const client = sim && sim.Client;
        if (!client || typeof client.RequestGameData !== "function") { return null; }
        const details = client.RequestGameData("GetRegionDetails/" + regionId);
        if (!details) { return null; }
        const firstBox = details.boxes && details.boxes.length > 0 ? details.boxes[0] : null;
        return {
            templateName: regionTemplateName(details) || regionTemplateName(firstBox),
            cityUids: mapCityUids(details),
        };
    } catch (_e) {
        return null;
    }
}

/**
 * Read one `gSessionManager` target from the game page.
 *
 * `mRegionTarget` and `mBoxTarget` are strings set when the player picks a region or a city in it.
 * `"0"` means "nothing selected yet" and is reported as absent, as is an empty string or a
 * missing session manager.
 */
function sessionTarget(name: string): string | null {
    try {
        const sim = (window as any).simcity;
        const manager = sim && sim.gSessionManager;
        const value = manager ? manager[name] : null;
        if (typeof value !== "string") { return null; }
        const trimmed = value.replace(/^\s+|\s+$/g, "");
        return trimmed === "" || trimmed === "0" ? null : trimmed;
    } catch (_e) {
        return null;
    }
}

/**
 * City slot (`uid`) of the city the player is entering, or `null` while it is unknown.
 *
 * The selection is only trusted when `mRegionTarget` still names the region whose `boxes[]`
 * produced the cached map; a different region's boxes cannot identify this region's city. The
 * lookup is therefore absent — not guessed — before the player picks a city, when the region
 * details never loaded, and while the session still reports `"0"`.
 */
export function resolveActiveCityUid(context: any): string | null {
    if (!context || !context.cityUids) { return null; }
    const regionTarget = sessionTarget("mRegionTarget");
    const boxTarget = sessionTarget("mBoxTarget");
    if (!regionTarget || !boxTarget || regionTarget !== String(context.regionId)) { return null; }
    const uid = context.cityUids[boxTarget];
    return typeof uid === "string" && uid !== "" ? uid : null;
}

export function positionRegionSlot(host: any, doc: Document, container: HTMLElement, viewName?: string): void {
    if (viewName && !shouldShowRegionActions(viewName)) {
        container.style.display = "none";
        hideRegionActions(doc);
        return;
    }
    syncRegionTileButtons(host, doc, container);
    const preview = findActiveRegionPreview(doc);
    if (!preview) {
        // Keep the last known region context: the city list is not always rendered as a region
        // preview, and dropping the context would make Simoder forget which region the player is
        // entering — the template name and the selected box's city slot are what it uses to
        // resolve a city environment.
        container.style.display = "none";
        return;
    }
    const details = regionDetails(preview.regionId);
    const previous = host.activeRegionContext;
    const sameRegion = !!(previous && previous.regionId === preview.regionId);
    const cityUids = mergeCityUids(
        sameRegion ? previous.cityUids : null,
        details ? details.cityUids : null,
        preview.cityUids,
    );
    const templateName =
        (details ? details.templateName : null) ||
        preview.templateName ||
        (sameRegion && previous.templateName ? previous.templateName : null);
    host.activeRegionContext = {
        regionId: preview.regionId,
        regionName: preview.regionName,
        sandbox: preview.sandbox,
        templateName: templateName || null,
        cityUids: cityUids,
    };
    container.style.display = "block";
    if (preview.windowEl) {
        if (container.parentNode !== preview.windowEl) {
            preview.windowEl.appendChild(container);
        }
        const wr = preview.windowEl.getBoundingClientRect();
        const pos = regionSlotPlacement(preview.rect, wr);
        container.style.position = "absolute";
        container.style.left = pos.left + "px";
        container.style.top = pos.top + "px";
        container.style.right = "auto";
        container.style.bottom = "auto";
        container.style.zIndex = "20";
    } else {
        if (container.parentNode !== doc.body) {
            doc.body.appendChild(container);
        }
        container.style.position = "fixed";
        container.style.left = Math.round(preview.rect.right - 138) + "px";
        container.style.top = Math.round(preview.rect.bottom - 38) + "px";
        container.style.right = "auto";
        container.style.bottom = "auto";
        container.style.zIndex = "99982";
    }
}
import { eventsForGeneration } from "../patch-events";
