--[[ @summary Unit tests for regions and mod-settings Base services (isolation, reload events, activation matrix, retirement). ]]
local Regions = require("./services/regions")
local ModSettings = require("./services/mod-settings")

local function testRegionsService()
    local queriedReloadIds = {}
    local queriedDepositArgs = {}
    local activeProfile = { environmentId = 100, sideMeters = 8192 }
    local reloadByMod = {}

    local host = {
        engine = {
            getRegionEnvironment = function()
                return activeProfile
            end,
            getRegionReloadStatus = function(modId)
                table.insert(queriedReloadIds, modId)
                return reloadByMod[modId]
            end,
        },
        regions = {
            getClaimDeposits = function(ownerModId, regionId, cityId)
                table.insert(queriedDepositArgs, { ownerModId, regionId, cityId })
                return { coal = 3, ore = 2, oil = 0, water = 1 }
            end,
        },
    }

    local service = Regions.create(host)

    -- Activation matrix checks.
    assert(service.activationClass("locale") == "hot")
    assert(service.activationClass("icon") == "hot")
    assert(service.activationClass("city-dimensions") == "region-reload")
    assert(service.activationClass("raster-dimensions") == "region-reload")
    assert(service.activationClass("native-dll") == "restart")
    assert(service.activationClass("nonexistent") == "unknown")
    assert(service.activationClass(123) == "unknown")

    -- Read-only profile & strict absence of global mutators.
    local alpha = service.forMod("mod.alpha", "Alpha", 1)
    assert(alpha.registerRegionEnvironment == nil, "must not expose global mutator")
    assert(alpha.activateRegionEnvironment == nil, "must not expose global mutator")
    assert(alpha.clearRegionEnvironment == nil, "must not expose global mutator")

    local profile = alpha.getActiveProfile()
    assert(profile ~= nil and profile.sideMeters == 8192)
    assert(not pcall(function() profile.sideMeters = 2048 end), "returned profile must be frozen")
    assert(activeProfile.sideMeters == 8192)

    -- Own-mod isolation: passing a foreign modId argument is ignored.
    reloadByMod["mod.beta"] = { state = "applied-live", generation = 2, profileCount = 1 }
    assert(alpha.getReloadStatus("mod.beta") == nil, "alpha cannot read beta reload status")
    assert(queriedReloadIds[#queriedReloadIds] == "mod.alpha")

    -- Deposit claim facade returns frozen copy scoped to ownerModId.
    local deposits = alpha.getClaimDeposits("poznan", "city-a")
    assert(deposits ~= nil and deposits.coal == 3 and deposits.oil == 0)
    assert(not pcall(function() deposits.coal = 0 end), "returned deposits must be frozen")
    assert(queriedDepositArgs[1][1] == "mod.alpha" and queriedDepositArgs[1][2] == "poznan")

    -- Reload status transition subscription (no spurious initial nil callback).
    local received = {}
    local unsub = alpha.onReloadStatusChanged(function(status)
        table.insert(received, status)
    end)
    service.pollReloadStatus()
    assert(#received == 0, "initial nil status must not fire spurious event")

    reloadByMod["mod.alpha"] = {
        state = "pending-next-load",
        code = "REGION_RELOAD_PENDING_NEXT_LOAD",
        modId = "mod.alpha",
        generation = 2,
        declaration = "schema4-manifest",
        activeCity = { environmentId = 100, regionId = "poznan", cityId = "city-a" },
        changedFields = { "city-dimensions", "raster-dimensions" },
    }
    service.pollReloadStatus()
    assert(#received == 1 and received[1].state == "pending-next-load")
    assert(received[1].code == "REGION_RELOAD_PENDING_NEXT_LOAD")
    assert(not pcall(function() received[1].state = "hacked" end), "event payload must be frozen")

    -- Duplicate poll with unchanged status does not re-fire.
    service.pollReloadStatus()
    assert(#received == 1)

    unsub()
    reloadByMod["mod.alpha"] = { state = "promoted-on-next-load", generation = 2, profileCount = 5 }
    service.pollReloadStatus()
    assert(#received == 1, "unsubscribed listener must not fire")

    -- Generation retirement and stop.
    local alphaGen2 = service.forMod("mod.alpha", "Alpha", 2)
    assert(not pcall(alpha.getActiveProfile), "gen 1 must be retired")
    assert(alphaGen2.getReloadStatus().state == "promoted-on-next-load")
    assert(not pcall(service.forMod, "mod.alpha", "Alpha", 1), "older generation must be rejected")

    service.revokeMod("mod.alpha")
    assert(not pcall(alphaGen2.getReloadStatus), "revoked mod handle must fail")
    service.stop()
    assert(not pcall(service.forMod, "mod.gamma", "Gamma", 1), "stopped service must fail")
end

local function testModSettingsService()
    local store = {}
    local host = {
        settings = {
            get = function(modId)
                return store[modId] or {}, nil
            end,
            set = function(modId, values)
                store[modId] = values
                return true, nil
            end,
            patch = function(modId, patchValues)
                local current = store[modId] or {}
                for k, v in pairs(patchValues) do
                    current[k] = v
                end
                store[modId] = current
                return current, nil
            end,
            reset = function(modId)
                store[modId] = {}
                return true, nil
            end,
        },
    }

    local service = ModSettings.create(host)
    local alpha = service.forMod("mod.alpha", 1)
    local beta = service.forMod("mod.beta", 1)

    assert(alpha.version == 1)
    local events = {}
    local unsub = alpha.onChanged(function(kind, payload)
        table.insert(events, { kind = kind, payload = payload })
    end)

    -- Strict own-mod isolation: alpha writes never leak into beta.
    local ok, err = alpha.set({ volume = 80, nested = { dark = true } })
    assert(ok == true and err == nil)
    assert(#events == 1 and events[1].kind == "set" and events[1].payload.volume == 80)

    local betaValues, betaErr = beta.get()
    assert(betaErr == nil and betaValues.volume == nil, "beta must not see alpha settings")

    -- getWithDefaults overlays defaults without mutating persisted store.
    local withDefaults, defErr = alpha.getWithDefaults({ volume = 50, theme = "compact", nested = { dark = false, grid = 4 } })
    assert(defErr == nil and withDefaults.volume == 80 and withDefaults.theme == "compact")
    assert(withDefaults.nested.dark == true and withDefaults.nested.grid == 4)
    local rawAfter, _ = alpha.get()
    assert(rawAfter.theme == nil, "getWithDefaults must not write defaults to store")

    -- patch merges and returns a fresh copy; non-table fails closed.
    local badPatch, badErr = alpha.patch("not-a-table")
    assert(badPatch == nil and badErr == "settings-table-required")
    local patched, patchErr = alpha.patch({ theme = "wide" })
    assert(patchErr == nil and patched.volume == 80 and patched.theme == "wide")
    assert(#events == 2 and events[2].kind == "patch")
    patched.volume = 0
    assert(store["mod.alpha"].volume == 80, "mutating returned patch copy must not mutate store")

    -- reset clears own mod only.
    beta.set({ flag = true })
    local resetOk, resetErr = alpha.reset()
    assert(resetOk == true and resetErr == nil)
    assert(#events == 3 and events[3].kind == "reset")
    local betaStill, _ = beta.get()
    assert(betaStill.flag == true, "alpha reset must not touch beta")

    unsub()
    alpha.set({ after = 1 })
    assert(#events == 3, "unsubscribed listener must not fire")

    -- Generation retirement & stop.
    local alphaGen2 = service.forMod("mod.alpha", 2)
    assert(not pcall(alpha.get), "retired generation must error")
    assert(not pcall(service.forMod, "mod.alpha", 1), "older generation must error")
    assert(alphaGen2.get().after == 1)
    service.stop()
    assert(not pcall(alphaGen2.get), "stopped service must error")
end

return {
    onEnable = function()
        testRegionsService()
        testModSettingsService()
    end,
}
