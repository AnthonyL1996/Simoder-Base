/**
 * Mod-requested UI actions from the host sync packet.
 *
 * Host carries only an owner-bound, generic map `uiActions: { [actionId]: true }`; the semantics
 * of each action id are owned here (Base UI). The closed id set currently contains
 * `"intro.skip"`. Unknown ids are ignored. The legacy `skipIntro` boolean is accepted as an
 * alias for `"intro.skip"` during the transition.
 */

/** Generic mod-requested UI action id that skips the startup intro movie. */
export const UI_ACTION_INTRO_SKIP = "intro.skip";
/** Generic mod-requested UI action id that hides the native game HUD (keeping Simoder modals/keybinds active). */
export const UI_ACTION_HUD_HIDDEN = "simoder.hud.hidden";
const HUD_HIDDEN_STYLE_ID = "simoder-hud-hidden-style";
const HUD_HIDDEN_CSS =
    "body > *:not(#simoder-ui-root):not(#simoder-modal-root) { visibility: hidden !important; pointer-events: none !important; }";

/** Sync the optional HUD-hidden stylesheet from `packet.uiActions["simoder.hud.hidden"]`. */
function applyHudHidden(packet: any): void {
    const doc = (typeof document !== "undefined" ? document : null) as Document | null;
    if (!doc) {
        return;
    }
    const actions = packet && packet.uiActions && typeof packet.uiActions === "object" ? packet.uiActions : null;
    const shouldHide = Boolean(actions && actions[UI_ACTION_HUD_HIDDEN] === true);
    const existing = doc.getElementById(HUD_HIDDEN_STYLE_ID);
    if (shouldHide) {
        if (!existing && doc.head) {
            const style = doc.createElement("style");
            style.id = HUD_HIDDEN_STYLE_ID;
            style.textContent = HUD_HIDDEN_CSS;
            doc.head.appendChild(style);
        }
    } else if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
    }
}

/** Whether the packet requests skipping the startup intro movie. */
export function requestsIntroSkip(packet: any): boolean {
    if (!packet || typeof packet !== "object") {
        return false;
    }
    const actions = packet.uiActions && typeof packet.uiActions === "object" ? packet.uiActions : null;
    if (actions && actions[UI_ACTION_INTRO_SKIP] === true) {
        return true;
    }
    return packet.skipIntro === true;
}

/**
 * Apply the requested UI actions in the game page (`simoder.hud.hidden` and `intro.skip`).
 * Returns `true` when intro-skip was present and game globals were reachable.
 */
export function applyUiActions(host: any, packet: any): boolean {
    applyHudHidden(packet);
    if (!requestsIntroSkip(packet)) {
        return false;
    }
    const w = window as any;
    const sim = w.simcity || null;
    if (!sim) {
        return false;
    }
    if (sim.cLauncher3D) {
        sim.cLauncher3D.mSkipIntroMovie = true;
    }
    if (sim.gSessionManager && typeof sim.gSessionManager.SetSkipMovie === "function") {
        sim.gSessionManager.SetSkipMovie(true);
    }
    if (!host.skipIntroPatched && sim.cCurtainUIHandler && sim.cCurtainUIHandler.prototype) {
        host.skipIntroPatched = true;
        const curtainProto = sim.cCurtainUIHandler.prototype;
        curtainProto.Show = function () {
            if (sim.cLauncher3D) { sim.cLauncher3D.mSkipIntroMovie = true; }
            if (sim.gSessionManager && typeof sim.gSessionManager.SetSkipMovie === "function") {
                sim.gSessionManager.SetSkipMovie(true);
            }
            if (typeof this.OnIntroMovieStop === "function") {
                this.OnIntroMovieStop();
            }
        };
        curtainProto.PlayIntroMovie = function () {
            this.mMoviePlaying = false;
            if (typeof this.DestroyListeners === "function") { this.DestroyListeners(); }
            if (typeof this.OnIntroMovieStop === "function") { this.OnIntroMovieStop(); }
        };
    }
    if (sim.gCurtainUIHandler && sim.gCurtainUIHandler.mMoviePlaying && typeof sim.gCurtainUIHandler.StopIntroMovie === "function") {
        sim.gCurtainUIHandler.StopIntroMovie();
    }
    return true;
}
