--[[ @summary Mod-agnostic native drawer category registry shared by city view (`city.drawer`) and region view (`region.drawer`). ]]
local exports = {}

local OWNER_MOD_ID = "simoder.base"
local OWNER_GENERATION = 1

local VIEW_CONFIG = table.freeze({
    city = table.freeze({
        view = "city",
        hostView = "ingame.hud",
        slot = "city.drawer",
        anchorTarget = 161444528, -- Category Button Container in TOOL PANEL BOTTOM
        categoryWidth = 36,
        categoryHeight = 36,
        categoryGap = 4,
        submenuGap = 6,
    }),
    region = table.freeze({
        view = "region",
        hostView = "ingame.hud",
        slot = "region.drawer",
        anchorTarget = 249750915, -- Layouts/Region/RegionUI.js root
        categoryWidth = 43,
        categoryHeight = 44,
        categoryGap = 4,
        submenuGap = 6,
    }),
})

local function hasActiveView(obs, targetView)
    if type(obs) ~= "table" or type(obs.activeViews) ~= "table" then
        return false
    end
    for _, v in ipairs(obs.activeViews) do
        if v == targetView then
            return true
        end
    end
    return false
end

local function resolveViewConfig(viewName)
    local key = viewName or "city"
    local cfg = VIEW_CONFIG[key]
    if not cfg then
        error("DRAWER_UNKNOWN_VIEW:" .. tostring(key), 0)
    end
    return cfg
end

local function buildCategoryNode(group, cfg, active)
    return {
        kind = "custom_round_button",
        id = "drawer-cat-" .. cfg.view .. "-" .. group.id,
        icon = group.icon or "TF",
        source = group.iconOn,
        value = group.advisorIcon,
        tooltip = group.label,
        label = group.label,
        className = "simoder-drawer-cat",
        width = cfg.categoryWidth,
        height = cfg.categoryHeight,
        buttonSize = 36,
        active = group.expanded == true,
        visible = active and group.visible ~= false,
        anchor = {
            target = cfg.anchorTarget,
            placement = "after",
            align = "center",
            gap = cfg.categoryGap,
        },
        action = "drawer:toggle:" .. cfg.view .. ":" .. group.id,
    }
end

local function serializeItem(item, index)
    local isToggle = (item.toggle == true) or (item.toggle ~= false and item.active ~= nil)
    return {
        kind = "button",
        id = tostring(item.id or index),
        label = item.label or item.text or tostring(item.id or index),
        text = item.sublabel,
        tooltip = item.description or item.tooltip,
        icon = item.icon,
        source = item.image,
        meta = {
            stats = item.stats,
            cost = item.cost,
            upkeep = item.upkeep,
        },
        active = item.active == true,
        tone = isToggle and "toggle" or "action",
        disabled = item.disabled == true,
        action = item.action,
    }
end

local function serializeItems(items)
    local out = {}
    if type(items) ~= "table" then
        return out
    end
    for i, item in ipairs(items) do
        out[i] = serializeItem(item, i)
    end
    return out
end

local function serializeSubcategories(subcategories)
    local out = {}
    if type(subcategories) ~= "table" then
        return out
    end
    for i, sub in ipairs(subcategories) do
        out[i] = {
            kind = "tab",
            id = tostring(sub.id or i),
            label = sub.label or tostring(sub.id or i),
            items = serializeItems(sub.items),
        }
    end
    return out
end

local function ensureActiveSubcategory(group)
    if type(group.subcategories) ~= "table" or #group.subcategories == 0 then
        group.activeSubcategoryId = nil
        return
    end
    if group.activeSubcategoryId ~= nil then
        for _, sub in ipairs(group.subcategories) do
            if tostring(sub.id) == tostring(group.activeSubcategoryId) then
                return
            end
        end
    end
    group.activeSubcategoryId = tostring(group.subcategories[1].id or 1)
end

local function findItemByAction(items, action)
    if type(items) ~= "table" then
        return nil
    end
    for _, it in ipairs(items) do
        if it.action == action and type(it.onClick) == "function" then
            return it
        end
    end
    return nil
end

local function dispatchGroupItemAction(group, ev)
    if not ev or not ev.action then
        return
    end
    local match = findItemByAction(group.items, ev.action)
    if not match and type(group.subcategories) == "table" then
        for _, sub in ipairs(group.subcategories) do
            match = findItemByAction(sub.items, ev.action)
            if match then
                break
            end
        end
    end
    if match then
        pcall(match.onClick, ev)
    end
end

local function buildSubmenuNode(group, cfg, active)
    ensureActiveSubcategory(group)
    return {
        kind = "tabs",
        id = "drawer-submenu-" .. cfg.view .. "-" .. group.id,
        label = group.label,
        value = group.activeSubcategoryId,
        tabs = serializeSubcategories(group.subcategories),
        items = serializeItems(group.items),
        visible = active and group.visible ~= false and group.expanded == true,
        anchor = {
            target = cfg.anchorTarget,
            placement = "after",
            align = "center",
            gap = cfg.submenuGap,
        },
    }
end

--[[ @summary Create the shared drawer service managing both `city.drawer` and `region.drawer`. ]]
exports.create = function(host, uiManager)
    local stopped = false
    local groups = {}          -- key = view .. ":" .. id -> group table
    local groupOrder = {}      -- ordered keys
    local patchIds = {}        -- key -> { category = fullId, submenu = fullId }
    local activeViews = {
        city = false,
        region = false,
    }

    local function ensureRunning()
        if stopped then error("DRAWER_STOPPED", 0) end
    end

    local function groupKey(viewName, id)
        return viewName .. ":" .. id
    end

    local function applyGroup(group)
        ensureRunning()
        local cfg = resolveViewConfig(group.view)
        local key = groupKey(cfg.view, group.id)
        local active = activeViews[cfg.view] == true
        local mod = uiManager.forMod(OWNER_MOD_ID, OWNER_GENERATION)
        local ids = patchIds[key] or {}
        local catNode = buildCategoryNode(group, cfg, active)
        local subNode = buildSubmenuNode(group, cfg, active)
        local toggleAction = "drawer:toggle:" .. cfg.view .. ":" .. group.id
        local openAction = "drawer:open:" .. cfg.view .. ":" .. group.id
        local closeAction = "drawer:close:" .. cfg.view .. ":" .. group.id
        local subcatPrefix = "drawer:subcat:" .. cfg.view .. ":" .. group.id .. ":"

        if ids.category then
            mod.update(ids.category, catNode)
        else
            local _, fullId = mod.register({
                patchId = "drawer-cat-" .. cfg.view .. "-" .. group.id,
                view = cfg.hostView,
                slot = cfg.slot,
                op = "append",
                priority = 100,
                node = catNode,
            }, function(ev)
                if not ev or type(ev.action) ~= "string" then return end
                if ev.action == toggleAction then
                    group.expanded = not group.expanded
                    applyGroup(group)
                    if type(group.onExpandedChange) == "function" then
                        pcall(group.onExpandedChange, group.expanded)
                    end
                elseif ev.action == openAction and group.expanded ~= true then
                    group.expanded = true
                    applyGroup(group)
                    if type(group.onExpandedChange) == "function" then
                        pcall(group.onExpandedChange, true)
                    end
                elseif ev.action == closeAction and group.expanded ~= false then
                    group.expanded = false
                    applyGroup(group)
                    if type(group.onExpandedChange) == "function" then
                        pcall(group.onExpandedChange, false)
                    end
                elseif string.sub(ev.action, 1, #subcatPrefix) == subcatPrefix then
                    group.activeSubcategoryId = string.sub(ev.action, #subcatPrefix + 1)
                    applyGroup(group)
                end
            end)
            ids.category = fullId
        end

        if ids.submenu then
            mod.update(ids.submenu, subNode)
        else
            local _, fullId = mod.register({
                patchId = "drawer-submenu-" .. cfg.view .. "-" .. group.id,
                view = cfg.hostView,
                slot = cfg.slot,
                op = "append",
                priority = 101,
                node = subNode,
            }, function(ev)
                dispatchGroupItemAction(group, ev)
            end)
            ids.submenu = fullId
        end

        if group.sidePanel ~= nil then
            if ids.sidePanel then
                mod.update(ids.sidePanel, group.sidePanel)
            else
                local _, fullId = mod.register({
                    patchId = "drawer-side-" .. cfg.view .. "-" .. group.id,
                    view = cfg.hostView,
                    slot = cfg.slot,
                    op = "append",
                    priority = 102,
                    node = group.sidePanel,
                }, function(ev)
                    if type(group.onSidePanelEvent) == "function" then
                        pcall(group.onSidePanelEvent, ev)
                    end
                end)
                ids.sidePanel = fullId
            end
        elseif ids.sidePanel then
            pcall(mod.remove, ids.sidePanel)
            ids.sidePanel = nil
        end

        patchIds[key] = ids
    end

    local function refreshView(viewName)
        for _, key in ipairs(groupOrder) do
            local g = groups[key]
            if g and g.view == viewName then
                applyGroup(g)
            end
        end
    end

    local function registerGroup(id, spec)
        ensureRunning()
        if type(id) ~= "string" or #id == 0 then error("DRAWER_INVALID_ID", 0) end
        if type(spec) ~= "table" then error("DRAWER_INVALID_SPEC", 0) end
        local cfg = resolveViewConfig(spec.view)
        local key = groupKey(cfg.view, id)
        if groups[key] then error("DRAWER_DUPLICATE_GROUP:" .. key, 0) end
        local group = {
            id = id,
            view = cfg.view,
            label = spec.label or id,
            icon = spec.icon or "T",
            iconOn = spec.iconOn,
            advisorIcon = spec.advisorIcon,
            items = spec.items or {},
            subcategories = spec.subcategories or nil,
            activeSubcategoryId = spec.activeSubcategoryId,
            sidePanel = spec.sidePanel,
            onSidePanelEvent = spec.onSidePanelEvent,
            onExpandedChange = spec.onExpandedChange,
            visible = spec.visible ~= false,
            expanded = false,
        }
        ensureActiveSubcategory(group)
        groups[key] = group
        table.insert(groupOrder, key)
        if activeViews[cfg.view] ~= true then
            local ok, obs = pcall(uiManager.observeViews)
            if ok and hasActiveView(obs, cfg.hostView) then
                activeViews[cfg.view] = true
            end
        end
        applyGroup(group)
        return table.freeze({ id = id, view = cfg.view })
    end

    local function setItems(id, items, viewName)
        ensureRunning()
        local cfg = resolveViewConfig(viewName)
        local g = groups[groupKey(cfg.view, id)]
        if not g then error("DRAWER_UNKNOWN_GROUP:" .. tostring(id), 0) end
        g.items = items or {}
        applyGroup(g)
    end

    local function setSubcategories(id, subcategories, viewName)
        ensureRunning()
        local cfg = resolveViewConfig(viewName)
        local g = groups[groupKey(cfg.view, id)]
        if not g then error("DRAWER_UNKNOWN_GROUP:" .. tostring(id), 0) end
        g.subcategories = subcategories or {}
        ensureActiveSubcategory(g)
        applyGroup(g)
    end

    local function setSidePanel(id, sidePanelNode, viewName)
        ensureRunning()
        local cfg = resolveViewConfig(viewName)
        local g = groups[groupKey(cfg.view, id)]
        if not g then error("DRAWER_UNKNOWN_GROUP:" .. tostring(id), 0) end
        g.sidePanel = sidePanelNode
        applyGroup(g)
    end

    local function setGroupVisible(id, visible, viewName)
        ensureRunning()
        local cfg = resolveViewConfig(viewName)
        local g = groups[groupKey(cfg.view, id)]
        if not g then return end
        g.visible = visible == true
        applyGroup(g)
    end

    local function setExpanded(id, expanded, viewName)
        ensureRunning()
        local cfg = resolveViewConfig(viewName)
        local g = groups[groupKey(cfg.view, id)]
        if not g then return end
        local next = expanded == true
        local changed = g.expanded ~= next
        g.expanded = next
        applyGroup(g)
        if changed and type(g.onExpandedChange) == "function" then
            pcall(g.onExpandedChange, next)
        end
    end

    local function unregisterGroup(id, viewName)
        ensureRunning()
        local cfg = resolveViewConfig(viewName)
        local key = groupKey(cfg.view, id)
        local ids = patchIds[key]
        if ids then
            local mod = uiManager.forMod(OWNER_MOD_ID, OWNER_GENERATION)
            if ids.category then pcall(mod.remove, ids.category) end
            if ids.submenu then pcall(mod.remove, ids.submenu) end
            if ids.sidePanel then pcall(mod.remove, ids.sidePanel) end
        end
        patchIds[key] = nil
        groups[key] = nil
        for i, k in ipairs(groupOrder) do
            if k == key then
                table.remove(groupOrder, i)
                break
            end
        end
    end

    local function pollViews()
        if stopped then return end
        local ok, obs = pcall(uiManager.observeViews)
        if not ok then return end
        for viewName, cfg in pairs(VIEW_CONFIG) do
            local nowActive = hasActiveView(obs, cfg.hostView)
            if nowActive ~= activeViews[viewName] then
                activeViews[viewName] = nowActive
                if not nowActive then
                    for _, g in pairs(groups) do
                        if g.view == viewName and g.expanded then
                            g.expanded = false
                            if type(g.onExpandedChange) == "function" then
                                pcall(g.onExpandedChange, false)
                            end
                        end
                    end
                end
                refreshView(viewName)
            end
        end
    end

    local function forView(viewName)
        local cfg = resolveViewConfig(viewName)
        return table.freeze({
            view = cfg.view,
            slot = cfg.slot,
            registerGroup = function(id, spec)
                local merged = table.clone(type(spec) == "table" and spec or {})
                merged.view = cfg.view
                return registerGroup(id, merged)
            end,
            setItems = function(id, items) return setItems(id, items, cfg.view) end,
            setSubcategories = function(id, subcategories) return setSubcategories(id, subcategories, cfg.view) end,
            setSidePanel = function(id, sidePanelNode) return setSidePanel(id, sidePanelNode, cfg.view) end,
            setGroupVisible = function(id, visible) return setGroupVisible(id, visible, cfg.view) end,
            setExpanded = function(id, expanded) return setExpanded(id, expanded, cfg.view) end,
            unregisterGroup = function(id) return unregisterGroup(id, cfg.view) end,
            isActiveView = function() return activeViews[cfg.view] == true end,
        })
    end

    local function stop()
        if stopped then return end
        stopped = true
        local mod = uiManager.forMod(OWNER_MOD_ID, OWNER_GENERATION)
        for key, ids in pairs(patchIds) do
            if ids.category then pcall(mod.remove, ids.category) end
            if ids.submenu then pcall(mod.remove, ids.submenu) end
            if ids.sidePanel then pcall(mod.remove, ids.sidePanel) end
            patchIds[key] = nil
        end
        groups = {}
        groupOrder = {}
    end

    return table.freeze({
        version = 1,
        views = table.freeze({ "city", "region" }),
        registerGroup = registerGroup,
        setItems = setItems,
        setSubcategories = setSubcategories,
        setSidePanel = setSidePanel,
        setGroupVisible = setGroupVisible,
        setExpanded = setExpanded,
        unregisterGroup = unregisterGroup,
        forView = forView,
        pollViews = pollViews,
        isViewActive = function(viewName)
            local cfg = resolveViewConfig(viewName)
            return activeViews[cfg.view] == true
        end,
        stop = stop,
    })
end

return exports
