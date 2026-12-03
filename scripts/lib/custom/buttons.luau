--[[ @summary Scalable Custom button, window chrome, and AppBar builders for Simoder-Base. ]]

local withCommon = require("./common").withCommon

local exports = {}

exports.RoundButton = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_ROUND_BUTTON_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_round_button",
        id = safeOpts.id,
        icon = safeOpts.icon,
        shape = safeOpts.shape or "round",
        size = safeOpts.size or "md",
        placement = safeOpts.placement or "inline",
        action = safeOpts.action or "click",
        tooltip = safeOpts.tooltip,
        selected = safeOpts.selected == true or safeOpts.checked == true,
        nativeMaximize = safeOpts.nativeMaximize,
        disabled = safeOpts.disabled == true,
        className = safeOpts.className,
        children = safeOpts.children,
    })
end

exports.IconButton = exports.RoundButton

exports.CloseButton = function(opts)
    local copy = table.clone(opts or {})
    copy.icon = copy.icon or "close"
    copy.action = copy.action or copy.closeAction or "close"
    copy.tooltip = copy.tooltip or "Close"
    return exports.RoundButton(copy)
end

exports.MinimizeButton = function(opts)
    local copy = table.clone(opts or {})
    copy.icon = copy.icon or "minimize"
    copy.action = copy.action or "minimize"
    copy.tooltip = copy.tooltip or "Minimize"
    return exports.RoundButton(copy)
end

exports.Button = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_BUTTON_TABLE_REQUIRED")
    if safeOpts.appearance ~= nil then
        assert(type(safeOpts.appearance) == "table" and (safeOpts.appearance.sizing == nil or safeOpts.appearance.sizing == "uniform"), "UI_KIT_INVALID_SIZING")
        local h = safeOpts.appearance.height
        assert(h == nil or (type(h) == "number" and h >= 1 and h <= 128 and h == math.floor(h)), "UI_KIT_INVALID_HEIGHT")
    end
    return withCommon(safeOpts, {
        kind = "custom_button",
        id = safeOpts.id,
        label = safeOpts.label,
        text = safeOpts.copyText,
        badge = safeOpts.badge,
        icon = safeOpts.icon,
        variant = safeOpts.variant or safeOpts.tone or "standard",
        tone = safeOpts.tone,
        action = safeOpts.action or "click",
        tooltip = safeOpts.tooltip,
        appearance = safeOpts.appearance,
        height = safeOpts.height or (safeOpts.appearance and safeOpts.appearance.height),
        checked = safeOpts.checked == true,
        selected = safeOpts.selected == true,
        disabled = safeOpts.disabled == true,
        className = safeOpts.className,
        children = safeOpts.children,
    })
end

exports.StandardButton = function(opts)
    local copy = table.clone(opts or {})
    copy.variant = copy.variant or "standard"
    return exports.Button(copy)
end

exports.ConfirmButton = function(opts)
    local copy = table.clone(opts or {})
    copy.variant = copy.variant or "confirm"
    return exports.Button(copy)
end

exports.PrimaryButton = exports.ConfirmButton

exports.DangerButton = function(opts)
    local copy = table.clone(opts or {})
    copy.variant = copy.variant or "danger"
    return exports.Button(copy)
end

exports.PlayButton = function(opts)
    local copy = table.clone(opts or {})
    copy.variant = copy.variant or "play"
    return exports.Button(copy)
end

exports.WindowControls = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_WINDOW_CONTROLS_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_window_controls",
        id = safeOpts.id,
        inline = safeOpts.inline == true,
        minimizable = safeOpts.minimizable ~= false,
        maximizable = safeOpts.maximizable == true,
        maximized = safeOpts.maximized == true,
        nativeMaximize = safeOpts.nativeMaximize,
        closable = safeOpts.closable ~= false,
        buttonSize = safeOpts.buttonSize,
        minimizeId = safeOpts.minimizeId,
        minimizeAction = safeOpts.minimizeAction,
        minimizeTooltip = safeOpts.minimizeTooltip,
        maximizeId = safeOpts.maximizeId,
        maximizeAction = safeOpts.maximizeAction,
        maximizeTooltip = safeOpts.maximizeTooltip,
        restoreTooltip = safeOpts.restoreTooltip,
        closeId = safeOpts.closeId,
        closeAction = safeOpts.closeAction,
        closeTooltip = safeOpts.closeTooltip,
        className = safeOpts.className,
        children = safeOpts.children,
    })
end

exports.AppBar = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_APP_BAR_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "custom_app_bar",
        id = safeOpts.id,
        title = safeOpts.title or safeOpts.label,
        label = safeOpts.label or safeOpts.title,
        dragTarget = safeOpts.dragTarget,
        titleId = safeOpts.titleId,
        minimizable = safeOpts.minimizable,
        maximizable = safeOpts.maximizable,
        maximized = safeOpts.maximized,
        closable = safeOpts.closable,
        minimizeId = safeOpts.minimizeId,
        minimizeAction = safeOpts.minimizeAction,
        maximizeId = safeOpts.maximizeId,
        maximizeAction = safeOpts.maximizeAction,
        closeId = safeOpts.closeId,
        closeAction = safeOpts.closeAction,
        windowControls = safeOpts.windowControls,
        toolbar = safeOpts.toolbar,
        className = safeOpts.className,
        children = safeOpts.children,
    })
end

exports.LauncherShell = function(opts)
    local safeOpts = opts or {}
    assert(type(safeOpts) == "table", "CUSTOM_LAUNCHER_SHELL_TABLE_REQUIRED")
    return withCommon(safeOpts, {
        kind = "launcher_shell",
        id = safeOpts.id,
        appBar = safeOpts.appBar,
        className = safeOpts.className,
        children = safeOpts.children or {},
    })
end

exports.AppShell = exports.LauncherShell

return table.freeze(exports)
