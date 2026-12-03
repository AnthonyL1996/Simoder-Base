--[[ @summary Scalable Custom form & indicator builders for Simoder-Base. ]]

local withCommon = require("./common").withCommon

local exports = {}

exports.ComboBox = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_COMBO_BOX_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_combo_box",
        id = safeOpts.id,
        label = safeOpts.label,
        value = safeOpts.value ~= nil and tostring(safeOpts.value) or nil,
        placeholder = safeOpts.placeholder,
        options = safeOpts.options or {},
        action = safeOpts.action or "change",
        tooltip = safeOpts.tooltip,
        disabled = safeOpts.disabled == true,
        className = safeOpts.className,
    })
end

exports.Slider = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_SLIDER_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_slider",
        id = safeOpts.id,
        label = safeOpts.label,
        value = safeOpts.value ~= nil and tostring(safeOpts.value) or nil,
        min = safeOpts.min or 0,
        max = safeOpts.max or 100,
        step = safeOpts.step or 1,
        action = safeOpts.action or "change",
        disabled = safeOpts.disabled == true,
        className = safeOpts.className,
    })
end

exports.Keybind = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_KEYBIND_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_keybind",
        id = safeOpts.id,
        label = safeOpts.label,
        value = safeOpts.value,
        placeholder = safeOpts.placeholder,
        action = safeOpts.action or "rebind_key",
        disabled = safeOpts.disabled == true,
        className = safeOpts.className,
    })
end

exports.ProgressBar = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_PROGRESS_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_progress",
        id = safeOpts.id,
        label = safeOpts.label,
        value = safeOpts.value ~= nil and tostring(safeOpts.value) or "0",
        min = safeOpts.min or 0,
        max = safeOpts.max or 100,
        tone = safeOpts.tone,
        className = safeOpts.className,
    })
end

exports.NotificationIndicator = function(opts)
    local safeOpts = type(opts) == "table" and opts or {}
    local lbl = safeOpts.count ~= nil and tostring(safeOpts.count) or safeOpts.label
    return withCommon(safeOpts, {
        kind = "custom_notification_indicator",
        id = safeOpts.id,
        label = lbl,
        count = safeOpts.count,
        tone = safeOpts.tone,
        className = safeOpts.className,
    })
end

exports.PaginationDots = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_PAGINATION_DOTS_TABLE_REQUIRED")
    local options = safeOpts.options
    if type(options) ~= "table" then
        options = {}
        local count = tonumber(safeOpts.count) or 0
        for i = 1, count do
            table.insert(options, { value = tostring(i - 1), label = "Slide " .. tostring(i) })
        end
    end
    return withCommon(safeOpts, {
        kind = "custom_pagination_dots",
        id = safeOpts.id,
        value = safeOpts.activeIndex ~= nil and tostring(safeOpts.activeIndex) or (safeOpts.value ~= nil and tostring(safeOpts.value) or "0"),
        dotSize = safeOpts.dotSize,
        action = safeOpts.action or "select_slide",
        options = options,
        className = safeOpts.className,
    })
end

exports.Carousel = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_CAROUSEL_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_carousel",
        id = safeOpts.id,
        label = safeOpts.label,
        dotsId = safeOpts.dotsId,
        activeIndex = safeOpts.activeIndex,
        dotSize = safeOpts.dotSize,
        action = safeOpts.action or "select_slide",
        slides = safeOpts.slides or safeOpts.children or {},
        className = safeOpts.className,
    })
end

return table.freeze(exports)
