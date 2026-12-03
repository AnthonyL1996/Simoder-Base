-- Built-in Simoder Mods UI & Native DLL Trust Approval service for Simoder-Base.
-- Built strictly on top of services/ui-manager (using Simoder's own compositional patch API)
-- and private host.mods bindings (__simoder_base.mods). Never exposed via mod facades.

local UiKit = require("../lib/ui-kit")
local KeybindsView = require("./mods-ui-keybinds")

local exports = {}

local BASE_MOD_ID = "simoder.base"
local BASE_GENERATION = 1

local function nativeStatusText(t, status)
    if status == "pending-approval" then return t.statusPending, "warning" end
    if status == "active" then return t.statusActive, "primary" end
    if status == "denied" then return t.statusDenied, "danger" end
    if status == "failed" then return t.statusFailed, "danger" end
    return tostring(status or "unknown"), "muted"
end

exports.create = function(host, uiManager, autoUpdater, devTools, windowManager, i18n)
    local hostMods = (type(host) == "table" and type(host.mods) == "table") and host.mods or nil
    local hostKeybinds = (type(host) == "table" and type(host.keybinds) == "table") and host.keybinds or nil
    local modI18n = (type(i18n) == "table" and type(i18n.forMod) == "function") and i18n.forMod(BASE_MOD_ID) or nil
    local rawI18n = (type(host) == "table" and type(host.i18n) == "table" and type(host.i18n.resolve) == "function") and host.i18n or nil
    local t = setmetatable({}, {
        __index = function(_, key)
            if modI18n and type(modI18n.t) == "function" then
                return modI18n.t(key)
            end
            if rawI18n then
                local ok, text = pcall(rawI18n.resolve, BASE_MOD_ID, tostring(key))
                if ok and type(text) == "string" then
                    return text
                end
            end
            return tostring(key)
        end,
        __call = function(_, key, params)
            if modI18n and type(modI18n.t) == "function" then
                return modI18n.t(key, params)
            end
            if rawI18n then
                local ok, text = pcall(rawI18n.resolve, BASE_MOD_ID, tostring(key))
                if ok and type(text) == "string" then
                    return text
                end
            end
            return tostring(key)
        end,
    })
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
                count = count + 1
            end
        end
        return count
    end

    local function countPendingInList(list)
        local count = 0
        if type(list) ~= "table" then return 0 end
        for _, m in ipairs(list) do
            if type(m) == "table" and m.status == "pending-approval" then
                count = count + 1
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
            tostring(devTools and devTools.revision() or 0),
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
        --[[ @summary Use installed game controls for actions in this modal only. ]]
        local baseKit = UiKit
        local function nativeButton(ctor, source, opts)
            local copy = table.clone(opts)
            copy.source = source
            return ctor(copy)
        end
        local UiKit = setmetatable({
            Button = function(opts) return nativeButton(baseKit.Button, baseKit.GameUi.Common.StandardButton, opts) end,
            PrimaryButton = function(opts) return nativeButton(baseKit.PrimaryButton, baseKit.GameUi.Common.StandardButton, opts) end,
            DangerButton = function(opts) return nativeButton(baseKit.DangerButton, baseKit.GameUi.Common.DangerButton, opts) end,
            Input = function(opts) return nativeButton(baseKit.Input, baseKit.GameUi.Common.TextInput, opts) end,
        }, { __index = baseKit })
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
        local nativeHeader = UiKit.Title(t.nativeHeader)
        local nativeNotice = UiKit.MutedText(t.nativeNotice)
        local nativeScroll = UiKit.ScrollPanel({
            id = "mods_native_scroll",
            children = nativeCards,
        })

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

        local modsSearch = UiKit.Input({
            id = "mods_search_input",
            value = searchQuery,
            placeholder = t.searchPlaceholder,
            action = "filter_mods",
        })
        local modsScroll = UiKit.ScrollPanel({
            id = "mods_authoring_scroll",
            children = authCards,
        })

        local keybindsSection = KeybindsView.buildKeybindsSection(
            snapshot.keybinds,
            keybindSearchQuery,
            t,
            actionMap,
            UiKit
        )

        local devCards = {}
        if devTools and type(devTools.list) == "function" then
            for _, dt in ipairs(devTools.list()) do
                local btnId = "devtool_open_" .. dt.fullId
                actionMap[btnId] = { kind = "invoke_dev_tool", fullId = dt.fullId }
                local cardRows = {
                    UiKit.Row({
                        UiKit.Title(dt.title),
                        dt.badge and UiKit.Badge(dt.badge, UiKit.Tones.Info) or UiKit.Badge(dt.ownerModId, UiKit.Tones.Muted),
                    }),
                }
                if #dt.description > 0 then
                    table.insert(cardRows, UiKit.MutedText(dt.description))
                end
                table.insert(cardRows, UiKit.Row({
                    UiKit.PrimaryButton({
                        id = btnId,
                        label = dt.buttonLabel or t.openToolLabel,
                        action = "invoke_dev_tool",
                    }),
                }))
                table.insert(devCards, UiKit.Panel({
                    id = "dev_card_" .. dt.fullId,
                    children = cardRows,
                }))
            end
        end
        for _, m in ipairs(snapshot.devUiMods) do
            if m.status == "active" then
                table.insert(devCards, UiKit.Panel({
                    id = "dev_ui_active_" .. tostring(m.modId),
                    children = {
                        UiKit.Row({
                            UiKit.Title(tostring(m.name or m.modId)),
                            UiKit.Badge(t.devUiBadge, UiKit.Tones.Info),
                        }),
                        UiKit.MutedText(t.scriptEntryPrefix .. tostring(m.entry or "") .. " (" .. tostring(m.modId) .. ")"),
                    },
                }))
            end
        end

        if #devCards == 0 and activeTab == "development" then
            activeTab = "native"
        end

        local modalTitle = t.modalTitle
        if activeRegion ~= nil then
            modalTitle = t.regionModalTitlePrefix .. activeRegion.name .. " (#" .. activeRegion.id .. ")"
        end

        if activeRegion ~= nil then
            table.insert(bodyChildren, UiKit.Notice(t.regionNotice))
            table.insert(bodyChildren, modsSearch)
            table.insert(bodyChildren, modsScroll)
        else
            local kbTabBadge = nil
            if kbConflictCount > 0 then
                kbTabBadge = tostring(kbConflictCount) .. " !"
            elseif #snapshot.keybinds > 0 then
                kbTabBadge = tostring(#snapshot.keybinds)
            end
            local tabList = {
                UiKit.Tab({
                    id = "native",
                    label = t.tabNative,
                    badge = pendingNative > 0 and tostring(pendingNative) or nil,
                    children = { nativeHeader, nativeNotice, nativeScroll },
                }),
                UiKit.Tab({
                    id = "mods",
                    label = t.tabMods,
                    badge = pendingDevUi > 0 and (tostring(pendingDevUi) .. " !") or tostring(#snapshot.authoringMods + #snapshot.devUiMods + 1),
                    children = { modsSearch, modsScroll },
                }),
                UiKit.Tab({
                    id = "keybinds",
                    label = t.tabKeybinds,
                    badge = kbTabBadge,
                    children = keybindsSection,
                }),
            }
            if #devCards > 0 then
                table.insert(tabList, UiKit.Tab({
                    id = "development",
                    label = t.tabDevelopment,
                    badge = tostring(#devCards),
                    children = {
                        UiKit.Title(t.devHeader),
                        UiKit.MutedText(t.devNotice),
                        UiKit.ScrollPanel({
                            id = "mods_dev_scroll",
                            children = devCards,
                        }),
                    },
                }))
            end
            table.insert(bodyChildren, UiKit.Tabs({
                id = "mods_tabs",
                source = UiKit.GameUi.Common.PaletteTab,
                className = "simoder-mods-tabs",
                activeTab = activeTab,
                action = "switch_tab",
                tabs = tabList,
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
                    source = UiKit.GameUi.Common.StandardButton,
                    label = t.refreshLabel,
                    action = "refresh_mods",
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
            local nextTab = (rawTab == "mods" or rawTab == "keybinds" or rawTab == "development") and rawTab or "native"
            if nextTab ~= activeTab then
                activeTab = nextTab
                syncPatches(true)
            end
            return
        end
        if action == "invoke_dev_tool" then
            local spec = targetId and actionMap[targetId] or nil
            if spec and spec.kind == "invoke_dev_tool" and devTools and type(devTools.invoke) == "function" then
                modalOpen = false
                devTools.invoke(spec.fullId)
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

        -- Remove local t() shadowing because t is now initialized via hostI18n metatable above.

        local pending = countPendingNative() + countPendingDevUi()
        local updateCount = autoUpdater and autoUpdater.countUpdates() or 0
        local badgeText = nil
        if updateCount > 0 then
            badgeText = tostring(updateCount) .. " UP"
        elseif pending > 0 then
            badgeText = tostring(pending)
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
                    source = item.view == "launcher.menu" and UiKit.GameUi.MainMenu.PlayButton or nil,
                    appearance = item.view == "launcher.menu" and { height = 32 } or nil,
                    anchor = item.view == "launcher.menu" and { target = UiKit.GameUi.Launcher.ViewUpdates, placement = "after", gap = 8, align = "center" } or nil,
                    label = t.triggerLabel,
                    badge = badgeText,
                    action = "open_mods",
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
        if windowManager and type(windowManager.pollAndDispatch) == "function" then
            windowManager.pollAndDispatch()
        end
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
