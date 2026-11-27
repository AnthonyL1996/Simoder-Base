-- Dispatches registered Luau mod keybind callbacks cleanly and revokes on unload.

local exports = {}

exports.create = function()
    local callbacks = {} -- [modId] = { [actionId] = fn }

    return table.freeze({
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
        end,
    })
end

return table.freeze(exports)
