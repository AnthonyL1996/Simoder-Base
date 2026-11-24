-- Built-in Simoder Mods UI & Native DLL Trust Approval service for Simoder-Base.
-- Built strictly on top of services/ui-manager (using Simoder's own compositional patch API)
-- and private host.mods bindings (__simoder_base.mods). Never exposed via mod facades.

local UiKit = require("../lib/ui-kit")
local KeybindsView = require("./mods-ui-keybinds")

local exports = {}

local BASE_MOD_ID = "simoder.base"
local BASE_GENERATION = 1

local STRINGS = {
    en = {
        triggerLabel = "Mods",
        regionTriggerLabel = "Region Mods",
        modalTitle = "Simoder — Mods & Native DLL Security",
        regionModalTitlePrefix = "Region Mods — ",
        regionNotice = "Per-region mod context: changes here apply only when playing this region without leaking into other regions.",
        regionOnBadge = "REGION ON",
        regionOffBadge = "REGION OFF",
        refreshLabel = "Refresh",
        closeLabel = "Close",
        nativeHeader = "Native DLL Modules (Unrestricted Machine Code)",
        nativeNotice = "Native .dll mods execute unrestricted Win32 code outside the Luau sandbox. Verify each SHA-256 digest before granting trust.",
        noNativeMods = "No native .dll mods discovered under mods/.",
        installedHeader = "Installed & Script / Data Mods",
        baseRequiredBadge = "CORE REQUIRED",
        noAuthoringMods = "No script or property mods discovered yet.",
        approveLabel = "Approve & Load",
        approveDevUiLabel = "Approve & Enable",
        denyLabel = "Deny",
        revokeLabel = "Revoke",
        enableLabel = "Enable",
        disableLabel = "Disable",
        statusPending = "PENDING APPROVAL",
        statusActive = "ACTIVE",
        statusDenied = "DENIED",
        statusFailed = "FAILED",
        shaPrefix = "SHA-256: ",
        entryPrefix = "DLL: ",
        scriptEntryPrefix = "Script: ",
        devUiBadge = "DEV UI (DOM)",
        tabNative = "Native DLLs",
        tabMods = "Installed Mods",
        searchPlaceholder = "Filter mods by name or ID...",
        noMatchingMods = "No mods match the current filter.",
        updateBadge = "UPDATE AVAILABLE",
        updateAction = "Update",
        updatingAction = "Updating...",
        retryAction = "Retry",
        manualAction = "Install Manually",
        manualModalTitle = "Manual Update Required",
        manualInstructions = "This native module or Simoder core binary is currently in use by SimCity.exe and cannot be replaced while running. Download the package and copy the file into the game directory after quitting SimCity.",
        openDownloadPage = "Open Download Page",
        checkUpdatesLabel = "Check Updates",
        tabKeybinds = "KeyBinds",
        keybindsHeader = "Mod KeyBinds & Shortcuts",
        keybindsNotice = "Click a shortcut button to capture a new key combination (Esc cancels, Backspace unbinds). Conflicting bindings are highlighted in red.",
        noKeybinds = "No mod keybinds registered yet.",
        keybindsSearchPlaceholder = "Filter keybinds by title, mod, or key...",
        unboundLabel = "Unbound",
        resetLabel = "Reset",
        conflictBadge = "CONFLICT",
        conflictsWithPrefix = "Conflicts with: ",
        defaultPrefix = "Default: ",
    },
    pl = {
        triggerLabel = "Mody",
        regionTriggerLabel = "Mody regionu",
        modalTitle = "Simoder — Mody i bezpieczeństwo natywnych DLL",
        regionModalTitlePrefix = "Mody regionu — ",
        regionNotice = "Kontekst modów regionu: zmiany tutaj dotyczą wyłącznie wybranego regionu i nie przenoszą się na inne regiony.",
        regionOnBadge = "WŁ. W REGIONIE",
        regionOffBadge = "WYŁ. W REGIONIE",
        refreshLabel = "Odśwież",
        closeLabel = "Zamknij",
        nativeHeader = "Moduły natywne DLL (nieograniczony kod maszynowy)",
        nativeNotice = "Natywne mody .dll działają poza piaskownicą Luau. Zweryfikuj sumę SHA-256 każdego pliku przed zatwierdzeniem.",
        noNativeMods = "Nie wykryto żadnych modów natywnych .dll w katalogu mods/.",
        installedHeader = "Zainstalowane mody skryptowe i danych",
        baseRequiredBadge = "WYMAGANY BAZOWY",
        noAuthoringMods = "Nie wykryto jeszcze modów skryptowych ani zasobów.",
        approveLabel = "Zatwierdź i załaduj",
        approveDevUiLabel = "Zatwierdź i włącz",
        denyLabel = "Odrzuć",
        revokeLabel = "Cofnij zgodę",
        enableLabel = "Włącz",
        disableLabel = "Wyłącz",
        statusPending = "OCZEKUJE NA ZGODĘ",
        statusActive = "AKTYWNY",
        statusDenied = "ODRZUCONY",
        statusFailed = "BŁĄD",
        shaPrefix = "SHA-256: ",
        entryPrefix = "DLL: ",
        scriptEntryPrefix = "Skrypt: ",
        devUiBadge = "DEV UI (DOM)",
        tabNative = "Natywne DLL",
        tabMods = "Zainstalowane mody",
        searchPlaceholder = "Filtruj mody po nazwie lub ID...",
        noMatchingMods = "Żaden mod nie pasuje do filtra.",
        updateBadge = "DOSTĘPNA AKTUALIZACJA",
        updateAction = "Aktualizuj",
        updatingAction = "Aktualizowanie...",
        retryAction = "Spróbuj ponownie",
        manualAction = "Zainstaluj ręcznie",
        manualModalTitle = "Wymagana instalacja ręczna",
        manualInstructions = "Ten moduł natywny lub rdzeń Simodera jest aktualnie zablokowany przez proces gry SimCity.exe. Pobierz paczkę i podmień plik w folderze gry po wyłączeniu SimCity.",
        openDownloadPage = "Otwórz stronę pobierania",
        checkUpdatesLabel = "Sprawdź aktualizacje",
        tabKeybinds = "Skróty",
        keybindsHeader = "Skróty klawiszowe modów",
        keybindsNotice = "Kliknij przycisk skrótu, aby przypisać nową kombinację (Esc anuluje, Backspace odpina). Konflikty są zaznaczone na czerwono.",
        noKeybinds = "Żaden mod nie zarejestrował jeszcze skrótów klawiszowych.",
        keybindsSearchPlaceholder = "Filtruj skróty po nazwie, modzie lub klawiszu...",
        unboundLabel = "Nieprzypisany",
        resetLabel = "Resetuj",
        conflictBadge = "KONFLIKT",
        conflictsWithPrefix = "Konflikt z: ",
        defaultPrefix = "Domyślnie: ",
    },
}

local function stringsForLocale(locale)
    if type(locale) == "string" and string.sub(string.lower(locale), 1, 2) == "pl" then
        return STRINGS.pl
    end
    return STRINGS.en
end

local function nativeStatusText(t, status)
    if status == "pending-approval" then return t.statusPending, "warning" end
    if status == "active" then return t.statusActive, "primary" end
    if status == "denied" then return t.statusDenied, "danger" end
    if status == "failed" then return t.statusFailed, "danger" end
    return tostring(status or "unknown"), "muted"
end

exports.create = function(host, uiManager, autoUpdater)
    local hostMods = (type(host) == "table" and type(host.mods) == "table") and host.mods or nil
    local hostKeybinds = (type(host) == "table" and type(host.keybinds) == "table") and host.keybinds or nil
    local stopped = false
    local modalOpen = false
    local activeTab = "native"
    local activeRegion = nil
    local regionOverrides = {}
    local searchQuery = ""
    local keybindSearchQuery = ""
    local feedbackMsg = nil
    local manualModalMod = nil
    local lastLocale = "en-us"
    local lastRenderKey = ""
    local actionMap = {}
    local snapshot = {
        nativeMods = {},
        devUiMods = {},
        authoringMods = {},
        keybinds = {},
        baseReady = false,
    }

    local function fetchSnapshot()
        local keybindsList = snapshot.keybinds
        if hostKeybinds and type(hostKeybinds.list) == "function" then
            local kbOk, kbRes = pcall(hostKeybinds.list)
            if kbOk and type(kbRes) == "table" then
                keybindsList = kbRes
            end
        end
        if not hostMods or type(hostMods.list) ~= "function" then
            snapshot.keybinds = keybindsList
            return snapshot
        end
        local ok, result = pcall(hostMods.list)
        if ok and type(result) == "table" then
            snapshot = {
                nativeMods = type(result.nativeMods) == "table" and result.nativeMods or {},
                devUiMods = type(result.devUiMods) == "table" and result.devUiMods or {},
                authoringMods = type(result.authoringMods) == "table" and result.authoringMods or {},
                keybinds = keybindsList,
                baseReady = result.baseReady == true,
            }
        else
            snapshot.keybinds = keybindsList
        end
        return snapshot
    end

    local function countKeybindConflicts()
        local count = 0
        for _, kb in ipairs(snapshot.keybinds) do
            if type(kb) == "table" and kb.hasConflict == true then
                count += 1
            end
        end
        return count
    end

    local function countPendingInList(list)
        local count = 0
        if type(list) ~= "table" then return 0 end
        for _, m in ipairs(list) do
            if type(m) == "table" and m.status == "pending-approval" then
                count += 1
            end
        end
        return count
    end

    local function countPendingNative()
        return countPendingInList(snapshot.nativeMods)
    end

    local function countPendingDevUi()
        return countPendingInList(snapshot.devUiMods)
    end

    local function fetchRegionOverrides()
        if not activeRegion or not hostMods or type(hostMods.getRegionMods) ~= "function" then
            regionOverrides = {}
            return
        end
        local ok, res = pcall(hostMods.getRegionMods, activeRegion.id)
        if ok and type(res) == "table" then
            regionOverrides = res
        else
            regionOverrides = {}
        end
    end

    local function computeRenderKey(locale)
        local parts = {
            tostring(locale),
            tostring(modalOpen),
            tostring(manualModalMod and manualModalMod.modId or ""),
            tostring(activeTab),
            tostring(activeRegion and activeRegion.id or ""),
            tostring(searchQuery),
            tostring(keybindSearchQuery),
            tostring(feedbackMsg or ""),
            tostring(snapshot.baseReady),
            tostring(autoUpdater and autoUpdater.countUpdates() or 0),
        }
        for _, m in ipairs(snapshot.nativeMods) do
            table.insert(parts, table.concat({
                "N",
                tostring(m.modId or ""),
                tostring(m.status or ""),
                tostring(m.sha256 or ""),
                tostring(m.diagnostic or ""),
            }, ":"))
        end
        for _, m in ipairs(snapshot.devUiMods) do
            table.insert(parts, table.concat({
                "D",
                tostring(m.modId or ""),
                tostring(m.status or ""),
                tostring(m.sha256 or ""),
                tostring(m.diagnostic or ""),
            }, ":"))
        end
        for _, m in ipairs(snapshot.authoringMods) do
            table.insert(parts, table.concat({
                "A",
                tostring(m.id or ""),
                tostring(m.state or ""),
                tostring(m.canEnable),
                tostring(m.canDisable),
                tostring(m.diagnostic or ""),
            }, ":"))
        end
        for _, kb in ipairs(snapshot.keybinds) do
            table.insert(parts, table.concat({
                "K",
                tostring(kb.id or ""),
                tostring(kb.boundChord or ""),
                tostring(kb.hasConflict),
                tostring(kb.isCustom),
                tostring(type(kb.conflicts) == "table" and #kb.conflicts or 0),
            }, ":"))
        end
        return table.concat(parts, "|")
    end

    local function buildModalNode(t)
        actionMap = {}
        local bodyChildren = {}

        local nativeCards = {}
        if #snapshot.nativeMods == 0 then
            table.insert(nativeCards, UiKit.MutedText(t.noNativeMods))
        else
            for _, m in ipairs(snapshot.nativeMods) do
                local modId = tostring(m.modId or "")
                local sha256 = tostring(m.sha256 or "")
                local statusLabel, statusTone = nativeStatusText(t, m.status)
                local rowButtons = {}

                if m.status ~= "active" then
                    local approveId = "native_approve_" .. modId
                    actionMap[approveId] = { kind = "approve_native", modId = modId, sha256 = sha256 }
                    table.insert(rowButtons, UiKit.PrimaryButton({
                        id = approveId,
                        label = t.approveLabel,
                        action = "approve_native",
                    }))
                end
                if m.status == "pending-approval" or m.status == "failed" then
                    local denyId = "native_deny_" .. modId
                    actionMap[denyId] = { kind = "deny_native", modId = modId, sha256 = sha256 }
                    table.insert(rowButtons, UiKit.DangerButton({
                        id = denyId,
                        label = t.denyLabel,
                        action = "deny_native",
                    }))
                elseif m.status == "active" then
                    local revokeId = "native_revoke_" .. modId
                    actionMap[revokeId] = { kind = "revoke_native", modId = modId }
                    table.insert(rowButtons, UiKit.DangerButton({
                        id = revokeId,
                        label = t.revokeLabel,
                        action = "revoke_native",
                    }))
                end

                local modDetails = {
                    UiKit.Row({
                        UiKit.Title(tostring(m.name or modId) .. " v" .. tostring(m.version or "0.0.0")),
                        UiKit.Badge(statusLabel, statusTone),
                    }),
                    UiKit.MutedText(t.entryPrefix .. tostring(m.entry or "") .. " (" .. modId .. ")"),
                    UiKit.MutedText(t.shaPrefix .. sha256),
                }
                if type(m.diagnostic) == "string" and #m.diagnostic > 0 then
                    table.insert(modDetails, UiKit.Text(m.diagnostic))
                end
                if #rowButtons > 0 then
                    table.insert(modDetails, UiKit.Row(rowButtons))
                end
                table.insert(nativeCards, UiKit.Panel({
                    id = "native_card_" .. modId,
                    children = modDetails,
                }))
            end
        end
        table.insert(bodyChildren, UiKit.Panel({
            children = {
                UiKit.Title(t.nativeHeader),
                UiKit.MutedText(t.nativeNotice),
                UiKit.ScrollPanel({
                    id = "mods_native_scroll",
                    children = nativeCards,
                }),
            },
        }))

        local authCards = {}
        local needle = string.lower(searchQuery)

        -- If AutoUpdater is active, sort updates on top!
        local updateCards = {}
        local regularCards = {}

        local function makeUpdateActionButtons(modId, upd, isNativeOrCore)
            local rowBtns = {}
            if isNativeOrCore then
                local manualId = "manual_update_" .. modId
                actionMap[manualId] = {
                    kind = "open_manual_modal",
                    modId = modId,
                    url = upd.htmlUrl or upd.downloadUrl or "https://github.com/SimCity13-Modders/Simoder",
                    version = upd.latestVersion,
                }
                table.insert(rowBtns, UiKit.PrimaryButton({
                    id = manualId,
                    label = t.updateAction,
                    action = "open_manual_modal",
                }))
            else
                local updateBtnId = "exec_update_" .. modId
                actionMap[updateBtnId] = {
                    kind = "exec_update",
                    modId = modId,
                    url = upd.downloadUrl,
                    targetDir = (modId == "simoder.base" and "mods/simoder.base") or ("mods/" .. modId),
                }
                table.insert(rowBtns, UiKit.PrimaryButton({
                    id = updateBtnId,
                    label = t.updateAction,
                    action = "exec_update",
                }))
            end
            return rowBtns
        end

        local baseUpdate = autoUpdater and autoUpdater.getUpdate("simoder.base") or nil
        if needle == "" or string.find("simoder base simoder.base", needle, 1, true) then
            local baseChildren = {
                UiKit.Row({
                    UiKit.Text("Simoder Base (simoder.base)" .. (baseUpdate and baseUpdate.hasUpdate and (" -> v" .. baseUpdate.latestVersion) or "")),
                    UiKit.Badge(
                        (baseUpdate and baseUpdate.hasUpdate) and t.updateBadge or t.baseRequiredBadge,
                        (baseUpdate and baseUpdate.hasUpdate) and UiKit.Tones.Warning or (snapshot.baseReady and UiKit.Tones.Primary or UiKit.Tones.Danger)
                    ),
                }),
            }
            if baseUpdate and baseUpdate.hasUpdate and baseUpdate.downloadUrl then
                local btns = makeUpdateActionButtons("simoder.base", baseUpdate, false)
                table.insert(baseChildren, UiKit.Row(btns))
            end
            local baseCard = UiKit.Panel({
                id = "auth_card_simoder.base",
                children = baseChildren,
            })
            if baseUpdate and baseUpdate.hasUpdate then
                table.insert(updateCards, baseCard)
            else
                table.insert(regularCards, baseCard)
            end
        end

        for _, m in ipairs(snapshot.authoringMods) do
            local id = tostring(m.id or "")
            local displayName = tostring(m.name or id)
            local haystack = string.lower(displayName .. " " .. id)
            if needle == "" or string.find(haystack, needle, 1, true) then
                local modUpdate = autoUpdater and autoUpdater.getUpdate(id) or nil
                if activeRegion ~= nil then
                    local regEnabled = regionOverrides[id]
                    if regEnabled == nil then
                        regEnabled = (m.state == "active")
                    end
                    local toggleId = "reg_mod_toggle_" .. id
                    actionMap[toggleId] = {
                        kind = "toggle_region_mod",
                        regionId = activeRegion.id,
                        modId = id,
                        enabled = not regEnabled,
                    }
                    local ctor = regEnabled and UiKit.Button or UiKit.PrimaryButton
                    table.insert(regularCards, UiKit.Panel({
                        id = "auth_card_" .. id,
                        children = {
                            UiKit.Row({
                                UiKit.Text(displayName .. " v" .. tostring(m.version or "0.0.0")),
                                UiKit.Badge(
                                    regEnabled and t.regionOnBadge or t.regionOffBadge,
                                    regEnabled and UiKit.Tones.Primary or UiKit.Tones.Muted
                                ),
                            }),
                            ctor({
                                id = toggleId,
                                label = regEnabled and t.disableLabel or t.enableLabel,
                                action = "toggle_region_mod",
                            }),
                        },
                    }))
                else
                    local cardChildren = {
                        UiKit.Row({
                            UiKit.Text(displayName .. " v" .. tostring(m.version or "0.0.0") .. (modUpdate and modUpdate.hasUpdate and (" -> v" .. modUpdate.latestVersion) or "")),
                            UiKit.Badge(
                                (modUpdate and modUpdate.hasUpdate) and t.updateBadge or string.upper(tostring(m.state or "unknown")),
                                (modUpdate and modUpdate.hasUpdate) and UiKit.Tones.Warning or UiKit.Tones.Muted
                            ),
                        }),
                    }
                    if type(m.diagnostic) == "string" and #m.diagnostic > 0 then
                        table.insert(cardChildren, UiKit.MutedText(m.diagnostic))
                    end
                    local actionRow = {}
                    if m.canEnable == true or m.canDisable == true then
                        local nextEnabled = (m.canEnable == true)
                        local toggleId = "mod_toggle_" .. id
                        actionMap[toggleId] = { kind = "toggle_mod", modId = id, enabled = nextEnabled }
                        local ctor = nextEnabled and UiKit.PrimaryButton or UiKit.Button
                        table.insert(actionRow, ctor({
                            id = toggleId,
                            label = nextEnabled and t.enableLabel or t.disableLabel,
                            action = "toggle_mod",
                        }))
                    end
                    if modUpdate and modUpdate.hasUpdate and modUpdate.downloadUrl then
                        local updateBtns = makeUpdateActionButtons(id, modUpdate, false)
                        for _, b in ipairs(updateBtns) do table.insert(actionRow, b) end
                    end
                    if #actionRow > 0 then
                        table.insert(cardChildren, UiKit.Row(actionRow))
                    end
                    local card = UiKit.Panel({
                        id = "auth_card_" .. id,
                        children = cardChildren,
                    })
                    if modUpdate and modUpdate.hasUpdate then
                        table.insert(updateCards, card)
                    else
                        table.insert(regularCards, card)
                    end
                end
            end
        end

        for _, m in ipairs(snapshot.devUiMods) do
            local modId = tostring(m.modId or "")
            local displayName = tostring(m.name or modId)
            local haystack = string.lower(displayName .. " " .. modId .. " dev_ui")
            if needle == "" or string.find(haystack, needle, 1, true) then
                local sha256 = tostring(m.sha256 or "")
                local statusLabel, statusTone = nativeStatusText(t, m.status)
                local rowButtons = {}
                if m.status ~= "active" then
                    local approveId = "dev_ui_approve_" .. modId
                    actionMap[approveId] = { kind = "approve_native", modId = modId, sha256 = sha256 }
                    table.insert(rowButtons, UiKit.PrimaryButton({
                        id = approveId,
                        label = t.approveDevUiLabel,
                        action = "approve_native",
                    }))
                end
                if m.status == "pending-approval" or m.status == "failed" then
                    local denyId = "dev_ui_deny_" .. modId
                    actionMap[denyId] = { kind = "deny_native", modId = modId, sha256 = sha256 }
                    table.insert(rowButtons, UiKit.DangerButton({
                        id = denyId,
                        label = t.denyLabel,
                        action = "deny_native",
                    }))
                elseif m.status == "active" then
                    local revokeId = "dev_ui_revoke_" .. modId
                    actionMap[revokeId] = { kind = "revoke_native", modId = modId }
                    table.insert(rowButtons, UiKit.DangerButton({
                        id = revokeId,
                        label = t.revokeLabel,
                        action = "revoke_native",
                    }))
                end
                local cardChildren = {
                    UiKit.Row({
                        UiKit.Title(displayName .. " v" .. tostring(m.version or "0.0.0")),
                        UiKit.Badge(t.devUiBadge, UiKit.Tones.Warning),
                        UiKit.Badge(statusLabel, statusTone),
                    }),
                    UiKit.MutedText(t.scriptEntryPrefix .. tostring(m.entry or "") .. " (" .. modId .. ")"),
                    UiKit.MutedText(t.shaPrefix .. sha256),
                }
                if type(m.diagnostic) == "string" and #m.diagnostic > 0 then
                    table.insert(cardChildren, UiKit.Text(m.diagnostic))
                end
                if #rowButtons > 0 then
                    table.insert(cardChildren, UiKit.Row(rowButtons))
                end
                table.insert(regularCards, UiKit.Panel({
                    id = "auth_card_" .. modId,
                    children = cardChildren,
                }))
            end
        end

        for _, c in ipairs(updateCards) do table.insert(authCards, c) end
        for _, c in ipairs(regularCards) do table.insert(authCards, c) end
        if #authCards == 0 then
            table.insert(authCards, UiKit.MutedText(#needle > 0 and t.noMatchingMods or t.noAuthoringMods))
        end

        local pendingNative = countPendingNative()
        local pendingDevUi = countPendingDevUi()
        local kbConflictCount = countKeybindConflicts()
        local nativeTabChildren = bodyChildren
        bodyChildren = {}
        if type(feedbackMsg) == "string" and #feedbackMsg > 0 then
            table.insert(bodyChildren, UiKit.Notice(feedbackMsg))
        end

        local nativeSection = table.remove(nativeTabChildren)
        local modsSection = UiKit.Panel({
            children = {
                UiKit.Title(t.installedHeader),
                UiKit.Input({
                    id = "mods_search_input",
                    value = searchQuery,
                    placeholder = t.searchPlaceholder,
                    action = "filter_mods",
                }),
                UiKit.ScrollPanel({
                    id = "mods_authoring_scroll",
                    children = authCards,
                }),
            },
        })

        local keybindsSection = KeybindsView.buildKeybindsSection(
            snapshot.keybinds,
            keybindSearchQuery,
            t,
            actionMap
        )

        local modalTitle = t.modalTitle
        if activeRegion ~= nil then
            modalTitle = t.regionModalTitlePrefix .. activeRegion.name .. " (#" .. activeRegion.id .. ")"
            table.insert(bodyChildren, UiKit.Notice(t.regionNotice))
            table.insert(bodyChildren, modsSection)
        else
            local kbTabBadge = nil
            if kbConflictCount > 0 then
                kbTabBadge = tostring(kbConflictCount) .. " !"
            elseif #snapshot.keybinds > 0 then
                kbTabBadge = tostring(#snapshot.keybinds)
            end
            table.insert(bodyChildren, UiKit.Tabs({
                id = "mods_tabs",
                activeTab = activeTab,
                action = "switch_tab",
                tabs = {
                    UiKit.Tab({
                        id = "native",
                        label = t.tabNative,
                        badge = pendingNative > 0 and tostring(pendingNative) or nil,
                        children = { nativeSection },
                    }),
                    UiKit.Tab({
                        id = "mods",
                        label = t.tabMods,
                        badge = pendingDevUi > 0 and (tostring(pendingDevUi) .. " !") or tostring(#snapshot.authoringMods + #snapshot.devUiMods + 1),
                        children = { modsSection },
                    }),
                    UiKit.Tab({
                        id = "keybinds",
                        label = t.tabKeybinds,
                        badge = kbTabBadge,
                        children = { keybindsSection },
                    }),
                },
            }))
        end

        if manualModalMod ~= nil then
            return UiKit.Modal({
                id = "manual_update_modal",
                title = t.manualModalTitle,
                closeAction = "close_manual_modal",
                body = {
                    UiKit.Notice(t.manualInstructions),
                    UiKit.Panel({
                        children = {
                            UiKit.Text("Target Component: " .. manualModalMod.modId),
                            UiKit.Text("Latest Version: " .. manualModalMod.version),
                            UiKit.MutedText("URL: " .. manualModalMod.url),
                        },
                    }),
                },
                footer = {
                    UiKit.PrimaryButton({
                        id = "open_browser_btn",
                        label = t.openDownloadPage,
                        action = "open_manual_url",
                    }),
                    UiKit.Button({
                        id = "close_manual_btn",
                        label = t.closeLabel,
                        action = "close_manual_modal",
                    }),
                },
            })
        end

        return UiKit.Modal({
            id = "mods_modal_root",
            title = modalTitle,
            closeAction = "close_mods",
            body = bodyChildren,
            footer = {
                UiKit.Button({
                    id = "mods_refresh",
                    label = t.refreshLabel,
                    action = "refresh_mods",
                }),
                UiKit.DangerButton({
                    id = "mods_close",
                    label = t.closeLabel,
                    action = "close_mods",
                }),
            },
        })
    end

    local syncPatches

    local function handleModalEvent(ev)
        if type(ev) ~= "table" then return end
        local action = ev.action
        local targetId = ev.targetId

        if action == "close_mods" then
            modalOpen = false
            feedbackMsg = nil
            manualModalMod = nil
            syncPatches(true)
            return
        end
        if action == "close_manual_modal" then
            manualModalMod = nil
            syncPatches(true)
            return
        end
        if action == "open_manual_url" and manualModalMod then
            if autoUpdater and type(autoUpdater.openManualInstallUrl) == "function" then
                autoUpdater.openManualInstallUrl(manualModalMod.url)
            end
            return
        end
        if action == "refresh_mods" then
            feedbackMsg = nil
            fetchSnapshot()
            if autoUpdater and type(autoUpdater.checkAll) == "function" then
                autoUpdater.checkAll(snapshot.authoringMods)
            end
            syncPatches(true)
            return
        end
        if action == "open_manual_modal" then
            local spec = targetId and actionMap[targetId] or nil
            if spec and spec.kind == "open_manual_modal" then
                manualModalMod = spec
            else
                local mId = (type(ev.value) == "string" and #ev.value > 0) and ev.value or (targetId or "simoder")
                manualModalMod = {
                    modId = mId,
                    version = "latest",
                    url = "https://github.com/SimCity13-Modders/Simoder",
                }
            end
            syncPatches(true)
            return
        end
        if action == "exec_update" then
            local spec = targetId and actionMap[targetId] or nil
            if spec and spec.kind == "exec_update" and autoUpdater then
                local ok, err = autoUpdater.performUpdate(spec.modId, spec.url, spec.targetDir)
                if ok then
                    feedbackMsg = "Successfully updated " .. spec.modId .. "! HotReload applied."
                else
                    feedbackMsg = "Update failed: " .. tostring(err)
                end
                fetchSnapshot()
                syncPatches(true)
            end
            return
        end
        if action == "switch_tab" then
            local rawTab = tostring(ev.value or targetId or "native")
            local nextTab = (rawTab == "mods" or rawTab == "keybinds") and rawTab or "native"
            if nextTab ~= activeTab then
                activeTab = nextTab
                syncPatches(true)
            end
            return
        end
        if action == "filter_mods" then
            searchQuery = type(ev.value) == "string" and ev.value or ""
            syncPatches(true)
            return
        end
        if action == "filter_keybinds" then
            keybindSearchQuery = type(ev.value) == "string" and ev.value or ""
            syncPatches(true)
            return
        end

        local spec = targetId and actionMap[targetId] or nil
        if spec and spec.kind == "rebind_key" and hostKeybinds and type(hostKeybinds.rebind) == "function" then
            local ok, res = pcall(hostKeybinds.rebind, spec.keybindId, ev.value)
            if ok and type(res) == "table" and res.ok == false then
                feedbackMsg = tostring(res.error or "Failed rebinding key")
            elseif not ok then
                feedbackMsg = tostring(res)
            else
                feedbackMsg = nil
            end
            fetchSnapshot()
            syncPatches(true)
            return
        end
        if spec and spec.kind == "reset_keybind" and hostKeybinds and type(hostKeybinds.reset) == "function" then
            local ok, res = pcall(hostKeybinds.reset, spec.keybindId)
            if ok and type(res) == "table" and res.ok == false then
                feedbackMsg = tostring(res.error or "Failed resetting keybind")
            elseif not ok then
                feedbackMsg = tostring(res)
            else
                feedbackMsg = nil
            end
            fetchSnapshot()
            syncPatches(true)
            return
        end
        if not spec or not hostMods then
            return
        end
        if spec.kind == "approve_native" and type(hostMods.approveNative) == "function" then
            local ok, res = pcall(hostMods.approveNative, spec.modId, spec.sha256)
            if ok and type(res) == "table" and res.ok == false then
                feedbackMsg = tostring(res.error or "Failed approving native DLL")
            elseif not ok then
                feedbackMsg = tostring(res)
            else
                feedbackMsg = "Approved native DLL: " .. spec.modId
            end
        elseif spec.kind == "deny_native" and type(hostMods.denyNative) == "function" then
            local ok, res = pcall(hostMods.denyNative, spec.modId, spec.sha256)
            if ok and type(res) == "table" and res.ok == false then
                feedbackMsg = tostring(res.error or "Failed denying native DLL")
            elseif not ok then
                feedbackMsg = tostring(res)
            else
                feedbackMsg = "Denied native DLL: " .. spec.modId
            end
        elseif spec.kind == "revoke_native" and type(hostMods.revokeNative) == "function" then
            local ok, res = pcall(hostMods.revokeNative, spec.modId)
            if ok and type(res) == "table" and res.ok == false then
                feedbackMsg = tostring(res.error or "Failed revoking native DLL")
            elseif not ok then
                feedbackMsg = tostring(res)
            else
                feedbackMsg = "Revoked native DLL: " .. spec.modId
            end
        elseif spec.kind == "toggle_region_mod" and type(hostMods.setRegionModEnabled) == "function" then
            local ok, res = pcall(hostMods.setRegionModEnabled, spec.regionId, spec.modId, spec.enabled)
            if ok and type(res) == "table" and res.ok == false then
                feedbackMsg = tostring(res.error or "Failed changing region mod state")
            elseif not ok then
                feedbackMsg = tostring(res)
            else
                feedbackMsg = nil
            end
            fetchRegionOverrides()
        elseif spec.kind == "toggle_mod" and type(hostMods.setEnabled) == "function" then
            local ok, res = pcall(hostMods.setEnabled, spec.modId, spec.enabled)
            if ok and type(res) == "table" and res.ok == false then
                feedbackMsg = tostring(res.error or "Failed changing mod state")
            elseif not ok then
                feedbackMsg = tostring(res)
            else
                feedbackMsg = nil
            end
        end
        fetchSnapshot()
        syncPatches(true)
    end

    local function handleTriggerEvent(ev)
        if type(ev) ~= "table" then return end
        if ev.action == "open_mods" then
            activeRegion = nil
            regionOverrides = {}
            modalOpen = true
            feedbackMsg = nil
            fetchSnapshot()
            syncPatches(true)
        elseif ev.action == "open_region_mods" then
            local raw = type(ev.value) == "string" and ev.value or ""
            local regId = string.match(raw, '"regionId"%s*:%s*"([^"]+)"') or "default"
            local regName = string.match(raw, '"regionName"%s*:%s*"([^"]*)"')
            if not regName or #regName == 0 then
                regName = "Region " .. regId
            end
            activeRegion = { id = regId, name = regName }
            activeTab = "mods"
            modalOpen = true
            feedbackMsg = nil
            fetchSnapshot()
            fetchRegionOverrides()
            syncPatches(true)
        end
    end

    syncPatches = function(force)
        if stopped or not uiManager then return end
        local key = computeRenderKey(lastLocale)
        if not force and key == lastRenderKey then
            return
        end
        lastRenderKey = key

        local t = stringsForLocale(lastLocale)
        local pending = countPendingNative() + countPendingDevUi()
        local updateCount = autoUpdater and autoUpdater.countUpdates() or 0
        local badgeText = nil
        local triggerTone = nil
        if updateCount > 0 then
            badgeText = tostring(updateCount) .. " UP"
            triggerTone = "warning"
        elseif pending > 0 then
            badgeText = tostring(pending)
            triggerTone = "warning"
        end

        local triggerTargets = {
            { id = "mods-trigger-launcher", view = "launcher.menu" },
            { id = "mods-trigger-main", view = "main.menu" },
            { id = "mods-trigger-ingame", view = "ingame.options" },
        }
        for _, item in ipairs(triggerTargets) do
            uiManager.registerPatch({
                patchId = item.id,
                ownerModId = BASE_MOD_ID,
                ownerGeneration = BASE_GENERATION,
                view = item.view,
                slot = "menu.actions",
                op = "append",
                priority = 100,
                node = UiKit.Button({
                    id = "mods_trigger_btn",
                    label = t.triggerLabel,
                    badge = badgeText,
                    action = "open_mods",
                    tone = triggerTone,
                }),
            }, handleTriggerEvent)
        end

        uiManager.registerPatch({
            patchId = "mods-trigger-region",
            ownerModId = BASE_MOD_ID,
            ownerGeneration = BASE_GENERATION,
            view = "main.menu",
            slot = "region.actions",
            op = "append",
            priority = 100,
            node = UiKit.Button({
                id = "mods_region_trigger_btn",
                label = t.regionTriggerLabel,
                action = "open_region_mods",
            }),
        }, handleTriggerEvent)

        if modalOpen then
            uiManager.registerPatch({
                patchId = "mods-modal",
                ownerModId = BASE_MOD_ID,
                ownerGeneration = BASE_GENERATION,
                view = "*",
                slot = "modal.overlay",
                op = "replace_slot",
                target = "mods_modal",
                priority = 0,
                node = buildModalNode(t),
            }, handleModalEvent)
        else
            uiManager.removePatch(BASE_MOD_ID, "mods-modal")
        end
    end

    local function tick()
        if stopped then return nil end
        fetchSnapshot()
        if uiManager then
            local obs = uiManager.observeViews()
            lastLocale = obs.locale or "en-us"
            syncPatches(false)
            return uiManager.pollAndDispatch()
        end
        return nil
    end

    local function stop()
        if stopped then return end
        stopped = true
        if uiManager then
            pcall(uiManager.revokeOwnerGeneration, BASE_MOD_ID, BASE_GENERATION)
        end
    end

    fetchSnapshot()
    if uiManager then
        local obs = uiManager.observeViews()
        lastLocale = obs.locale or "en-us"
        syncPatches(true)
        uiManager.flush()
    end

    return table.freeze({
        tick = tick,
        refresh = function()
            fetchSnapshot()
            syncPatches(true)
            if uiManager then uiManager.flush() end
        end,
        openModal = function()
            modalOpen = true
            fetchSnapshot()
            syncPatches(true)
            if uiManager then uiManager.flush() end
        end,
        closeModal = function()
            modalOpen = false
            syncPatches(true)
            if uiManager then uiManager.flush() end
        end,
        isModalOpen = function() return modalOpen end,
        stop = stop,
    })
end

return exports
