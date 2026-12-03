--[[ @summary Gallery component pages for Custom ComboBox, interactive Slider, ProgressBar, NotificationIndicator, and Carousel. ]]

local PAGES = {
    {
        id = "custom_combo_box",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Forms" },
        title = "Custom.ComboBox",
        summary = "Modern GlassBox selector built on `Custom.Button` with left-aligned truncated text, dual-line etched bevel divider, rotating `ChevronDown`, and a `document.body` floating portal that never clips inside scroll containers.",
        sourceRef = "Custom (Button_Standard_Medium + Portal)",
        props = {
            { name = "options", type = "{ value: string, label: string }[]", default = "{}", required = true, description = "Selectable options rendered in the floating portal." },
            { name = "value", type = "string", default = "nil", required = false, description = "Selected option value." },
            { name = "width / height", type = "number", default = "195 / 28", required = false, description = "Trigger dimensions scaled via 9-slice." },
            { name = "action", type = "string", default = "'change'", required = false, description = "Event action emitted with selected `value`." },
        },
        playground = {
            defaultWidth = 195,
            defaultHeight = 28,
            initialState = {
                label = "Render Backdrop",
                value = "light",
                width = 195,
                height = 28,
                disabled = false,
            },
            controls = {
                { key = "label", label = "Label", kind = "input" },
                { key = "width", label = "Width (px)", kind = "slider", min = 130, max = 340, step = 10 },
                { key = "height", label = "Height (px)", kind = "slider", min = 22, max = 44, step = 2 },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_custom_combo" and ev.value ~= nil then
                    st.value = tostring(ev.value)
                end
            end,
            render = function(s, kit)
                return kit.Custom.ComboBox({
                    id = "pg_custom_combo",
                    label = s.label ~= "" and s.label or nil,
                    value = s.value,
                    width = tonumber(s.width) or 195,
                    height = tonumber(s.height) or 28,
                    disabled = s.disabled == true,
                    action = "demo_custom_combo",
                    options = {
                        { value = "light", label = "Light Rollover" },
                        { value = "contrast", label = "Slate Contrast" },
                        { value = "dark", label = "Dark Viewport" },
                    },
                })
            end,
            renderVanilla = function(s, kit)
                return kit.Dropdown({
                    id = "pg_vanilla_combo_cmp",
                    label = s.label ~= "" and s.label or nil,
                    value = s.value,
                    width = tonumber(s.width) or 195,
                    disabled = s.disabled == true,
                    action = "demo_custom_combo",
                    options = {
                        { value = "light", label = "Light Rollover" },
                        { value = "contrast", label = "Slate Contrast" },
                        { value = "dark", label = "Dark Viewport" },
                    },
                })
            end,
        },
        examples = {
            {
                id = "portal_and_compact",
                title = "Compact & Wide ComboBoxes",
                description = "Demonstrates `ComboBox` inside a compact `150x26` slot and a wide `280x34` settings slot.",
                codeLuau = [=[local Custom = UiKit.Custom
UiKit.Row({
    Custom.ComboBox({ id = "c1", width = 150, height = 26, value = "en", options = { { value = "en", label = "English" }, { value = "pl", label = "Polski" } } }),
    Custom.ComboBox({ id = "c2", width = 260, height = 34, value = "high", options = { { value = "low", label = "Low" }, { value = "high", label = "High Detail" } } }),
})]=],
                codeTsx = [=[import { Custom, Row } from "simoder-base/ui/jsx-runtime";

export const ComboVariants = () => (
    <Row>
        <Custom.ComboBox id="c1" width={150} height={26} value="en" options={[{ value: "en", label: "English" }, { value: "pl", label: "Polski" }]} />
        <Custom.ComboBox id="c2" width={260} height={34} value="high" options={[{ value: "low", label: "Low" }, { value: "high", label: "High Detail" }]} />
    </Row>
);]=],
                codeJsx = [=[import { Custom, Row } from "simoder-base/ui/jsx-runtime";

export const ComboVariants = () => (
    <Row>
        <Custom.ComboBox id="c1" width={150} height={26} value="en" options={[{ value: "en", label: "English" }, { value: "pl", label: "Polski" }]} />
        <Custom.ComboBox id="c2" width={260} height={34} value="high" options={[{ value: "low", label: "Low" }, { value: "high", label: "High Detail" }]} />
    </Row>
);]=],
                render = function(kit)
                    return kit.Row({
                        kit.Custom.ComboBox({ id = "ex_cc_1", width = 150, height = 26, value = "en", options = { { value = "en", label = "English" }, { value = "pl", label = "Polski" } } }),
                        kit.Custom.ComboBox({ id = "ex_cc_2", width = 260, height = 34, value = "high", options = { { value = "low", label = "Low" }, { value = "high", label = "High Detail" } } }),
                    })
                end,
            },
        },
    },
    {
        id = "custom_slider",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Forms" },
        title = "Custom.Slider",
        summary = "Standalone interactive slider matching `Layouts/GlobalUI/SettingsSlider.js` (`BarChart_Backing` `195x11` + `Button_Slider.png` `27x27` knob) with drag, track click, and keyboard support.",
        sourceRef = "Layouts/GlobalUI/SettingsSlider.js",
        props = {
            { name = "min / max / step", type = "number", default = "0 / 100 / 1", required = false, description = "Numeric bounds and snap step." },
            { name = "value", type = "number | string", default = "0", required = false, description = "Current slider value." },
            { name = "width / height", type = "number", default = "195 / 11", required = false, description = "Track width and height; knob scales proportionally." },
        },
        playground = {
            defaultWidth = 195,
            defaultHeight = 11,
            initialState = {
                label = "Water Coverage",
                value = 60,
                width = 195,
                height = 11,
                disabled = false,
            },
            controls = {
                { key = "value", label = "Value", kind = "slider", min = 0, max = 100, step = 5 },
                { key = "width", label = "Width (px)", kind = "slider", min = 120, max = 340, step = 10 },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_custom_slider" and ev.value ~= nil then
                    st.value = tonumber(ev.value) or st.value
                end
            end,
            render = function(s, kit)
                return kit.Custom.Slider({
                    id = "pg_custom_slider",
                    label = s.label,
                    min = 0,
                    max = 100,
                    step = 5,
                    value = tonumber(s.value) or 60,
                    width = tonumber(s.width) or 195,
                    height = tonumber(s.height) or 11,
                    disabled = s.disabled == true,
                    action = "demo_custom_slider",
                })
            end,
            renderVanilla = function(s, kit)
                return kit.Slider({
                    id = "pg_vanilla_slider_cmp",
                    label = s.label,
                    min = 0,
                    max = 100,
                    step = 5,
                    value = tonumber(s.value) or 60,
                    width = tonumber(s.width) or 195,
                    disabled = s.disabled == true,
                })
            end,
        },
        examples = {
            {
                id = "interactive_sliders",
                title = "1:1 & Wide Interactive Sliders",
                description = "Interactive sliders usable inside `AppWindow`s without game Settings controller dependencies.",
                codeLuau = [[local Custom = UiKit.Custom
Custom.Slider({ id = "s1", label = "Budget %", min = 0, max = 200, step = 10, value = 100, width = 240 })]],
                codeTsx = [[import { Custom } from "simoder-base/ui/jsx-runtime";

export const BudgetSlider = () => (
    <Custom.Slider id="s1" label="Budget %" min={0} max={200} step={10} value={100} width={240} />
);]],
                codeJsx = [[import { Custom } from "simoder-base/ui/jsx-runtime";

export const BudgetSlider = () => (
    <Custom.Slider id="s1" label="Budget %" min={0} max={200} step={10} value={100} width={240} />
);]],
                render = function(kit)
                    return kit.Custom.Slider({ id = "ex_cs_1", label = "Budget %", min = 0, max = 200, step = 10, value = 100, width = 240 })
                end,
            },
        },
    },
    {
        id = "custom_progress_bar",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Indicators" },
        title = "Custom.ProgressBar & Indicators",
        summary = "Scalable `ProgressBar` (`260x15` baseline), `NotificationIndicator` (`.NotificationBG` `14x14`), and Launcher `Carousel` / `PaginationDots` (`16x16`).",
        sourceRef = "ProgressBar_horizontal.js + NotificationBG + Advertisement_button.js",
        props = {
            { name = "value / min / max", type = "number", default = "0 / 0 / 100", required = false, description = "Progress ratio inputs." },
            { name = "width / height", type = "number", default = "260 / 15", required = false, description = "Scales cleanly without border distortion." },
        },
        playground = {
            defaultWidth = 260,
            defaultHeight = 15,
            initialState = {
                value = 68,
                width = 260,
                height = 15,
                count = "4",
                activeDot = 1,
            },
            controls = {
                { key = "value", label = "Progress %", kind = "slider", min = 0, max = 100, step = 2 },
                { key = "width", label = "Width (px)", kind = "slider", min = 140, max = 380, step = 10 },
                { key = "height", label = "Height (px)", kind = "slider", min = 10, max = 28, step = 2 },
                { key = "count", label = "Badge Count", kind = "input" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_custom_dot" and ev.value ~= nil then
                    st.activeDot = tonumber(ev.value) or 0
                end
            end,
            render = function(s, kit)
                return kit.Panel({
                    children = {
                        kit.Custom.ProgressBar({
                            id = "pg_custom_progress",
                            label = "Great Work Progress",
                            value = tonumber(s.value) or 68,
                            width = tonumber(s.width) or 260,
                            height = tonumber(s.height) or 15,
                        }),
                        kit.Row({
                            kit.Text("Notifications:"),
                            kit.Custom.NotificationIndicator({ count = tonumber(s.count) or 0 }),
                            kit.Custom.PaginationDots({
                                id = "pg_custom_dots",
                                count = 4,
                                activeIndex = tonumber(s.activeDot) or 1,
                                action = "demo_custom_dot",
                            }),
                        }),
                    },
                })
            end,
            renderVanilla = function(s, kit)
                return kit.Panel({
                    children = {
                        kit.ProgressBar({
                            id = "pg_vanilla_prog_cmp",
                            label = "Great Work Progress",
                            value = tonumber(s.value) or 68,
                            width = tonumber(s.width) or 260,
                        }),
                        kit.Row({
                            kit.Text("Notifications:"),
                            kit.NotificationIndicator({ count = s.count }),
                            kit.PaginationDots({
                                id = "pg_vanilla_dots_cmp",
                                count = 4,
                                activeIndex = tonumber(s.activeDot) or 1,
                                action = "demo_custom_dot",
                            }),
                        }),
                    },
                })
            end,
        },
        examples = {
            {
                id = "indicators_suite",
                title = "Progress, Badge & Carousel Dots",
                description = "Combines scalable `ProgressBar`, `NotificationIndicator`, and Launcher `Carousel`.",
                codeLuau = [[local Custom = UiKit.Custom
Custom.Carousel({
    id = "c",
    activeIndex = 0,
    slides = { UiKit.Text("Slide 1"), UiKit.Text("Slide 2") },
})]],
                codeTsx = [[import { Custom, Text } from "simoder-base/ui/jsx-runtime";

export const BannerCarousel = () => (
    <Custom.Carousel id="c" activeIndex={0}>
        <Text text="Slide 1" />
        <Text text="Slide 2" />
    </Custom.Carousel>
);]],
                codeJsx = [[import { Custom, Text } from "simoder-base/ui/jsx-runtime";

export const BannerCarousel = () => (
    <Custom.Carousel id="c" activeIndex={0}>
        <Text text="Slide 1" />
        <Text text="Slide 2" />
    </Custom.Carousel>
);]],
                render = function(kit)
                    return kit.Custom.Carousel({
                        id = "ex_cc_carousel",
                        activeIndex = 0,
                        slides = { kit.Text("Launcher Slide 1"), kit.Text("Launcher Slide 2") },
                    })
                end,
            },
        },
    },
    {
        id = "custom_keybind",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Forms" },
        title = "Custom.Keybind",
        summary = "Interactive keyboard chord capture control built on 9-slice `Custom.Button` (`170x28` default) with field label, `Press key...` arming state, `Esc` cancel, and `Backspace` unbind.",
        sourceRef = "0x17A4BA99#241725112 (Custom 9-Slice)",
        props = {
            { name = "label", type = "string", default = "nil", required = false, description = "Action caption rendered above the capture button." },
            { name = "value", type = "string", default = "''", required = false, description = "Current key chord (e.g. `'Ctrl+Alt+G'`)." },
            { name = "placeholder", type = "string", default = "'Unbound'", required = false, description = "Label shown when no key is bound." },
            { name = "width", type = "number", default = "170", required = false, description = "Capture button width in pixels." },
            { name = "action", type = "string", default = "'rebind_key'", required = false, description = "Event emitted with captured chord." },
        },
        playground = {
            defaultWidth = 170,
            defaultHeight = 28,
            initialState = {
                label = "Toggle UI Gallery",
                chord = "Ctrl+Alt+G",
                placeholder = "Unbound",
                width = 170,
                disabled = false,
            },
            controls = {
                { key = "label", label = "Action Label", kind = "input" },
                { key = "chord", label = "Current Chord", kind = "input" },
                { key = "placeholder", label = "Unbound Text", kind = "input" },
                { key = "width", label = "Width (px)", kind = "slider", min = 110, max = 300, step = 10 },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            onEvent = function(st, ev)
                if ev.action == "demo_custom_keybind" then
                    st.chord = tostring(ev.value or "")
                end
            end,
            render = function(s, kit)
                return kit.Custom.Keybind({
                    id = "pg_custom_keybind",
                    label = s.label ~= "" and s.label or nil,
                    value = s.chord,
                    placeholder = s.placeholder,
                    width = tonumber(s.width) or 170,
                    disabled = s.disabled == true,
                    action = "demo_custom_keybind",
                })
            end,
        },
        examples = {
            {
                id = "keybind_row",
                title = "Shortcut Capture Row",
                description = "Pairs `Custom.Keybind` with a `Custom.StandardButton` reset trigger.",
                codeLuau = [=[local Custom = UiKit.Custom
UiKit.Row({
    Custom.Keybind({ id = "kb", label = "Open Gallery", value = "Ctrl+Alt+G", action = "rebind" }),
    Custom.StandardButton({ id = "rst", label = "Reset", height = 28, action = "reset_kb" }),
})]=],
                codeTsx = [=[import { Custom, Row } from "simoder-base/ui/jsx-runtime";

export const KeybindRow = ({ chord, onCapture }: { chord: string; onCapture: (c: string) => void }) => (
    <Row>
        <Custom.Keybind id="kb" label="Open Gallery" value={chord} onCapture={onCapture} />
        <Custom.StandardButton id="rst" label="Reset" height={28} onClick={() => {}} />
    </Row>
);]=],
                codeJsx = [=[import { Custom, Row } from "simoder-base/ui/jsx-runtime";

export const KeybindRow = ({ chord, onCapture }) => (
    <Row>
        <Custom.Keybind id="kb" label="Open Gallery" value={chord} onCapture={onCapture} />
        <Custom.StandardButton id="rst" label="Reset" height={28} onClick={() => {}} />
    </Row>
);]=],
                render = function(kit)
                    return kit.Row({
                        kit.Custom.Keybind({ id = "ex_ck_kb", label = "Open Gallery", value = "Ctrl+Alt+G", action = "ex_ck_rebind" }),
                        kit.Custom.StandardButton({ id = "ex_ck_rst", label = "Reset", height = 28, action = "ex_ck_reset" }),
                    })
                end,
            },
        },
    },
}

return table.freeze(PAGES)
