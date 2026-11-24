--[[ @summary Shared SimCity 2013 GlassBox declarative UI primitives and theme tones exported by Simoder-Base. ]]

local Tones = table.freeze({
    Default = "default",
    Primary = "primary",
    Warning = "warning",
    Danger = "danger",
    Muted = "muted",
    Title = "title",
    Footer = "footer",
    Scroll = "scroll",
})

local NativeClasses = table.freeze({
    Backdrop = "Progress_Back",
    PanelBackground = "Panel_Background",
    PanelFlatBottom = "Panel_flatFill_Bottom",
    PanelHeader = "Panel_Header",
    HeaderBg = "FE_Header_BG",
    RecessedTile = "Browse_Tile_Recessed_SharpCorners",
    InsetFrame = "FE_Inset_Frame_Transparent",
    RolloverRecessed = "Rollover_Recessed",
    RolloverText = "Rollover_TextBackground",
    Divider = "HUD_Palette_Divider",
    TabBar = "FE-MainPanelNavContainer",
    TabButton = "Tab_Button_Horizonal_Gradient",
    TabButtonActive = "Tab_Btm_Normal_Rounded",
    Button = "cButton cButtonNormal",
    HeaderTitle = "Header_20_Center_Upper",
    SectionTitle = "Header_12_Center_Upper",
    ButtonLabel = "Head_11_CR_Vmid_UC",
    BodyText = "Body_12_Left",
})

local function buttonNode(opts)
    assert(type(opts) == "table", "UI_KIT_BUTTON_TABLE_REQUIRED")
    return {
        kind = "button",
        id = opts.id,
        label = opts.label,
        badge = opts.badge,
        action = opts.action,
        tone = opts.tone,
        className = opts.className,
        disabled = opts.disabled == true,
    }
end

local function panelNode(opts)
    assert(type(opts) == "table", "UI_KIT_PANEL_TABLE_REQUIRED")
    return {
        kind = "panel",
        id = opts.id,
        label = opts.label,
        text = opts.text,
        tone = opts.tone,
        className = opts.className,
        children = opts.children or {},
    }
end

local function rowNode(optsOrChildren)
    if type(optsOrChildren) == "table" and optsOrChildren.kind == nil and #optsOrChildren > 0 and optsOrChildren.children == nil then
        return { kind = "row", children = optsOrChildren }
    end
    local opts = optsOrChildren or {}
    return {
        kind = "row",
        id = opts.id,
        tone = opts.tone,
        className = opts.className,
        children = opts.children or {},
    }
end

local function modalNode(opts)
    assert(type(opts) == "table", "UI_KIT_MODAL_TABLE_REQUIRED")
    local children = {}
    if type(opts.body) == "table" then
        for _, child in ipairs(opts.body) do
            table.insert(children, child)
        end
    end
    if type(opts.footer) == "table" then
        local footerButtons = {}
        for _, child in ipairs(opts.footer) do
            table.insert(footerButtons, child)
        end
        table.insert(children, {
            kind = "row",
            id = opts.footerId,
            tone = Tones.Footer,
            children = footerButtons,
        })
    end
    return {
        kind = "modal",
        id = opts.id,
        label = opts.title or opts.label,
        action = opts.closeAction or opts.action,
        className = opts.className,
        children = children,
    }
end

local UiKit = {
    Tones = Tones,
    NativeClasses = NativeClasses,
    Button = buttonNode,
    PrimaryButton = function(opts)
        local copy = table.clone(opts)
        copy.tone = Tones.Primary
        return buttonNode(copy)
    end,
    WarningButton = function(opts)
        local copy = table.clone(opts)
        copy.tone = Tones.Warning
        return buttonNode(copy)
    end,
    DangerButton = function(opts)
        local copy = table.clone(opts)
        copy.tone = Tones.Danger
        return buttonNode(copy)
    end,
    Toggle = function(opts)
        assert(type(opts) == "table", "UI_KIT_TOGGLE_TABLE_REQUIRED")
        return {
            kind = "toggle",
            id = opts.id,
            label = opts.label,
            action = opts.action,
            tone = opts.tone,
            className = opts.className,
            checked = opts.checked == true,
            disabled = opts.disabled == true,
        }
    end,
    Panel = panelNode,
    Card = panelNode,
    Notice = function(text, tone)
        return panelNode({
            tone = tone,
            children = { { kind = "text", text = text, tone = tone } },
        })
    end,
    ScrollPanel = function(opts)
        local copy = table.clone(opts or {})
        copy.tone = Tones.Scroll
        return panelNode(copy)
    end,
    Input = function(opts)
        assert(type(opts) == "table", "UI_KIT_INPUT_TABLE_REQUIRED")
        return {
            kind = "input",
            id = opts.id,
            label = opts.label,
            value = opts.value,
            placeholder = opts.placeholder,
            action = opts.action,
            tone = opts.tone,
            className = opts.className,
            disabled = opts.disabled == true,
        }
    end,
    Select = function(opts)
        assert(type(opts) == "table", "UI_KIT_SELECT_TABLE_REQUIRED")
        return {
            kind = "select",
            id = opts.id,
            label = opts.label,
            value = opts.value,
            options = opts.options or {},
            action = opts.action,
            tone = opts.tone,
            className = opts.className,
            disabled = opts.disabled == true,
        }
    end,
    Slider = function(opts)
        assert(type(opts) == "table", "UI_KIT_SLIDER_TABLE_REQUIRED")
        return {
            kind = "slider",
            id = opts.id,
            label = opts.label,
            value = opts.value ~= nil and tostring(opts.value) or nil,
            min = opts.min or 0,
            max = opts.max or 100,
            step = opts.step or 1,
            action = opts.action,
            tone = opts.tone,
            className = opts.className,
            disabled = opts.disabled == true,
        }
    end,
    Checkbox = function(opts)
        assert(type(opts) == "table", "UI_KIT_CHECKBOX_TABLE_REQUIRED")
        return {
            kind = "checkbox",
            id = opts.id,
            label = opts.label,
            checked = opts.checked == true,
            action = opts.action,
            tone = opts.tone,
            className = opts.className,
            disabled = opts.disabled == true,
        }
    end,
    Tabs = function(opts)
        assert(type(opts) == "table", "UI_KIT_TABS_TABLE_REQUIRED")
        return {
            kind = "tabs",
            id = opts.id,
            value = opts.activeTab or opts.value,
            action = opts.action,
            tone = opts.tone,
            className = opts.className,
            children = opts.tabs or opts.children or {},
        }
    end,
    Tab = function(opts)
        assert(type(opts) == "table", "UI_KIT_TAB_TABLE_REQUIRED")
        return {
            kind = "tab",
            id = opts.id,
            label = opts.label,
            badge = opts.badge,
            action = opts.action,
            className = opts.className,
            children = opts.children or {},
        }
    end,
    ProgressBar = function(opts)
        assert(type(opts) == "table", "UI_KIT_PROGRESS_TABLE_REQUIRED")
        return {
            kind = "progress",
            id = opts.id,
            label = opts.label,
            value = opts.value ~= nil and tostring(opts.value) or "0",
            min = opts.min or 0,
            max = opts.max or 100,
            tone = opts.tone,
            className = opts.className,
        }
    end,
    Row = rowNode,
    Text = function(text, tone, className)
        return { kind = "text", text = text, tone = tone, className = className }
    end,
    Title = function(text, id, className)
        return { kind = "text", id = id, label = text, text = text, tone = Tones.Title, className = className }
    end,
    MutedText = function(text, className)
        return { kind = "text", text = text, tone = Tones.Muted, className = className }
    end,
    Badge = function(label, tone, className)
        return { kind = "badge", label = label, tone = tone or Tones.Muted, className = className }
    end,
    Divider = function(className)
        return { kind = "divider", className = className }
    end,
    Keybind = function(opts)
        assert(type(opts) == "table", "UI_KIT_KEYBIND_TABLE_REQUIRED")
        return {
            kind = "keybind",
            id = opts.id,
            label = opts.label,
            value = opts.value,
            placeholder = opts.placeholder,
            action = opts.action,
            tone = opts.tone,
            className = opts.className,
            disabled = opts.disabled == true,
        }
    end,
    Modal = modalNode,
}

return table.freeze(UiKit)
