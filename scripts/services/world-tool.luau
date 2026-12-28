--[[ @summary Mod-agnostic 3D world-space pointer tool service wrapping host.worldPointer. ]]

local exports = {}

exports.create = function(host)
    local native = (type(host) == "table" and type(host.worldPointer) == "table") and host.worldPointer or nil
    local activeOwner = nil
    local activeToolId = nil
    local activeHandler = nil

    local function syncNative(owner, active)
        if native and type(native.setActive) == "function" then
            pcall(native.setActive, owner, active == true)
        end
    end

    local function deactivateOwner(owner, toolId)
        if activeOwner ~= owner then
            return false
        end
        if toolId ~= nil and activeToolId ~= toolId then
            return false
        end
        activeOwner = nil
        activeToolId = nil
        activeHandler = nil
        syncNative(owner, false)
        return true
    end

    local function activateOwner(owner, toolId, handler)
        if type(toolId) ~= "string" or #toolId == 0 or type(handler) ~= "function" then
            return false, "WORLD_TOOL_INVALID_ARGS"
        end
        if activeOwner ~= nil and activeOwner ~= owner then
            syncNative(activeOwner, false)
        end
        activeOwner = owner
        activeToolId = toolId
        activeHandler = handler
        syncNative(owner, true)
        return true
    end

    local function poll()
        if not native or type(native.pollEvents) ~= "function" then
            return 0
        end
        local ok, events = pcall(native.pollEvents)
        if not ok or type(events) ~= "table" then
            return 0
        end
        local handler = activeHandler
        if type(handler) ~= "function" then
            return 0
        end
        local count = 0
        for _, ev in ipairs(events) do
            count += 1
            local callOk, callErr = pcall(handler, ev)
            if not callOk then
                print("[world-tool] handler error (" .. tostring(activeOwner) .. ":" .. tostring(activeToolId) .. "): " .. tostring(callErr))
            end
        end
        return count
    end

    local function revokeMod(owner)
        if activeOwner == owner then
            activeOwner = nil
            activeToolId = nil
            activeHandler = nil
        end
        if native and type(native.clearOwner) == "function" then
            pcall(native.clearOwner, owner)
        end
    end

    local function stop()
        activeOwner = nil
        activeToolId = nil
        activeHandler = nil
        if native and type(native.clearAll) == "function" then
            pcall(native.clearAll)
        end
    end

    local function forMod(modId, _generation)
        local owner = tostring(modId or "")
        return table.freeze({
            version = 1,
            activate = function(toolId, handler)
                return activateOwner(owner, toolId, handler)
            end,
            deactivate = function(toolId)
                return deactivateOwner(owner, toolId)
            end,
            isActive = function(toolId)
                return activeOwner == owner and (toolId == nil or activeToolId == toolId)
            end,
        })
    end

    return table.freeze({
        version = 1,
        forMod = forMod,
        poll = poll,
        revokeMod = revokeMod,
        stop = stop,
    })
end

return table.freeze(exports)
