/** @summary Type-check the public TSX contract for an anchored native button. */
import { Button, GameUi, Input, Keybind, Tabs, Tab } from "simoder-base/ui/jsx-runtime";

export const example = <Button
    source={GameUi.MainMenu.PlayButton}
    label="Mods"
    action="open_mods"
    appearance={{ height: 20, sizing: "uniform" }}
    anchor={{ target: GameUi.Launcher.ViewUpdates, placement: "after", gap: 8, align: "center" }}
/>;

/** @summary Type-check original controls used by search and shortcut capture. */
export const search = <Input source={GameUi.Common.TextInput} value="" action="filter" />;
export const shortcut = <Keybind source={GameUi.Common.StandardButton} value="Ctrl+G" action="rebind" />;
/** @summary Type-check a localized tab backed by the original game control. */
export const tabs = <Tabs source={GameUi.Common.HorizontalTab} activeTab="mods" action="switch_tab"><Tab id="mods" label="Mods" /></Tabs>;
/** @summary Type-check a game palette tab strip and its original category buttons. */
export const paletteTabs = <Tabs source={GameUi.Common.PaletteTab} background={GameUi.Common.PaletteTabStrip} activeTab="mods"><Tab id="mods" label="Mods" /></Tabs>;
