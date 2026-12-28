-- Per-mod isolated ModSettings manager delegating persistence to host.settings.
local exports = {}

--[[ @summary Deep-copy a value safely, preserving tables without sharing references. ]]
local function deepCopy(value, seen)
    if type(value) ~= "table" then
        return value
    end
    seen = seen or {}
    if seen[value] then
        return seen[value]
    end
    local copy = {}
    seen[value] = copy
    for key, item in pairs(value) do
        copy[deepCopy(key, seen)] = deepCopy(item, seen)
    end
    return copy
end

--[[ @summary Overlay persisted values onto a fresh copy of default settings. ]]
local function overlay(defaults, values)
    local merged = deepCopy(defaults)
    for key, item in pairs(values) do
        if type(item) == "table" and type(merged[key]) == "table" then
            merged[key] = overlay(merged[key], item)
        else
            merged[key] = deepCopy(item)
        end
    end
    return merged
end

--[[ @summary Create the per-mod settings service bound to a host. ]]
function exports.create(host)
    host = type(host) == "table" and host or {}
    local activeGenerations = {}
    local listeners = {}
    local stopped = false

    local function isRetired(ownerModId, ownerGeneration)
        return activeGenerations[ownerModId] ~= ownerGeneration
    end

    local function notify(ownerModId, kind, payload)
        local scoped = listeners[ownerModId]
        if scoped == nil then
            return
        end
        local snapshot = table.clone(scoped)
        for _, callback in ipairs(snapshot) do
            pcall(callback, kind, deepCopy(payload))
        end
    end

    --[[ @summary Create a frozen settings handle scoped to one mod generation. ]]
    local function forMod(ownerModId, ownerGeneration)
        if stopped then
            error("MOD_SETTINGS_STOPPED", 0)
        end
        if type(ownerModId) ~= "string" or ownerModId == "" then
            error("MOD_SETTINGS_MOD_ID_REQUIRED", 0)
        end
        if ownerGeneration == nil then
            ownerGeneration = 1
        end
        if type(ownerGeneration) ~= "number" or ownerGeneration < 1 or ownerGeneration % 1 ~= 0 then
            error("MOD_SETTINGS_GENERATION_INVALID", 0)
        end
        local current = activeGenerations[ownerModId]
        if current == nil or ownerGeneration > current then
            activeGenerations[ownerModId] = ownerGeneration
            if current ~= nil then
                listeners[ownerModId] = nil
            end
        elseif ownerGeneration < current then
            error("MOD_SETTINGS_GENERATION_RETIRED", 0)
        end

        local function guard()
            if stopped then
                error("MOD_SETTINGS_STOPPED", 0)
            end
            if isRetired(ownerModId, ownerGeneration) then
                error("MOD_SETTINGS_GENERATION_RETIRED", 0)
            end
        end

        --[[ @summary Read this mod's persisted settings table. ]]
        local function get()
            guard()
            local settings = host.settings
            if type(settings) ~= "table" or type(settings.get) ~= "function" then
                return nil, "settings-unavailable"
            end
            local values, err = settings.get(ownerModId)
            if err ~= nil then
                return nil, err
            end
            return deepCopy(values), nil
        end

        --[[ @summary Replace this mod's persisted settings table. ]]
        local function set(values)
            guard()
            if type(values) ~= "table" then
                return nil, "settings-table-required"
            end
            local settings = host.settings
            if type(settings) ~= "table" or type(settings.set) ~= "function" then
                return nil, "settings-unavailable"
            end
            local snapshot = deepCopy(values)
            local ok, err = settings.set(ownerModId, snapshot)
            if err == nil and ok ~= nil and ok ~= false then
                notify(ownerModId, "set", snapshot)
            end
            return ok, err
        end

        --[[ @summary Patch this mod's persisted settings table and return the merged copy. ]]
        local function patch(values)
            guard()
            if type(values) ~= "table" then
                return nil, "settings-table-required"
            end
            local settings = host.settings
            if type(settings) ~= "table" or type(settings.patch) ~= "function" then
                return nil, "settings-unavailable"
            end
            local merged, err = settings.patch(ownerModId, deepCopy(values))
            if err ~= nil then
                return nil, err
            end
            local out = deepCopy(merged)
            if out ~= nil then
                notify(ownerModId, "patch", out)
            end
            return out, nil
        end

        --[[ @summary Reset this mod's persisted settings table to empty. ]]
        local function reset()
            guard()
            local settings = host.settings
            if type(settings) ~= "table" or type(settings.reset) ~= "function" then
                return nil, "settings-unavailable"
            end
            local ok, err = settings.reset(ownerModId)
            if err == nil and ok ~= nil and ok ~= false then
                notify(ownerModId, "reset", {})
            end
            return ok, err
        end

        --[[ @summary Read persisted settings overlaid onto defaults without mutating storage. ]]
        local function getWithDefaults(defaults)
            guard()
            if type(defaults) ~= "table" then
                return nil, "defaults-table-required"
            end
            local values, err = get()
            if err ~= nil then
                return nil, err
            end
            return overlay(defaults, type(values) == "table" and values or {}), nil
        end

        --[[ @summary Subscribe to own-mod settings mutations (set/patch/reset). ]]
        local function onChanged(callback)
            guard()
            if type(callback) ~= "function" then
                error("MOD_SETTINGS_CALLBACK_INVALID", 0)
            end
            local scoped = listeners[ownerModId]
            if scoped == nil then
                scoped = {}
                listeners[ownerModId] = scoped
            end
            table.insert(scoped, callback)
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
                for index = #list, 1, -1 do
                    if list[index] == callback then
                        table.remove(list, index)
                        break
                    end
                end
                if #list == 0 then
                    listeners[ownerModId] = nil
                end
            end
        end

        return table.freeze({
            version = 1,
            get = get,
            set = set,
            patch = patch,
            reset = reset,
            getWithDefaults = getWithDefaults,
            onChanged = onChanged,
        })
    end

    --[[ @summary Retire all handles and listeners for a mod. ]]
    local function revokeMod(modId)
        if type(modId) == "string" then
            activeGenerations[modId] = nil
            listeners[modId] = nil
        end
    end

    --[[ @summary Stop the service, retiring every handle. ]]
    local function stop()
        stopped = true
        table.clear(activeGenerations)
        table.clear(listeners)
    end

    return table.freeze({
        forMod = forMod,
        revokeMod = revokeMod,
        stop = stop,
    })
end

return table.freeze(exports)
