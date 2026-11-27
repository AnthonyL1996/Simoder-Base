--[[ @summary Shared SimCity 2013 GlassBox declarative UI primitives and theme tones exported by Simoder-Base. ]]

local Tones = table.freeze({
    Default = "default",
    Primary = "primary",
    Warning = "warning",
    Danger = "danger",
    Info = "info",
    Muted = "muted",
    Title = "title",
    Footer = "footer",
    Scroll = "scroll",
    Close = "close",
    CloseInline = "close-inline",
    Minimize = "minimize",
    MinimizeInline = "minimize-inline",
    Icon = "icon",
    IconInline = "icon-inline",
    WindowControls = "window-controls",
    PaginationDots = "pagination-dots",
})

local Icons = table.freeze({
    Close = "close",
    Minimize = "minimize",
    Play = "play",
    Settings = "settings",
    Refresh = "refresh",
    Check = "check",
    Warning = "warning",
    Plus = "plus",
    ChevronLeft = "chevron-left",
    ChevronRight = "chevron-right",
})

local TabVariants = table.freeze({
    Palette = "palette",
    Rounded = "rounded",
    Segmented = "segmented",
    Underline = "underline",
})

local Animations = table.freeze({
    None = "",
    Fade = "simoder-anim-fade",
    SlideUp = "simoder-anim-slide-up",
    SlideDown = "simoder-anim-slide-down",
    Scale = "simoder-anim-scale",
})

local function appendClassValue(out, val)
    if not val then return end
    local tv = type(val)
    if tv == "string" or tv == "number" then
        local trimmed = string.match(tostring(val), "^%s*(.-)%s*$")
        if trimmed and #trimmed > 0 then
            table.insert(out, trimmed)
        end
    elseif tv == "table" then
        for k, v in pairs(val) do
            if type(k) == "number" then
                appendClassValue(out, v)
            elseif v then
                table.insert(out, tostring(k))
            end
        end
    end
end

local function cx(...)
    local out = {}
    for i = 1, select("#", ...) do
        appendClassValue(out, select(i, ...))
    end
    return #out > 0 and table.concat(out, " ") or nil
end

local function cva(base, config)
    local cfg = config or {}
    local variants = cfg.variants or {}
    local defaults = cfg.defaultVariants or {}
    return function(props)
        local p = props or {}
        local parts = { base }
        for k, variantMap in pairs(variants) do
            local sel = p[k]
            if sel == nil then sel = defaults[k] end
            if sel ~= nil and variantMap[sel] ~= nil then
                table.insert(parts, variantMap[sel])
            end
        end
        if p.className then
            table.insert(parts, p.className)
        end
        return cx(table.unpack(parts))
    end
end

local iconButtonVariants = cva("simoder-icon-btn", {
    variants = {
        shape = {
            round = "simoder-icon-btn-round",
            square = "simoder-icon-btn-square",
        },
        size = {
            sm = "simoder-icon-btn-sm",
            md = "simoder-icon-btn-md",
            lg = "simoder-icon-btn-lg",
        },
        placement = {
            ["top-right"] = "simoder-close-btn",
            inline = "simoder-close-btn simoder-close-btn-inline",
        },
    },
    defaultVariants = {
        shape = "round",
        size = "md",
        placement = "inline",
    },
})

local NativeClasses = table.freeze({
    Backdrop = "Progress_Back",
    PanelBackground = "Panel_Background",
    PanelAllRounded = "Panel_Background_AllRounded",
    PanelFooter = "Panel_Footer",
    PanelRecessed = "Panel_Recessed_Background",
    PanelFlatBottom = "Panel_flatFill_Bottom",
    PanelHeader = "Panel_Header",
    CardWhite = "BuildingRollover_Background_White",
    HeaderBg = "FE_Header_BG",
    RecessedTile = "Browse_Tile_Recessed_SharpCorners",
    InsetFrame = "FE_Inset_Frame_Transparent",
    RolloverRecessed = "Rollover_Recessed",
    RolloverText = "Rollover_TextBackground",
    Divider = "HUD_Palette_Divider",
    TabBar = "FE-MainPanelNavContainer",
    PaletteTabBar = "Palette_tab",
    PaletteTabText = "textNavBarHeaderBold",
    TabButton = "Tab_Button_Horizonal_Gradient",
    TabButtonActive = "Tab_Btm_Normal_Rounded",
    Button = "cButton cButtonNormal",
    HeaderTitle = "Header_20_Center_Upper",
    SectionTitle = "Header_12_Center_Upper",
    TextHeader = "textRegionHeader",
    TextSection = "achievementModuleTitle",
    TextBody = "textPalettePanelinfoTextDark",
    TextMuted = "Body_10_LT_Vmid_Grey",
    TextInput = "textInputPadded textTextFieldInput",
    ButtonLabel = "Head_11_CR_Vmid_UC",
    BodyText = "Body_12_Left",
})

local Drawable = table.freeze({
    Css = function(states)
        assert(type(states) == "table" and #states > 0, "UI_KIT_DRAWABLE_STATES_REQUIRED")
        return { kind = "css", states = states }
    end,
    NineSlice = function(states, borderWidth)
        assert(type(states) == "table" and #states > 0, "UI_KIT_DRAWABLE_STATES_REQUIRED")
        return { kind = "nine_slice", states = states, borderWidth = borderWidth }
    end,
    Image = function(states)
        assert(type(states) == "table" and #states > 0, "UI_KIT_DRAWABLE_STATES_REQUIRED")
        return { kind = "image", states = states }
    end,
})

local function buttonNode(opts)
    assert(type(opts) == "table", "UI_KIT_BUTTON_TABLE_REQUIRED")
    if opts.appearance ~= nil then
        assert(type(opts.appearance) == "table" and (opts.appearance.sizing == nil or opts.appearance.sizing == "uniform"), "UI_KIT_INVALID_SIZING")
        local height = opts.appearance.height
        assert(height == nil or (type(height) == "number" and height >= 1 and height <= 128 and height == math.floor(height)), "UI_KIT_INVALID_HEIGHT")
    end
    return {
        kind = opts.source and "game_layout" or "button",
        id = opts.id,
        label = opts.label,
        badge = opts.badge,
        action = opts.action,
        tone = opts.source and "native" or opts.tone,
        value = opts.source,
        height = opts.appearance and opts.appearance.height,
        anchor = opts.anchor,
        tooltip = opts.tooltip,
        className = opts.className,
        drawable = opts.drawable,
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
        drawable = opts.drawable,
        selectable = opts.selectable,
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

--[[ @summary Original game UI identifiers shared by Luau and TSX components. ]]
local GameUi = table.freeze({
    MainMenu = table.freeze({ PlayButton = "0x4C4E6600#237051648" }),
    Launcher = table.freeze({ ViewUpdates = 242330041 }),
    Common = table.freeze({ StandardButton = "0x17A4BA99#241725112", ConfirmButton = "0x0BDF6A39#250014816", DangerButton = "0x0BDF6A39#250014817", TextInput = "0x3C432A3C#226152775", HorizontalTab = "0x14AB4FC4#242222015" }),
})

local UiKit = {
    Tones = Tones,
    Icons = Icons,
    TabVariants = TabVariants,
    Animations = Animations,
    NativeClasses = NativeClasses,
    cx = cx,
    cva = cva,
    Button = buttonNode,
    GameUi = GameUi,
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
    --[[ @summary Reusable native-styled window close button backed by live in-memory scrui control assets and hover/click sounds. ]]
    CloseButton = function(opts)
        local safeOpts = opts or {}
        assert(type(safeOpts) == "table", "UI_KIT_CLOSE_BUTTON_TABLE_REQUIRED")
        local placement = safeOpts.placement
        local tone = (placement == "inline") and Tones.CloseInline or Tones.Close
        return {
            kind = "button",
            id = safeOpts.id,
            action = safeOpts.action or safeOpts.closeAction or "close",
            tone = tone,
            tooltip = safeOpts.tooltip,
            className = safeOpts.className,
            disabled = safeOpts.disabled == true,
        }
    end,
    --[[ @summary Reusable round/square icon button supporting arbitrary icons/glyphs and native 4-state hover/click sounds. ]]
    IconButton = function(opts)
        local safeOpts = opts or {}
        assert(type(safeOpts) == "table", "UI_KIT_ICON_BUTTON_TABLE_REQUIRED")
        local placement = safeOpts.placement or "inline"
        local variant = safeOpts.variant or "custom"
        local tone = Tones.IconInline
        if variant == "close" then
            tone = (placement == "inline") and Tones.CloseInline or Tones.Close
        elseif variant == "minimize" then
            tone = (placement == "inline") and Tones.MinimizeInline or Tones.Minimize
        elseif placement == "top-right" then
            tone = Tones.Icon
        end
        local animCls = safeOpts.animate and Animations[safeOpts.animate] or safeOpts.animate
        return {
            kind = "button",
            id = safeOpts.id,
            action = safeOpts.action or "click",
            tone = tone,
            icon = safeOpts.icon or (variant == "minimize" and Icons.Minimize or (variant == "close" and Icons.Close or nil)),
            tooltip = safeOpts.tooltip,
            className = iconButtonVariants({
                shape = safeOpts.shape or "round",
                size = safeOpts.size or "md",
                placement = placement,
                className = cx(animCls, safeOpts.className),
            }),
            disabled = safeOpts.disabled == true,
        }
    end,
    --[[ @summary Preset round minimize icon button. ]]
    MinimizeButton = function(opts)
        local safeOpts = opts or {}
        assert(type(safeOpts) == "table", "UI_KIT_MINIMIZE_BUTTON_TABLE_REQUIRED")
        local placement = safeOpts.placement or "top-right"
        local tone = (placement == "inline") and Tones.MinimizeInline or Tones.Minimize
        return {
            kind = "button",
            id = safeOpts.id,
            action = safeOpts.action or "minimize",
            tone = tone,
            icon = safeOpts.icon or Icons.Minimize,
            tooltip = safeOpts.tooltip or "Minimize",
            className = iconButtonVariants({
                shape = safeOpts.shape or "round",
                size = safeOpts.size or "md",
                placement = placement,
                className = cx(safeOpts.className),
            }),
            disabled = safeOpts.disabled == true,
        }
    end,
    --[[ @summary Grouped window header controls (optional MinimizeButton + CloseButton + extra children). ]]
    WindowControls = function(opts)
        local safeOpts = opts or {}
        local children = {}
        if safeOpts.minimizable == true then
            table.insert(children, {
                kind = "button",
                id = safeOpts.minimizeId or "window_minimize",
                action = safeOpts.minimizeAction or "minimize",
                tone = Tones.MinimizeInline,
                icon = Icons.Minimize,
                tooltip = safeOpts.minimizeTooltip or "Minimize",
                className = iconButtonVariants({ shape = "round", size = "md", placement = "inline" }),
            })
        end
        if safeOpts.closable ~= false then
            table.insert(children, {
                kind = "button",
                id = safeOpts.closeId or "window_close",
                action = safeOpts.closeAction or "close",
                tone = Tones.CloseInline,
                icon = Icons.Close,
                tooltip = safeOpts.closeTooltip or "Close",
                className = iconButtonVariants({ shape = "round", size = "md", placement = "inline" }),
            })
        end
        if type(safeOpts.children) == "table" then
            for _, ch in ipairs(safeOpts.children) do
                table.insert(children, ch)
            end
        end
        return {
            kind = "row",
            id = safeOpts.id,
            tone = Tones.WindowControls,
            className = cx(safeOpts.inline == true and "simoder-window-controls-inline" or nil, safeOpts.className),
            children = children,
        }
    end,
    --[[ @summary Interactive pagination dot indicators for carousels and multi-step views. ]]
    PaginationDots = function(opts)
        local safeOpts = opts or {}
        assert(type(safeOpts) == "table", "UI_KIT_PAGINATION_DOTS_TABLE_REQUIRED")
        local options = safeOpts.options
        if type(options) ~= "table" then
            options = {}
            local count = tonumber(safeOpts.count) or 0
            for i = 1, count do
                table.insert(options, { value = tostring(i - 1), label = "Slide " .. tostring(i) })
            end
        end
        return {
            kind = "row",
            id = safeOpts.id,
            tone = Tones.PaginationDots,
            value = safeOpts.activeIndex ~= nil and tostring(safeOpts.activeIndex) or (safeOpts.value ~= nil and tostring(safeOpts.value) or "0"),
            action = safeOpts.action or "select_slide",
            options = options,
            className = safeOpts.className,
        }
    end,
    --[[ @summary Carousel container displaying the active slide and interactive PaginationDots. ]]
    Carousel = function(opts)
        local safeOpts = opts or {}
        assert(type(safeOpts) == "table", "UI_KIT_CAROUSEL_TABLE_REQUIRED")
        local slides = safeOpts.slides or safeOpts.children or {}
        local idx = tonumber(safeOpts.activeIndex) or 0
        local luaIdx = idx + 1
        local activeSlide = slides[luaIdx] or slides[1]
        local children = {}
        if activeSlide then
            table.insert(children, activeSlide)
        end
        local options = {}
        for i = 1, #slides do
            table.insert(options, { value = tostring(i - 1), label = "Slide " .. tostring(i) })
        end
        table.insert(children, {
            kind = "row",
            id = safeOpts.dotsId,
            tone = Tones.PaginationDots,
            value = tostring(idx),
            action = safeOpts.action or "select_slide",
            options = options,
        })
        return panelNode({
            id = safeOpts.id,
            label = safeOpts.label,
            className = cx(safeOpts.animate, safeOpts.className),
            children = children,
        })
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
    Notice = function(text, tone, selectable)
        return panelNode({
            tone = tone,
            children = { { kind = "text", text = text, tone = tone, selectable = selectable } },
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
            source = opts.source,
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
        local variantCls = opts.variant and ("simoder-tabs-" .. tostring(opts.variant)) or nil
        return {
            kind = "tabs",
            source = opts.source,
            id = opts.id,
            value = opts.activeTab or opts.value,
            action = opts.action,
            tone = opts.tone or opts.variant,
            className = cx(variantCls, opts.className),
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
    Text = function(text, tone, className, selectable)
        local t = { kind = "text", text = text, tone = tone, className = className }
        if selectable == true then t.selectable = true end
        return t
    end,
    Title = function(text, id, className, selectable)
        local t = { kind = "text", id = id, label = text, text = text, tone = Tones.Title, className = className }
        if selectable == true then t.selectable = true end
        return t
    end,
    MutedText = function(text, className, selectable)
        local t = { kind = "text", text = text, tone = Tones.Muted, className = className }
        if selectable == true then t.selectable = true end
        return t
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
            source = opts.source,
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
    --[[ @summary Two-column NavigationDrawer + Workspace layout (EAWebKit-safe, zero flex/calc). ]]
    SplitView = function(opts)
        local safeOpts = opts or {}
        assert(type(safeOpts) == "table", "UI_KIT_SPLIT_VIEW_TABLE_REQUIRED")
        return {
            kind = "split_view",
            id = safeOpts.id,
            width = safeOpts.drawerWidth or 240,
            checked = safeOpts.collapsed == true,
            className = safeOpts.className,
            children = {
                panelNode({
                    id = safeOpts.drawerId or "split_drawer",
                    className = "simoder-nav-drawer",
                    children = safeOpts.drawer or {},
                }),
                panelNode({
                    id = safeOpts.contentId or "split_content",
                    className = "simoder-split-content",
                    children = safeOpts.content or {},
                }),
            },
        }
    end,
    --[[ @summary Selectable NavigationDrawer item button. ]]
    NavItem = function(opts)
        local safeOpts = opts or {}
        assert(type(safeOpts) == "table", "UI_KIT_NAV_ITEM_TABLE_REQUIRED")
        return buttonNode({
            id = safeOpts.id,
            label = safeOpts.label,
            badge = safeOpts.badge,
            action = safeOpts.action or "nav_select",
            tone = safeOpts.active == true and Tones.Info or Tones.Default,
            className = cx("simoder-nav-item", safeOpts.active == true and "simoder-nav-item-active" or nil, safeOpts.className),
        })
    end,
    --[[ @summary Isolated component preview stage (ShadowRoot in AppWindow, direct container in EAWebKit). ]]
    PreviewStage = function(opts)
        local safeOpts = opts or {}
        assert(type(safeOpts) == "table", "UI_KIT_PREVIEW_STAGE_TABLE_REQUIRED")
        return {
            kind = "preview_stage",
            id = safeOpts.id,
            tone = safeOpts.tone or "light",
            className = safeOpts.className,
            children = safeOpts.children or {},
        }
    end,
    --[[ @summary Native SimCity declarative .layout subtree positioned via the two-pass scrui pin engine. ]]
    GameLayout = function(opts)
        assert(type(opts) == "table" and type(opts.layout) == "string", "UI_KIT_GAME_LAYOUT_REQUIRED")
        return {
            kind = "game_layout",
            id = opts.id,
            value = opts.layout,
            tone = opts.native and "native" or nil,
            label = opts.label,
            badge = opts.badge,
            width = opts.width,
            height = opts.height,
            action = opts.action,
            className = opts.className,
        }
    end,
    Drawable = Drawable,
    Modal = modalNode,
}

return table.freeze(UiKit)
