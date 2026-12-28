/**
 * Region reload / upgrade view model and pure helpers for `Simoder-Base` (Gitea #191).
 *
 * Keeps all diffing, backup, and EGB patching in Rust (`simoder-d3d9` / `simoder-mods` /
 * `simoder-formats`). This module shapes the dry-run preview, deposit-mask opt-in defaults,
 * Full Reset consent guard, and post-apply banner/toast message for Region View and Mods UI.
 */

export type RegionUpgradePhase = "main_menu" | "region_view" | "city_view" | "unknown";

export type RegionTileStatus = "ok" | "outdated" | "missing-mod";

export type RegionUpgradeChangeSeverity = "safe" | "blocking";

export interface RegionUpgradePlannedChange {
    severity: RegionUpgradeChangeSeverity;
    cityUid?: number | null;
    kind: string;
    summary: string;
}

export interface RegionUpgradeCityPlan {
    siteUid: number;
    cityName: string;
    stateFile: string;
    environment: number;
    savedEcoSide: number;
    baselineEcoSide: number;
    isFresh: boolean;
    defaultApplyDeposits: boolean;
    missingUnitIds: number[];
    depositMapsDiffer: number[];
    blockingReasons: string[];
}

export interface RegionUpgradePlan {
    modId: string;
    regionName: string;
    currentSourceDigest: string;
    ledgerSourceDigest?: string | null;
    ledgerSynthesisVersion?: number | null;
    isStale: boolean;
    safeChanges: RegionUpgradePlannedChange[];
    blockingChanges: RegionUpgradePlannedChange[];
    cities: RegionUpgradeCityPlan[];
}

export interface RegionUpgradeSummary {
    canApplyNonDestructive: boolean;
    hasBlockingChanges: boolean;
    safeCount: number;
    blockingCount: number;
    recommendedApplyDeposits: boolean;
    missingUnitsTotal: number;
    depositDiffCityCount: number;
}

/**
 * Classify a region save card's gear button state in the Regions list:
 * - `"missing-mod"` (red): required region mod is uninstalled/disabled -> block card load.
 * - `"outdated"` (yellow): save ledger/digest disagrees with installed region mod version.
 * - `"ok"` (neutral): save matches the installed region mod (or vanilla region with no mod).
 */
export function classifyRegionTileStatus(input: {
    hasRegionMod: boolean;
    modInstalled: boolean;
    modEnabled: boolean;
    isStale: boolean;
}): RegionTileStatus {
    if (input.hasRegionMod && (!input.modInstalled || !input.modEnabled)) {
        return "missing-mod";
    }
    if (input.isStale) {
        return "outdated";
    }
    return "ok";
}

/**
 * Tooltip/title text for the top-right region card gear button.
 */
export function formatRegionTileGearTitle(status: RegionTileStatus): string {
    if (status === "missing-mod") {
        return "Required region mod is missing or disabled — interaction blocked. Click to manage mods.";
    }
    if (status === "outdated") {
        return "Region save is outdated — click to manage mods or reload/upgrade region.";
    }
    return "Manage region mods";
}

/**
 * Whether the current game phase allows invoking disk-level region upgrades.
 * Allowed in `main_menu` and `region_view`; refused in `city_view` and `unknown`.
 */
export function isRegionUpgradeAllowedInPhase(phase: RegionUpgradePhase): boolean {
    return phase === "main_menu" || phase === "region_view";
}

/**
 * Summarize a dry-run `RegionUpgradePlan` for UI buttons, badges, and preview rows.
 */
export function summarizeRegionUpgradePlan(plan: RegionUpgradePlan): RegionUpgradeSummary {
    const safeCount = plan.safeChanges.length;
    const blockingCount = plan.blockingChanges.length;
    const hasBlockingChanges = blockingCount > 0;
    const missingUnitsTotal = plan.cities.reduce((sum, city) => sum + city.missingUnitIds.length, 0);
    const depositDiffCityCount = plan.cities.filter((city) => city.depositMapsDiffer.length > 0).length;
    const recommendedApplyDeposits =
        depositDiffCityCount > 0 && plan.cities.every((city) => city.isFresh || city.depositMapsDiffer.length === 0);

    return {
        canApplyNonDestructive: !hasBlockingChanges && (safeCount > 0 || plan.isStale),
        hasBlockingChanges,
        safeCount,
        blockingCount,
        recommendedApplyDeposits,
        missingUnitsTotal,
        depositDiffCityCount,
    };
}

/**
 * Build the request payload for `region-upgrade` (`status` | `dry-run` | `apply` | `full-reset`).
 * Fails closed when `full-reset` is requested without explicit confirmation.
 */
export function buildRegionUpgradeRequest(params: {
    action: "status" | "dry-run" | "apply" | "full-reset";
    phase: RegionUpgradePhase;
    saveRegionId?: number;
    modId?: string;
    regionName?: string;
    applyDepositMasks?: boolean;
    confirmFullReset?: boolean;
    reason?: string;
}): Record<string, unknown> {
    if (params.action !== "status" && !isRegionUpgradeAllowedInPhase(params.phase)) {
        throw new Error(`Region upgrade is not allowed while in '${params.phase}'`);
    }
    if (params.action === "full-reset" && params.confirmFullReset !== true) {
        throw new Error("Full reset requires explicit user confirmation");
    }
    return {
        op: "region-upgrade",
        action: params.action,
        phase: params.phase,
        saveRegionId: params.saveRegionId ?? null,
        modId: params.modId ?? null,
        regionName: params.regionName ?? null,
        applyDepositMasks: params.applyDepositMasks ?? null,
        confirmFullReset: params.confirmFullReset === true,
        reason: params.reason ?? null,
    };
}

/**
 * Return the user-facing toast/banner text shown after a disk-level upgrade finishes.
 */
export function formatRegionUpgradeToast(result: {
    patchedCities: number[];
    appendedUnitsTotal: number;
    replacedDepositMapsTotal: number;
    reenterRequired?: boolean;
    backupDir: string;
}): string {
    const base = `Upgraded ${result.patchedCities.length} cit${result.patchedCities.length === 1 ? "y" : "ies"} (+${result.appendedUnitsTotal} link/proxy unit(s), ${result.replacedDepositMapsTotal} deposit map(s)). Backup: .simoder-backups/${result.backupDir}`;
    return result.reenterRequired ? `${base}. Re-enter the region to load the updated data.` : base;
}
