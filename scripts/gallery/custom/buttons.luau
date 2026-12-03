--[[ @summary Gallery component pages for Custom scalable buttons, RoundButton, WindowControls, and AppBar. ]]

local PAGES = {
    {
        id = "custom_round_button",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Buttons" },
        title = "Custom.RoundButton",
        summary = "Generic 4-state round button reconstructed cleanly from Launcher's `Close` & `Minimize` spheres without `'×'`. At `22x22` it is 1:1 identical to Vanilla; when scaled or given `Maximize` / `Restore` / custom icons, it renders crisp vector/image glyphs.",
        sourceRef = "0xC3969E96#245250668 + #245250678",
        props = {
            { name = "icon", type = "string | nil", default = "nil", required = false, description = "Empty sphere when `nil`; supports `Icons.Maximize`, `Icons.Restore`, `Icons.Close`, `Icons.Minimize`, `Icons.ChevronUp/Down`, or `/Graphics/...` path." },
            { name = "width / height", type = "number", default = "22", required = false, description = "Diameter in pixels (`22` = 1:1 Vanilla; any other size scales cleanly)." },
            { name = "shape", type = "'round' | 'square'", default = "'round'", required = false, description = "Button silhouette." },
            { name = "disabled", type = "boolean", default = "false", required = false, description = "Applies the 4th disabled state." },
        },
        playground = {
            defaultWidth = 22,
            defaultHeight = 22,
            initialState = {
                icon = "",
                width = 22,
                height = 22,
                disabled = false,
            },
            controls = {
                {
                    key = "icon",
                    label = "Icon",
                    kind = "select",
                    options = {
                        { value = "", label = "(None - Clean Sphere)" },
                        { value = "maximize", label = "Maximize" },
                        { value = "restore", label = "Restore" },
                        { value = "minimize", label = "Minimize" },
                        { value = "close", label = "Close" },
                        { value = "settings", label = "Settings" },
                    },
                },
                { key = "width", label = "Diameter (px)", kind = "slider", min = 16, max = 64, step = 2 },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            render = function(s, kit)
                local sz = tonumber(s.width) or 22
                return kit.Custom.RoundButton({
                    id = "pg_custom_round_btn",
                    icon = (type(s.icon) == "string" and #s.icon > 0) and s.icon or nil,
                    width = sz,
                    height = sz,
                    disabled = s.disabled == true,
                    tooltip = "Custom RoundButton",
                    action = "demo_custom_round_click",
                })
            end,
            renderVanilla = function(s, kit)
                local sz = tonumber(s.width) or 22
                return kit.CloseButton({
                    id = "pg_vanilla_round_ref",
                    placement = "inline",
                    width = sz,
                    height = sz,
                    disabled = s.disabled == true,
                    action = "demo_vanilla_round_ref",
                })
            end,
        },
        examples = {
            {
                id = "blank_and_maximize_restore",
                title = "Blank Sphere + Maximize / Restore",
                description = "Shows the generic round button without `'×'` alongside `Maximize` and `Restore` icons at `22px` and `36px`.",
                codeLuau = [[local Custom = UiKit.Custom
UiKit.Row({
    Custom.RoundButton({ id = "blank", action = "ping" }),
    Custom.RoundButton({ id = "max", icon = UiKit.Icons.Maximize, action = "max" }),
    Custom.RoundButton({ id = "res", icon = UiKit.Icons.Restore, width = 36, height = 36, action = "res" }),
})]],
                codeTsx = [[import { Custom, Icons, Row } from "simoder-base/ui/jsx-runtime";

export const RoundButtons = () => (
    <Row>
        <Custom.RoundButton id="blank" onClick={() => {}} />
        <Custom.RoundButton id="max" icon={Icons.Maximize} onClick={() => {}} />
        <Custom.RoundButton id="res" icon={Icons.Restore} width={36} height={36} onClick={() => {}} />
    </Row>
);]],
                codeJsx = [[import { Custom, Icons, Row } from "simoder-base/ui/jsx-runtime";

export const RoundButtons = () => (
    <Row>
        <Custom.RoundButton id="blank" onClick={() => {}} />
        <Custom.RoundButton id="max" icon={Icons.Maximize} onClick={() => {}} />
        <Custom.RoundButton id="res" icon={Icons.Restore} width={36} height={36} onClick={() => {}} />
    </Row>
);]],
                render = function(kit)
                    return kit.Row({
                        kit.Custom.RoundButton({ id = "ex_rb_blank", action = "ex_rb_blank" }),
                        kit.Custom.RoundButton({ id = "ex_rb_max", icon = kit.Icons.Maximize, action = "ex_rb_max" }),
                        kit.Custom.RoundButton({ id = "ex_rb_res", icon = kit.Icons.Restore, width = 36, height = 36, action = "ex_rb_res" }),
                    })
                end,
            },
        },
    },
    {
        id = "custom_button",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Buttons" },
        title = "Custom.Button",
        summary = "9-slice scalable counterpart to `Image`-based SimCity buttons (`Standard`, `Confirm`, `Danger`, `Play`). Pixel-identical 1:1 at Vanilla dimensions (`130x28`, `110x25`, `300x74`), and preserves pill end-caps without stretching when resized.",
        sourceRef = "0x17A4BA99#241725112 + 0x0BDF6A39",
        props = {
            { name = "variant", type = "'standard' | 'confirm' | 'danger' | 'play'", default = "'standard'", required = false, description = "Matches Vanilla button palette, typography, and baseline dimensions." },
            { name = "width / height", type = "number", default = "130 / 28", required = false, description = "Target size in pixels; triggers 9-slice whenever different from Vanilla baseline." },
            { name = "label", type = "string", default = "''", required = false, description = "Button caption." },
            { name = "icon", type = "string", default = "nil", required = false, description = "Optional left icon." },
        },
        playground = {
            defaultWidth = 130,
            defaultHeight = 28,
            initialState = {
                variant = "standard",
                label = "Apply Changes",
                width = 130,
                height = 28,
                disabled = false,
            },
            controls = {
                {
                    key = "variant",
                    label = "Variant",
                    kind = "select",
                    options = {
                        { value = "standard", label = "standard (130x28)" },
                        { value = "confirm", label = "confirm (110x25)" },
                        { value = "danger", label = "danger (110x25)" },
                        { value = "play", label = "play (300x74)" },
                    },
                },
                { key = "label", label = "Label", kind = "input" },
                { key = "width", label = "Width (px)", kind = "slider", min = 80, max = 360, step = 10 },
                { key = "height", label = "Height (px)", kind = "slider", min = 22, max = 84, step = 2 },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            render = function(s, kit)
                return kit.Custom.Button({
                    id = "pg_custom_btn",
                    variant = s.variant,
                    label = s.label,
                    width = tonumber(s.width) or 130,
                    height = tonumber(s.height) or 28,
                    disabled = s.disabled == true,
                    action = "demo_custom_btn_click",
                })
            end,
            renderVanilla = function(s, kit)
                local ctor = s.variant == "confirm" and kit.ConfirmButton
                    or (s.variant == "danger" and kit.DangerButton
                    or (s.variant == "play" and kit.PlayButton or kit.StandardButton))
                return ctor({
                    id = "pg_vanilla_btn_cmp",
                    label = s.label,
                    width = tonumber(s.width) or 130,
                    height = tonumber(s.height) or 28,
                    disabled = s.disabled == true,
                    action = "demo_vanilla_btn_cmp",
                })
            end,
        },
        examples = {
            {
                id = "scaled_without_stretch",
                title = "Wide & Tall 9-Slice Buttons",
                description = "Demonstrates crisp pill caps at `130x28` (1:1), `240x36`, and `280x44` without horizontal cap distortion.",
                codeLuau = [[local Custom = UiKit.Custom
UiKit.Row({
    Custom.StandardButton({ id = "b1", label = "1:1 (130x28)", width = 130, height = 28 }),
    Custom.ConfirmButton({ id = "b2", label = "Wide Confirm", width = 220, height = 34 }),
    Custom.DangerButton({ id = "b3", label = "Danger 240x40", width = 240, height = 40 }),
})]],
                codeTsx = [[import { Custom, Row } from "simoder-base/ui/jsx-runtime";

export const ScaledCustomButtons = () => (
    <Row>
        <Custom.StandardButton id="b1" label="1:1 (130x28)" width={130} height={28} />
        <Custom.ConfirmButton id="b2" label="Wide Confirm" width={220} height={34} />
        <Custom.DangerButton id="b3" label="Danger 240x40" width={240} height={40} />
    </Row>
);]],
                codeJsx = [[import { Custom, Row } from "simoder-base/ui/jsx-runtime";

export const ScaledCustomButtons = () => (
    <Row>
        <Custom.StandardButton id="b1" label="1:1 (130x28)" width={130} height={28} />
        <Custom.ConfirmButton id="b2" label="Wide Confirm" width={220} height={34} />
        <Custom.DangerButton id="b3" label="Danger 240x40" width={240} height={40} />
    </Row>
);]],
                render = function(kit)
                    return kit.Row({
                        kit.Custom.StandardButton({ id = "ex_cb_1", label = "1:1 (130x28)", width = 130, height = 28, action = "ex_cb_1" }),
                        kit.Custom.ConfirmButton({ id = "ex_cb_2", label = "Wide Confirm", width = 220, height = 34, action = "ex_cb_2" }),
                        kit.Custom.DangerButton({ id = "ex_cb_3", label = "Danger 240x40", width = 240, height = 40, action = "ex_cb_3" }),
                    })
                end,
            },
        },
    },
    {
        id = "custom_window_controls",
        origin = "SIMODER",
        path = { "Custom (Scalable)", "Window Chrome" },
        title = "Custom.WindowControls & AppBar",
        summary = "Launcher `Close-Button_Tab.png` (`106x33` baseline for 2 buttons, 9-sliced to `133x33` with `Maximize/Restore`) paired with a pinned sharp-cornered `AppBar`.",
        sourceRef = "0xC3969E96#357 + Close-Button_Tab.png",
        props = {
            { name = "minimizable / maximizable / closable", type = "boolean", default = "true / false / true", required = false, description = "Configures which round buttons appear inside the Launcher tray." },
            { name = "maximized", type = "boolean", default = "false", required = false, description = "Switches the middle button between `Maximize` and `Restore` icons." },
            { name = "buttonSize", type = "number", default = "22", required = false, description = "Scales the tray and buttons proportionally." },
        },
        playground = {
            defaultWidth = 106,
            defaultHeight = 33,
            initialState = {
                maximizable = true,
                maximized = false,
                buttonSize = 22,
            },
            controls = {
                { key = "maximizable", label = "Show Maximize/Restore", kind = "checkbox" },
                { key = "maximized", label = "Maximized State", kind = "checkbox" },
                { key = "buttonSize", label = "Button Size (px)", kind = "slider", min = 18, max = 34, step = 2 },
            },
            render = function(s, kit)
                return kit.Custom.AppBar({
                    id = "pg_appbar",
                    title = "SimCity Launcher Header",
                    minimizable = true,
                    maximizable = s.maximizable == true,
                    maximized = s.maximized == true,
                    closable = true,
                    windowControls = kit.Custom.WindowControls({
                        id = "pg_wc_tray",
                        minimizable = true,
                        maximizable = s.maximizable == true,
                        maximized = s.maximized == true,
                        closable = true,
                        buttonSize = tonumber(s.buttonSize) or 22,
                        nativeMaximize = false,
                    }),
                })
            end,
        },
        examples = {
            {
                id = "two_vs_three_buttons",
                title = "2-Button (1:1) vs 3-Button (9-Slice) Tray",
                description = "Compares the exact `106x33` Vanilla Launcher tray against the 9-sliced `133x33` 3-button tray.",
                codeLuau = [[local Custom = UiKit.Custom
UiKit.Row({
    Custom.WindowControls({ id = "wc2", inline = true, minimizable = true, closable = true }),
    Custom.WindowControls({ id = "wc3", inline = true, minimizable = true, maximizable = true, closable = true }),
})]],
                codeTsx = [[import { Custom, Row } from "simoder-base/ui/jsx-runtime";

export const TrayComparison = () => (
    <Row>
        <Custom.WindowControls id="wc2" inline minimizable closable />
        <Custom.WindowControls id="wc3" inline minimizable maximizable closable />
    </Row>
);]],
                codeJsx = [[import { Custom, Row } from "simoder-base/ui/jsx-runtime";

export const TrayComparison = () => (
    <Row>
        <Custom.WindowControls id="wc2" inline minimizable closable />
        <Custom.WindowControls id="wc3" inline minimizable maximizable closable />
    </Row>
);]],
                render = function(kit)
                    return kit.Row({
                        kit.Custom.WindowControls({ id = "ex_wc_2", inline = true, minimizable = true, closable = true }),
                        kit.Custom.WindowControls({ id = "ex_wc_3", inline = true, minimizable = true, maximizable = true, closable = true, nativeMaximize = false }),
                    })
                end,
            },
        },
    },
}

return table.freeze(PAGES)
