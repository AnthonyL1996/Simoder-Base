-- Universal cross-mod public interface broker for Simoder-Base.
-- Any mod/library can export an interface under its modId; other mods can query
-- availability or subscribe via whenAvailable without modifying Simoder-Base.

local exports = {}

exports.create = function()
    local stopped = false
    local exported = {} -- [modId] = { ownerGeneration, methods }
    local waiters = {} -- array of { callerModId, callerName, callerGeneration, targetModId, cb }
    local revokeListeners = {} -- array of { callerModId, cb }

    local function ensureRunning()
        if stopped then error("MOD_INTERFACES_STOPPED", 0) end
    end

    local function buildProxy(targetModId, callerModId, callerName, callerGeneration)
        local entry = exported[targetModId]
        if not entry then return nil end
        local callerInfo = table.freeze({
            modId = callerModId,
            modName = callerName,
            generation = callerGeneration,
        })
        local proxy = {}
        for k, v in pairs(entry.methods) do
            if type(v) == "function" then
                local fn = v
                proxy[k] = function(...)
                    local args = table.pack(...)
                    args[args.n + 1] = callerInfo
                    return fn(table.unpack(args, 1, args.n + 1))
                end
            else
                proxy[k] = v
            end
        end
        return table.freeze(proxy)
    end

    local function notifyWaiters(targetModId)
        local snapshot = {}
        for _, w in ipairs(waiters) do
            if w.targetModId == targetModId then
                table.insert(snapshot, w)
            end
        end
        for _, w in ipairs(snapshot) do
            local proxy = buildProxy(targetModId, w.callerModId, w.callerName, w.callerGeneration)
            if proxy then
                pcall(w.cb, proxy)
            end
        end
    end

    local function revokeMod(modId)
        local hadExport = exported[modId] ~= nil
        exported[modId] = nil

        local nextWaiters = {}
        for _, w in ipairs(waiters) do
            if w.callerModId ~= modId then
                table.insert(nextWaiters, w)
            end
        end
        waiters = nextWaiters

        local nextListeners = {}
        for _, l in ipairs(revokeListeners) do
            if l.callerModId ~= modId then
                table.insert(nextListeners, l)
            end
        end
        revokeListeners = nextListeners

        if hadExport or type(modId) == "string" then
            for _, l in ipairs(revokeListeners) do
                pcall(l.cb, modId)
            end
        end
    end

    local function forMod(callerModId, callerModName, callerGeneration)
        ensureRunning()
        local safeName = (type(callerModName) == "string" and #callerModName > 0) and callerModName or callerModId
        return table.freeze({
            export = function(methods)
                ensureRunning()
                if type(methods) ~= "table" then
                    error("INTERFACE_EXPORT_TABLE_REQUIRED", 0)
                end
                local copy = {}
                for k, v in pairs(methods) do
                    if type(k) == "string" then
                        copy[k] = v
                    end
                end
                exported[callerModId] = {
                    ownerGeneration = callerGeneration,
                    methods = table.freeze(copy),
                }
                notifyWaiters(callerModId)
                return true
            end,
            isAvailable = function(targetModId)
                ensureRunning()
                return type(targetModId) == "string" and exported[targetModId] ~= nil
            end,
            get = function(targetModId)
                ensureRunning()
                if type(targetModId) ~= "string" then return nil end
                return buildProxy(targetModId, callerModId, safeName, callerGeneration)
            end,
            whenAvailable = function(targetModId, cb)
                ensureRunning()
                if type(targetModId) ~= "string" or type(cb) ~= "function" then
                    error("INTERFACE_WHEN_AVAILABLE_INVALID", 0)
                end
                table.insert(waiters, {
                    callerModId = callerModId,
                    callerName = safeName,
                    callerGeneration = callerGeneration,
                    targetModId = targetModId,
                    cb = cb,
                })
                local existing = buildProxy(targetModId, callerModId, safeName, callerGeneration)
                if existing then
                    pcall(cb, existing)
                end
            end,
            onModRevoked = function(cb)
                ensureRunning()
                if type(cb) ~= "function" then
                    error("INTERFACE_REVOKE_CALLBACK_INVALID", 0)
                end
                table.insert(revokeListeners, {
                    callerModId = callerModId,
                    cb = cb,
                })
            end,
        })
    end

    return table.freeze({
        forMod = forMod,
        revokeMod = revokeMod,
        stop = function()
            stopped = true
            exported = {}
            waiters = {}
            revokeListeners = {}
        end,
    })
end

return table.freeze(exports)
