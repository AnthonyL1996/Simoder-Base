-- Dispatches registered Luau mod keybind callbacks cleanly and revokes on unload.

local exports = {}

exports.create = function()
    local callbacks = {} -- [modId] = { [actionId] = fn }
    local preparing = nil

    return table.freeze({
        --[[ @summary Replace one owner's callbacks or restore them intact on rollback. ]]
        beginReload = function(modId)
            if preparing then error("KEYBIND_RELOAD_IN_PROGRESS", 0) end
            local previous = callbacks[modId]
            local token = {}
            preparing = token
            callbacks[modId] = nil
            return function(commit)
                if preparing ~= token then error("KEYBIND_RELOAD_TOKEN_EXPIRED", 0) end
                preparing = nil
                if not commit then callbacks[modId] = previous end
            end
        end,
        register = function(modId, actionId, cb)
            if type(modId) ~= "string" or type(actionId) ~= "string" or type(cb) ~= "function" then
                return
            end
            if not callbacks[modId] then
                callbacks[modId] = {}
            end
            callbacks[modId][actionId] = cb
        end,
        dispatch = function(modId, actionId)
            if preparing then return false end
            local modMap = callbacks[modId]
            if not modMap then return false end
            local fn = modMap[actionId]
            if type(fn) ~= "function" then return false end
            local ok = pcall(fn)
            return ok
        end,
        revokeMod = function(modId)
            callbacks[modId] = nil
        end,
        stop = function()
            callbacks = {}
            preparing = nil
        end,
    })
end

return table.freeze(exports)
