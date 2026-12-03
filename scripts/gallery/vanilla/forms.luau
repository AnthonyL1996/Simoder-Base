--[[ @summary Gallery component pages for native SimCity form controls (Dropdown, TextInput, Slider, Checkbox, Keybind). ]]

local PAGES = {
    {
        id = "dropdown",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Forms" },
        title = "Dropdown",
        summary = "Genuine SimCity `cDropDown` control deserialized from `Layouts/GlobalUI/SettingsDropdown.js#241695798` + `SettingsDropdownItem.js` popup items (`FE_DropDownButton_*`). Zero HTML `<select>` fallback.",
        sourceRef = "Layouts/GlobalUI/SettingsDropdown.js#241695798",
        props = {
            { name = "options", type = "{ value: string, label: string }[]", default = "{}", required = true, description = "Ordered list of selectable items populated via `cDropDown.AddItem`." },
            { name = "value", type = "string", default = "nil", required = false, description = "Currently selected option value." },
            { name = "label", type = "string", default = "nil", required = false, description = "Optional field caption rendered beside or above the dropdown." },
            { name = "width", type = "number", default = "220", required = false, description = "Control width in pixels." },
            { name = "action", type = "string", default = "nil", required = false, description = "Action emitted with `ev.value` when an item is selected." },
            { name = "disabled", type = "boolean", default = "false", required = false, description = "Disables popup expansion." },
        },
        playground = {
            initialState = {
                label = "Lighting Quality",
                selected = "high",
                width = 220,
                disabled = false,
            },
            controls = {
                { key = "label", label = "Field Label", kind = "input" },
                {
                    key = "selected",
                    label = "Selected Option",
                    kind = "select",
                    options = {
                        { value = "low", label = "Low" },
                        { value = "medium", label = "Medium" },
                        { value = "high", label = "High" },
                        { value = "ultra", label = "Ultra" },
                    },
                },
                { key = "width", label = "Width (px)", kind = "slider", min = 140, max = 320, step = 10 },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_dropdown_change" and ev.value then
                    st.selected = tostring(ev.value)
                end
            end,
            render = function(s, kit)
                return kit.Dropdown({
                    id = "pg_dropdown",
                    label = s.label ~= "" and s.label or nil,
                    width = tonumber(s.width) or 220,
                    value = s.selected,
                    disabled = s.disabled == true,
                    action = "demo_dropdown_change",
                    options = {
                        { value = "low", label = "Low" },
                        { value = "medium", label = "Medium" },
                        { value = "high", label = "High" },
                        { value = "ultra", label = "Ultra" },
                    },
                })
            end,
        },
        examples = {
            {
                id = "labeled_settings_row",
                title = "Labeled Settings Row",
                description = "Full SimCity Options-style row pairing a field label with `SettingsDropdown.js`.",
                codeLuau = [[local UiKit = api.ui.kit

local qualityRow = UiKit.Dropdown({
    id = "sim_speed_preset",
    label = "Simulation Preset",
    value = "balanced",
    width = 230,
    action = "change_preset",
    options = {
        { value = "eco", label = "Eco Saver" },
        { value = "balanced", label = "Balanced (Default)" },
        { value = "turbo", label = "Cheetah Overdrive" },
    },
})]],
                codeTsx = [[import { Dropdown } from "simoder-base/ui/jsx-runtime";

export function SimulationPresetRow({ value, onChange }: { value: string; onChange: (v: string) => void }) {
    return (
        <Dropdown
            id="sim_speed_preset"
            label="Simulation Preset"
            value={value}
            width={230}
            onChange={onChange}
            options={[
                { value: "eco", label: "Eco Saver" },
                { value: "balanced", label: "Balanced (Default)" },
                { value: "turbo", label: "Cheetah Overdrive" },
            ]}
        />
    );
}]],
                codeJsx = [[import { Dropdown } from "simoder-base/ui/jsx-runtime";

export function SimulationPresetRow({ value, onChange }) {
    return (
        <Dropdown
            id="sim_speed_preset"
            label="Simulation Preset"
            value={value}
            width={230}
            onChange={onChange}
            options={[
                { value: "eco", label: "Eco Saver" },
                { value: "balanced", label: "Balanced (Default)" },
                { value: "turbo", label: "Cheetah Overdrive" },
            ]}
        />
    );
}]],
                render = function(kit)
                    return kit.Dropdown({
                        id = "ex_dd_settings",
                        label = "Simulation Preset",
                        value = "balanced",
                        width = 230,
                        action = "ex_dd_preset",
                        options = {
                            { value = "eco", label = "Eco Saver" },
                            { value = "balanced", label = "Balanced (Default)" },
                            { value = "turbo", label = "Cheetah Overdrive" },
                        },
                    })
                end,
            },
            {
                id = "compact_toolbar_selector",
                title = "Compact Toolbar Selector",
                description = "Omits `label` and constrains `width = 165` for inline header toolbars.",
                codeLuau = [[local UiKit = api.ui.kit

local filterSelect = UiKit.Dropdown({
    id = "toolbar_filter",
    width = 165,
    value = "all",
    action = "filter_change",
    options = {
        { value = "all", label = "All Mods" },
        { value = "enabled", label = "Enabled Only" },
        { value = "updates", label = "Updates Ready" },
    },
})]],
                codeTsx = [[import { Dropdown } from "simoder-base/ui/jsx-runtime";

export const ToolbarFilter = () => (
    <Dropdown
        id="toolbar_filter"
        width={165}
        value="all"
        onChange={() => {}}
        options={[
            { value: "all", label: "All Mods" },
            { value: "enabled", label: "Enabled Only" },
            { value: "updates", label: "Updates Ready" },
        ]}
    />
);]],
                codeJsx = [[import { Dropdown } from "simoder-base/ui/jsx-runtime";

export const ToolbarFilter = () => (
    <Dropdown
        id="toolbar_filter"
        width={165}
        value="all"
        onChange={() => {}}
        options={[
            { value: "all", label: "All Mods" },
            { value: "enabled", label: "Enabled Only" },
            { value: "updates", label: "Updates Ready" },
        ]}
    />
);]],
                render = function(kit)
                    return kit.Dropdown({
                        id = "ex_dd_compact",
                        width = 165,
                        value = "all",
                        action = "ex_dd_filter",
                        options = {
                            { value = "all", label = "All Mods" },
                            { value = "enabled", label = "Enabled Only" },
                            { value = "updates", label = "Updates Ready" },
                        },
                    })
                end,
            },
        },
    },
    {
        id = "text_input",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Forms" },
        title = "TextInput",
        summary = "Genuine SimCity `cTextEdit` field (`0x3C432A3C#226152775`) using native `textInputPadded textTextFieldInput` typography and recessed border frame.",
        sourceRef = "0x3C432A3C#226152775",
        props = {
            { name = "value", type = "string", default = "''", required = false, description = "Controlled text value." },
            { name = "placeholder", type = "string", default = "nil", required = false, description = "Hint shown when the input is empty." },
            { name = "label", type = "string", default = "nil", required = false, description = "Optional field caption." },
            { name = "action", type = "string", default = "nil", required = false, description = "Action emitted with `ev.value` as text changes." },
            { name = "disabled", type = "boolean", default = "false", required = false, description = "Makes the input non-editable." },
        },
        playground = {
            initialState = {
                label = "City Name",
                value = "New SimNation",
                placeholder = "Enter city name...",
                disabled = false,
            },
            controls = {
                { key = "label", label = "Label", kind = "input" },
                { key = "value", label = "Value", kind = "input" },
                { key = "placeholder", label = "Placeholder", kind = "input" },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_input_change" then
                    st.value = tostring(ev.value or "")
                end
            end,
            render = function(s, kit)
                return kit.Input({
                    id = "pg_text_input",
                    label = s.label ~= "" and s.label or nil,
                    value = s.value,
                    placeholder = s.placeholder,
                    disabled = s.disabled == true,
                    action = "demo_input_change",
                })
            end,
        },
        examples = {
            {
                id = "region_search_input",
                title = "Region Name / Search Input",
                description = "Live filter field used in `Mods UI` and `UI Gallery` navigation drawers.",
                codeLuau = [[local UiKit = api.ui.kit

local searchField = UiKit.Input({
    id = "mod_search",
    value = "",
    placeholder = "Filter mods by name or ID...",
    action = "search_mods",
})]],
                codeTsx = [[import { Input } from "simoder-base/ui/jsx-runtime";

export function ModSearchBox({ query, onSearch }: { query: string; onSearch: (q: string) => void }) {
    return <Input id="mod_search" value={query} placeholder="Filter mods by name or ID..." onChange={onSearch} />;
}]],
                codeJsx = [[import { Input } from "simoder-base/ui/jsx-runtime";

export function ModSearchBox({ query, onSearch }) {
    return <Input id="mod_search" value={query} placeholder="Filter mods by name or ID..." onChange={onSearch} />;
}]],
                render = function(kit)
                    return kit.Input({
                        id = "ex_input_search",
                        value = "",
                        placeholder = "Filter mods by name or ID...",
                        action = "ex_search_mods",
                    })
                end,
            },
            {
                id = "disabled_readonly",
                title = "Disabled Read-Only Input",
                description = "Displays a locked identifier or path in disabled `cTextEdit` state.",
                codeLuau = [[local UiKit = api.ui.kit

local lockedInput = UiKit.Input({
    id = "install_dir",
    label = "Mods Folder",
    value = "C:/Games/SimCity/mods",
    disabled = true,
})]],
                codeTsx = [[import { Input } from "simoder-base/ui/jsx-runtime";

export const LockedPathInput = () => (
    <Input id="install_dir" label="Mods Folder" value="C:/Games/SimCity/mods" disabled />
);]],
                codeJsx = [[import { Input } from "simoder-base/ui/jsx-runtime";

export const LockedPathInput = () => (
    <Input id="install_dir" label="Mods Folder" value="C:/Games/SimCity/mods" disabled />
);]],
                render = function(kit)
                    return kit.Input({
                        id = "ex_input_locked",
                        label = "Mods Folder",
                        value = "C:/Games/SimCity/mods",
                        disabled = true,
                    })
                end,
            },
        },
    },
    {
        id = "slider",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Forms" },
        title = "Slider",
        summary = "Genuine SimCity horizontal track & draggable thumb control deserialized from `Layouts/GlobalUI/SettingsSlider.js` with live numeric readout.",
        sourceRef = "Layouts/GlobalUI/SettingsSlider.js",
        props = {
            { name = "value", type = "number", default = "0", required = false, description = "Current numeric value clamped to `[min, max]`." },
            { name = "min", type = "number", default = "0", required = false, description = "Minimum value." },
            { name = "max", type = "number", default = "100", required = false, description = "Maximum value." },
            { name = "step", type = "number", default = "1", required = false, description = "Quantization step increment." },
            { name = "label", type = "string", default = "nil", required = false, description = "Field caption shown beside the slider." },
            { name = "disabled", type = "boolean", default = "false", required = false, description = "Locks thumb dragging and track clicks." },
        },
        playground = {
            initialState = {
                label = "Audio Master Volume",
                value = 75,
                width = 195,
                step = "5",
                disabled = false,
            },
            controls = {
                { key = "label", label = "Label", kind = "input" },
                { key = "value", label = "Value", kind = "slider", min = 0, max = 100, step = 1 },
                { key = "width", label = "Width (px)", kind = "slider", min = 120, max = 320, step = 10 },
                {
                    key = "step",
                    label = "Step",
                    kind = "select",
                    options = {
                        { value = "1", label = "1" },
                        { value = "5", label = "5" },
                        { value = "10", label = "10" },
                    },
                },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_slider_change" then
                    st.value = tonumber(ev.value) or st.value
                end
            end,
            render = function(s, kit)
                return kit.Slider({
                    id = "pg_slider",
                    label = s.label ~= "" and s.label or nil,
                    min = 0,
                    max = 100,
                    step = tonumber(s.step) or 5,
                    value = tonumber(s.value) or 75,
                    width = tonumber(s.width) or 195,
                    disabled = s.disabled == true,
                    action = "demo_slider_change",
                })
            end,
        },
        examples = {
            {
                id = "stepped_tax_rate",
                title = "Stepped Tax Rate (0..20)",
                description = "Discrete `step = 1` slider modeled after SimCity Budget Finance tax controls.",
                codeLuau = [[local UiKit = api.ui.kit

local taxSlider = UiKit.Slider({
    id = "residential_tax",
    label = "Residential Tax (%)",
    min = 0,
    max = 20,
    step = 1,
    value = 9,
    action = "set_tax_rate",
})]],
                codeTsx = [[import { Slider } from "simoder-base/ui/jsx-runtime";

export function TaxSlider({ rate, onChange }: { rate: number; onChange: (next: string) => void }) {
    return <Slider id="residential_tax" label="Residential Tax (%)" min={0} max={20} step={1} value={rate} onChange={onChange} />;
}]],
                codeJsx = [[import { Slider } from "simoder-base/ui/jsx-runtime";

export function TaxSlider({ rate, onChange }) {
    return <Slider id="residential_tax" label="Residential Tax (%)" min={0} max={20} step={1} value={rate} onChange={onChange} />;
}]],
                render = function(kit)
                    return kit.Slider({
                        id = "ex_slider_tax",
                        label = "Residential Tax (%)",
                        min = 0,
                        max = 20,
                        step = 1,
                        value = 9,
                        action = "ex_set_tax",
                    })
                end,
            },
            {
                id = "percentage_volume",
                title = "Percentage Volume (0..100)",
                description = "Continuous `0..100` settings slider for audio or camera distance.",
                codeLuau = [[local UiKit = api.ui.kit

local volSlider = UiKit.Slider({
    id = "sfx_volume",
    label = "Ambient SFX Volume",
    min = 0,
    max = 100,
    step = 5,
    value = 80,
    action = "set_sfx_vol",
})]],
                codeTsx = [[import { Slider } from "simoder-base/ui/jsx-runtime";

export const AmbientVolumeSlider = () => (
    <Slider id="sfx_volume" label="Ambient SFX Volume" min={0} max={100} step={5} value={80} onChange={() => {}} />
);]],
                codeJsx = [[import { Slider } from "simoder-base/ui/jsx-runtime";

export const AmbientVolumeSlider = () => (
    <Slider id="sfx_volume" label="Ambient SFX Volume" min={0} max={100} step={5} value={80} onChange={() => {}} />
);]],
                render = function(kit)
                    return kit.Slider({
                        id = "ex_slider_vol",
                        label = "Ambient SFX Volume",
                        min = 0,
                        max = 100,
                        step = 5,
                        value = 80,
                        action = "ex_set_vol",
                    })
                end,
            },
        },
    },
    {
        id = "checkbox",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Forms" },
        title = "Checkbox",
        summary = "Genuine 8-state toggleable SimCity checkbox deserialized from `Layouts/GlobalUI/SettingsCheckbox.js#242995460` (`cButton` with `SetSelected`).",
        sourceRef = "Layouts/GlobalUI/SettingsCheckbox.js#242995460",
        props = {
            { name = "label", type = "string", default = "nil", required = false, description = "Option text rendered inside the native `SettingsCheckbox.js` label control." },
            { name = "checked", type = "boolean", default = "false", required = false, description = "Checked state synchronized via `cButton.SetSelected(checked)`." },
            { name = "action", type = "string", default = "nil", required = false, description = "Action emitted with `'true'` or `'false'` on toggle." },
            { name = "disabled", type = "boolean", default = "false", required = false, description = "Renders the disabled checked/unchecked sprite." },
        },
        playground = {
            initialState = {
                label = "Enable Auto-Save Before Mod Reload",
                checked = true,
                disabled = false,
            },
            controls = {
                { key = "label", label = "Label", kind = "input" },
                { key = "checked", label = "Checked", kind = "checkbox" },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_checkbox_toggle" then
                    st.checked = (ev.value == "true")
                end
            end,
            render = function(s, kit)
                return kit.Checkbox({
                    id = "pg_checkbox",
                    label = s.label,
                    checked = s.checked == true,
                    disabled = s.disabled == true,
                    action = "demo_checkbox_toggle",
                })
            end,
        },
        examples = {
            {
                id = "boolean_option_toggle",
                title = "Boolean Option Toggle",
                description = "Vertical group of native SimCity Options checkboxes.",
                codeLuau = [[local UiKit = api.ui.kit

local group = UiKit.Panel({
    children = {
        UiKit.Checkbox({ id = "chk_grid", label = "Show Zone Guide Grid", checked = true, action = "toggle_grid" }),
        UiKit.Checkbox({ id = "chk_disasters", label = "Allow Random Disasters", checked = false, action = "toggle_disasters" }),
    },
})]],
                codeTsx = [[import { Checkbox, Panel } from "simoder-base/ui/jsx-runtime";

export function GameplayToggles() {
    return (
        <Panel>
            <Checkbox id="chk_grid" label="Show Zone Guide Grid" checked onChange={() => {}} />
            <Checkbox id="chk_disasters" label="Allow Random Disasters" checked={false} onChange={() => {}} />
        </Panel>
    );
}]],
                codeJsx = [[import { Checkbox, Panel } from "simoder-base/ui/jsx-runtime";

export function GameplayToggles() {
    return (
        <Panel>
            <Checkbox id="chk_grid" label="Show Zone Guide Grid" checked onChange={() => {}} />
            <Checkbox id="chk_disasters" label="Allow Random Disasters" checked={false} onChange={() => {}} />
        </Panel>
    );
}]],
                render = function(kit)
                    return kit.Panel({
                        children = {
                            kit.Checkbox({ id = "ex_chk_grid", label = "Show Zone Guide Grid", checked = true, action = "ex_toggle_grid" }),
                            kit.Checkbox({ id = "ex_chk_dis", label = "Allow Random Disasters", checked = false, action = "ex_toggle_disasters" }),
                        },
                    })
                end,
            },
            {
                id = "disabled_checked_state",
                title = "Disabled Checked State",
                description = "Mandatory policy option locked in checked state (`checked = true, disabled = true`).",
                codeLuau = [[local UiKit = api.ui.kit

local requiredCheck = UiKit.Checkbox({
    id = "chk_core_base",
    label = "Simoder Core Runtime (Required)",
    checked = true,
    disabled = true,
})]],
                codeTsx = [[import { Checkbox } from "simoder-base/ui/jsx-runtime";

export const RequiredCoreCheckbox = () => (
    <Checkbox id="chk_core_base" label="Simoder Core Runtime (Required)" checked disabled />
);]],
                codeJsx = [[import { Checkbox } from "simoder-base/ui/jsx-runtime";

export const RequiredCoreCheckbox = () => (
    <Checkbox id="chk_core_base" label="Simoder Core Runtime (Required)" checked disabled />
);]],
                render = function(kit)
                    return kit.Checkbox({
                        id = "ex_chk_locked",
                        label = "Simoder Core Runtime (Required)",
                        checked = true,
                        disabled = true,
                    })
                end,
            },
        },
    },
}

return table.freeze(PAGES)
