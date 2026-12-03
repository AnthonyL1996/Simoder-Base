--[[ @summary Custom tabular TreeTable and Accordion builders for Simoder-Base. ]]

local withCommon = require("./common").withCommon

local exports = {}

exports.TreeTable = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_TREE_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "tree_table",
        id = safeOpts.id,
        label = safeOpts.label,
        columns = safeOpts.columns or {},
        rows = safeOpts.rows or safeOpts.children or {},
        selectedId = safeOpts.selectedId,
        value = safeOpts.value,
        showHeader = safeOpts.showHeader,
        maxHeight = safeOpts.maxHeight,
        action = safeOpts.action or "tree_select",
        expandAction = safeOpts.expandAction or "tree_toggle",
        className = safeOpts.className,
    })
end

exports.TreeTableRow = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_TREE_TABLE_ROW_REQUIRED")
    return withCommon(safeOpts, {
        kind = "tree_table_row",
        id = safeOpts.id,
        label = safeOpts.label,
        badge = safeOpts.badge,
        icon = safeOpts.icon,
        tooltip = safeOpts.tooltip,
        cells = safeOpts.cells or {},
        expanded = safeOpts.expanded,
        expandable = safeOpts.expandable,
        active = safeOpts.active,
        selected = safeOpts.selected,
        selectable = safeOpts.selectable,
        disabled = safeOpts.disabled == true,
        action = safeOpts.action,
        expandAction = safeOpts.expandAction,
        children = safeOpts.children or {},
    })
end

exports.Accordion = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_ACCORDION_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "accordion",
        id = safeOpts.id,
        multiple = safeOpts.multiple == true,
        value = safeOpts.value,
        expandedIds = safeOpts.expandedIds,
        action = safeOpts.action or "accordion_toggle",
        items = safeOpts.items or safeOpts.children or {},
        className = safeOpts.className,
    })
end

exports.AccordionItem = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_ACCORDION_ITEM_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "accordion_item",
        id = safeOpts.id,
        label = safeOpts.label or safeOpts.title,
        badge = safeOpts.badge,
        icon = safeOpts.icon,
        expanded = safeOpts.expanded,
        defaultExpanded = safeOpts.defaultExpanded,
        disabled = safeOpts.disabled == true,
        action = safeOpts.action,
        children = safeOpts.children or {},
    })
end

exports.Tabs = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_TABS_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_tabs",
        id = safeOpts.id,
        tone = safeOpts.variant or safeOpts.tone or "palette",
        value = safeOpts.activeTab or safeOpts.value,
        action = safeOpts.action or "switch_tab",
        tabs = safeOpts.tabs or safeOpts.children or {},
        className = safeOpts.className,
    })
end

exports.PaletteTabs = function(opts)
    local copy = table.clone(opts or {})
    copy.variant = "palette"
    return exports.Tabs(copy)
end

return table.freeze(exports)
