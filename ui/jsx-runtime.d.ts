export type UiNodeKind =
    | "button"
    | "panel"
    | "modal"
    | "row"
    | "text"
    | "badge"
    | "toggle"
    | "divider"
    | "input"
    | "select"
    | "slider"
    | "checkbox"
    | "tabs"
    | "tab"
    | "progress"
    | "keybind";

export type UiTone =
    | "default"
    | "primary"
    | "warning"
    | "danger"
    | "muted"
    | "title"
    | "footer"
    | "scroll";

export interface UiSelectOption {
    value: string;
    label: string;
}

export interface UiNode {
    kind: UiNodeKind;
    id?: string;
    label?: string;
    text?: string;
    badge?: string;
    action?: string;
    tone?: UiTone | string;
    checked?: boolean;
    disabled?: boolean;
    value?: string;
    placeholder?: string;
    min?: number;
    max?: number;
    step?: number;
    className?: string;
    options?: UiSelectOption[];
    children?: UiNode[];
}

export type UiChild = UiNode | string | number | boolean | null | undefined;
export type UiChildren = UiChild | UiChildren[];

export declare const Tones: Readonly<{
    Default: "default";
    Primary: "primary";
    Warning: "warning";
    Danger: "danger";
    Muted: "muted";
    Title: "title";
    Footer: "footer";
    Scroll: "scroll";
}>;

export declare const NativeClasses: Readonly<{
    Backdrop: "Progress_Back";
    PanelBackground: "Panel_Background";
    PanelFlatBottom: "Panel_flatFill_Bottom";
    PanelHeader: "Panel_Header";
    HeaderBg: "FE_Header_BG";
    RecessedTile: "Browse_Tile_Recessed_SharpCorners";
    InsetFrame: "FE_Inset_Frame_Transparent";
    RolloverRecessed: "Rollover_Recessed";
    RolloverText: "Rollover_TextBackground";
    Divider: "HUD_Palette_Divider";
    TabBar: "FE-MainPanelNavContainer";
    TabButton: "Tab_Button_Horizonal_Gradient";
    TabButtonActive: "Tab_Btm_Normal_Rounded";
    Button: "cButton cButtonNormal";
    HeaderTitle: "Header_20_Center_Upper";
    SectionTitle: "Header_12_Center_Upper";
    ButtonLabel: "Head_11_CR_Vmid_UC";
    BodyText: "Body_12_Left";
}>;

export declare const Fragment: "__simoder_fragment__";

export interface CommonProps {
    id?: string;
    className?: string;
    tone?: UiTone | string;
}

export interface ModalProps extends CommonProps {
    title?: string;
    label?: string;
    closeAction?: string;
    action?: string;
    footerId?: string;
    footer?: UiChildren;
    children?: UiChildren;
}

export interface PanelProps extends CommonProps {
    label?: string;
    text?: string;
    children?: UiChildren;
}

export interface ButtonProps extends CommonProps {
    label?: string;
    badge?: string;
    action?: string;
    disabled?: boolean;
    children?: string | number;
}

export interface ToggleProps extends CommonProps {
    label: string;
    action?: string;
    checked?: boolean;
    disabled?: boolean;
}

export interface InputProps extends CommonProps {
    label?: string;
    value?: string;
    placeholder?: string;
    action?: string;
    disabled?: boolean;
}

export interface KeybindProps extends CommonProps {
    label?: string;
    value?: string;
    placeholder?: string;
    action?: string;
    disabled?: boolean;
}

export interface SelectProps extends CommonProps {
    label?: string;
    value?: string;
    options: UiSelectOption[];
    action?: string;
    disabled?: boolean;
}

export interface SliderProps extends CommonProps {
    label?: string;
    value?: number | string;
    min?: number;
    max?: number;
    step?: number;
    action?: string;
    disabled?: boolean;
}

export interface CheckboxProps extends CommonProps {
    label?: string;
    checked?: boolean;
    action?: string;
    disabled?: boolean;
}

export interface TabsProps extends CommonProps {
    activeTab?: string;
    value?: string;
    action?: string;
    tabs?: UiNode[];
    children?: UiChildren;
}

export interface TabProps {
    id: string;
    label: string;
    badge?: string;
    action?: string;
    className?: string;
    children?: UiChildren;
}

export interface ProgressBarProps extends CommonProps {
    label?: string;
    value?: number | string;
    min?: number;
    max?: number;
}

export interface TextProps extends CommonProps {
    text?: string;
    label?: string;
    children?: string | number;
}

export interface BadgeProps extends CommonProps {
    label?: string;
    children?: string | number;
}

export declare function joinClassNames(...parts: Array<string | undefined | null | false>): string | undefined;
export declare function normalizeChildren(children: UiChildren): UiNode[];
export declare function jsx(type: unknown, props?: Record<string, unknown>, key?: string | number): UiNode;
export declare const jsxs: typeof jsx;
export declare const jsxDEV: typeof jsx;

export declare function Modal(props: ModalProps): UiNode;
export declare function Panel(props: PanelProps): UiNode;
export declare const Card: typeof Panel;
export declare function ScrollPanel(props: PanelProps): UiNode;
export declare function Notice(props: PanelProps): UiNode;
export declare function Row(props: { id?: string; tone?: UiTone | string; className?: string; children?: UiChildren }): UiNode;
export declare function Button(props: ButtonProps): UiNode;
export declare function PrimaryButton(props: ButtonProps): UiNode;
export declare function WarningButton(props: ButtonProps): UiNode;
export declare function DangerButton(props: ButtonProps): UiNode;
export declare function Toggle(props: ToggleProps): UiNode;
export declare function Input(props: InputProps): UiNode;
export declare function Keybind(props: KeybindProps): UiNode;
export declare function Select(props: SelectProps): UiNode;
export declare function Slider(props: SliderProps): UiNode;
export declare function Checkbox(props: CheckboxProps): UiNode;
export declare function Tabs(props: TabsProps): UiNode;
export declare function Tab(props: TabProps): UiNode;
export declare function ProgressBar(props: ProgressBarProps): UiNode;
export declare function Text(props: TextProps): UiNode;
export declare function Title(props: TextProps): UiNode;
export declare function MutedText(props: TextProps): UiNode;
export declare function Badge(props: BadgeProps): UiNode;
export declare function Divider(props?: { id?: string; className?: string }): UiNode;

export namespace JSX {
    export type Element = UiNode;
    export interface ElementChildrenAttribute {
        children: {};
    }
    export interface IntrinsicElements {
        button: ButtonProps;
        panel: PanelProps;
        modal: ModalProps;
        row: { id?: string; tone?: UiTone | string; className?: string; children?: UiChildren };
        text: TextProps;
        badge: BadgeProps;
        toggle: ToggleProps;
        divider: { id?: string; className?: string };
        input: InputProps;
        select: SelectProps;
        slider: SliderProps;
        checkbox: CheckboxProps;
        tabs: TabsProps;
        tab: TabProps;
        progress: ProgressBarProps;
        keybind: KeybindProps;
    }
}
