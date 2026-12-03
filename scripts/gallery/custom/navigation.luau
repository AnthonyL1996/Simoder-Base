--[[ @summary Gallery component pages for Custom.TreeTable and Custom.Accordion. ]]

local PAGES = {
    {
        id = "custom_tree_table",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Navigation" },
        title = "Custom.TreeTable",
        summary = "Full tabular hierarchical grid (`table-layout: fixed`, EAWebKit-2011-safe) with a sticky column header bar, visible vertical and horizontal cell dividers, inline expand/collapse chevrons, aligned secondary columns, and keyboard navigation.",
        sourceRef = "Custom (TreeTable)",
        props = {
            { name = "columns", type = "{ key: string, label: string, width?: number | string, align?: string }[]", default = "{}", required = true, description = "Column definitions shared identically between sticky header and body." },
            { name = "rows", type = "TreeTableRow[]", default = "{}", required = true, description = "Hierarchical rows with `id`, `label`, `cells`, `children`, `expanded`." },
            { name = "selectedId", type = "string", default = "nil", required = false, description = "Currently highlighted row ID." },
            { name = "action / expandAction", type = "string", default = "'tree_select' / 'tree_toggle'", required = false, description = "Actions emitted on row selection and chevron toggle." },
        },
        playground = {
            initialState = {
                selectedId = "std_btn",
                expandedButtons = true,
                showHeader = true,
            },
            controls = {
                { key = "showHeader", label = "Sticky Column Header", kind = "checkbox" },
                { key = "expandedButtons", label = "Expand 'Buttons' Folder", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_tt_select" and ev.targetId then
                    st.selectedId = tostring(ev.targetId)
                elseif ev.action == "demo_tt_toggle" and ev.targetId == "cat_buttons" then
                    st.expandedButtons = not st.expandedButtons
                end
            end,
            render = function(s, kit)
                local Custom = kit.Custom
                return Custom.TreeTable({
                    id = "pg_custom_treetable",
                    selectedId = s.selectedId,
                    showHeader = s.showHeader ~= false,
                    maxHeight = 220,
                    action = "demo_tt_select",
                    expandAction = "demo_tt_toggle",
                    columns = {
                        { key = "name", label = "Component", width = "55%" },
                        { key = "origin", label = "Origin", width = "25%" },
                        { key = "size", label = "Base", width = "20%", align = "right" },
                    },
                    rows = {
                        Custom.TreeTableRow({
                            id = "cat_buttons",
                            label = "Buttons",
                            badge = "2",
                            expanded = s.expandedButtons ~= false,
                            selectable = false,
                            cells = { "Group", "-" },
                            children = {
                                Custom.TreeTableRow({
                                    id = "std_btn",
                                    label = "StandardButton",
                                    cells = { "Vanilla", "130x28" },
                                }),
                                Custom.TreeTableRow({
                                    id = "rnd_btn",
                                    label = "Custom.RoundButton",
                                    cells = { "Custom", "22x22" },
                                }),
                            },
                        }),
                        Custom.TreeTableRow({
                            id = "combo",
                            label = "Custom.ComboBox",
                            cells = { "Custom", "195x28" },
                        }),
                    },
                })
            end,
        },
        examples = {
            {
                id = "navigation_treetable",
                title = "Multi-Column Navigation Drawer",
                description = "Tabular tree replacing flat folder lists with aligned Origin/Status columns.",
                codeLuau = [[local Custom = UiKit.Custom
Custom.TreeTable({
    id = "nav",
    selectedId = "b",
    columns = { { key = "name", label = "Item" }, { key = "kind", label = "Kind", width = 80 } },
    rows = {
        Custom.TreeTableRow({
            id = "f",
            label = "Controls",
            expanded = true,
            cells = { "Folder" },
            children = { Custom.TreeTableRow({ id = "b", label = "Button", cells = { "Widget" } }) },
        }),
    },
})]],
                codeTsx = [[import { Custom } from "simoder-base/ui/jsx-runtime";

export const NavTreeTable = () => (
    <Custom.TreeTable
        id="nav"
        selectedId="b"
        columns={[{ key: "name", label: "Item" }, { key: "kind", label: "Kind", width: 80 }]}
    >
        <Custom.TreeTableRow id="f" label="Controls" expanded cells={["Folder"]}>
            <Custom.TreeTableRow id="b" label="Button" cells={["Widget"]} />
        </Custom.TreeTableRow>
    </Custom.TreeTable>
);]],
                codeJsx = [[import { Custom } from "simoder-base/ui/jsx-runtime";

export const NavTreeTable = () => (
    <Custom.TreeTable
        id="nav"
        selectedId="b"
        columns={[{ key: "name", label: "Item" }, { key: "kind", label: "Kind", width: 80 }]}
    >
        <Custom.TreeTableRow id="f" label="Controls" expanded cells={["Folder"]}>
            <Custom.TreeTableRow id="b" label="Button" cells={["Widget"]} />
        </Custom.TreeTableRow>
    </Custom.TreeTable>
);]],
                render = function(kit)
                    local Custom = kit.Custom
                    return Custom.TreeTable({
                        id = "ex_tt_nav",
                        selectedId = "ex_b",
                        columns = {
                            { key = "name", label = "Item" },
                            { key = "kind", label = "Kind", width = 80 },
                        },
                        rows = {
                            Custom.TreeTableRow({
                                id = "ex_f",
                                label = "Controls",
                                expanded = true,
                                selectable = false,
                                cells = { "Folder" },
                                children = {
                                    Custom.TreeTableRow({ id = "ex_b", label = "Button", cells = { "Widget" } }),
                                },
                            }),
                        },
                    })
                end,
            },
        },
    },
    {
        id = "custom_accordion",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Navigation" },
        title = "Custom.Accordion",
        summary = "SimCity-styled collapsible `Accordion` using `FE_Accordion_*` header states, rotating chevron, `single`/`multiple` expand modes, nesting, and `play_entry_open`/`play_entry_close` audio.",
        sourceRef = "0x99664CD5#240602255 (FE_Accordion_*)",
        props = {
            { name = "multiple", type = "boolean", default = "false", required = false, description = "Allows multiple sections open simultaneously when `true`." },
            { name = "items", type = "AccordionItem[]", default = "{}", required = true, description = "Collapsible sections with `id`, `label`, `badge`, `icon`, `children`." },
        },
        playground = {
            initialState = {
                multiple = false,
                secPropsOpen = true,
                secNotesOpen = false,
            },
            controls = {
                { key = "multiple", label = "Allow Multiple Open", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_custom_acc_toggle" then
                    local nextOpen = (tostring(ev.value) == "true")
                    if ev.targetId == "sec_props" then
                        st.secPropsOpen = nextOpen
                        if st.multiple ~= true and nextOpen then st.secNotesOpen = false end
                    elseif ev.targetId == "sec_notes" then
                        st.secNotesOpen = nextOpen
                        if st.multiple ~= true and nextOpen then st.secPropsOpen = false end
                    end
                end
            end,
            render = function(s, kit)
                local Custom = kit.Custom
                return Custom.Accordion({
                    id = "pg_custom_accordion",
                    multiple = s.multiple == true,
                    action = "demo_custom_acc_toggle",
                    items = {
                        Custom.AccordionItem({
                            id = "sec_props",
                            label = "Props & Contract",
                            badge = "4",
                            expanded = s.secPropsOpen == true,
                            children = { kit.Text("Strongly typed props validated by UiManager.") },
                        }),
                        Custom.AccordionItem({
                            id = "sec_notes",
                            label = "Compatibility Notes",
                            expanded = s.secNotesOpen == true,
                            children = {
                                Custom.Accordion({
                                    id = "pg_nested_acc",
                                    items = {
                                        Custom.AccordionItem({
                                            id = "nested_ea",
                                            label = "EAWebKit 2011 Safe",
                                            defaultExpanded = true,
                                            children = { kit.MutedText("Uses block/table layout without flex or grid.") },
                                        }),
                                    },
                                }),
                            },
                        }),
                    },
                })
            end,
            renderVanilla = function(_s, kit)
                return kit.TreeFolder({
                    id = "pg_vanilla_acc_cmp",
                    label = "Props & Contract",
                    badge = "4",
                    expanded = true,
                    children = { kit.Text("Vanilla TreeFolder comparison.") },
                })
            end,
        },
        examples = {
            {
                id = "single_vs_nested",
                title = "Single-Expand & Nested Accordion",
                description = "Accordion sections suitable for documentation panels and settings groups.",
                codeLuau = [[local Custom = UiKit.Custom
Custom.Accordion({
    id = "acc",
    multiple = false,
    items = {
        Custom.AccordionItem({ id = "a", label = "Overview", defaultExpanded = true, children = { UiKit.Text("Summary") } }),
        Custom.AccordionItem({ id = "b", label = "Details", children = { UiKit.MutedText("More info") } }),
    },
})]],
                codeTsx = [[import { Custom, MutedText, Text } from "simoder-base/ui/jsx-runtime";

export const DocsAccordion = () => (
    <Custom.Accordion id="acc">
        <Custom.AccordionItem id="a" label="Overview" defaultExpanded>
            <Text text="Summary" />
        </Custom.AccordionItem>
        <Custom.AccordionItem id="b" label="Details">
            <MutedText text="More info" />
        </Custom.AccordionItem>
    </Custom.Accordion>
);]],
                codeJsx = [[import { Custom, MutedText, Text } from "simoder-base/ui/jsx-runtime";

export const DocsAccordion = () => (
    <Custom.Accordion id="acc">
        <Custom.AccordionItem id="a" label="Overview" defaultExpanded>
            <Text text="Summary" />
        </Custom.AccordionItem>
        <Custom.AccordionItem id="b" label="Details">
            <MutedText text="More info" />
        </Custom.AccordionItem>
    </Custom.Accordion>
);]],
                render = function(kit)
                    local Custom = kit.Custom
                    return Custom.Accordion({
                        id = "ex_acc_demo",
                        items = {
                            Custom.AccordionItem({ id = "a", label = "Overview", defaultExpanded = true, children = { kit.Text("Summary") } }),
                            Custom.AccordionItem({ id = "b", label = "Details", children = { kit.MutedText("More info") } }),
                        },
                    })
                end,
            },
        },
    },
    {
        id = "custom_tabs",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Navigation" },
        title = "Custom.Tabs (PaletteTabs)",
        summary = "9-slice `Custom.Button`-backed tab strip replacing stretched raster PaletteTabs; supports equal-width flexing, `NotificationIndicator` badges, and sharp/palette surfaces.",
        sourceRef = "0x17A4BA99#241725112 + 0x0BDF6A39#250014816",
        props = {
            { name = "activeTab", type = "string", default = "nil", required = false, description = "ID of the active tab." },
            { name = "variant", type = "'palette' | 'horizontal'", default = "'palette'", required = false, description = "Tab strip container style." },
            { name = "tabs", type = "Tab[]", default = "{}", required = true, description = "List of `UiKit.Tab` items." },
        },
        playground = {
            initialState = {
                activeTab = "mods",
                badgeCount = "3",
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
                { key = "badgeCount", label = "Badge Count", kind = "input" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_custom_tabs" and ev.value then
                    st.activeTab = tostring(ev.value)
                end
            end,
            render = function(s, kit)
                return kit.Custom.Tabs({
                    id = "pg_custom_tabs",
                    variant = "palette",
                    activeTab = s.activeTab,
                    action = "demo_custom_tabs",
                    tabs = {
                        kit.Tab({ id = "mods", label = "Installed Mods", children = { kit.Text("9-slice tabs never stretch when resized.") } }),
                        kit.Tab({ id = "native", label = "Native DLLs", badge = s.badgeCount ~= "" and s.badgeCount or nil, children = { kit.Text("Verified Win32 DLL modules.") } }),
                        kit.Tab({ id = "keybinds", label = "Keybinds", children = { kit.Text("Keyboard shortcuts.") } }),
                    },
                })
            end,
            renderVanilla = function(s, kit)
                return kit.Tabs({
                    id = "pg_vanilla_tabs_cmp",
                    variant = kit.TabVariants.Palette,
                    activeTab = s.activeTab,
                    action = "demo_custom_tabs",
                    tabs = {
                        kit.Tab({ id = "mods", label = "Installed Mods", children = { kit.Text("Vanilla PaletteTabs comparison.") } }),
                        kit.Tab({ id = "native", label = "Native DLLs", badge = s.badgeCount ~= "" and s.badgeCount or nil, children = { kit.Text("Vanilla tab strip.") } }),
                        kit.Tab({ id = "keybinds", label = "Keybinds", children = { kit.Text("Vanilla keybinds tab.") } }),
                    },
                })
            end,
        },
        examples = {
            {
                id = "custom_palette_strip",
                title = "9-Slice Palette Tab Strip",
                description = "Drop-in scalable replacement for `PaletteTabs` without image stretching.",
                codeLuau = [=[local Custom = UiKit.Custom
Custom.Tabs({
    id = "tabs",
    variant = "palette",
    activeTab = "general",
    tabs = {
        UiKit.Tab({ id = "general", label = "General", children = { UiKit.Text("General settings") } }),
        UiKit.Tab({ id = "updates", label = "Updates", badge = "2", children = { UiKit.Text("2 updates") } }),
    },
})]=],
                codeTsx = [=[import { Custom, Tab, Text } from "simoder-base/ui/jsx-runtime";

export const ScalableTabs = () => (
    <Custom.Tabs id="tabs" variant="palette" activeTab="general">
        <Tab id="general" label="General"><Text text="General settings" /></Tab>
        <Tab id="updates" label="Updates" badge="2"><Text text="2 updates" /></Tab>
    </Custom.Tabs>
);]=],
                codeJsx = [=[import { Custom, Tab, Text } from "simoder-base/ui/jsx-runtime";

export const ScalableTabs = () => (
    <Custom.Tabs id="tabs" variant="palette" activeTab="general">
        <Tab id="general" label="General"><Text text="General settings" /></Tab>
        <Tab id="updates" label="Updates" badge="2"><Text text="2 updates" /></Tab>
    </Custom.Tabs>
);]=],
                render = function(kit)
                    return kit.Custom.Tabs({
                        id = "ex_ct_tabs",
                        variant = "palette",
                        activeTab = "general",
                        tabs = {
                            kit.Tab({ id = "general", label = "General", children = { kit.Text("General settings") } }),
                            kit.Tab({ id = "updates", label = "Updates", badge = "2", children = { kit.Text("2 updates") } }),
                        },
                    })
                end,
            },
        },
    },
}

return table.freeze(PAGES)
