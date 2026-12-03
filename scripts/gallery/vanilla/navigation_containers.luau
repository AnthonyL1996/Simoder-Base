--[[ @summary Gallery component pages for Navigation (`PaletteTabs`, `HorizontalTabs`, `TreeFolder & TreeItem`), Containers & Feedback (`Panel`, `ProgressBar`, `NotificationIndicator`), and `GameLayout`. ]]

local PAGES = {
    {
        id = "palette_tabs",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Navigation" },
        title = "PaletteTabs",
        summary = "Genuine SimCity HUD Palette tab strip combining `0xBA64B338#204051110` tab buttons with the `0xE99FFF56#5` 9-slice strip background (`Palette_tab` + `textNavBarHeaderBold`).",
        sourceRef = "0xBA64B338#204051110 + 0xE99FFF56#5",
        props = {
            { name = "tabs", type = "UiNode[]", default = "{}", required = true, description = "Ordered list of `UiKit.Tab({ id, label, badge, children })` descriptors." },
            { name = "activeTab", type = "string", default = "nil", required = false, description = "ID of the currently selected tab." },
            { name = "source", type = "string", default = "GameUi.Common.PaletteTab", required = false, description = "Native `.layout#controlID` tab template." },
            { name = "background", type = "{ source: string, instanceId: number }", default = "GameUi.Common.PaletteTabStrip", required = false, description = "Native tab strip backing control." },
            { name = "action", type = "string", default = "nil", required = false, description = "Action emitted with `ev.value = tabId` when switching tabs." },
        },
        playground = {
            initialState = {
                activeTab = "mods",
                badgeCount = "2",
            },
            controls = {
                {
                    key = "activeTab",
                    label = "Active Tab",
                    kind = "select",
                    options = {
                        { value = "mods", label = "Installed Mods" },
                        { value = "native", label = "Native DLLs" },
                        { value = "keybinds", label = "Keybinds" },
                    },
                },
                { key = "badgeCount", label = "Native Tab Badge", kind = "input" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_palette_tab" and ev.value then
                    st.activeTab = tostring(ev.value)
                end
            end,
            render = function(s, kit)
                return kit.Tabs({
                    id = "pg_palette_tabs",
                    variant = kit.TabVariants.Palette,
                    activeTab = s.activeTab,
                    action = "demo_palette_tab",
                    tabs = {
                        kit.Tab({
                            id = "mods",
                            label = "Installed Mods",
                            children = { kit.Text("Active authoring & property mods loaded in the current session.") },
                        }),
                        kit.Tab({
                            id = "native",
                            label = "Native DLLs",
                            badge = s.badgeCount ~= "" and s.badgeCount or nil,
                            children = { kit.Text("SHA-256 verified Win32 and Dev UI modules.") },
                        }),
                        kit.Tab({
                            id = "keybinds",
                            label = "Keybinds",
                            children = { kit.Text("Global and in-game keyboard shortcuts.") },
                        }),
                    },
                })
            end,
        },
        examples = {
            {
                id = "inspector_strip_badges",
                title = "Inspector Strip with Badges",
                description = "Full `PaletteTab` strip with live counter badges (`NotificationIndicator`) and per-tab panel content.",
                codeLuau = [[local UiKit = api.ui.kit

local tabs = UiKit.Tabs({
    id = "mods_tabs",
    variant = UiKit.TabVariants.Palette,
    activeTab = "installed",
    action = "switch_mods_tab",
    tabs = {
        UiKit.Tab({ id = "installed", label = "Installed", badge = "12", children = { UiKit.Text("12 active mods.") } }),
        UiKit.Tab({ id = "updates", label = "Updates", badge = "3", children = { UiKit.Text("3 updates ready.") } }),
    },
})]],
                codeTsx = [[import { Tab, Tabs, TabVariants, Text } from "simoder-base/ui/jsx-runtime";

export function ModsTabStrip({ active, onChange }: { active: string; onChange: (id: string) => void }) {
    return (
        <Tabs id="mods_tabs" variant={TabVariants.Palette} activeTab={active} onTabChange={onChange}>
            <Tab id="installed" label="Installed" badge="12">
                <Text text="12 active mods." />
            </Tab>
            <Tab id="updates" label="Updates" badge="3">
                <Text text="3 updates ready." />
            </Tab>
        </Tabs>
    );
}]],
                codeJsx = [[import { Tab, Tabs, TabVariants, Text } from "simoder-base/ui/jsx-runtime";

export function ModsTabStrip({ active, onChange }) {
    return (
        <Tabs id="mods_tabs" variant={TabVariants.Palette} activeTab={active} onTabChange={onChange}>
            <Tab id="installed" label="Installed" badge="12">
                <Text text="12 active mods." />
            </Tab>
            <Tab id="updates" label="Updates" badge="3">
                <Text text="3 updates ready." />
            </Tab>
        </Tabs>
    );
}]],
                render = function(kit)
                    return kit.Tabs({
                        id = "ex_pal_tabs",
                        variant = kit.TabVariants.Palette,
                        activeTab = "installed",
                        action = "ex_pal_tab_change",
                        tabs = {
                            kit.Tab({ id = "installed", label = "Installed", badge = "12", children = { kit.Text("12 active mods.") } }),
                            kit.Tab({ id = "updates", label = "Updates", badge = "3", children = { kit.Text("3 updates ready.") } }),
                        },
                    })
                end,
            },
        },
    },
    {
        id = "horizontal_tabs",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Navigation" },
        title = "HorizontalTabs",
        summary = "Genuine SimCity FrontEnd horizontal tab strip (`0x14AB4FC4#242222015`, `Tab_Button_Horizonal_Gradient` / `Tab_Btm_Normal_Rounded`) used for secondary section navigation.",
        sourceRef = "0x14AB4FC4#242222015",
        props = {
            { name = "variant", type = "'horizontal' | 'palette'", default = "'palette'", required = false, description = "Set `TabVariants.Horizontal` to select `0x14AB4FC4#242222015`." },
            { name = "tabs", type = "UiNode[]", default = "{}", required = true, description = "List of `UiKit.Tab` items." },
            { name = "activeTab", type = "string", default = "nil", required = false, description = "Active tab identifier." },
            { name = "action", type = "string", default = "nil", required = false, description = "Action emitted on tab selection." },
        },
        playground = {
            initialState = {
                activeTab = "graphics",
            },
            controls = {
                {
                    key = "activeTab",
                    label = "Active Section",
                    kind = "select",
                    options = {
                        { value = "general", label = "General" },
                        { value = "graphics", label = "Graphics" },
                        { value = "audio", label = "Audio" },
                    },
                },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_horiz_tab" and ev.value then
                    st.activeTab = tostring(ev.value)
                end
            end,
            render = function(s, kit)
                return kit.Tabs({
                    id = "pg_horiz_tabs",
                    variant = kit.TabVariants.Horizontal,
                    activeTab = s.activeTab,
                    action = "demo_horiz_tab",
                    tabs = {
                        kit.Tab({ id = "general", label = "General", children = { kit.Text("Region & simulation preferences.") } }),
                        kit.Tab({ id = "graphics", label = "Graphics", children = { kit.Text("Lighting, shadows, and texture detail.") } }),
                        kit.Tab({ id = "audio", label = "Audio", children = { kit.Text("Music, speech, and city ambience.") } }),
                    },
                })
            end,
        },
        examples = {
            {
                id = "frontend_section_tabs",
                title = "FrontEnd Section Tabs",
                description = "Secondary sub-navigation bar used inside settings dialogs and example switchers.",
                codeLuau = [[local UiKit = api.ui.kit

local subTabs = UiKit.Tabs({
    id = "region_subtabs",
    variant = UiKit.TabVariants.Horizontal,
    activeTab = "trade",
    action = "select_region_subtab",
    tabs = {
        UiKit.Tab({ id = "cities", label = "Cities" }),
        UiKit.Tab({ id = "trade", label = "Regional Trade" }),
        UiKit.Tab({ id = "great_works", label = "Great Works" }),
    },
})]],
                codeTsx = [[import { Tab, Tabs, TabVariants } from "simoder-base/ui/jsx-runtime";

export function RegionSectionTabs({ active, onSelect }: { active: string; onSelect: (id: string) => void }) {
    return (
        <Tabs id="region_subtabs" variant={TabVariants.Horizontal} activeTab={active} onTabChange={onSelect}>
            <Tab id="cities" label="Cities" />
            <Tab id="trade" label="Regional Trade" />
            <Tab id="great_works" label="Great Works" />
        </Tabs>
    );
}]],
                codeJsx = [[import { Tab, Tabs, TabVariants } from "simoder-base/ui/jsx-runtime";

export function RegionSectionTabs({ active, onSelect }) {
    return (
        <Tabs id="region_subtabs" variant={TabVariants.Horizontal} activeTab={active} onTabChange={onSelect}>
            <Tab id="cities" label="Cities" />
            <Tab id="trade" label="Regional Trade" />
            <Tab id="great_works" label="Great Works" />
        </Tabs>
    );
}]],
                render = function(kit)
                    return kit.Tabs({
                        id = "ex_horiz_region",
                        variant = kit.TabVariants.Horizontal,
                        activeTab = "trade",
                        action = "ex_horiz_select",
                        tabs = {
                            kit.Tab({ id = "cities", label = "Cities" }),
                            kit.Tab({ id = "trade", label = "Regional Trade" }),
                            kit.Tab({ id = "great_works", label = "Great Works" }),
                        },
                    })
                end,
            },
        },
    },
    {
        id = "panel_scroll",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Containers & Feedback" },
        title = "Panel & ScrollPanel",
        summary = "Genuine SimCity 9-slice container surfaces (`BuildingRollover_Background_White`, `Panel_Recessed_Background`, `Panel_Header`, `Notice`) with optional selectable text and vertical scroll regions.",
        sourceRef = "BuildingRollover_Background_White / Panel_Recessed_Background",
        props = {
            { name = "label", type = "string", default = "nil", required = false, description = "Optional section header rendered at the top of the panel." },
            { name = "text", type = "string", default = "nil", required = false, description = "Body paragraph text." },
            { name = "tone", type = "UiTone", default = "'default'", required = false, description = "Semantic surface tone (`default`, `primary`, `danger`, `scroll`)." },
            { name = "className", type = "string", default = "nil", required = false, description = "Native SimCity surface class (`NativeClasses.PanelRecessed`, `PanelHeader`, etc.)." },
            { name = "selectable", type = "boolean", default = "false", required = false, description = "Enables text selection for diagnostics, hashes, and paths." },
        },
        playground = {
            initialState = {
                title = "Regional Power Balance",
                body = "Surplus capacity: +142 MW exported to neighboring cities.",
                recessed = false,
            },
            controls = {
                { key = "title", label = "Panel Title", kind = "input" },
                { key = "body", label = "Body Text", kind = "input" },
                { key = "recessed", label = "Recessed Surface", kind = "checkbox" },
            },
            render = function(s, kit)
                return kit.Panel({
                    id = "pg_panel_surface",
                    label = s.title,
                    text = s.body,
                    className = s.recessed and kit.NativeClasses.PanelRecessed or nil,
                    selectable = true,
                    style = { minWidth = "320px" },
                })
            end,
        },
        examples = {
            {
                id = "recessed_scrollable_list",
                title = "Recessed Scrollable List",
                description = "Combines `ScrollPanel` with `NativeClasses.PanelRecessed` for bounded diagnostic logs or mod inventories.",
                codeLuau = [[local UiKit = api.ui.kit

local logList = UiKit.ScrollPanel({
    id = "telemetry_scroll",
    label = "Recent Events",
    className = UiKit.NativeClasses.PanelRecessed,
    style = { maxHeight = "120px", minWidth = "300px" },
    children = {
        UiKit.Text("[12:01] Loaded simoder.base"),
        UiKit.Text("[12:02] Registered 20 UiKit gallery pages"),
        UiKit.Text("[12:03] Attached scrui root window"),
    },
})]],
                codeTsx = [[import { NativeClasses, ScrollPanel, Text } from "simoder-base/ui/jsx-runtime";

export function TelemetryScrollList() {
    return (
        <ScrollPanel id="telemetry_scroll" label="Recent Events" className={NativeClasses.PanelRecessed} style={{ maxHeight: "120px", minWidth: "300px" }}>
            <Text text="[12:01] Loaded simoder.base" />
            <Text text="[12:02] Registered 20 UiKit gallery pages" />
            <Text text="[12:03] Attached scrui root window" />
        </ScrollPanel>
    );
}]],
                codeJsx = [[import { NativeClasses, ScrollPanel, Text } from "simoder-base/ui/jsx-runtime";

export function TelemetryScrollList() {
    return (
        <ScrollPanel id="telemetry_scroll" label="Recent Events" className={NativeClasses.PanelRecessed} style={{ maxHeight: "120px", minWidth: "300px" }}>
            <Text text="[12:01] Loaded simoder.base" />
            <Text text="[12:02] Registered 20 UiKit gallery pages" />
            <Text text="[12:03] Attached scrui root window" />
        </ScrollPanel>
    );
}]],
                render = function(kit)
                    return kit.ScrollPanel({
                        id = "ex_panel_scroll",
                        label = "Recent Events",
                        className = kit.NativeClasses.PanelRecessed,
                        style = { maxHeight = "110px", minWidth = "300px" },
                        children = {
                            kit.Text("[12:01] Loaded simoder.base"),
                            kit.Text("[12:02] Registered 20 UiKit gallery pages"),
                            kit.Text("[12:03] Attached scrui root window"),
                        },
                    })
                end,
            },
            {
                id = "danger_notice",
                title = "Danger Notice",
                description = "High-visibility security or conflict alert built with `UiKit.Notice(..., Tones.Danger)`.",
                codeLuau = [[local UiKit = api.ui.kit

local alert = UiKit.Notice(
    "Verify SHA-256 digest before approving unrestricted native Win32 DLL modules.",
    UiKit.Tones.Danger,
    true
)]],
                codeTsx = [[import { Notice, Tones } from "simoder-base/ui/jsx-runtime";

export const SecurityNotice = () => (
    <Notice tone={Tones.Danger} text="Verify SHA-256 digest before approving unrestricted native Win32 DLL modules." selectable />
);]],
                codeJsx = [[import { Notice, Tones } from "simoder-base/ui/jsx-runtime";

export const SecurityNotice = () => (
    <Notice tone={Tones.Danger} text="Verify SHA-256 digest before approving unrestricted native Win32 DLL modules." selectable />
);]],
                render = function(kit)
                    return kit.Notice(
                        "Verify SHA-256 digest before approving unrestricted native Win32 DLL modules.",
                        kit.Tones.Danger,
                        true
                    )
                end,
            },
        },
    },
    {
        id = "progress_bar",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Containers & Feedback" },
        title = "ProgressBar",
        summary = "Genuine SimCity horizontal progress meter deserialized from `Layouts/Region/ProgressBar_horizontal.js` with proportional fill clipping.",
        sourceRef = "Layouts/Region/ProgressBar_horizontal.js",
        props = {
            { name = "value", type = "number", default = "0", required = false, description = "Current progress value in `[min, max]`." },
            { name = "min", type = "number", default = "0", required = false, description = "Minimum value." },
            { name = "max", type = "number", default = "100", required = false, description = "Maximum value." },
            { name = "label", type = "string", default = "nil", required = false, description = "Optional meter label." },
        },
        playground = {
            initialState = {
                label = "Great Work Construction",
                value = 64,
            },
            controls = {
                { key = "label", label = "Label", kind = "input" },
                { key = "value", label = "Progress (%)", kind = "slider", min = 0, max = 100, step = 2 },
            },
            render = function(s, kit)
                return kit.ProgressBar({
                    id = "pg_progress_bar",
                    label = s.label ~= "" and s.label or nil,
                    min = 0,
                    max = 100,
                    value = tonumber(s.value) or 64,
                })
            end,
        },
        examples = {
            {
                id = "capacity_meter",
                title = "Capacity Meter (0..100%)",
                description = "Displays regional resource delivery progress using `ProgressBar_horizontal.js`.",
                codeLuau = [[local UiKit = api.ui.kit

local meter = UiKit.ProgressBar({
    id = "alloy_delivery",
    label = "Alloy Delivery (680 / 1000 Tons)",
    min = 0,
    max = 1000,
    value = 680,
})]],
                codeTsx = [[import { ProgressBar } from "simoder-base/ui/jsx-runtime";

export const AlloyDeliveryMeter = () => (
    <ProgressBar id="alloy_delivery" label="Alloy Delivery (680 / 1000 Tons)" min={0} max={1000} value={680} />
);]],
                codeJsx = [[import { ProgressBar } from "simoder-base/ui/jsx-runtime";

export const AlloyDeliveryMeter = () => (
    <ProgressBar id="alloy_delivery" label="Alloy Delivery (680 / 1000 Tons)" min={0} max={1000} value={680} />
);]],
                render = function(kit)
                    return kit.ProgressBar({
                        id = "ex_prog_alloy",
                        label = "Alloy Delivery (680 / 1000 Tons)",
                        min = 0,
                        max = 1000,
                        value = 680,
                    })
                end,
            },
        },
    },
    {
        id = "game_layout",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Advanced" },
        title = "GameLayout",
        summary = "Low-level escape hatch that deserializes any SimCity `.layout` JSON resource (by hex instance ID or `Layouts/...` path, optionally targeting `#controlID`) through `window.scrui.cControlBase.Deserialize`.",
        sourceRef = "0x17A4BA99 / 0x0BDF6A39 / 0x4C4E6600",
        props = {
            { name = "layout", type = "string", default = "required", required = true, description = "Resource identifier (`'0xHEX'`, `'0xHEX#controlID'`, or `'Layouts/.../File.js#controlID'`)." },
            { name = "label", type = "string", default = "nil", required = false, description = "Optional text injected into the resolved `cText` descendant." },
            { name = "width", type = "number", default = "nil", required = false, description = "Optional explicit width override." },
            { name = "height", type = "number", default = "nil", required = false, description = "Optional explicit height override." },
            { name = "action", type = "string", default = "nil", required = false, description = "Optional click action bound to interactive `cButton` controls." },
        },
        playground = {
            initialState = {
                layout = "0x17A4BA99#241725112",
                label = "Direct .layout Control",
            },
            controls = {
                {
                    key = "layout",
                    label = "Layout Resource",
                    kind = "select",
                    options = {
                        { value = "0x17A4BA99#241725112", label = "0x17A4BA99#241725112 (Standard)" },
                        { value = "0x0BDF6A39#250014816", label = "0x0BDF6A39#250014816 (Confirm)" },
                        { value = "0x0BDF6A39#250014817", label = "0x0BDF6A39#250014817 (Danger)" },
                        { value = "0x4C4E6600#237051648", label = "0x4C4E6600#237051648 (Play)" },
                    },
                },
                { key = "label", label = "Control Text", kind = "input" },
            },
            render = function(s, kit)
                return kit.GameLayout({
                    id = "pg_game_layout",
                    layout = s.layout,
                    native = true,
                    label = s.label,
                    action = "demo_raw_layout_click",
                })
            end,
        },
        examples = {
            {
                id = "declarative_layout_composition",
                title = "Declarative .layout Composition",
                description = "Instantiates an arbitrary SimCity `.layout#controlID` resource directly from `SimCity_App.package`.",
                codeLuau = [[local UiKit = api.ui.kit

local rawCtrl = UiKit.GameLayout({
    id = "custom_scrui_ctrl",
    layout = "0x0BDF6A39#250014816",
    native = true,
    label = "Deserialize Control",
    action = "raw_ctrl_clicked",
})]],
                codeTsx = [[import { GameLayout } from "simoder-base/ui/jsx-runtime";

export const RawScruiControl = () => (
    <GameLayout id="custom_scrui_ctrl" layout="0x0BDF6A39#250014816" action="raw_ctrl_clicked" />
);]],
                codeJsx = [[import { GameLayout } from "simoder-base/ui/jsx-runtime";

export const RawScruiControl = () => (
    <GameLayout id="custom_scrui_ctrl" layout="0x0BDF6A39#250014816" action="raw_ctrl_clicked" />
);]],
                render = function(kit)
                    return kit.GameLayout({
                        id = "ex_raw_layout",
                        layout = "0x0BDF6A39#250014816",
                        native = true,
                        label = "Deserialize Control",
                        action = "ex_raw_ctrl_clicked",
                    })
                end,
            },
        },
    },
}

return table.freeze(PAGES)
