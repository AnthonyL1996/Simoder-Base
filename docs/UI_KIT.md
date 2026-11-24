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
