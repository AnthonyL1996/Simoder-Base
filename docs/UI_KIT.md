# Simoder-Base `UiKit` (Vanilla SimCity Primitives + TSX/JSX & Tailwind Subset)

`Simoder-Base` exposes declarative UI primitives backed directly by SimCity 2013's native EAWebKit classes and sound effects (`scrui.Play2DSound`), with zero raw HTML or inline JS allowed.

## 1. Luau Usage (`scripts/lib/ui-kit.luau`)

```luau
local UiKit = require("../lib/ui-kit")

local panel = UiKit.Panel({
    id = "my_panel",
    label = "City Tools",
    className = "p-2 mb-2 " .. UiKit.NativeClasses.RecessedTile,
    children = {
        UiKit.Text("Ready", UiKit.Tones.Muted, "mb-1"),
        UiKit.PrimaryButton({ id = "apply_btn", label = "Apply", action = "apply_tools" }),
    },
})
```

## 2. TSX / JSX Usage (`ui/jsx-runtime.js` + `ui/jsx-runtime.d.ts`)

Every `UiKit` primitive resolves directly to a genuine SimCity `.layout` / `window.scrui` control from `SimCityData` (`StandardButton`, `ConfirmButton`, `DangerButton`, `PlayButton`, `CloseButton`, `InfoButton`, `Dropdown` / `SettingsDropdown.js`, `Slider` / `SettingsSlider.js`, `Checkbox` / `SettingsCheckbox.js`, `TextInput`, `ProgressBar`, `PaletteTab`, `HorizontalTab`, `TreeFolder`, `TreeItem`). Custom HTML/CSS imitations are forbidden; missing native sources fail closed with a clear diagnostic.

An original game button can be reused with per-instance sizing and a native-control anchor:

```tsx
import { Button, GameUi } from "simoder-base/ui/jsx-runtime";

<Button
  source={GameUi.MainMenu.PlayButton}
  label="Mods"
  action="open_mods"
  appearance={{ height: 20, sizing: "uniform" }}
  anchor={{ target: GameUi.Launcher.ViewUpdates, placement: "after", gap: 8, align: "center" }}
/>
```

The anchor uses the game's control identity and measures the current localized text. The sizing override applies only to this control through `scrui`, retaining the source layout and its game-owned resources. `height` is an integer from 1 through 128 logical pixels; `uniform` preserves the original button proportions. A minimum visible text size of 10 logical pixels keeps the original text style readable on very small buttons. The current anchor contract supports `after` and `center`, with a gap of 0 through 256 logical pixels. If the button does not fit to the right, it moves to a neighboring row. Missing native sources are reported rather than replaced with an imitation.

For tabs, `source` instantiates the original horizontal tab control for each entry:

```tsx
import { GameUi, Tab, Tabs } from "simoder-base/ui/jsx-runtime";

<Tabs source={GameUi.Common.HorizontalTab} activeTab="mods" action="switch_tab">
  <Tab id="mods" label="Mods" badge="5" />
  <Tab id="keybinds" label="Keybindings" />
</Tabs>
```

The corresponding Luau form is `UiKit.Tabs({ source = UiKit.GameUi.Common.HorizontalTab, ... })`. Labels and optional counters use the game's text control; widths account for the rendered label, and long translations can wrap the tab row. The original tab is isolated from the game's radio groups so selecting a mod tab cannot change a game tab.

Configure `tsconfig.json` in your mod workspace:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "jsx": "react-jsx",
    "jsxImportSource": "simoder-base/ui"
  }
}
```

Then author components returning declarative `UiNode` trees:

```tsx
import {
  Modal,
  Tabs,
  Tab,
  Panel,
  PrimaryButton,
  Text,
  NativeClasses,
} from "simoder-base/ui/jsx-runtime";

export function MyModsDialog() {
  return (
    <Modal title="My Mod" closeAction="close_modal" footer={<PrimaryButton id="ok" label="OK" action="ok" />}>
      <Tabs activeTab="general" action="switch_tab">
        <Tab id="general" label="General">
          <Panel className={`p-2 mb-2 ${NativeClasses.PanelBackground}`}>
            <Text className="text-sm font-bold">Hello SimCity</Text>
          </Panel>
        </Tab>
      </Tabs>
    </Modal>
  );
}
```

## 3. Native SimCity CSS Classes (`UiKit.NativeClasses`)

- `Backdrop` (`Progress_Back`)
- `PanelBackground` (`Panel_Background`)
- `PanelFlatBottom` (`Panel_flatFill_Bottom`)
- `PanelHeader` (`Panel_Header`)
- `HeaderBg` (`FE_Header_BG`)
- `RecessedTile` (`Browse_Tile_Recessed_SharpCorners`)
- `InsetFrame` (`FE_Inset_Frame_Transparent`)
- `RolloverRecessed` (`Rollover_Recessed`)
- `RolloverText` (`Rollover_TextBackground`)
- `Divider` (`HUD_Palette_Divider`)
- `TabBar` (`FE-MainPanelNavContainer`)
- `TabButton` (`Tab_Button_Horizonal_Gradient`)
- `TabButtonActive` (`Tab_Btm_Normal_Rounded`)
- `Button` (`cButton cButtonNormal`)
- `HeaderTitle` (`Header_20_Center_Upper`)
- `SectionTitle` (`Header_12_Center_Upper`)
- `ButtonLabel` (`Head_11_CR_Vmid_UC`)
- `BodyText` (`Body_12_Left`)

## 4. EAWebKit-2011-Safe Tailwind Utility Subset

All utility class names match `[A-Za-z0-9_-]` (validated by `simoder-mods` up to 256 bytes per node):

- **Display & alignment**: `block`, `inline-block`, `hidden`, `text-left`, `text-center`, `text-right`
- **Typography**: `font-bold`, `font-normal`, `uppercase`, `text-xs` (`11px`), `text-sm` (`12px`), `text-base` (`14px`), `truncate`
- **Spacing (`0..4` -> `0, 4px, 8px, 12px, 16px`)**: `p-0..p-4`, `px-0..px-4`, `py-0..py-4`, `m-0..m-4`, `mt-0..mt-4`, `mb-0..mb-4`, `ml-0..ml-4`, `mr-0..mr-4`
- **Row gap emulation**: `gap-1` (`4px`), `gap-2` (`8px`), `gap-3` (`12px`), `gap-4` (`16px`)
- **Sizing, radius & opacity**: `w-full`, `w-half`, `rounded-none`, `rounded-sm`, `rounded-md`, `rounded-full`, `opacity-50`, `opacity-75`, `opacity-100`

## 5. Keybind Capture & Danger Tone

- `UiKit.Keybind({ id, label, value, placeholder, action, tone, className, disabled })` (and TSX `<Keybind ... />`): renders an interactive shortcut capture button (`Esc` cancels, `Backspace` unbinds, otherwise emits canonical chords such as `"Ctrl+Alt+C"`).
- `UiKit.Tones.Danger` (`"danger"`): highlights conflict panels (`Panel`/`Card`) and warning text (`Text`) in red.

## 6. Reusable Native `CloseButton`, `IconButton` & `WindowControls` (`cx` / `cva`)

Both `<Modal onClose={...}>` / `UiKit.Modal({ closeAction = ... })` and `<Window onClose={...} minimizable>` mount the original Launcher close and minimize controls through the shared scrui resource catalog, including their game-owned images and audio.

Any mod can also compose arbitrary round or square icon buttons (`close`, `minimize`, `play`, `settings`, `refresh`, `check`, `warning`, or custom glyphs/URIs), `WindowControls`, `ProgressBar` tones, `Carousel` / `PaginationDots`, and `cx`/`cva` variant helpers:

- **TSX / JSX**:
  ```tsx
  import { CloseButton, IconButton, MinimizeButton, WindowControls, Carousel, cx, cva } from "simoder-base/ui/jsx-runtime";

  <Panel>
    <WindowControls minimizable onMinimize={...} onClose={...} />
    <IconButton icon="settings" shape="round" size="md" onClick={() => openSettings()} tooltip="Settings" />
  </Panel>
  ```
- **Luau (`scripts/lib/ui-kit.luau` / `api.ui.kit`)**:
  ```luau
  UiKit.IconButton({ id = "settings_btn", icon = UiKit.Icons.Settings, shape = "round", action = "open_settings" })
  UiKit.MinimizeButton({ id = "min_btn", action = "minimize_panel" })
  UiKit.WindowControls({ minimizable = true, minimizeAction = "min", closeAction = "close" })
  ```

### Native resource availability

The versioned Base bundle declares the shared native control catalog. Standard widgets use semantic source IDs. Explicit game layout and control IDs remain supported. A native control that cannot mount reports its source and the failure. The game settings slider requires a verified settings handler, so standalone mounts currently report it as unavailable.

### Custom counter badge

`NotificationIndicator` is a Simoder-owned counter badge by default. It supports a count and can be nested in UiKit controls. Passing an explicit game source selects the native control path.

## 7. Reactive `mountView`, Closures & Game HUD Views (`Window`, `HudDock`, `ToolbarButton`, `Tooltip`, `Icon`)

TSX/JS mods can bind direct closures (`onClick`, `onChange`, `onCapture`, `onClose`, `onTabChange`) and reactive `ctx.state(...)` cells via `mountView(base.ui, descriptor, renderFn)` without manual `actionMap` tables. New `ingame.hud` primitives (`Window`, `HudDock`, `ToolbarButton`, `Tooltip`, `Icon`, `CloseButton`) and `Views` / `Slots` constants are exported from `simoder-base/ui/jsx-runtime`.

### Standalone windows with an in-content frame

When `api.windows.supportsFrame` is true, pass `frame` to `api.windows.open` to hide the system title bar. Compose the header in the window's `node` using existing UiKit controls.

- `closeAction` is required. Bind it to a close control. The host closes the window and sends the `window_closed` lifecycle event.
- `minimizeAction` and `maximizeAction` optionally bind controls to minimize and toggle maximize or restore.
- `dragTarget` optionally identifies the UI node that starts native window dragging. Use a noninteractive node such as the title.

Frame actions apply only to their owning window. Other actions still go to the window event handler. Omitting `frame` uses the system title bar.

## 8. Localization (`locs/*.toon`)

Store per-locale `.toon` dictionaries under `locs/<tag>.toon` (for example `locs/en.toon`, `locs/pl.toon`) and resolve keys via `i18n.t(key, params?)` using the BCP-47 fallback chain (`game_locale -> primary_language -> author_fallbacks -> mod_default -> key`).

## 9. Scalable `UiKit.Custom.*` / `Custom.*` Suite & Launcher Chrome

`Simoder-Base` exposes a dedicated `UiKit.Custom` (Luau) and `Custom` (TSX/JSX) namespace for scalable and modern controls built on top of runtime-loaded SimCity textures and classes:

- **1:1 Baseline Guarantee**: At Vanilla dimensions (`StandardButton` `130×28`, `Confirm`/`Danger` `110×25`, `PlayButton` `300×74`, `RoundButton` `22×22`, 2-button `WindowControls` `106×33`, `ProgressBar` `260×15`, `Slider` `195×11`, `NotificationIndicator` `14×14`, `PaginationDots` `16×16`), `Custom` components render identically to Vanilla. Resizing triggers runtime 9-slice or vector canvas scaling without stretching borders or end-caps.
- **Components**:
  - `Custom.RoundButton` (`IconButton`), `Custom.CloseButton`, `Custom.MinimizeButton`: generic 4-state sphere without `'×'` when `icon == nil`, supporting `Icons.Maximize`, `Icons.Restore`, `Icons.ChevronUp`, `Icons.ChevronDown`, `/Graphics/...` paths, and nested `children`.
  - `Custom.Button`, `Custom.StandardButton`, `Custom.ConfirmButton`, `Custom.PrimaryButton`, `Custom.DangerButton`, `Custom.PlayButton`.
  - `Custom.WindowControls` (`Close-Button_Tab.png` tray) & `Custom.AppBar` / `Custom.LauncherShell` (sharp-cornered non-scrolling Launcher header with drag + `dblclick` maximize/restore).
  - `Custom.ComboBox` (with `document.body` floating portal), standalone interactive `Custom.Slider`, `Custom.ProgressBar`, `Custom.NotificationIndicator`, `Custom.PaginationDots`, `Custom.Carousel`.
  - `Custom.TreeTable` / `Custom.TreeTableRow` (sticky column header bar, grid lines, tree indentation, inline expand chevron, secondary columns) & `Custom.Accordion` / `Custom.AccordionItem` (`single` / `multiple` modes, nesting).

## 10. Cross-Mod Discovery (`api.interfaces.isInstalled` / `isEnabled`) & `Simoder UI Gallery`

Mods can query whether another mod is installed or enabled without accessing privileged mod-management APIs:

```luau
if api.interfaces.isInstalled("simoder.ui_gallery") then
    api.interfaces.whenAvailable("simoder.ui_gallery", function(gallery)
        gallery.registerComponent({ ... })
    end)
end
```

`Simoder-Base` uses this mechanism to lazily register all built-in Vanilla `UiKit` and `UiKit.Custom` component pages into `Simoder UI Gallery` only when `simoder.ui_gallery` is installed.
