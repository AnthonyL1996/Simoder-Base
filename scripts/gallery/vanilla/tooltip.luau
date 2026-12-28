--[[ @summary Gallery component page for the Simoder-Base retail Tooltip abstraction. ]]

local PAGES = {
    {
        id = "tooltip",
        origin = "vanilla",
        path = { "Vanilla (scrui)", "Overlays", "Tooltip" },
        title = "Tooltip",
        summary = "Retail `scrui` tooltip abstraction backed by SimCity's native `SetTooltipText` / live tooltip manager without custom CSS skins.",
        sourceRef = "scrui.cControlBase.SetTooltipText",
        props = {
            { name = "text", type = "string", default = "''", required = true, description = "Tooltip text displayed through the retail tooltip system." },
            { name = "children", type = "UiNode[]", default = "{}", required = false, description = "Target control(s) receiving the native tooltip." },
        },
        playground = {
            initialState = {
                text = "Manage region mods",
            },
            controls = {
                { key = "text", label = "Tooltip Text", kind = "input" },
            },
            render = function(s, kit)
                return kit.Tooltip({
                    id = "pg_tooltip",
                    text = s.text,
                    children = {
                        kit.Button({
                            id = "pg_tooltip_target",
                            label = "Hover me",
                            action = "demo_tooltip_noop",
                        }),
                    },
                })
            end,
        },
        examples = {
            {
                id = "basic_tooltip",
                title = "Wrapping a Native Control",
                description = "Attaches a retail tooltip identically in Luau, TSX, and JSX.",
                codeLuau = [[local UiKit = api.ui.kit

local btn = UiKit.Tooltip({
    text = "Manage region mods",
    children = {
        UiKit.CloseButton({ id = "tip_btn", placement = "inline", action = "close" }),
    },
})]],
                codeTsx = [[import { CloseButton, Tooltip } from "simoder-base/ui/jsx-runtime";

export function GearWithTooltip() {
    return (
        <Tooltip text="Manage region mods">
            <CloseButton id="tip_btn" placement="inline" onClose={() => {}} />
        </Tooltip>
    );
}]],
                codeJsx = [[import { CloseButton, Tooltip } from "simoder-base/ui/jsx-runtime";

export function GearWithTooltip() {
    return (
        <Tooltip text="Manage region mods">
            <CloseButton id="tip_btn" placement="inline" onClose={() => {}} />
        </Tooltip>
    );
}]],
                render = function(kit)
                    return kit.Tooltip({
                        id = "ex_tooltip",
                        text = "Manage region mods",
                        children = {
                            kit.CloseButton({ id = "ex_tip_btn", placement = "inline", action = "ex_tip_noop" }),
                        },
                    })
                end,
            },
        },
    },
}

return PAGES
