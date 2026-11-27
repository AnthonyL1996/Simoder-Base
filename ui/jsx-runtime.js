/**
 * Simoder-Base JSX/TSX runtime (`jsxImportSource: "simoder-base/ui"`) producing
 * safe declarative `UiNode` trees compatible with `simoder-mods` & EAWebKit 2011.
 */

export const Tones = Object.freeze({
    Default: "default",
    Primary: "primary",
    Warning: "warning",
    Danger: "danger",
    Info: "info",
    Muted: "muted",
    Title: "title",
    Footer: "footer",
    Scroll: "scroll",
    Close: "close",
    CloseInline: "close-inline",
    Minimize: "minimize",
    MinimizeInline: "minimize-inline",
    Icon: "icon",
    IconInline: "icon-inline",
    WindowControls: "window-controls",
    PaginationDots: "pagination-dots",
});

export const Icons = Object.freeze({
    Close: "close",
    Minimize: "minimize",
    Play: "play",
    Settings: "settings",
    Refresh: "refresh",
    Check: "check",
    Warning: "warning",
    Plus: "plus",
    ChevronLeft: "chevron-left",
    ChevronRight: "chevron-right",
});

export const TabVariants = Object.freeze({
    Palette: "palette",
    Rounded: "rounded",
    Segmented: "segmented",
    Underline: "underline",
});

export const Animations = Object.freeze({
    None: "",
    Fade: "simoder-anim-fade",
    SlideUp: "simoder-anim-slide-up",
    SlideDown: "simoder-anim-slide-down",
    Scale: "simoder-anim-scale",
});

export const Views = Object.freeze({
    Launcher: "launcher.menu",
    MainMenu: "main.menu",
    IngameHud: "ingame.hud",
    IngameOptions: "ingame.options",
    Any: "*",
});

export const Slots = Object.freeze({
    MenuActions: "menu.actions",
    RegionActions: "region.actions",
    ModalOverlay: "modal.overlay",
    HudTop: "hud.top",
    HudDock: "hud.dock",
    HudWindows: "hud.windows",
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
    PaletteTabBar: "Palette_tab",
    PaletteTabText: "textNavBarHeaderBold",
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

function appendClassValue(out, value) {
    if (!value) {
        return;
    }
    if (typeof value === "string" || typeof value === "number") {
        const trimmed = String(value).trim();
        if (trimmed.length > 0) {
            out.push(trimmed);
        }
        return;
    }
    if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i += 1) {
            appendClassValue(out, value[i]);
        }
        return;
    }
    if (isPlainObject(value)) {
        const keys = Object.keys(value);
        for (let i = 0; i < keys.length; i += 1) {
            if (value[keys[i]]) {
                out.push(keys[i]);
            }
        }
    }
}

export function cx() {
    const out = [];
    for (let i = 0; i < arguments.length; i += 1) {
        appendClassValue(out, arguments[i]);
    }
    return out.length > 0 ? out.join(" ") : undefined;
}

export function cva(base, config) {
    const cfg = config || {};
    const variants = cfg.variants || {};
    const defaults = cfg.defaultVariants || {};
    return function (props) {
        const p = props || {};
        const parts = [base];
        const vKeys = Object.keys(variants);
        for (let i = 0; i < vKeys.length; i += 1) {
            const k = vKeys[i];
            const map = variants[k];
            const sel = p[k] !== undefined && p[k] !== null ? p[k] : defaults[k];
            if (sel !== undefined && sel !== null && Object.prototype.hasOwnProperty.call(map, String(sel))) {
                parts.push(map[String(sel)]);
            }
        }
        if (p.className) {
            parts.push(p.className);
        }
        return cx.apply(null, parts);
    };
}

export function joinClassNames() {
    return cx.apply(null, arguments);
}

const iconButtonVariants = cva("simoder-icon-btn", {
    variants: {
        shape: {
            round: "simoder-icon-btn-round",
            square: "simoder-icon-btn-square",
        },
        size: {
            sm: "simoder-icon-btn-sm",
            md: "simoder-icon-btn-md",
            lg: "simoder-icon-btn-lg",
        },
        placement: {
            "top-right": "simoder-close-btn",
            inline: "simoder-close-btn simoder-close-btn-inline",
        },
    },
    defaultVariants: {
        shape: "round",
        size: "md",
        placement: "inline",
    },
});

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

let __activeCallbackCollector = null;

function resolveActionProp(safeProps) {
    if (typeof safeProps.action === "string" && safeProps.action.length > 0) {
        return safeProps.action;
    }
    const fn =
        safeProps.onClick ||
        safeProps.onChange ||
        safeProps.onCapture ||
        safeProps.onClose ||
        safeProps.onTabChange;
    if (typeof fn === "function" && __activeCallbackCollector) {
        return __activeCallbackCollector.register(fn);
    }
    return undefined;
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
        action: resolveActionProp(safeProps),
        tone: safeProps.tone,
        checked: safeProps.checked !== undefined ? !!safeProps.checked : undefined,
        disabled: safeProps.disabled === true ? true : undefined,
        value: safeProps.value !== undefined && safeProps.value !== null ? String(safeProps.value) : undefined,
        placeholder: safeProps.placeholder,
        min: safeProps.min,
        max: safeProps.max,
        step: safeProps.step,
        tooltip: safeProps.tooltip,
        icon: safeProps.icon,
        closable: safeProps.closable,
        minimizable: safeProps.minimizable,
        defaultX: safeProps.defaultX,
        defaultY: safeProps.defaultY,
        width: safeProps.width,
        height: safeProps.height,
        visible: safeProps.visible,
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
    const closeAction = resolveActionProp({ action: p.closeAction || p.action, onClose: p.onClose });
    return compactNode({
        kind: "modal",
        id: p.id,
        label: p.title !== undefined ? p.title : p.label,
        action: closeAction,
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

/** @summary Identifiers of original controls available through the game resource bridge. */
export const GameUi = Object.freeze({
    MainMenu: Object.freeze({ PlayButton: "0x4C4E6600#237051648" }),
    Launcher: Object.freeze({ ViewUpdates: 242330041 }),
    Common: Object.freeze({ StandardButton: "0x17A4BA99#241725112", ConfirmButton: "0x0BDF6A39#250014816", DangerButton: "0x0BDF6A39#250014817", TextInput: "0x3C432A3C#226152775", HorizontalTab: "0x14AB4FC4#242222015" }),
});

export function Button(props) {
    const p = props || {};
    if (p.appearance && ((p.appearance.sizing && p.appearance.sizing !== "uniform") ||
        (p.appearance.height !== undefined && (!Number.isInteger(p.appearance.height) || p.appearance.height < 1 || p.appearance.height > 128)))) {
        throw new Error("Invalid native button appearance");
    }
    const textFromChildren =
        p.label !== undefined
            ? p.label
            : typeof p.children === "string" || typeof p.children === "number"
              ? String(p.children)
              : undefined;
    return compactNode({
        kind: p.source ? "game_layout" : "button",
        id: p.id,
        label: textFromChildren,
        badge: p.badge,
        action: resolveActionProp(p),
        tone: p.source ? "native" : p.tone,
        value: p.source,
        height: p.appearance && p.appearance.height,
        anchor: p.anchor,
        tooltip: p.tooltip,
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

/**
 * @summary Reusable native window close button resolving live in-memory `scrui` state images and hover/click audio.
 */
export function CloseButton(props) {
    const p = props || {};
    const resolvedAction = resolveActionProp({
        action: p.action || p.closeAction,
        onClick: p.onClick,
        onClose: p.onClose,
    });
    const tone = p.placement === "inline" ? Tones.CloseInline : Tones.Close;
    return compactNode({
        kind: "button",
        id: p.id,
        action: resolvedAction || "close",
        tone,
        tooltip: p.tooltip,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

/**
 * @summary Reusable round/square icon button supporting arbitrary icons/glyphs and native 4-state hover/click audio.
 */
export function IconButton(props) {
    const p = props || {};
    const resolvedAction = resolveActionProp({
        action: p.action,
        onClick: p.onClick,
    });
    const placement = p.placement || "inline";
    const variant = p.variant || "custom";
    let tone = Tones.IconInline;
    if (variant === "close") {
        tone = placement === "inline" ? Tones.CloseInline : Tones.Close;
    } else if (variant === "minimize") {
        tone = placement === "inline" ? Tones.MinimizeInline : Tones.Minimize;
    } else if (placement === "top-right") {
        tone = Tones.Icon;
    }
    const icon = p.icon || (variant === "minimize" ? Icons.Minimize : (variant === "close" ? Icons.Close : undefined));
    return compactNode({
        kind: "button",
        id: p.id,
        action: resolvedAction || "click",
        tone,
        icon,
        tooltip: p.tooltip,
        className: iconButtonVariants({
            shape: p.shape || "round",
            size: p.size || "md",
            placement,
            className: cx(p.animate, p.className),
        }),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function MinimizeButton(props) {
    const p = props || {};
    return IconButton({
        ...p,
        variant: "minimize",
        icon: p.icon || Icons.Minimize,
        placement: p.placement || "top-right",
        action: p.action || "minimize",
        tooltip: p.tooltip || "Minimize",
    });
}

export function WindowControls(props) {
    const p = props || {};
    const children = [];
    if (p.minimizable === true) {
        children.push(
            MinimizeButton({
                id: p.minimizeId || "window_minimize",
                placement: "inline",
                action: p.minimizeAction || "minimize",
                onClick: p.onMinimize,
                tooltip: p.minimizeTooltip || "Minimize",
            })
        );
    }
    if (p.closable !== false) {
        children.push(
            CloseButton({
                id: p.closeId || "window_close",
                placement: "inline",
                action: p.closeAction || "close",
                onClick: p.onClose,
                tooltip: p.closeTooltip || "Close",
            })
        );
    }
    if (p.children !== undefined && p.children !== null) {
        const extra = normalizeChildren(p.children);
        for (let i = 0; i < extra.length; i += 1) {
            children.push(extra[i]);
        }
    }
    return compactNode({
        kind: "row",
        id: p.id,
        tone: Tones.WindowControls,
        className: cx(p.inline === true ? "simoder-window-controls-inline" : undefined, p.className),
        children,
    });
}

export function PaginationDots(props) {
    const p = props || {};
    let options = Array.isArray(p.options) ? p.options : null;
    if (!options) {
        options = [];
        const count = Number(p.count || 0);
        for (let i = 0; i < count; i += 1) {
            options.push({ value: String(i), label: "Slide " + (i + 1) });
        }
    }
    return compactNode({
        kind: "row",
        id: p.id,
        tone: Tones.PaginationDots,
        value: p.activeIndex !== undefined ? String(p.activeIndex) : (p.value !== undefined ? String(p.value) : "0"),
        action: resolveActionProp(p) || "select_slide",
        options,
        className: cx(p.className),
    });
}

export function Carousel(props) {
    const p = props || {};
    const slides = Array.isArray(p.slides) ? p.slides : normalizeChildren(p.children);
    const idx = Number(p.activeIndex || 0);
    const activeSlide = slides[idx] || slides[0];
    const children = activeSlide ? [activeSlide] : [];
    const options = [];
    for (let i = 0; i < slides.length; i += 1) {
        options.push({ value: String(i), label: "Slide " + (i + 1) });
    }
    children.push(
        compactNode({
            kind: "row",
            id: p.dotsId,
            tone: Tones.PaginationDots,
            value: String(idx),
            action: resolveActionProp(p) || "select_slide",
            options,
        })
    );
    return compactNode({
        kind: "panel",
        id: p.id,
        label: p.label,
        className: cx(p.animate, p.className),
        children,
    });
}

export function Toggle(props) {
    const p = props || {};
    return compactNode({
        kind: "toggle",
        id: p.id,
        label: p.label,
        action: resolveActionProp(p),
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
        source: p.source,
        id: p.id,
        label: p.label,
        value: p.value,
        placeholder: p.placeholder,
        action: resolveActionProp(p),
        tone: p.tone,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function Keybind(props) {
    const p = props || {};
    return compactNode({
        kind: "keybind",
        source: p.source,
        id: p.id,
        label: p.label,
        value: p.value,
        placeholder: p.placeholder,
        action: resolveActionProp(p),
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
        action: resolveActionProp(p),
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
        action: resolveActionProp(p),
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
        action: resolveActionProp(p),
        tone: p.tone,
        className: joinClassNames(p.className),
        disabled: p.disabled === true ? true : undefined,
    });
}

export function Tabs(props) {
    const p = props || {};
    const variantCls = p.variant ? "simoder-tabs-" + String(p.variant) : undefined;
    return compactNode({
        kind: "tabs",
        source: p.source,
        id: p.id,
        value: p.activeTab !== undefined ? p.activeTab : p.value,
        action: resolveActionProp(p),
        tone: p.tone || p.variant,
        className: cx(variantCls, p.className),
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
        action: resolveActionProp(p),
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

export function Window(props) {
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
        kind: "window",
        id: p.id,
        label: p.title !== undefined ? p.title : p.label,
        action: resolveActionProp({ action: p.closeAction || p.action, onClose: p.onClose }),
        closable: p.closable !== false,
        minimizable: p.minimizable === true,
        defaultX: p.defaultX,
        defaultY: p.defaultY,
        width: p.width,
        height: p.height,
        className: joinClassNames(p.className),
        children,
    });
}

export function HudDock(props) {
    const p = props || {};
    return compactNode({
        kind: "hud_dock",
        id: p.id,
        label: p.label,
        tone: p.tone,
        className: joinClassNames(p.className),
        children: normalizeChildren(p.children),
    });
}

export function ToolbarButton(props) {
    const p = props || {};
    return compactNode({
        kind: "toolbar_button",
        id: p.id,
        label: p.label,
        badge: p.badge,
        icon: p.icon,
        tooltip: p.tooltip,
        checked: p.active === true || p.checked === true ? true : undefined,
        disabled: p.disabled === true ? true : undefined,
        action: resolveActionProp(p),
        tone: p.tone,
        className: joinClassNames(p.className),
    });
}

export function Tooltip(props) {
    const p = props || {};
    return compactNode({
        kind: "text",
        id: p.id,
        text: p.text !== undefined ? p.text : p.children,
        tooltip: p.text !== undefined ? String(p.text) : undefined,
        tone: Tones.Muted,
        className: joinClassNames(p.className),
    });
}

export function Icon(props) {
    const p = props || {};
    return compactNode({
        kind: "icon",
        id: p.id,
        icon: p.src !== undefined ? p.src : p.icon,
        width: p.size !== undefined ? p.size : p.width,
        height: p.size !== undefined ? p.size : p.height,
        tooltip: p.tooltip,
        className: joinClassNames(p.className),
    });
}

export function mountView(uiApi, descriptor, renderFn) {
    let callbacks = Object.create(null);
    let seq = 0;
    let dirty = false;
    let disposed = false;

    const collector = {
        register(fn) {
            seq += 1;
            const token = "__cb:" + descriptor.patchId + ":" + seq;
            callbacks[token] = fn;
            return token;
        },
    };

    const viewCtx = {
        state(initialValue) {
            let current = initialValue;
            const get = () => current;
            const set = (next) => {
                const resolved = typeof next === "function" ? next(current) : next;
                if (!Object.is(resolved, current)) {
                    current = resolved;
                    dirty = true;
                }
            };
            return [get, set];
        },
        invalidate() {
            dirty = true;
        },
    };

    function renderTree() {
        callbacks = Object.create(null);
        seq = 0;
        const prev = __activeCallbackCollector;
        __activeCallbackCollector = collector;
        try {
            return renderFn(viewCtx);
        } finally {
            __activeCallbackCollector = prev;
        }
    }

    const initialNode = renderTree();
    uiApi.register(
        {
            patchId: descriptor.patchId,
            view: descriptor.view,
            slot: descriptor.slot || "menu.actions",
            op: descriptor.op || "append",
            target: descriptor.target,
            priority: descriptor.priority || 0,
            node: initialNode,
        },
        (ev) => {
            if (disposed || !ev) {
                return;
            }
            const handler = callbacks[ev.action];
            if (typeof handler === "function") {
                handler(ev.value, ev);
            }
            if (dirty && !disposed) {
                dirty = false;
                uiApi.update(descriptor.patchId, renderTree());
            }
        }
    );

    return {
        rerender() {
            if (disposed) {
                return;
            }
            dirty = false;
            uiApi.update(descriptor.patchId, renderTree());
        },
        dispose() {
            if (disposed) {
                return;
            }
            disposed = true;
            callbacks = Object.create(null);
            uiApi.remove(descriptor.patchId);
        },
    };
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

export const Drawable = Object.freeze({
    Css(states) {
        return { kind: "css", states: Array.isArray(states) ? states : [] };
    },
    NineSlice(states, borderWidth) {
        return { kind: "nine_slice", states: Array.isArray(states) ? states : [], borderWidth: borderWidth };
    },
    Image(states) {
        return { kind: "image", states: Array.isArray(states) ? states : [] };
    },
});

export function GameLayout(props) {
    const p = props || {};
    return compactNode({
        kind: "game_layout",
        id: p.id,
        value: p.layout ? String(p.layout) : "",
        width: p.width,
        height: p.height,
        action: p.action,
        className: joinClassNames(p.className),
    });
}
