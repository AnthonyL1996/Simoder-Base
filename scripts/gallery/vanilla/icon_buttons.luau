--[[ @summary Gallery component pages for native SimCity icon & window buttons (Close, Minimize, Info, IconButton). ]]

local PAGES = {
    {
        id = "close_button",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Buttons", "Icon Buttons" },
        title = "CloseButton",
        summary = "Genuine SimCity circular 4-state close control (`Layouts/GlobalUI/CloseButton.js#240419369`) with `Normal`, `Rollover`, `Down`, and `Disabled` sprite states and UI audio.",
        sourceRef = "Layouts/GlobalUI/CloseButton.js#240419369",
        props = {
            { name = "placement", type = "'top-right' | 'inline'", default = "'top-right'", required = false, description = "Positions the close button in the top-right corner of its parent panel or inline inside a `Row`." },
            { name = "tooltip", type = "string", default = "nil", required = false, description = "Accessible `title` / `aria-label` tooltip." },
            { name = "action", type = "string", default = "'close'", required = false, description = "Action emitted when clicked." },
            { name = "disabled", type = "boolean", default = "false", required = false, description = "Applies the 4th disabled sprite state." },
        },
        playground = {
            initialState = {
                placement = "inline",
                tooltip = "Close Panel",
                disabled = false,
            },
            controls = {
                {
                    key = "placement",
                    label = "Placement",
                    kind = "select",
                    options = {
                        { value = "inline", label = "inline" },
                        { value = "top-right", label = "top-right" },
                    },
                },
                { key = "tooltip", label = "Tooltip", kind = "input" },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            render = function(s, kit)
                if s.placement == "top-right" then
                    return kit.Panel({
                        label = "Sample Dialog Header",
                        text = "CloseButton anchored to top-right of this native Panel.",
                        style = { minWidth = "280px", minHeight = "72px", position = "relative" },
                        children = {
                            kit.CloseButton({
                                id = "pg_close_tr",
                                placement = "top-right",
                                tooltip = s.tooltip,
                                disabled = s.disabled == true,
                                action = "demo_close_click",
                            }),
                        },
                    })
                end
                return kit.Row({
                    kit.Text("Inline Dismiss Row"),
                    kit.CloseButton({
                        id = "pg_close_inline",
                        placement = "inline",
                        tooltip = s.tooltip,
                        disabled = s.disabled == true,
                        action = "demo_close_click",
                    }),
                })
            end,
        },
        examples = {
            {
                id = "inline_vs_topright",
                title = "Inline vs Top-Right Placement",
                description = "Compares `placement = 'top-right'` inside a positioned `Panel` against `placement = 'inline'` inside a compact item row.",
                codeLuau = [[local UiKit = api.ui.kit

local card = UiKit.Panel({
    label = "City Advisory",
    text = "Top-right close control + inline chip close control.",
    style = { minWidth = "300px", position = "relative" },
    children = {
        UiKit.CloseButton({ id = "card_close", placement = "top-right", tooltip = "Close", action = "close_card" }),
        UiKit.Row({
            UiKit.Badge("Tag: Residential", UiKit.Tones.Primary),
            UiKit.CloseButton({ id = "tag_remove", placement = "inline", tooltip = "Remove tag", action = "remove_tag" }),
        }),
    },
})]],
                codeTsx = [[import { Badge, CloseButton, Panel, Row, Tones } from "simoder-base/ui/jsx-runtime";

export function ClosableAdvisory() {
    return (
        <Panel label="City Advisory" text="Top-right close control + inline chip close control." style={{ minWidth: "300px", position: "relative" }}>
            <CloseButton id="card_close" placement="top-right" tooltip="Close" onClose={() => {}} />
            <Row>
                <Badge label="Tag: Residential" tone={Tones.Primary} />
                <CloseButton id="tag_remove" placement="inline" tooltip="Remove tag" onClick={() => {}} />
            </Row>
        </Panel>
    );
}]],
                codeJsx = [[import { Badge, CloseButton, Panel, Row, Tones } from "simoder-base/ui/jsx-runtime";

export function ClosableAdvisory() {
    return (
        <Panel label="City Advisory" text="Top-right close control + inline chip close control." style={{ minWidth: "300px", position: "relative" }}>
            <CloseButton id="card_close" placement="top-right" tooltip="Close" onClose={() => {}} />
            <Row>
                <Badge label="Tag: Residential" tone={Tones.Primary} />
                <CloseButton id="tag_remove" placement="inline" tooltip="Remove tag" onClick={() => {}} />
            </Row>
        </Panel>
    );
}]],
                render = function(kit)
                    return kit.Panel({
                        label = "City Advisory",
                        text = "Top-right close control + inline chip close control.",
                        style = { minWidth = "300px", position = "relative" },
                        children = {
                            kit.CloseButton({ id = "ex_cls_tr", placement = "top-right", tooltip = "Close", action = "ex_close_card" }),
                            kit.Row({
                                kit.Badge("Tag: Residential", kit.Tones.Primary),
                                kit.CloseButton({ id = "ex_cls_in", placement = "inline", tooltip = "Remove tag", action = "ex_remove_tag" }),
                            }),
                        },
                    })
                end,
            },
            {
                id = "disabled_close",
                title = "Disabled Close",
                description = "Locks the close control during critical save/transaction operations.",
                codeLuau = [[local UiKit = api.ui.kit

local lockedClose = UiKit.CloseButton({
    id = "locked_close",
    placement = "inline",
    disabled = true,
    tooltip = "Saving in progress...",
})]],
                codeTsx = [[import { CloseButton } from "simoder-base/ui/jsx-runtime";

export const LockedClose = () => (
    <CloseButton id="locked_close" placement="inline" disabled tooltip="Saving in progress..." />
);]],
                codeJsx = [[import { CloseButton } from "simoder-base/ui/jsx-runtime";

export const LockedClose = () => (
    <CloseButton id="locked_close" placement="inline" disabled tooltip="Saving in progress..." />
);]],
                render = function(kit)
                    return kit.CloseButton({ id = "ex_cls_dis", placement = "inline", disabled = true, tooltip = "Saving in progress..." })
                end,
            },
        },
    },
    {
        id = "minimize_button",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Buttons", "Icon Buttons" },
        title = "MinimizeButton",
        summary = "Native circular window minimize button (`#245250678`) and `WindowControls` header pair (`Minimize` + `Close`).",
        sourceRef = "#245250678",
        props = {
            { name = "placement", type = "'top-right' | 'inline'", default = "'top-right'", required = false, description = "Header corner or inline placement." },
            { name = "size", type = "'sm' | 'md' | 'lg'", default = "'md'", required = false, description = "Circular button dimension preset." },
            { name = "tooltip", type = "string", default = "'Minimize'", required = false, description = "Hover tooltip text." },
            { name = "disabled", type = "boolean", default = "false", required = false, description = "Disables interaction and hover sounds." },
        },
        playground = {
            initialState = {
                size = "md",
                disabled = false,
            },
            controls = {
                {
                    key = "size",
                    label = "Size",
                    kind = "select",
                    options = {
                        { value = "sm", label = "sm" },
                        { value = "md", label = "md" },
                        { value = "lg", label = "lg" },
                    },
                },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            render = function(s, kit)
                return kit.MinimizeButton({
                    id = "pg_minimize_btn",
                    placement = "inline",
                    size = s.size,
                    disabled = s.disabled == true,
                    action = "demo_minimize_click",
                })
            end,
        },
        examples = {
            {
                id = "window_header_pair",
                title = "Window Header Pair (WindowControls)",
                description = "Groups `MinimizeButton` and `CloseButton` in a single `WindowControls` header cluster.",
                codeLuau = [[local UiKit = api.ui.kit

local controls = UiKit.WindowControls({
    id = "inspector_win_ctrls",
    inline = true,
    minimizable = true,
    closable = true,
    minimizeAction = "win_min",
    closeAction = "win_close",
})]],
                codeTsx = [[import { WindowControls } from "simoder-base/ui/jsx-runtime";

export function HeaderControls({ onMin, onClose }: { onMin: () => void; onClose: () => void }) {
    return <WindowControls id="inspector_win_ctrls" inline minimizable closable onMinimize={onMin} onClose={onClose} />;
}]],
                codeJsx = [[import { WindowControls } from "simoder-base/ui/jsx-runtime";

export function HeaderControls({ onMin, onClose }) {
    return <WindowControls id="inspector_win_ctrls" inline minimizable closable onMinimize={onMin} onClose={onClose} />;
}]],
                render = function(kit)
                    return kit.Row({
                        kit.Title("Floating Tool Header"),
                        kit.WindowControls({
                            id = "ex_win_ctrls",
                            inline = true,
                            minimizable = true,
                            closable = true,
                            minimizeAction = "ex_win_min",
                            closeAction = "ex_win_close",
                        }),
                    })
                end,
            },
        },
    },
    {
        id = "info_button",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Buttons", "Icon Buttons" },
        title = "InfoButton",
        summary = "Genuine SimCity GlobalUI contextual information button (`Layouts/GlobalUI/InfoButton.js`) used in rollovers, advisor headers, and settings rows.",
        sourceRef = "Layouts/GlobalUI/InfoButton.js",
        props = {
            { name = "tooltip", type = "string", default = "nil", required = false, description = "Contextual tooltip displayed on hover." },
            { name = "appearance", type = "{ height?: number, sizing?: 'uniform' }", default = "nil", required = false, description = "Optional uniform diameter scaling." },
            { name = "action", type = "string", default = "nil", required = false, description = "Action emitted when clicked." },
            { name = "disabled", type = "boolean", default = "false", required = false, description = "Disables the `cButton` control." },
        },
        playground = {
            initialState = {
                tooltip = "Learn how Regional Trade works",
                height = 26,
                disabled = false,
            },
            controls = {
                { key = "tooltip", label = "Tooltip", kind = "input" },
                { key = "height", label = "Height (px)", kind = "slider", min = 18, max = 44, step = 2 },
                { key = "disabled", label = "Disabled", kind = "checkbox" },
            },
            render = function(s, kit)
                return kit.Row({
                    kit.Text("Regional Power Sharing"),
                    kit.InfoButton({
                        id = "pg_info_btn",
                        tooltip = s.tooltip,
                        appearance = { height = tonumber(s.height) or 26, sizing = "uniform" },
                        disabled = s.disabled == true,
                        action = "demo_info_click",
                    }),
                })
            end,
        },
        examples = {
            {
                id = "contextual_help",
                title = "Contextual Help Trigger",
                description = "Embeds `InfoButton` beside a section title to toggle documentation or rollover help.",
                codeLuau = [[local UiKit = api.ui.kit

local header = UiKit.Row({
    UiKit.Title("Native DLL Sandbox Policy"),
    UiKit.InfoButton({
        id = "dll_policy_info",
        tooltip = "Show SHA-256 verification details",
        action = "show_policy_help",
    }),
})]],
                codeTsx = [[import { InfoButton, Row, Title } from "simoder-base/ui/jsx-runtime";

export function PolicyHeader({ onHelp }: { onHelp: () => void }) {
    return (
        <Row>
            <Title text="Native DLL Sandbox Policy" />
            <InfoButton id="dll_policy_info" tooltip="Show SHA-256 verification details" onClick={onHelp} />
        </Row>
    );
}]],
                codeJsx = [[import { InfoButton, Row, Title } from "simoder-base/ui/jsx-runtime";

export function PolicyHeader({ onHelp }) {
    return (
        <Row>
            <Title text="Native DLL Sandbox Policy" />
            <InfoButton id="dll_policy_info" tooltip="Show SHA-256 verification details" onClick={onHelp} />
        </Row>
    );
}]],
                render = function(kit)
                    return kit.Row({
                        kit.Title("Native DLL Sandbox Policy"),
                        kit.InfoButton({
                            id = "ex_info_help",
                            tooltip = "Show SHA-256 verification details",
                            action = "ex_show_policy_help",
                        }),
                    })
                end,
            },
        },
    },
}

return table.freeze(PAGES)
