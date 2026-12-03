/**
 * Region view (`MY_GAMES_PANEL`) preview & region-tile anchoring for `region.actions`.
 * Keeps `region.actions` hidden when no region preview/grid is active.
 */

import { getUiManager } from "../scrui-adapter";

function resolveMyGamesTab(myGames: any, propName: string, tabKey: string): any {
    if (!myGames) {
        return null;
    }
    if (myGames[propName]) {
        return myGames[propName];
    }
    if (typeof myGames.GetTab === "function") {
        try {
            const t = myGames.GetTab(tabKey);
            if (t) {
                return t;
            }
        } catch (_e) {}
    }
    if (myGames.mTabs && myGames.mTabs[tabKey]) {
        return myGames.mTabs[tabKey];
    }
    return null;
}

export function findActiveRegionPreview(doc: Document): {
    rect: ClientRect;
    regionId: string;
    regionName: string;
    sandbox: boolean;
    viewW: number;
    viewH: number;
} | null {
    const sim = (window as any).simcity;
    if (!sim) {
        return null;
    }
    const viewH = window.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 720;
    const viewW = window.innerWidth || (doc.documentElement && doc.documentElement.clientWidth) || 1280;
    const myGames =
        sim.gMyGamesUIHandler ||
        (sim.cLauncher3D && sim.cLauncher3D.mPanels && sim.cLauncher3D.mPanels.MY_GAMES_PANEL && sim.cLauncher3D.mPanels.MY_GAMES_PANEL.uiHandler);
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
        if (i === 0 && mgr && typeof mgr.FindControlByID === "function") {
            const mapWin = mgr.FindControlByID(237389748);
            if (mapWin && typeof mapWin.GetAbsoluteVisibility === "function" && !mapWin.GetAbsoluteVisibility()) {
                continue;
            }
        }
        let rootEl =
            mapCtrl.mRootElement ||
            (mapCtrl.mRootLayout && mapCtrl.mRootLayout.mRootElement) ||
            (mapCtrl.mParentControl && mapCtrl.mParentControl.mRootElement);
        if (!rootEl && i === 0 && mgr && typeof mgr.FindControlByID === "function") {
            const regMapCtrl = mgr.FindControlByID(237586561);
            rootEl = regMapCtrl ? regMapCtrl.mRootElement : null;
        }
        if (!rootEl || typeof rootEl.getBoundingClientRect !== "function") {
            continue;
        }
        const rect = rootEl.getBoundingClientRect();
        if (!rect || rect.width < 180 || rect.height < 120 || rect.right > viewW + 4 || rect.bottom > viewH + 4 || rect.left < 0 || rect.top < 0) {
            continue;
        }
        return {
            rect,
            regionId: String(reg.id),
            regionName: String(reg.name || ""),
            sandbox: !!(reg.sandbox === true || reg.sandbox === "true"),
            viewW,
            viewH,
        };
    }
    return null;
}

export function clearRegionTileButtons(doc: Document): void {
    if (!doc.querySelectorAll) {
        return;
    }
    const stale = doc.querySelectorAll("[data-simoder-slot='region.tile.btn']");
    for (let i = 0; i < stale.length; i += 1) {
        if (stale[i].parentNode) {
            stale[i].parentNode!.removeChild(stale[i]);
        }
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
    const myGames =
        sim.gMyGamesUIHandler ||
        (sim.cLauncher3D && sim.cLauncher3D.mPanels && sim.cLauncher3D.mPanels.MY_GAMES_PANEL && sim.cLauncher3D.mPanels.MY_GAMES_PANEL.uiHandler);
    const contTab = resolveMyGamesTab(myGames, "mContinueTab", "CONTINUE_TAB");
    const cacheRegs =
        sim.cLauncher3D && sim.cLauncher3D.mDataCache && sim.cLauncher3D.mDataCache.mUserRegions && sim.cLauncher3D.mDataCache.mUserRegions.regions
            ? sim.cLauncher3D.mDataCache.mUserRegions.regions
            : null;
    if (!gridVisible || !contTab || !contTab.mRegionList || !cacheRegs || !cacheRegs.length) {
        clearRegionTileButtons(doc);
        return;
    }

    const triggerBtn = container.querySelector(".simoder-btn");
    const wrapper = container.querySelector("[data-simoder-patch]");
    if (!wrapper) {
        clearRegionTileButtons(doc);
        return;
    }
    const patchId = wrapper.getAttribute("data-simoder-patch")!;
    const emit = eventsForGeneration(Number(wrapper.getAttribute("data-simoder-generation")));
    const labelText = (triggerBtn && triggerBtn.textContent ? String(triggerBtn.textContent).replace(/^\s+|\s+$/g, "") : "") || "Mods";

    const mountedIds: { [id: string]: boolean } = {};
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
        const btnId = "simoder-region-tile-btn-" + String(reg.id);
        mountedIds[btnId] = true;
        let tileBtn = doc.getElementById(btnId) as HTMLButtonElement | null;
        if (!tileBtn || tileBtn.parentNode !== hostEl) {
            if (tileBtn && tileBtn.parentNode) {
                tileBtn.parentNode.removeChild(tileBtn);
            }
            tileBtn = doc.createElement("button") as HTMLButtonElement;
            tileBtn.type = "button";
            tileBtn.id = btnId;
            tileBtn.className = "simoder-region-tile-btn";
            tileBtn.setAttribute("data-simoder-slot", "region.tile.btn");
            hostEl.appendChild(tileBtn);
        }
        if (tileBtn.textContent !== labelText) {
            tileBtn.textContent = labelText;
        }
        const ctxPayload = JSON.stringify({
            regionId: String(reg.id),
            regionName: String(reg.name || ""),
            sandbox: !!(reg.sandbox === true || reg.sandbox === "true"),
        });
        tileBtn.onclick = (function (payload: string, pId: string) {
            return function (e: any) {
                if (e && e.stopPropagation) {
                    e.stopPropagation();
                }
                if (e) {
                    e.cancelBubble = true;
                }
                emit(host, pId, "open_region_mods", "mods_region_trigger_btn", payload);
            };
        })(ctxPayload, patchId);
    }

    if (doc.querySelectorAll) {
        const allTileBtns = doc.querySelectorAll("[data-simoder-slot='region.tile.btn']");
        for (let idx = 0; idx < allTileBtns.length; idx += 1) {
            const el = allTileBtns[idx] as HTMLElement;
            if (!mountedIds[el.id] && el.parentNode) {
                el.parentNode.removeChild(el);
            }
        }
    }
}

export function positionRegionSlot(host: any, doc: Document, container: HTMLElement): void {
    syncRegionTileButtons(host, doc, container);
    const preview = findActiveRegionPreview(doc);
    if (!preview) {
        container.style.display = "none";
        host.activeRegionContext = null;
        return;
    }
    host.activeRegionContext = {
        regionId: preview.regionId,
        regionName: preview.regionName,
        sandbox: preview.sandbox,
    };
    container.style.display = "block";
    container.style.left = Math.round(preview.rect.right - 138) + "px";
    container.style.top = Math.round(preview.rect.bottom - 38) + "px";
    container.style.right = "auto";
    container.style.bottom = "auto";
}
import { eventsForGeneration } from "../patch-events";
