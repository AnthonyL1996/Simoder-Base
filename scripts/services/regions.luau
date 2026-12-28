-- Read-only region facade, hot-reload status/events, deposit data, and activation matrix service.
local exports = {}

local HOT_KINDS = table.freeze({
    locale = true,
    text = true,
    icon = true,
    ui = true,
    script = true,
})

local REGION_RELOAD_KINDS = table.freeze({
    ["city-dimensions"] = true,
    ["environment-id"] = true,
    ["active-city-removed"] = true,
    ["eco-side"] = true,
    ["f0-side"] = true,
    ["physics-face"] = true,
    ["control-rt-side"] = true,
    ["layer-variant"] = true,
    ["raster-dimensions"] = true,
    ["region-environment"] = true,
    terrain = true,
    eco = true,
    routes = true,
})

local RESTART_KINDS = table.freeze({
    ["native-dll"] = true,
    ["engine-hook"] = true,
    ["startup-config"] = true,
})

--[[ @summary Classify a region-affecting change kind into its activation class. ]]
local function activationClass(kind)
    if type(kind) ~= "string" then
        return "unknown"
    end
    if HOT_KINDS[kind] then
        return "hot"
    end
    if REGION_RELOAD_KINDS[kind] then
        return "region-reload"
    end
    if RESTART_KINDS[kind] then
        return "restart"
    end
    return "unknown"
end

--[[ @summary Deep-copy a value and freeze every table encountered (cycle-safe). ]]
local function deepCopyFreeze(value, seen)
    if type(value) ~= "table" then
        return value
    end
    seen = seen or {}
    if seen[value] then
        return seen[value]
    end
    local copy = {}
    seen[value] = copy
    for k, v in pairs(value) do
        copy[deepCopyFreeze(k, seen)] = deepCopyFreeze(v, seen)
    end
    return table.freeze(copy)
end

--[[ @summary Build a deterministic signature for a reload status table. ]]
local function statusSignature(status)
    if type(status) ~= "table" then
        return "nil"
    end
    local changed = status.changedFields
    local fields = {}
    if type(changed) == "table" then
        for _, field in ipairs(changed) do
            fields[#fields + 1] = tostring(field)
        end
        table.sort(fields)
    end
    return table.concat({
        tostring(status.state),
        tostring(status.generation),
        tostring(status.code),
        table.concat(fields, ","),
    }, "|")
end

--[[ @summary Create the regions service bound to a host. ]]
function exports.create(host)
    host = type(host) == "table" and host or {}
    local stopped = false
    local generations = {}
    local listeners = {}
    local lastSignatures = {}

    local function assertRunning()
        if stopped then
            error("REGIONS_SERVICE_STOPPED", 0)
        end
    end

    local function readStatus(modId)
        local engine = host.engine
        if type(engine) == "table" and type(engine.getRegionReloadStatus) == "function" then
            local ok, status = pcall(engine.getRegionReloadStatus, modId)
            if ok then
                return status
            end
        end
        return nil
    end

    --[[ @summary Create a frozen read-only region handle scoped to one mod generation. ]]
    local function forMod(ownerModId, _ownerModName, ownerGeneration)
        assertRunning()
        if type(ownerModId) ~= "string" or ownerModId == "" then
            error("REGIONS_MOD_ID_REQUIRED", 0)
        end
        local generation = ownerGeneration
        if generation == nil then
            generation = 1
        end
        if type(generation) ~= "number" or generation < 1 or generation % 1 ~= 0 then
            error("REGIONS_GENERATION_INVALID", 0)
        end
        local current = generations[ownerModId]
        if current == nil or generation > current then
            generations[ownerModId] = generation
            if current ~= nil then
                listeners[ownerModId] = nil
                lastSignatures[ownerModId] = nil
            end
        elseif generation < current then
            error("REGIONS_GENERATION_RETIRED", 0)
        end

        local function assertHandleActive()
            assertRunning()
            if generations[ownerModId] ~= generation then
                error("REGIONS_GENERATION_RETIRED", 0)
            end
        end

        local facade = {}

        --[[ @summary Read the active region environment profile as a frozen copy. ]]
        function facade.getActiveProfile()
            assertHandleActive()
            local engine = host.engine
            if type(engine) == "table" and type(engine.getRegionEnvironment) == "function" then
                local ok, profile = pcall(engine.getRegionEnvironment)
                if ok and profile ~= nil then
                    return deepCopyFreeze(profile)
                end
            end
            return nil
        end

        --[[ @summary Read this mod's region reload status as a frozen copy. ]]
        function facade.getReloadStatus()
            assertHandleActive()
            local status = readStatus(ownerModId)
            if status == nil then
                return nil
            end
            return deepCopyFreeze(status)
        end

        --[[ @summary Subscribe to reload status changes for this mod. ]]
        function facade.onReloadStatusChanged(callback)
            assertHandleActive()
            if type(callback) ~= "function" then
                error("REGIONS_CALLBACK_INVALID", 0)
            end
            local bucket = listeners[ownerModId]
            if bucket == nil then
                bucket = {}
                listeners[ownerModId] = bucket
            end
            bucket[#bucket + 1] = callback
            local active = true
            return function()
                if not active then
                    return
                end
                active = false
                local list = listeners[ownerModId]
                if list == nil then
                    return
                end
                for i = #list, 1, -1 do
                    if list[i] == callback then
                        table.remove(list, i)
                        break
                    end
                end
                if #list == 0 then
                    listeners[ownerModId] = nil
                end
            end
        end

        --[[ @summary Read claim deposits for a region/city as a frozen copy. ]]
        function facade.getClaimDeposits(regionId, cityId)
            assertHandleActive()
            local regions = host.regions
            if type(regions) == "table" and type(regions.getClaimDeposits) == "function" then
                local ok, deposits = pcall(regions.getClaimDeposits, ownerModId, regionId, cityId)
                if ok and deposits ~= nil then
                    return deepCopyFreeze(deposits)
                end
                return nil
            end
            local mods = host.mods
            if type(mods) == "table" and type(mods.getRegionClaimDeposits) == "function" then
                local ok, deposits = pcall(mods.getRegionClaimDeposits, ownerModId, regionId, cityId)
                if ok and deposits ~= nil then
                    return deepCopyFreeze(deposits)
                end
            end
            return nil
        end

        facade.activationClass = activationClass
        return table.freeze(facade)
    end

    --[[ @summary Poll reload status for all subscribed mods and notify on change. ]]
    local function pollReloadStatus()
        assertRunning()
        local subscribed = {}
        for modId in pairs(listeners) do
            subscribed[#subscribed + 1] = modId
        end
        for _, modId in ipairs(subscribed) do
            local bucket = listeners[modId]
            if bucket ~= nil then
                local status = readStatus(modId)
                local signature = statusSignature(status)
                local previous = lastSignatures[modId]
                if previous == nil and status == nil then
                    lastSignatures[modId] = signature
                elseif previous ~= signature then
                    lastSignatures[modId] = signature
                    local frozen = deepCopyFreeze(status)
                    local snapshot = table.clone(bucket)
                    for _, callback in ipairs(snapshot) do
                        pcall(callback, frozen)
                    end
                end
            end
        end
    end

    --[[ @summary Revoke a mod's handles and clear its listener state. ]]
    local function revokeMod(modId)
        assertRunning()
        if type(modId) ~= "string" or modId == "" then
            return
        end
        generations[modId] = nil
        listeners[modId] = nil
        lastSignatures[modId] = nil
    end

    --[[ @summary Stop the service and retire all handles. ]]
    local function stop()
        stopped = true
        generations = {}
        listeners = {}
        lastSignatures = {}
    end

    return table.freeze({
        forMod = forMod,
        activationClass = activationClass,
        pollReloadStatus = pollReloadStatus,
        revokeMod = revokeMod,
        stop = stop,
    })
end

return table.freeze(exports)
