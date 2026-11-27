-- Standalone non-modal OS application window manager for Simoder-Base.
-- Bridges declarative UiKit node trees from mods to host.windows (AppWindowHost).

local exports = {}

exports.create = function(host)
    local hostWin = (type(host) == "table" and type(host.windows) == "table") and host.windows or nil
    local stopped = false
    local rev = 0
    local windows = {} -- [fullId] = { ownerModId, handler }

    local function ensureRunning()
        if stopped then error("WINDOW_MANAGER_STOPPED", 0) end
    end

    local function fullWindowId(ownerModId, localId)
        local prefix = ownerModId .. "."
        if string.sub(localId, 1, #prefix) == prefix then
            return localId
        end
        return prefix .. localId
    end

    local function openWindow(ownerModId, ownerGeneration, spec, handlerFn)
        ensureRunning()
        if type(spec) ~= "table" or type(spec.id) ~= "string" or #spec.id == 0 then
            error("WINDOW_ID_REQUIRED", 0)
        end
        if type(spec.node) ~= "table" then
            error("WINDOW_NODE_REQUIRED", 0)
        end
        local wid = fullWindowId(ownerModId, spec.id)
        rev += 1
        windows[wid] = {
            ownerModId = ownerModId,
            handler = type(handlerFn) == "function" and handlerFn or nil,
        }
        if hostWin and type(hostWin.open) == "function" then
            hostWin.open({
                windowId = wid,
                ownerModId = ownerModId,
                ownerGeneration = ownerGeneration,
                title = tostring(spec.title or spec.id),
                width = tonumber(spec.width) or 960,
                height = tonumber(spec.height) or 640,
                minWidth = tonumber(spec.minWidth) or 520,
                minHeight = tonumber(spec.minHeight) or 340,
                revision = rev,
                node = spec.node,
            })
        end
        return wid
    end

    local function closeWindow(ownerModId, localId)
        ensureRunning()
        local wid = fullWindowId(ownerModId, tostring(localId or ""))
        if windows[wid] and windows[wid].ownerModId == ownerModId then
            windows[wid] = nil
            if hostWin and type(hostWin.close) == "function" then
                hostWin.close(ownerModId, wid)
            end
            return true
        end
        return false
    end

    local function revokeMod(modId)
        for wid, entry in pairs(windows) do
            if entry.ownerModId == modId then
                windows[wid] = nil
            end
        end
        if hostWin and type(hostWin.closeMod) == "function" then
            pcall(hostWin.closeMod, modId)
        end
    end

    local function pollAndDispatch()
        if stopped or not hostWin or type(hostWin.pollEvents) ~= "function" then
            return 0
        end
        local events = hostWin.pollEvents()
        if type(events) ~= "table" then return 0 end
        local dispatched = 0
        for _, ev in ipairs(events) do
            if type(ev) == "table" and type(ev.windowId) == "string" then
                local entry = windows[ev.windowId]
                if ev.action == "window_closed" then
                    windows[ev.windowId] = nil
                end
                if entry and type(entry.handler) == "function" then
                    pcall(entry.handler, ev)
                    dispatched += 1
                end
            end
        end
        return dispatched
    end

    local function forMod(ownerModId, ownerGeneration)
        ensureRunning()
        return table.freeze({
            open = function(spec, handlerFn)
                return openWindow(ownerModId, ownerGeneration, spec, handlerFn)
            end,
            close = function(id)
                return closeWindow(ownerModId, id)
            end,
            isOpen = function(id)
                local wid = fullWindowId(ownerModId, tostring(id or ""))
                return windows[wid] ~= nil
            end,
        })
    end

    return table.freeze({
        forMod = forMod,
        pollAndDispatch = pollAndDispatch,
        revokeMod = revokeMod,
        stop = function()
            stopped = true
            for wid, entry in pairs(windows) do
                if hostWin and type(hostWin.close) == "function" then
                    pcall(hostWin.close, entry.ownerModId, wid)
                end
            end
            windows = {}
        end,
    })
end

return table.freeze(exports)
