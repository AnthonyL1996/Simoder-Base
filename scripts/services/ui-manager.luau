-- Compositional multi-mod declarative UI patch manager for Simoder-Base.
-- Allows multiple mods (including Simoder-Base's own mods-ui) to contribute
-- patches to the same game view and slot safely with deterministic ordering,
-- replace_slot conflict detection, owner generation revocation, and safe event routing.

local UiKit = require("../lib/ui-kit")

local exports = {}

local VALID_OPS = {
    append = true,
    prepend = true,
    insert_before = true,
    insert_after = true,
    replace_slot = true,
    modify_props = true,
}

local VALID_KINDS = {
    button = true,
    panel = true,
    modal = true,
    row = true,
    text = true,
    badge = true,
    toggle = true,
    divider = true,
    input = true,
    select = true,
    slider = true,
    checkbox = true,
    tabs = true,
    tab = true,
    progress = true,
    keybind = true,
    window = true,
    hud_dock = true,
    toolbar_button = true,
    icon = true,
    icon_button = true,
    split_view = true,
    preview_stage = true,
    game_layout = true,
}

local FORBIDDEN_KEYS = {
    html = true,
    innerHTML = true,
    outerHTML = true,
    script = true,
    js = true,
    onclick = true,
    onClick = true,
    style = true,
}

local MAX_NODE_DEPTH = 16
local MAX_NODES_PER_PATCH = 1024
local MAX_TEXT_LEN = 4096
local MAX_CLASS_NAME_LEN = 256
local MAX_SELECT_OPTIONS = 128

local function sanitizeOptionalInt(value, fieldName)
    if value == nil then
        return nil
    end
    if type(value) ~= "number" or math.floor(value) ~= value then
        error("UI_INVALID_INT_" .. string.upper(fieldName), 0)
    end
    return value
end

local function sanitizeOptionalBool(value, fieldName)
    if value == nil then
        return nil
    end
    if type(value) ~= "boolean" then
        error("UI_INVALID_BOOL_" .. string.upper(fieldName), 0)
    end
    return value
end

local function sanitizeOptionalClassName(value)
    if value == nil then
        return nil
    end
    if type(value) ~= "string" or #value > MAX_CLASS_NAME_LEN or string.find(value, "[^%w _%-]") ~= nil then
        error("UI_INVALID_CLASS_NAME", 0)
    end
    return value
end

local function assertNonEmptyString(value, errCode)
    if type(value) ~= "string" or #value == 0 or #value > 128 then
        error(errCode, 0)
    end
end

local function sanitizeOptionalText(value, fieldName)
    if value == nil then
        return nil
    end
    if type(value) ~= "string" or #value > MAX_TEXT_LEN then
        error("UI_INVALID_TEXT_" .. string.upper(fieldName), 0)
    end
    return value
end

local function sanitizeNode(node, depth, counter)
    if type(node) ~= "table" then
        error("UI_INVALID_NODE", 0)
    end
    if depth > MAX_NODE_DEPTH then
        error("UI_NODE_DEPTH_EXCEEDED", 0)
    end
    counter.count += 1
    if counter.count > MAX_NODES_PER_PATCH then
        error("UI_NODE_COUNT_EXCEEDED", 0)
    end
    for k, _ in node do
        if FORBIDDEN_KEYS[k] then
            error("UI_FORBIDDEN_RAW_KEY:" .. tostring(k), 0)
        end
    end
    local kind = node.kind
    if type(kind) ~= "string" or not VALID_KINDS[kind] then
        error("UI_UNKNOWN_NODE_KIND:" .. tostring(kind), 0)
    end
    local clean = {
        kind = kind,
        id = sanitizeOptionalText(node.id, "id"),
        label = sanitizeOptionalText(node.label, "label"),
        text = sanitizeOptionalText(node.text, "text"),
        badge = sanitizeOptionalText(node.badge, "badge"),
        action = sanitizeOptionalText(node.action, "action"),
        tone = sanitizeOptionalText(node.tone, "tone"),
        value = sanitizeOptionalText(node.value, "value"),
        placeholder = sanitizeOptionalText(node.placeholder, "placeholder"),
        source = sanitizeOptionalText(node.source, "source"),
        min = sanitizeOptionalInt(node.min, "min"),
        max = sanitizeOptionalInt(node.max, "max"),
        step = sanitizeOptionalInt(node.step, "step"),
        className = sanitizeOptionalClassName(node.className),
        tooltip = sanitizeOptionalText(node.tooltip, "tooltip"),
        icon = sanitizeOptionalText(node.icon, "icon"),
        variant = sanitizeOptionalText(node.variant, "variant"),
        shape = sanitizeOptionalText(node.shape, "shape"),
        size = sanitizeOptionalText(node.size, "size"),
        placement = sanitizeOptionalText(node.placement, "placement"),
        closable = sanitizeOptionalBool(node.closable, "closable"),
        minimizable = sanitizeOptionalBool(node.minimizable, "minimizable"),
        defaultX = sanitizeOptionalInt(node.defaultX, "default_x"),
        defaultY = sanitizeOptionalInt(node.defaultY, "default_y"),
        width = sanitizeOptionalInt(node.width, "width"),
        height = sanitizeOptionalInt(node.height, "height"),
        visible = sanitizeOptionalBool(node.visible, "visible"),
        disabled = node.disabled == true,
        options = {},
        children = {},
    }
    if node.anchor ~= nil then
        local anchor = node.anchor
        if type(anchor) ~= "table" or type(anchor.target) ~= "number" or anchor.target <= 0
            or anchor.target ~= math.floor(anchor.target) or anchor.placement ~= "after"
            or anchor.align ~= "center" or type(anchor.gap) ~= "number"
            or anchor.gap < 0 or anchor.gap > 256 or anchor.gap ~= math.floor(anchor.gap) then
            error("UI_INVALID_ANCHOR", 0)
        end
        clean.anchor = { target = anchor.target, placement = anchor.placement, gap = anchor.gap, align = anchor.align }
    end
    if clean.min ~= nil and clean.max ~= nil and clean.min > clean.max then
        error("UI_INVALID_RANGE", 0)
    end
    if clean.step ~= nil and clean.step <= 0 then
        error("UI_INVALID_STEP", 0)
    end
    if node.checked ~= nil then
        if type(node.checked) ~= "boolean" then
            error("UI_INVALID_CHECKED", 0)
        end
        clean.checked = node.checked
    end
    if node.options ~= nil then
        if type(node.options) ~= "table" then
            error("UI_INVALID_OPTIONS", 0)
        end
        for i, opt in ipairs(node.options) do
            if i > MAX_SELECT_OPTIONS then
                error("UI_TOO_MANY_OPTIONS", 0)
            end
            if type(opt) ~= "table" then
                error("UI_INVALID_OPTION", 0)
            end
            for k, _ in opt do
                if FORBIDDEN_KEYS[k] then
                    error("UI_FORBIDDEN_RAW_KEY:" .. tostring(k), 0)
                end
            end
            local optVal = sanitizeOptionalText(opt.value, "option_value")
            if optVal == nil then
                error("UI_OPTION_VALUE_REQUIRED", 0)
            end
            local optLbl = sanitizeOptionalText(opt.label, "option_label") or optVal
            clean.options[i] = { value = optVal, label = optLbl }
        end
    end
    if node.drawable ~= nil then
        if type(node.drawable) ~= "table" then
            error("UI_INVALID_DRAWABLE", 0)
        end
        local drKind = node.drawable.kind
        if drKind ~= "css" and drKind ~= "nine_slice" and drKind ~= "image" then
            error("UI_INVALID_DRAWABLE_KIND", 0)
        end
        if type(node.drawable.states) ~= "table" or #node.drawable.states == 0 or #node.drawable.states > 8 then
            error("UI_INVALID_DRAWABLE_STATES", 0)
        end
        local cleanStates = {}
        for i, st in ipairs(node.drawable.states) do
            cleanStates[i] = sanitizeOptionalText(st, "drawable_state") or ""
        end
        clean.drawable = {
            kind = drKind,
            states = cleanStates,
            borderWidth = sanitizeOptionalInt(node.drawable.borderWidth, "border_width"),
        }
    end
    if node.children ~= nil then
        if type(node.children) ~= "table" then
            error("UI_INVALID_CHILDREN", 0)
        end
        for i, child in ipairs(node.children) do
            clean.children[i] = sanitizeNode(child, depth + 1, counter)
        end
    end
    return clean
end

local function cloneObservation(obs)
    local views = {}
    if type(obs) == "table" and type(obs.activeViews) == "table" then
        for i, view in ipairs(obs.activeViews) do
            views[i] = tostring(view)
        end
    end
    return {
        phase = (type(obs) == "table" and type(obs.phase) == "string" and obs.phase) or "cold",
        activeViews = views,
        locale = (type(obs) == "table" and type(obs.locale) == "string" and #obs.locale > 0 and obs.locale) or "en-us",
    }
end

local function namespacedId(ownerModId, patchId)
    local prefix = ownerModId .. "."
    if string.sub(patchId, 1, #prefix) == prefix then
        return patchId
    end
    return prefix .. patchId
end

exports.create = function(host, registry)
    local hostUi = (type(host) == "table" and type(host.ui) == "table") and host.ui or nil
    local stopped = false
    local revision = 0
    local patches = {}
    local handlers = {}
    local dirty = false
    local conflicts = {}
    local observation = {
        phase = "cold",
        activeViews = {},
        locale = "en-us",
    }

    local function ensureRunning()
        if stopped then
            error("UI_MANAGER_STOPPED", 0)
        end
    end

    local function composeSorted()
        local list = {}
        for _, patch in patches do
            table.insert(list, patch)
        end
        table.sort(list, function(a, b)
            if a.view ~= b.view then return a.view < b.view end
            if a.slot ~= b.slot then return a.slot < b.slot end
            if a.priority ~= b.priority then return a.priority < b.priority end
            if a.ownerModId ~= b.ownerModId then return a.ownerModId < b.ownerModId end
            return a.patchId < b.patchId
        end)

        local winners = {}
        local composed = {}
        local detected = {}
        for _, patch in ipairs(list) do
            if patch.op == "replace_slot" then
                local targetKey = patch.target or "__default__"
                local key = patch.view .. "\0" .. patch.slot .. "\0" .. targetKey
                local winner = winners[key]
                if winner then
                    table.insert(detected, {
                        view = patch.view,
                        slot = patch.slot,
                        target = targetKey,
                        winnerPatchId = winner,
                        loserPatchId = patch.patchId,
                    })
                else
                    winners[key] = patch.patchId
                    table.insert(composed, patch)
                end
            else
                table.insert(composed, patch)
            end
        end
        conflicts = detected
        return composed
    end

    local function commitIfDirty()
        if not dirty then
            return revision
        end
        local composed = composeSorted()
        if hostUi and type(hostUi.commitPatches) == "function" then
            hostUi.commitPatches(revision, composed)
        end
        dirty = false
        return revision
    end

    local function registerPatch(descriptor, handlerFn)
        ensureRunning()
        if type(descriptor) ~= "table" then
            error("UI_INVALID_DESCRIPTOR", 0)
        end
        assertNonEmptyString(descriptor.ownerModId, "UI_INVALID_OWNER_MOD_ID")
        local gen = descriptor.ownerGeneration
        if type(gen) ~= "number" or gen < 1 or math.floor(gen) ~= gen then
            error("UI_INVALID_OWNER_GENERATION", 0)
        end
        assertNonEmptyString(descriptor.patchId, "UI_INVALID_PATCH_ID")
        assertNonEmptyString(descriptor.view, "UI_INVALID_VIEW")
        assertNonEmptyString(descriptor.slot, "UI_INVALID_SLOT")

        local op = descriptor.op or "append"
        if type(op) ~= "string" or not VALID_OPS[op] then
            error("UI_UNKNOWN_OP:" .. tostring(op), 0)
        end
        local priority = descriptor.priority or 0
        if type(priority) ~= "number" or math.floor(priority) ~= priority then
            error("UI_INVALID_PRIORITY", 0)
        end
        local target = nil
        if descriptor.target ~= nil then
            assertNonEmptyString(descriptor.target, "UI_INVALID_TARGET")
            target = descriptor.target
        end

        local rawExisting = patches[descriptor.patchId]
        if rawExisting and rawExisting.ownerModId ~= descriptor.ownerModId then
            error("UI_PATCH_ID_COLLISION:" .. tostring(descriptor.patchId), 0)
        end

        local fullId = namespacedId(descriptor.ownerModId, descriptor.patchId)
        local existing = patches[fullId]
        if existing and existing.ownerModId ~= descriptor.ownerModId then
            error("UI_PATCH_ID_COLLISION:" .. fullId, 0)
        end

        local cleanNode = sanitizeNode(descriptor.node, 0, { count = 0 })
        patches[fullId] = {
            patchId = fullId,
            ownerModId = descriptor.ownerModId,
            ownerGeneration = gen,
            view = descriptor.view,
            slot = descriptor.slot,
            op = op,
            target = target,
            priority = priority,
            node = cleanNode,
        }
        if type(handlerFn) == "function" then
            handlers[fullId] = handlerFn
        elseif handlerFn == false then
            handlers[fullId] = nil
        end
        revision += 1
        dirty = true
        return revision, fullId
    end

    local function updatePatch(ownerModId, ownerGeneration, patchId, node, priority)
        ensureRunning()
        assertNonEmptyString(ownerModId, "UI_INVALID_OWNER_MOD_ID")
        assertNonEmptyString(patchId, "UI_INVALID_PATCH_ID")
        local fullId = namespacedId(ownerModId, patchId)
        local existing = patches[fullId]
        if not existing then
            error("UI_UNKNOWN_PATCH:" .. fullId, 0)
        end
        if existing.ownerModId ~= ownerModId or existing.ownerGeneration ~= ownerGeneration then
            error("UI_UNAUTHORIZED_PATCH_UPDATE:" .. fullId, 0)
        end
        existing.node = sanitizeNode(node, 0, { count = 0 })
        if priority ~= nil then
            if type(priority) ~= "number" or math.floor(priority) ~= priority then
                error("UI_INVALID_PRIORITY", 0)
            end
            existing.priority = priority
        end
        revision += 1
        dirty = true
        return revision
    end

    local function removePatch(ownerModId, patchId)
        ensureRunning()
        assertNonEmptyString(ownerModId, "UI_INVALID_OWNER_MOD_ID")
        assertNonEmptyString(patchId, "UI_INVALID_PATCH_ID")
        local fullId = namespacedId(ownerModId, patchId)
        local existing = patches[fullId]
        if existing and existing.ownerModId == ownerModId then
            patches[fullId] = nil
            handlers[fullId] = nil
            revision += 1
            dirty = true
            return true
        end
        return false
    end

    local function revokeOwnerGeneration(ownerModId, ownerGeneration)
        ensureRunning()
        assertNonEmptyString(ownerModId, "UI_INVALID_OWNER_MOD_ID")
        local removed = 0
        for id, patch in patches do
            if patch.ownerModId == ownerModId
                and (ownerGeneration == nil or patch.ownerGeneration == ownerGeneration) then
                patches[id] = nil
                handlers[id] = nil
                removed += 1
            end
        end
        if removed > 0 then
            revision += 1
            dirty = true
        end
        return removed
    end

    local function observeViews()
        ensureRunning()
        if hostUi and type(hostUi.observeViews) == "function" then
            observation = cloneObservation(hostUi.observeViews())
        end
        return cloneObservation(observation)
    end

    local function listConflicts()
        ensureRunning()
        local out = {}
        for i, item in ipairs(conflicts) do
            out[i] = {
                view = item.view,
                slot = item.slot,
                target = item.target,
                winnerPatchId = item.winnerPatchId,
                loserPatchId = item.loserPatchId,
            }
        end
        return out
    end

    local function flush()
        ensureRunning()
        return commitIfDirty()
    end

    local function pollAndDispatch()
        ensureRunning()
        observeViews()
        commitIfDirty()
        local dispatched = 0
        if hostUi and type(hostUi.pollEvents) == "function" then
            local events = hostUi.pollEvents()
            if type(events) == "table" then
                for _, ev in ipairs(events) do
                    if type(ev) == "table" and type(ev.patchId) == "string" then
                        local handler = handlers[ev.patchId]
                        if type(handler) == "function" then
                            pcall(handler, ev)
                            dispatched += 1
                        end
                    end
                end
            end
        end
        commitIfDirty()
        return {
            revision = revision,
            observation = cloneObservation(observation),
            dispatched = dispatched,
        }
    end

    local function forMod(ownerModId, ownerGeneration)
        ensureRunning()
        assertNonEmptyString(ownerModId, "UI_INVALID_OWNER_MOD_ID")
        if type(ownerGeneration) ~= "number" or ownerGeneration < 1 or math.floor(ownerGeneration) ~= ownerGeneration then
            error("UI_INVALID_OWNER_GENERATION", 0)
        end
        return table.freeze({
            kit = UiKit,
            register = function(desc, handlerFn)
                if type(desc) ~= "table" then error("UI_INVALID_DESCRIPTOR", 0) end
                return registerPatch({
                    patchId = desc.patchId or desc.id,
                    ownerModId = ownerModId,
                    ownerGeneration = ownerGeneration,
                    view = desc.view,
                    slot = desc.slot or "menu.actions",
                    op = desc.op or "append",
                    target = desc.target,
                    priority = desc.priority or 0,
                    node = desc.node,
                }, handlerFn)
            end,
            update = function(patchId, node, priority)
                return updatePatch(ownerModId, ownerGeneration, patchId, node, priority)
            end,
            remove = function(patchId)
                return removePatch(ownerModId, patchId)
            end,
            observeViews = observeViews,
            listConflicts = listConflicts,
            listGameLayouts = function()
                if hostUi and type(hostUi.listGameLayouts) == "function" then
                    local ok, list = pcall(hostUi.listGameLayouts)
                    if ok and type(list) == "table" then
                        return list
                    end
                end
                return {}
            end,
        })
    end

    local function stop()
        if stopped then
            return
        end
        stopped = true
        patches = {}
        handlers = {}
        conflicts = {}
        revision += 1
        dirty = false
        if hostUi and type(hostUi.commitPatches) == "function" then
            pcall(hostUi.commitPatches, revision, {})
        end
    end

    local manager = table.freeze({
        kit = UiKit,
        registerPatch = registerPatch,
        updatePatch = updatePatch,
        removePatch = removePatch,
        revokeOwnerGeneration = revokeOwnerGeneration,
        revokeMod = function(ownerModId)
            return revokeOwnerGeneration(ownerModId, nil)
        end,
        observeViews = observeViews,
        listConflicts = listConflicts,
        flush = flush,
        pollAndDispatch = pollAndDispatch,
        forMod = forMod,
        stop = stop,
    })

    if hostUi and type(registry) == "table" and type(registry.install) == "function" then
        pcall(registry.install, "ui", manager)
    end

    return manager
end

return exports
