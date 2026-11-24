/**
 * Simoder-Base JSX/TSX runtime (`jsxImportSource: "simoder-base/ui"`) producing
 * safe declarative `UiNode` trees compatible with `simoder-mods` & EAWebKit 2011.
 */

export const Tones = Object.freeze({
    Default: "default",
    Primary: "primary",
    Warning: "warning",
    Danger: "danger",
    Muted: "muted",
    Title: "title",
    Footer: "footer",
    Scroll: "scroll",
});

export const NativeClasses = Object.freeze({
    Backdrop: "Progress_Back",
    PanelBackground: "Panel_Background",
    PanelFlatBottom: "Panel_flatFill_Bottom",
    PanelHeader: "Panel_Header",
    HeaderBg: "FE_Header_BG",
    RecessedTile: "Browse_Tile_Recessed_SharpCorners",
    InsetFrame: "FE_Inset_Frame_Transparent",
    RolloverRecessed: "Rollover_Recessed",
    RolloverText: "Rollover_TextBackground",
    Divider: "HUD_Palette_Divider",
    TabBar: "FE-MainPanelNavContainer",
    TabButton: "Tab_Button_Horizonal_Gradient",
    TabButtonActive: "Tab_Btm_Normal_Rounded",
    Button: "cButton cButtonNormal",
    HeaderTitle: "Header_20_Center_Upper",
    SectionTitle: "Header_12_Center_Upper",
    ButtonLabel: "Head_11_CR_Vmid_UC",
    BodyText: "Body_12_Left",
});

export const Fragment = "__simoder_fragment__";

function isPlainObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
}

export function joinClassNames() {
    const out = [];
    for (let i = 0; i < arguments.length; i += 1) {
        const part = arguments[i];
        if (typeof part === "string") {
            const trimmed = part.trim();
            if (trimmed.length > 0) {
                out.push(trimmed);
            }
        }
    }
    return out.length > 0 ? out.join(" ") : undefined;
}

export function normalizeChildren(children) {
    const out = [];
    function pushItem(item) {
        if (item === null || item === undefined || typeof item === "boolean") {
            return;
        }
        if (Array.isArray(item)) {
            for (let i = 0; i < item.length; i += 1) {
                pushItem(item[i]);
            }
            return;
        }
        if (typeof item === "string" || typeof item === "number") {
            out.push({ kind: "text", text: String(item) });
            return;
        }
        if (isPlainObject(item)) {
            if (item.__simoderFragment === true && Array.isArray(item.children)) {
                pushItem(item.children);
                return;
            }
            if (typeof item.kind === "string") {
                out.push(item);
            }
        }
    }
    pushItem(children);
    return out;
}

function compactNode(node) {
    const out = { kind: node.kind };
    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i += 1) {
        const k = keys[i];
        if (k === "kind" || k === "children") {
            continue;
        }
        const v = node[k];
        if (v !== undefined) {
            out[k] = v;
        }
    }
    if (Array.isArray(node.children) && node.children.length > 0) {
        out.children = node.children;
    }
    if (Array.isArray(node.options) && node.options.length > 0) {
        out.options = node.options;
    }
    return out;
}

export function jsx(type, props, _key) {
    const safeProps = isPlainObject(props) ? props : {};
    if (type === Fragment) {
        return {
            __simoderFragment: true,
            children: normalizeChildren(safeProps.children),
        };
    }
    if (typeof type === "function") {
        return type(safeProps);
    }
    const kind = typeof type === "string" && type.length > 0 ? type : "panel";
    return compactNode({
        kind,
        id: safeProps.id,
        label: safeProps.label,
        text: safeProps.text,
        badge: safeProps.badge,
        action: safeProps.action,
        tone: safeProps.tone,
        checked: safeProps.checked !== undefined ? !!safeProps.checked : undefined,
        disabled: safeProps.disabled === true ? true : undefined,
        value: safeProps.value !== undefined && safeProps.value !== null ? String(safeProps.value) : undefined,
        placeholder: safeProps.placeholder,
        min: safeProps.min,
        max: safeProps.max,
        step: safeProps.step,
        className: joinClassNames(safeProps.className),
        options: safeProps.options,
        children: normalizeChildren(safeProps.children),
    });
}

export const jsxs = jsx;
export const jsxDEV = jsx;

export function Modal(props) {
    const p = props || {};
    const children = normalizeChildren(p.children);
    if (p.footer !== undefined && p.footer !== null) {
        const footerChildren = normalizeChildren(p.footer);
        if (footerChildren.length > 0) {
            children.push(compactNode({
                kind: "row",
                id: p.footerId,
                tone: Tones.Footer,
                children: footerChildren,
            }));
        }
    }
    return compactNode({
        kind: "modal",
        id: p.id,
        label: p.title !== undefined ? p.title : p.label,
        action: p.closeAction !== undefined ? p.closeAction : p.action,
        className: joinClassNames(p.className),
        children,
    });
}

export function Panel(props) {
    const p = props || {};
    return compactNode({
        kind: "panel",
        id: p.id,
        label: p.label,
        text: p.text,
        tone: p.tone,
        className: joinClassNames(p.className),
        children: normalizeChildren(p.children),
    });
}

export const Card = Panel;

export function ScrollPanel(props) {
    const p = props || {};
    return Panel({
        ...p,
        tone: Tones.Scroll,
    });
}

export function Notice(props) {
    const p = props || {};
    return Panel({
        id: p.id,
        tone: p.tone,
        className: p.className,
        children: [
            Text({
                text: p.text !== undefined ? p.text : p.children,
                tone: p.tone,
            }),
        ],
    });
}

export function Row(props) {
    const p = props || {};
    return compactNode({
        kind: "row",
        id: p.id,
        tone: p.tone,
        className: joinClassNames(p.className),
        children: normalizeChildren(p.children),
    });
}

export function Button(props) {
    const p = props || {};
    const textFromChildren =
        p.label !== undefined
            ? p.label
            : typeof p.children === "string" || typeof p.children === "number"
              ? String(p.children)
              : undefined;
    return compactNode({
        kind: "button",
        id: p.id,
        label: textFromChildren,
        badge: p.badge,
        action: p.action,
        tone: p.tone,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function PrimaryButton(props) {
    return Button({ ...(props || {}), tone: Tones.Primary });
}

export function WarningButton(props) {
    return Button({ ...(props || {}), tone: Tones.Warning });
}

export function DangerButton(props) {
    return Button({ ...(props || {}), tone: Tones.Danger });
}

export function Toggle(props) {
    const p = props || {};
    return compactNode({
        kind: "toggle",
        id: p.id,
        label: p.label,
        action: p.action,
        tone: p.tone,
        className: joinClassNames(p.className),
        checked: p.checked === true,
        disabled: p.disabled === true ? true : undefined,
    });
}

export function Input(props) {
    const p = props || {};
    return compactNode({
        kind: "input",
        id: p.id,
        label: p.label,
        value: p.value,
        placeholder: p.placeholder,
        action: p.action,
        tone: p.tone,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function Keybind(props) {
    const p = props || {};
    return compactNode({
        kind: "keybind",
        id: p.id,
        label: p.label,
        value: p.value,
        placeholder: p.placeholder,
        action: p.action,
        tone: p.tone,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function Select(props) {
    const p = props || {};
    return compactNode({
        kind: "select",
        id: p.id,
        label: p.label,
        value: p.value,
        options: Array.isArray(p.options) ? p.options : [],
        action: p.action,
        tone: p.tone,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function Slider(props) {
    const p = props || {};
    return compactNode({
        kind: "slider",
        id: p.id,
        label: p.label,
        value: p.value !== undefined && p.value !== null ? String(p.value) : undefined,
        min: p.min !== undefined ? p.min : 0,
        max: p.max !== undefined ? p.max : 100,
        step: p.step !== undefined ? p.step : 1,
        action: p.action,
        tone: p.tone,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function Checkbox(props) {
    const p = props || {};
    return compactNode({
        kind: "checkbox",
        id: p.id,
        label: p.label,
        checked: p.checked === true,
        action: p.action,
        tone: p.tone,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function Tabs(props) {
    const p = props || {};
    return compactNode({
        kind: "tabs",
        id: p.id,
        value: p.activeTab !== undefined ? p.activeTab : p.value,
        action: p.action,
        tone: p.tone,
        className: joinClassNames(p.className),
        children: normalizeChildren(p.tabs !== undefined ? p.tabs : p.children),
    });
}

export function Tab(props) {
    const p = props || {};
    return compactNode({
        kind: "tab",
        id: p.id,
        label: p.label,
        badge: p.badge,
        action: p.action,
        className: joinClassNames(p.className),
        children: normalizeChildren(p.children),
    });
}

export function ProgressBar(props) {
    const p = props || {};
    return compactNode({
        kind: "progress",
        id: p.id,
        label: p.label,
        value: p.value !== undefined && p.value !== null ? String(p.value) : "0",
        min: p.min !== undefined ? p.min : 0,
        max: p.max !== undefined ? p.max : 100,
        tone: p.tone,
        className: joinClassNames(p.className),
    });
}

export function Text(props) {
    const p = props || {};
    const txt =
        p.text !== undefined
            ? String(p.text)
            : typeof p.children === "string" || typeof p.children === "number"
              ? String(p.children)
              : "";
    return compactNode({
        kind: "text",
        id: p.id,
        text: txt,
        tone: p.tone,
        className: joinClassNames(p.className),
    });
}

export function Title(props) {
    const p = props || {};
    const txt =
        p.text !== undefined
            ? String(p.text)
            : p.label !== undefined
              ? String(p.label)
              : typeof p.children === "string" || typeof p.children === "number"
                ? String(p.children)
                : "";
    return compactNode({
        kind: "text",
        id: p.id,
        label: txt,
        text: txt,
        tone: Tones.Title,
        className: joinClassNames(p.className),
    });
}

export function MutedText(props) {
    return Text({ ...(props || {}), tone: Tones.Muted });
}

export function Badge(props) {
    const p = props || {};
    const lbl =
        p.label !== undefined
            ? String(p.label)
            : typeof p.children === "string" || typeof p.children === "number"
              ? String(p.children)
              : "";
    return compactNode({
        kind: "badge",
        id: p.id,
        label: lbl,
        tone: p.tone || Tones.Muted,
        className: joinClassNames(p.className),
    });
}

export function Divider(props) {
    const p = props || {};
    return compactNode({
        kind: "divider",
        id: p.id,
        className: joinClassNames(p.className),
    });
}
