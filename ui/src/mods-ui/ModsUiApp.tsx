import {
    Badge,
    Button,
    Card,
    DangerButton,
    Keybind,
    Modal,
    MutedText,
    Notice,
    PrimaryButton,
    Row,
    ScrollPanel,
    Tab,
    Tabs,
    Title,
    Toggle,
    mountView,
    Slots,
    Views,
} from "simoder-base/ui/jsx-runtime";

export interface I18nHandle {
    t(key: string, params?: Record<string, string>): string;
}

export function createModsUiApp(uiApi: any, hostMods: any, hostKeybinds: any, i18n: I18nHandle) {
    return mountView(
        uiApi,
        {
            patchId: "simoder.base.mods_modal",
            view: Views.Any,
            slot: Slots.ModalOverlay,
        },
        (ctx: any) => {
            const [isOpen, setIsOpen] = ctx.state(false);
            const [activeTab, setActiveTab] = ctx.state("mods");

            if (!isOpen()) {
                return (
                    <Button
                        id="mods_trigger"
                        label={i18n.t("triggerLabel")}
                        onClick={() => setIsOpen(true)}
                    />
                );
            }

            const snap = (hostMods && hostMods.list && hostMods.list()) || { authoringMods: [], nativeMods: [] };
            const keybinds = (hostKeybinds && hostKeybinds.list && hostKeybinds.list()) || [];

            return (
                <Modal
                    id="mods_modal"
                    title={i18n.t("modalTitle")}
                    onClose={() => setIsOpen(false)}
                    footer={<Button id="mods_refresh" label={i18n.t("refreshLabel")} onClick={() => ctx.invalidate()} />}
                >
                    <Tabs activeTab={activeTab()} onTabChange={(tabId: string) => setActiveTab(tabId)}>
                        <Tab id="mods" label={i18n.t("tabMods")}>
                            <ScrollPanel>
                                {(snap.authoringMods || []).length === 0 ? (
                                    <MutedText>{i18n.t("noAuthoringMods")}</MutedText>
                                ) : (
                                    (snap.authoringMods || []).map((mod: any) => (
                                        <Card className="mb-2">
                                            <Row className="gap-2">
                                                <Title>{mod.name || mod.id}</Title>
                                                <Badge tone={mod.state === "active" ? "primary" : "muted"}>
                                                    {i18n.t(mod.state === "active" ? "statusActive" : "statusDenied")}
                                                </Badge>
                                            </Row>
                                            <Toggle
                                                label={i18n.t(mod.state === "active" ? "disableLabel" : "enableLabel")}
                                                checked={mod.state === "active"}
                                                onChange={(next: string) => {
                                                    if (hostMods && hostMods.setEnabled) {
                                                        hostMods.setEnabled(mod.id, next === "true");
                                                        ctx.invalidate();
                                                    }
                                                }}
                                            />
                                        </Card>
                                    ))
                                )}
                            </ScrollPanel>
                        </Tab>
                        <Tab id="native" label={i18n.t("tabNative")}>
                            <Notice tone="warning" text={i18n.t("nativeNotice")} />
                            <ScrollPanel>
                                {(snap.nativeMods || []).map((mod: any) => (
                                    <Card className="mb-2">
                                        <Title>{mod.modId}</Title>
                                        <MutedText>{i18n.t("shaPrefix") + (mod.sha256 || "")}</MutedText>
                                        <Row className="gap-2">
                                            <PrimaryButton
                                                label={i18n.t("approveLabel")}
                                                onClick={() => {
                                                    hostMods.approveNative(mod.modId, mod.sha256);
                                                    ctx.invalidate();
                                                }}
                                            />
                                            <DangerButton
                                                label={i18n.t("denyLabel")}
                                                onClick={() => {
                                                    hostMods.denyNative(mod.modId, mod.sha256);
                                                    ctx.invalidate();
                                                }}
                                            />
                                        </Row>
                                    </Card>
                                ))}
                            </ScrollPanel>
                        </Tab>
                        <Tab id="keybinds" label={i18n.t("tabKeybinds")}>
                            <Notice text={i18n.t("keybindsNotice")} />
                            <ScrollPanel>
                                {keybinds.map((kb: any) => (
                                    <Card className="mb-2" tone={kb.hasConflict ? "danger" : "default"}>
                                        <Row className="gap-2">
                                            <Title>{kb.title || kb.id}</Title>
                                            <Keybind
                                                id={kb.id}
                                                value={kb.boundChord || ""}
                                                placeholder={i18n.t("unboundLabel")}
                                                onCapture={(chord: string) => {
                                                    hostKeybinds.rebind(kb.id, chord || null);
                                                    ctx.invalidate();
                                                }}
                                            />
                                            <Button
                                                label={i18n.t("resetLabel")}
                                                onClick={() => {
                                                    hostKeybinds.reset(kb.id);
                                                    ctx.invalidate();
                                                }}
                                            />
                                        </Row>
                                    </Card>
                                ))}
                            </ScrollPanel>
                        </Tab>
                    </Tabs>
                </Modal>
            );
        }
    );
}
