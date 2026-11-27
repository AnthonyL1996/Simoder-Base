/**
 * Observes active SimCity EAWebKit phase, visible view identifiers, and game locale (`mLocaleCode`).
 */

import { getUiManager } from "./scrui-adapter";
import { isCtrlVisible } from "./anchors/vanilla-clone";

export interface ViewObservation {
    phase: string;
    activeViews: string[];
    locale: string;
}

function detectPhase(host: any): string {
    const w = window as any;
    if (typeof w.__simoderMockPhase === "string" && w.__simoderMockPhase.length > 0) {
        return w.__simoderMockPhase;
    }
    const sim = w.simcity || null;
    const client = w.Client || null;
    const mgr = getUiManager();

    if (sim && sim.gUpdater && client && typeof client.RequestUpdaterData === "function") {
        return "launcher.menu";
    }
    if (sim && sim.gCurtainUIHandler && sim.gCurtainUIHandler.mMoviePlaying === true) {
        return "intro";
    }
    if (client && typeof client.RequestGameData === "function") {
        host.simoderProbing = true;
        try {
            let fin = client.RequestGameData("isLoadingFinalized");
            if (typeof fin === "string") { fin = JSON.parse(fin); }
            if (fin && fin.json !== undefined) { fin = fin.json; }
            if (fin === true) {
                let boxId = client.RequestGameData("activeBoxId");
                if (typeof boxId === "string") { boxId = JSON.parse(boxId); }
                if (boxId && boxId.json !== undefined) { boxId = boxId.json; }
                if (boxId !== undefined && boxId !== null && String(boxId) !== "0") {
                    if (typeof sim?.IsOptionMenuVisible === "function") {
                        return sim.IsOptionMenuVisible() ? "ingame.options" : "ingame.hud";
                    }
                    if (mgr && typeof mgr.FindControlByID === "function") {
                        const escBtn = mgr.FindControlByID(212665064);
                        if (escBtn) {
                            return isCtrlVisible(escBtn) ? "ingame.options" : "ingame.hud";
                        }
                    }
                    return "ingame.options";
                }
                return "main.menu";
            }
        } catch (_err) {
            /* ignore transient query error before preload finishes */
        } finally {
            host.simoderProbing = false;
        }
    }
    if (sim && sim.cLauncher3D) {
        return sim.cLauncher3D.mPreloadDone === true ? "main.menu" : "loading";
    }
    return "cold";
}

export function observeCurrentViews(host: any): ViewObservation {
    const mgr = getUiManager();
    let locale = "en-us";
    if (mgr && mgr.mLocaleManager && typeof mgr.mLocaleManager.mLocaleCode === "string" && mgr.mLocaleManager.mLocaleCode.length > 0) {
        locale = String(mgr.mLocaleManager.mLocaleCode);
    }

    const phase = detectPhase(host);
    const activeViews: string[] = [];
    if (phase === "launcher.menu" || phase === "main.menu") {
        activeViews.push(phase);
    } else if (phase === "ingame.options") {
        activeViews.push("ingame.hud");
        activeViews.push("ingame.options");
    } else if (phase === "ingame.hud") {
        activeViews.push("ingame.hud");
    }

    return { phase, activeViews, locale };
}
