-- Developer Tools registry for Simoder-Base's dynamic Development tab.
-- The Development tab is displayed in Mods UI if and only if at least one active
-- mod registers an entry here (or an active dev_ui script overlay is enabled).

local exports = {}

exports.create = function()
    local stopped = false
    local entries = {} -- [fullId] = { fullId, ownerModId, ownerModName, ownerGeneration, id, title, description, buttonLabel, badge, onActivate }
    local rev = 0
    local preparing = nil

    local function ensureRunning()
        if stopped then error("DEV_TOOLS_STOPPED", 0) end
    end

    local function list()
        local out = {}
        for _, item in pairs(entries) do
            table.insert(out, {
                fullId = item.fullId,
                ownerModId = item.ownerModId,
                ownerModName = item.ownerModName,
                id = item.id,
                title = item.title,
                description = item.description,
                buttonLabel = item.buttonLabel,
                badge = item.badge,
            })
        end
        table.sort(out, function(a, b)
            return a.fullId < b.fullId
        end)
        return out
    end

    local function invoke(fullId)
        if preparing then return false end
        local item = entries[fullId]
        if not item or type(item.onActivate) ~= "function" then
            return false
        end
        local ok, err = pcall(item.onActivate)
        return ok
    end

    local function revokeMod(modId)
        local removed = 0
        for fullId, item in pairs(entries) do
            if item.ownerModId == modId then
                entries[fullId] = nil
                removed += 1
            end
        end
        if removed > 0 then
            rev += 1
        end
        return removed
    end

    local function forMod(ownerModId, ownerModName, ownerGeneration)
        ensureRunning()
        local safeName = (type(ownerModName) == "string" and #ownerModName > 0) and ownerModName or ownerModId
        return table.freeze({
            register = function(spec, onActivate)
                ensureRunning()
                if type(spec) ~= "table" or type(spec.id) ~= "string" or #spec.id == 0 then
                    error("DEV_TOOL_ID_REQUIRED", 0)
                end
                local fullId = ownerModId .. "." .. spec.id
                entries[fullId] = {
                    fullId = fullId,
                    ownerModId = ownerModId,
                    ownerModName = safeName,
                    ownerGeneration = ownerGeneration,
                    id = spec.id,
                    title = tostring(spec.title or spec.id),
                    description = tostring(spec.description or ""),
                    buttonLabel = tostring(spec.buttonLabel or "Open"),
                    badge = type(spec.badge) == "string" and spec.badge or nil,
                    onActivate = type(onActivate) == "function" and onActivate or spec.onActivate,
                }
                rev += 1
                return fullId
            end,
            unregister = function(id)
                ensureRunning()
                local fullId = ownerModId .. "." .. tostring(id or "")
                if entries[fullId] then
                    entries[fullId] = nil
                    rev += 1
                    return true
                end
                return false
            end,
        })
    end

    return table.freeze({
        forMod = forMod,
        --[[ @summary Stage a replacement developer-tool registration set for one mod. ]]
        beginReload = function(modId)
            ensureRunning()
            if preparing then error("DEV_TOOL_RELOAD_IN_PROGRESS", 0) end
            local previous, previousRevision = entries, rev
            entries = table.clone(entries)
            revokeMod(modId)
            local token = {}
            preparing = token
            return function(commit)
                if preparing ~= token then error("DEV_TOOL_RELOAD_TOKEN_EXPIRED", 0) end
                preparing = nil
                if not commit then entries, rev = previous, previousRevision end
            end
        end,
        list = list,
        invoke = invoke,
        revision = function() return rev end,
        revokeMod = revokeMod,
        stop = function()
            stopped = true
            entries = {}
            preparing = nil
        end,
    })
end

return table.freeze(exports)
