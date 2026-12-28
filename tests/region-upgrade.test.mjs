import assert from "node:assert/strict";
import test from "node:test";
import {
    buildRegionUpgradeRequest,
    classifyRegionTileStatus,
    formatRegionTileGearTitle,
    formatRegionUpgradeToast,
    isRegionUpgradeAllowedInPhase,
    summarizeRegionUpgradePlan,
} from "../ui/src/applicator/region-upgrade.ts";

const mod = {
    buildRegionUpgradeRequest,
    classifyRegionTileStatus,
    formatRegionTileGearTitle,
    formatRegionUpgradeToast,
    isRegionUpgradeAllowedInPhase,
    summarizeRegionUpgradePlan,
};

test("allows upgrade only in main_menu and region_view", () => {
    assert.equal(mod.isRegionUpgradeAllowedInPhase("main_menu"), true);
    assert.equal(mod.isRegionUpgradeAllowedInPhase("region_view"), true);
    assert.equal(mod.isRegionUpgradeAllowedInPhase("city_view"), false);
    assert.equal(mod.isRegionUpgradeAllowedInPhase("unknown"), false);
});

test("summarizeRegionUpgradePlan distinguishes safe vs blocking and fresh deposit defaults", () => {
    const safePlan = {
        modId: "example.poznan",
        regionName: "poznan",
        currentSourceDigest: "abc",
        isStale: true,
        safeChanges: [{ severity: "safe", cityUid: 1026, kind: "append-missing-units", summary: "add 2" }],
        blockingChanges: [],
        cities: [
            {
                siteUid: 1026,
                cityName: "Poznan",
                stateFile: "state_file_0_1.egb",
                environment: 1,
                savedEcoSide: 256,
                baselineEcoSide: 256,
                isFresh: true,
                defaultApplyDeposits: true,
                missingUnitIds: [1, 2],
                depositMapsDiffer: [3],
                blockingReasons: [],
            },
        ],
    };
    const summary = mod.summarizeRegionUpgradePlan(safePlan);
    assert.equal(summary.canApplyNonDestructive, true);
    assert.equal(summary.hasBlockingChanges, false);
    assert.equal(summary.missingUnitsTotal, 2);
    assert.equal(summary.recommendedApplyDeposits, true);

    const blockedPlan = {
        ...safePlan,
        blockingChanges: [{ severity: "blocking", cityUid: 1026, kind: "dimension-mismatch", summary: "4km -> 8km" }],
    };
    assert.equal(mod.summarizeRegionUpgradePlan(blockedPlan).canApplyNonDestructive, false);
});

test("buildRegionUpgradeRequest enforces phase guard and full-reset consent", () => {
    assert.throws(() =>
        mod.buildRegionUpgradeRequest({ action: "apply", phase: "city_view", saveRegionId: 1 }),
    );
    assert.throws(() =>
        mod.buildRegionUpgradeRequest({ action: "full-reset", phase: "region_view", confirmFullReset: false }),
    );
    const req = mod.buildRegionUpgradeRequest({
        action: "full-reset",
        phase: "region_view",
        saveRegionId: 1,
        modId: "example.poznan",
        regionName: "poznan",
        confirmFullReset: true,
        reason: "user confirmed",
    });
    assert.equal(req.op, "region-upgrade");
    assert.equal(req.confirmFullReset, true);
});

test("formatRegionUpgradeToast includes re-enter guidance when in region_view", () => {
    const toast = mod.formatRegionUpgradeToast({
        patchedCities: [1026, 1027],
        appendedUnitsTotal: 12,
        replacedDepositMapsTotal: 0,
        reenterRequired: true,
        backupDir: "1700000000000",
    });
    assert.match(toast, /Upgraded 2 cities/);
    assert.match(toast, /Re-enter the region/);
});

test("classifyRegionTileStatus returns ok, outdated, or missing-mod accurately", () => {
    assert.equal(
        mod.classifyRegionTileStatus({ hasRegionMod: true, modInstalled: true, modEnabled: true, isStale: false }),
        "ok",
    );
    assert.equal(
        mod.classifyRegionTileStatus({ hasRegionMod: true, modInstalled: true, modEnabled: true, isStale: true }),
        "outdated",
    );
    assert.equal(
        mod.classifyRegionTileStatus({ hasRegionMod: true, modInstalled: false, modEnabled: true, isStale: false }),
        "missing-mod",
    );
    assert.equal(
        mod.classifyRegionTileStatus({ hasRegionMod: true, modInstalled: true, modEnabled: false, isStale: false }),
        "missing-mod",
    );
    assert.match(mod.formatRegionTileGearTitle("missing-mod"), /blocked/i);
    assert.match(mod.formatRegionTileGearTitle("outdated"), /outdated/i);
});
