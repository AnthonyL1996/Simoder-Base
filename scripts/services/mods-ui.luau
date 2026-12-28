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

--[[ @summary Accept only an absolute https link with no whitespace for manual browser handoff. @param url Candidate link. @return True for an allowed link. ]]
local function isSafeHttpsUrl(url)
    return type(url) == "string" and string.match(url, "^https://[^%s]+$") ~= nil
end

--[[ @summary Truncate UTF-8 text to a byte budget without splitting a code point. @param text Source text. @param maxBytes Maximum byte budget. @return Bounded text, with an ellipsis when truncated. ]]
local function truncateUtf8(text, maxBytes)
    if type(text) ~= "string" then return "" end
    if #text <= maxBytes then return text end
    local cut = math.max(0, maxBytes)
    local index = cut
    while index > 0 do
        local byte = string.byte(text, index)
        if byte == nil or byte < 128 or byte >= 192 then break end
        index = index - 1
    end
    if index == 0 then return "..." end
    local lead = string.byte(text, index)
    local expected = 1
    if lead >= 240 then expected = 4
    elseif lead >= 224 then expected = 3
    elseif lead >= 192 then expected = 2 end
    if index + expected - 1 > cut then cut = index - 1 end
    return string.sub(text, 1, cut) .. "..."
end

--[[ @summary Choose the manual update link for one update result, preferring the host htmlUrl. @param modId Mod identifier. @param update Normalized update result. @return Absolute https link. ]]
local function manualUrlFor(modId, update)
    local htmlUrl = type(update) == "table" and update.htmlUrl or nil
    if isSafeHttpsUrl(htmlUrl) then return htmlUrl end
    local repository = nil
    if modId == "simoder" or modId == "core" then
        repository = "SimCity13-Modders/Simoder"
    elseif modId == "simoder.base" or modId == "base" then
        repository = "SimCity13-Modders/Simoder-Base"
    else
        local candidate = type(update) == "table" and update.repository or nil
        if type(candidate) == "string" and string.match(candidate, "^[%w%._%-]+/[%w%._%-]+$") ~= nil then
            repository = candidate
        end
    end
    if repository then return "https://github.com/" .. repository end
    return "https://github.com/SimCity13-Modders/Simoder"
end

exports.create = function(host, uiManager, autoUpdater, devTools, windowManager, i18n, consent, drawer)
    local hostMods = (type(host) == "table" and type(host.mods) == "table") and host.mods or nil
    local hostKeybinds = (type(host) == "table" and type(host.keybinds) == "table") and host.keybinds or nil
    local hostSystem = (type(host) == "table" and type(host.system) == "table") and host.system or nil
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
    local regionUpgradePlan = nil
    local regionUpgradeError = nil
    local regionUpgradeConfirmOpen = false
    local regionUpgradeApplyDeposits = false
    local regionUpgradeResetConfirm = false
    local regionUpgradeResetExpanded = false
    local searchQuery = ""
    local keybindSearchQuery = ""
    local feedbackMsg = nil
    local manualModalMod = nil
    -- Alert sequence the player dismissed; a newer failed load re-opens it.
    local dismissedLoadFailureSeq = nil
    local lastLocale = "en-us"
    local lastRenderKey = ""
    local actionMap = {}
    local snapshot = {
        nativeMods = {},
        devUiMods = {},
        authoringMods = {},
        keybinds = {},
        baseReady = false,
        regionFailures = {},
        loadFailure = nil,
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
                regionFailures = type(result.regionFailures) == "table" and result.regionFailures or {},
                loadFailure = type(result.loadFailure) == "table" and result.loadFailure or nil,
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

    local function fetchRegionUpgradePlan()
        if not activeRegion or not hostMods or type(hostMods.regionUpgrade) ~= "function" then
            regionUpgradePlan = nil
            regionUpgradeError = nil
            return
        end
        local ok, res = pcall(hostMods.regionUpgrade, {
            action = "dry-run",
            phase = "region_view",
            saveRegionId = tonumber(activeRegion.id),
        })
        if ok and type(res) == "table" and res.ok ~= false then
            regionUpgradePlan = res
            regionUpgradeError = nil
            local isStale = res.isStale == true or res.is_stale == true
            local blocking = res.blockingChanges or res.blocking_changes
            if type(blocking) == "table" and #blocking > 0 then
                activeRegion.status = "outdated"
            elseif isStale then
                activeRegion.status = "outdated"
            else
                activeRegion.status = "ok"
            end
            local defaultDeposits = false
            if type(res.cities) == "table" and #res.cities > 0 then
                defaultDeposits = true
                for _, c in ipairs(res.cities) do
                    local fresh = c.isFresh == true or c.is_fresh == true
                    local depDiff = c.depositMapsDiffer or c.deposit_maps_differ
                    if type(c) == "table" and not fresh and type(depDiff) == "table" and #depDiff > 0 then
                        defaultDeposits = false
                        break
                    end
                end
            end
            regionUpgradeApplyDeposits = defaultDeposits
        else
            regionUpgradePlan = nil
            regionUpgradeError = tostring((ok and type(res) == "table" and res.error) or res or "dry-run failed")
        end
    end

    local function computeRenderKey(locale)
        local parts = {
            tostring(locale),
            tostring(modalOpen),
            tostring(manualModalMod and manualModalMod.modId or ""),
            tostring(activeTab),
            tostring(activeRegion and activeRegion.id or ""),
            tostring(activeRegion and activeRegion.status or ""),
            tostring(regionUpgradeConfirmOpen),
            tostring(regionUpgradeApplyDeposits),
            tostring(regionUpgradeResetExpanded),
            tostring(regionUpgradeResetConfirm),
            tostring(regionUpgradePlan ~= nil),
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
                tostring(m.regionFailure or ""),
            }, ":"))
        end
        for _, f in ipairs(snapshot.regionFailures or {}) do
            table.insert(parts, table.concat({
                "R",
                tostring(f.modId or ""),
                tostring(f.region or ""),
                tostring(f.rule or ""),
                tostring(f.reason or ""),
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
        local loadFailure = snapshot.loadFailure
        if type(loadFailure) == "table" then
            table.insert(parts, table.concat({
                "L",
                tostring(loadFailure.sequence or ""),
                tostring(loadFailure.reason or ""),
                tostring(loadFailure.code or ""),
                tostring(loadFailure.messageId or ""),
                tostring(loadFailure.hint or ""),
                tostring(loadFailure.detail or ""),
                tostring(loadFailure.regionId or ""),
                tostring(loadFailure.cityUid or ""),
                tostring(loadFailure.environment or ""),
            }, ":"))
        else
            table.insert(parts, "L")
        end
        table.insert(parts, "X" .. tostring(dismissedLoadFailureSeq or ""))
        return table.concat(parts, "|")
    end

    local function activeLoadFailure()
        local loadFailure = snapshot.loadFailure
        if type(loadFailure) ~= "table" then return nil end
        if type(loadFailure.reason) ~= "string" or #loadFailure.reason == 0 then return nil end
        if dismissedLoadFailureSeq ~= nil and loadFailure.sequence == dismissedLoadFailureSeq then
            return nil
        end
        return loadFailure
    end

    --[[ @summary Concrete load-failure modal: named reason, code, hint and ids rather than a generic message. ]]
    local function loadFailureModalNode(alert)
        local reason = tostring(alert.reason or "")
        local hint = tostring(alert.hint or "")
        local code = tostring(alert.code or "")
        local messageId = tostring(alert.messageId or "")
        local body = {
            UiKit.Text(t.loadFailureReasonPrefix .. reason),
        }
        if #hint > 0 then
            table.insert(body, UiKit.Text(hint))
        end
        if type(alert.detail) == "string" and #alert.detail > 0 then
            table.insert(body, UiKit.MutedText(alert.detail))
        end
        local ids = {}
        if alert.regionId ~= nil then
            table.insert(ids, "region=" .. tostring(alert.regionId))
        end
        if alert.cityUid ~= nil then
            table.insert(ids, "city=" .. tostring(alert.cityUid))
        end
        if type(alert.environment) == "string" and #alert.environment > 0 then
            table.insert(ids, "env=" .. alert.environment)
        end
        local meta = t.loadFailureCodePrefix .. code .. " | message " .. messageId
        if #ids > 0 then
            meta = meta .. " | " .. table.concat(ids, " ")
        end
        table.insert(body, UiKit.MutedText(meta))
        table.insert(body, UiKit.MutedText(t.loadFailureLogHint))
        return UiKit.Modal({
            id = "load_failure_modal",
            title = t.loadFailureTitle,
            closeAction = "dismiss_load_failure",
            body = body,
            footer = {
                UiKit.PrimaryButton({
                    id = "load_failure_dismiss",
                    label = t.loadFailureDismiss,
                    action = "dismiss_load_failure",
                }),
            },
        })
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
        local upgradeActionSeq = 0
        local function registerAction(spec)
            upgradeActionSeq = upgradeActionSeq + 1
            local key = "region_upgrade_action_" .. tostring(upgradeActionSeq)
            actionMap[key] = spec
            return key
        end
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

        local function makeUpdateActionButtons(modId, upd)
            local rowBtns = {}
            local update = type(upd) == "table" and upd or {}
            local canInstall = update.installable == true and type(update.planId) == "string" and #update.planId > 0
            if canInstall then
                local updateBtnId = "exec_update_" .. modId
                actionMap[updateBtnId] = {
                    kind = "exec_update",
                    modId = modId,
                }
                table.insert(rowBtns, UiKit.PrimaryButton({
                    id = updateBtnId,
                    label = t.updateAction,
                    action = "exec_update",
                }))
            else
                local manualId = "manual_update_" .. modId
                actionMap[manualId] = {
                    kind = "open_manual_modal",
                    modId = modId,
                    version = update.latestVersion,
                    url = manualUrlFor(modId, update),
                    releaseNotes = update.releaseNotes,
                    installError = update.installError,
                }
                table.insert(rowBtns, UiKit.PrimaryButton({
                    id = manualId,
                    label = t.manualAction,
                    action = "open_manual_modal",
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
            if baseUpdate and baseUpdate.hasUpdate then
                local btns = makeUpdateActionButtons("simoder.base", baseUpdate)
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

        local authoringIds = {}
        local shownRegionFailure = {}
        for _, m in ipairs(snapshot.authoringMods) do
            local id = tostring(m.id or "")
            authoringIds[id] = true
            local displayName = tostring(m.name or id)
            local regionFailure = (type(m.regionFailure) == "string" and #m.regionFailure > 0) and m.regionFailure or nil
            if regionFailure ~= nil then shownRegionFailure[id] = true end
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
                    local regCardChildren = {
                        UiKit.Row({
                            UiKit.Text(displayName .. " v" .. tostring(m.version or "0.0.0")),
                            UiKit.Badge(
                                regEnabled and t.regionOnBadge or t.regionOffBadge,
                                regEnabled and UiKit.Tones.Primary or UiKit.Tones.Muted
                            ),
                            regionFailure and UiKit.Badge(t.statusFailed, UiKit.Tones.Danger) or nil,
                        }),
                    }
                    if regionFailure ~= nil then
                        table.insert(regCardChildren, UiKit.Text(regionFailure))
                    end
                    table.insert(regCardChildren, ctor({
                        id = toggleId,
                        label = regEnabled and t.disableLabel or t.enableLabel,
                        action = "toggle_region_mod",
                    }))
                    table.insert(regularCards, UiKit.Panel({
                        id = "auth_card_" .. id,
                        children = regCardChildren,
                    }))
                else
                    local cardChildren = {
                        UiKit.Row({
                            UiKit.Text(displayName .. " v" .. tostring(m.version or "0.0.0") .. (modUpdate and modUpdate.hasUpdate and (" -> v" .. modUpdate.latestVersion) or "")),
                            UiKit.Badge(
                                (modUpdate and modUpdate.hasUpdate) and t.updateBadge or string.upper(tostring(m.state or "unknown")),
                                (modUpdate and modUpdate.hasUpdate) and UiKit.Tones.Warning or UiKit.Tones.Muted
                            ),
                            regionFailure and UiKit.Badge(t.statusFailed, UiKit.Tones.Danger) or nil,
                        }),
                    }
                    if type(m.diagnostic) == "string" and #m.diagnostic > 0 then
                        table.insert(cardChildren, UiKit.MutedText(m.diagnostic))
                    end
                    if regionFailure ~= nil then
                        table.insert(cardChildren, UiKit.Text(regionFailure))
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
                    if modUpdate and modUpdate.hasUpdate then
                        local updateBtns = makeUpdateActionButtons(id, modUpdate)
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

        for _, f in ipairs(snapshot.regionFailures or {}) do
            local modId = tostring(f.modId or "")
            local region = tostring(f.region or "")
            local reason = tostring(f.reason or "")
            local haystack = string.lower(modId .. " " .. region .. " " .. reason)
            if not authoringIds[modId] and not shownRegionFailure[modId]
                and (needle == "" or string.find(haystack, needle, 1, true)) then
                table.insert(regularCards, UiKit.Panel({
                    id = "region_failure_" .. modId,
                    children = {
                        UiKit.Row({
                            UiKit.Title(modId .. (region ~= "" and (" (" .. region .. ")") or "")),
                            UiKit.Badge(t.statusFailed, UiKit.Tones.Danger),
                        }),
                        UiKit.Text(reason),
                    },
                }))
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
            if activeRegion.status == "missing-mod" then
                table.insert(bodyChildren, UiKit.Notice("Required region mod is missing or disabled. Loading this save is blocked until the mod is restored."))
            end
            table.insert(bodyChildren, UiKit.Notice(t.regionNotice))

            -- Reload / Upgrade Region section (strictly scoped to activeRegion.id)
            local upgradeActions = {}
            local previewKey = registerAction({ kind = "upgrade_preview" })
            local statusLabel = activeRegion.status == "outdated" and "Outdated"
                or (activeRegion.status == "missing-mod" and "Missing Mod" or "Up to date")
            local showUpgradeBox = true
            if showUpgradeBox then
                local headerRowChildren = {
                    UiKit.Title("Region Maintenance — " .. statusLabel),
                }
                if not regionUpgradeConfirmOpen then
                    table.insert(headerRowChildren, UiKit.Button({
                        id = previewKey,
                        label = "Reload / Upgrade Region...",
                        action = previewKey,
                    }))
                else
                    local cancelKey = registerAction({ kind = "upgrade_cancel" })
                    table.insert(headerRowChildren, UiKit.Button({
                        id = cancelKey,
                        label = "Cancel",
                        action = cancelKey,
                    }))
                end
                table.insert(upgradeActions, UiKit.Row(headerRowChildren))

                if regionUpgradeConfirmOpen then
                    local safeList = regionUpgradePlan and (regionUpgradePlan.safeChanges or regionUpgradePlan.safe_changes) or nil
                    local blockList = regionUpgradePlan and (regionUpgradePlan.blockingChanges or regionUpgradePlan.blocking_changes) or nil
                    local safeCount = type(safeList) == "table" and #safeList or 0
                    local blockCount = type(blockList) == "table" and #blockList or 0
                    if regionUpgradeError ~= nil then
                        table.insert(upgradeActions, UiKit.Notice("Dry-run error: " .. tostring(regionUpgradeError)))
                    elseif regionUpgradePlan ~= nil then
                        table.insert(upgradeActions, UiKit.Text("Safe changes: " .. tostring(safeCount) .. " | Blocking changes: " .. tostring(blockCount)))
                        if type(safeList) == "table" then
                            for _, ch in ipairs(safeList) do
                                table.insert(upgradeActions, UiKit.MutedText("• [SAFE] " .. tostring(ch.summary or ch.kind or "change")))
                            end
                        end
                        if type(blockList) == "table" then
                            for _, ch in ipairs(blockList) do
                                table.insert(upgradeActions, UiKit.Notice("• [BLOCKING] " .. tostring(ch.summary or ch.kind or "incompatible change")))
                            end
                        end
                    else
                        table.insert(upgradeActions, UiKit.MutedText("Dry-run plan unavailable — host RPC will validate before creating a backup and applying changes."))
                    end
                    table.insert(upgradeActions, UiKit.MutedText("A timestamped backup will be saved under .simoder-backups/<timestamp>/ before any write."))
                    local depositsKey = registerAction({ kind = "upgrade_toggle_deposits" })
                    table.insert(upgradeActions, UiKit.Button({
                        id = depositsKey,
                        label = (regionUpgradeApplyDeposits and "[x] " or "[ ] ") .. "Apply deposit masks (coal / ore / oil / water)",
                        action = depositsKey,
                    }))
                    if regionUpgradeError == nil and blockCount == 0 then
                        local applyKey = registerAction({ kind = "upgrade_apply" })
                        table.insert(upgradeActions, UiKit.Button({
                            id = applyKey,
                            label = "Apply Safe Upgrade",
                            action = applyKey,
                        }))
                    end
                    local dangerKey = registerAction({ kind = "upgrade_toggle_danger" })
                    table.insert(upgradeActions, UiKit.Button({
                        id = dangerKey,
                        label = (regionUpgradeResetExpanded and "Hide " or "Show ") .. "Danger Zone: Full Reset Region...",
                        action = dangerKey,
                    }))
                    if regionUpgradeResetExpanded then
                        local confirmChkKey = registerAction({ kind = "upgrade_toggle_reset_confirm" })
                        table.insert(upgradeActions, UiKit.Notice("Full Reset overwrites all city saves in this region with the mod baseline (a backup is created first)."))
                        table.insert(upgradeActions, UiKit.Button({
                            id = confirmChkKey,
                            label = (regionUpgradeResetConfirm and "[x] " or "[ ] ") .. "I understand this resets city progress in #" .. tostring(activeRegion.id),
                            action = confirmChkKey,
                        }))
                        if regionUpgradeResetConfirm then
                            local resetApplyKey = registerAction({ kind = "upgrade_full_reset" })
                            table.insert(upgradeActions, UiKit.Button({
                                id = resetApplyKey,
                                label = "Confirm Full Reset",
                                action = resetApplyKey,
                            }))
                        end
                    end
                end
                for _, node in ipairs(upgradeActions) do
                    table.insert(bodyChildren, node)
                end
            end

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
            local details = {
                UiKit.Text("Target Component: " .. manualModalMod.modId),
                UiKit.Text("Latest Version: " .. tostring(manualModalMod.version or "latest")),
            }
            if type(manualModalMod.installError) == "string" and #manualModalMod.installError > 0 then
                table.insert(details, UiKit.Text("Install note: " .. truncateUtf8(manualModalMod.installError, 512)))
            end
            if type(manualModalMod.releaseNotes) == "string" and #manualModalMod.releaseNotes > 0 then
                table.insert(details, UiKit.MutedText("Release Notes: " .. truncateUtf8(manualModalMod.releaseNotes, 1024)))
            end
            if type(manualModalMod.url) == "string" and #manualModalMod.url > 0 then
                table.insert(details, UiKit.MutedText("URL: " .. manualModalMod.url))
            end
            local manualBody = {
                UiKit.Notice(t.manualInstructions),
                UiKit.Panel({ children = details }),
            }
            if type(feedbackMsg) == "string" and #feedbackMsg > 0 then
                table.insert(manualBody, 1, UiKit.Notice(feedbackMsg))
            end
            return UiKit.Modal({
                id = "manual_update_modal",
                title = t.manualModalTitle,
                closeAction = "close_manual_modal",
                body = manualBody,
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

        if action == "dismiss_load_failure" then
            local loadFailure = snapshot.loadFailure
            if type(loadFailure) == "table" then
                dismissedLoadFailureSeq = loadFailure.sequence
            end
            syncPatches(true)
            return
        end
        if action == "close_mods" then
            modalOpen = false
            feedbackMsg = nil
            manualModalMod = nil
            syncPatches(true)
            return
        end
        if action == "close_manual_modal" then
            manualModalMod = nil
            feedbackMsg = nil
            syncPatches(true)
            return
        end
        if action == "open_manual_url" and manualModalMod then
            local url = manualModalMod.url
            local opened = false
            if autoUpdater and type(autoUpdater.openManualInstallUrl) == "function" then
                local ok, result = pcall(autoUpdater.openManualInstallUrl, url)
                opened = ok and result ~= false
            end
            if not opened and hostSystem and type(hostSystem.openUrl) == "function" and isSafeHttpsUrl(url) then
                local ok, result = pcall(hostSystem.openUrl, url)
                opened = ok and result ~= false
            end
            if not opened then
                feedbackMsg = "Could not open the download page."
                syncPatches(true)
            end
            return
        end
        if action == "refresh_mods" then
            feedbackMsg = nil
            if hostMods and type(hostMods.refresh) == "function" then
                local ok, res = pcall(hostMods.refresh)
                if ok and type(res) == "table" and res.ok == false then
                    feedbackMsg = tostring(res.error or "Failed refreshing mods")
                elseif not ok then
                    feedbackMsg = tostring(res)
                end
            end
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
                    url = manualUrlFor(mId, nil),
                }
            end
            feedbackMsg = nil
            syncPatches(true)
            return
        end
        if action == "exec_update" then
            local spec = targetId and actionMap[targetId] or nil
            if spec and spec.kind == "exec_update" and autoUpdater then
                local ok, err, result = autoUpdater.performUpdate(spec.modId)
                if ok then
                    local installedVersion = type(result) == "table" and result.version or nil
                    local versionSuffix = (type(installedVersion) == "string" and #installedVersion > 0) and (" to v" .. installedVersion) or ""
                    feedbackMsg = "Successfully updated " .. spec.modId .. versionSuffix .. ". Reload or restart to apply."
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
        elseif spec.kind == "upgrade_preview" then
            regionUpgradeConfirmOpen = true
            regionUpgradeResetExpanded = false
            regionUpgradeResetConfirm = false
            fetchRegionUpgradePlan()
        elseif spec.kind == "upgrade_cancel" then
            regionUpgradeConfirmOpen = false
            regionUpgradeResetExpanded = false
            regionUpgradeResetConfirm = false
        elseif spec.kind == "upgrade_toggle_deposits" then
            regionUpgradeApplyDeposits = not regionUpgradeApplyDeposits
        elseif spec.kind == "upgrade_toggle_danger" then
            regionUpgradeResetExpanded = not regionUpgradeResetExpanded
            regionUpgradeResetConfirm = false
        elseif spec.kind == "upgrade_toggle_reset_confirm" then
            regionUpgradeResetConfirm = not regionUpgradeResetConfirm
        elseif spec.kind == "upgrade_apply" and activeRegion ~= nil then
            if hostMods and type(hostMods.regionUpgrade) == "function" then
                local ok, res = pcall(hostMods.regionUpgrade, {
                    action = "apply",
                    phase = "region_view",
                    saveRegionId = tonumber(activeRegion.id),
                    applyDepositMasks = regionUpgradeApplyDeposits,
                })
                if ok and type(res) == "table" and res.ok ~= false then
                    local bdir = tostring(res.backupDir or res.backup_dir or "backup")
                    feedbackMsg = "Region upgraded. Backup: .simoder-backups/" .. bdir .. ". Re-enter the region if open."
                    activeRegion.status = "ok"
                    regionUpgradeConfirmOpen = false
                    regionUpgradePlan = nil
                else
                    feedbackMsg = tostring((ok and type(res) == "table" and res.error) or res or "Region upgrade failed")
                end
            else
                feedbackMsg = "Host region-upgrade RPC is not wired in this session."
            end
        elseif spec.kind == "upgrade_full_reset" and activeRegion ~= nil then
            if not regionUpgradeResetConfirm then
                feedbackMsg = "Please confirm Full Reset before proceeding."
            elseif hostMods and type(hostMods.regionUpgrade) == "function" then
                local ok, res = pcall(hostMods.regionUpgrade, {
                    action = "full-reset",
                    phase = "region_view",
                    saveRegionId = tonumber(activeRegion.id),
                    confirmFullReset = true,
                    reason = "explicit user full reset from Regions modal",
                })
                if ok and type(res) == "table" and res.ok ~= false then
                    local bdir = tostring(res.backupDir or res.backup_dir or "backup")
                    feedbackMsg = "Region reset complete. Backup: .simoder-backups/" .. bdir .. "."
                    activeRegion.status = "ok"
                    regionUpgradeConfirmOpen = false
                    regionUpgradeResetExpanded = false
                    regionUpgradeResetConfirm = false
                    regionUpgradePlan = nil
                else
                    feedbackMsg = tostring((ok and type(res) == "table" and res.error) or res or "Full reset failed")
                end
            else
                feedbackMsg = "Host region-upgrade RPC is not wired in this session."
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
            regionUpgradePlan = nil
            regionUpgradeConfirmOpen = false
            regionUpgradeResetExpanded = false
            regionUpgradeResetConfirm = false
            regionOverrides = {}
            modalOpen = true
            manualModalMod = nil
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
            local regStatus = string.match(raw, '"status"%s*:%s*"([^"]+)"') or "ok"
            activeRegion = { id = regId, name = regName, status = regStatus }
            regionUpgradePlan = nil
            regionUpgradeConfirmOpen = false
            regionUpgradeResetExpanded = false
            regionUpgradeResetConfirm = false
            activeTab = "mods"
            modalOpen = true
            manualModalMod = nil
            feedbackMsg = nil
            fetchSnapshot()
            fetchRegionOverrides()
            fetchRegionUpgradePlan()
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
            {
                id = "mods-trigger-launcher",
                view = "launcher.menu",
                node = UiKit.PlayButton({
                    id = "mods_trigger_btn",
                    appearance = { height = 32 },
                    anchor = { target = UiKit.GameUi.Launcher.ViewUpdates, placement = "after", gap = 8, align = "center" },
                    label = t.triggerLabel,
                    badge = badgeText,
                    action = "open_mods",
                }),
            },
            {
                id = "mods-trigger-main",
                view = "main.menu",
                node = UiKit.PlayButton({
                    id = "mods_trigger_btn",
                    label = t.triggerLabel,
                    badge = badgeText,
                    action = "open_mods",
                }),
            },
            {
                id = "mods-trigger-ingame",
                view = "ingame.options",
                node = UiKit.MenuButton({
                    id = "mods_trigger_btn",
                    label = t.triggerLabel,
                    badge = badgeText,
                    action = "open_mods",
                }),
            },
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
                node = item.node,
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
                layoutRefs = { UiKit.GameUi.Launcher.CloseButton },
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

        local loadFailure = activeLoadFailure()
        if loadFailure ~= nil then
            uiManager.registerPatch({
                patchId = "load-failure-modal",
                ownerModId = BASE_MOD_ID,
                ownerGeneration = BASE_GENERATION,
                view = "*",
                slot = "modal.overlay",
                op = "replace_slot",
                target = "load_failure_modal",
                priority = 0,
                node = loadFailureModalNode(loadFailure),
            }, handleModalEvent)
        else
            uiManager.removePatch(BASE_MOD_ID, "load-failure-modal")
        end
    end

    local function tick()
        if stopped then return nil end
        if windowManager and type(windowManager.pollAndDispatch) == "function" then
            windowManager.pollAndDispatch()
        end
        if consent and type(consent.tick) == "function" then
            pcall(consent.tick)
        end
        if drawer and type(drawer.pollViews) == "function" then
            pcall(drawer.pollViews)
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
        --[[ @summary Host/MCP seam: open an MCP consent prompt; returns consent id or nil, error. ]]
        requestConsent = function(spec)
            if consent and type(consent.request) == "function" then
                return consent.request(spec)
            end
            return nil, "consent-unavailable"
        end,
        --[[ @summary Host/MCP seam: poll a consent receipt without blocking. ]]
        consentStatus = function(id)
            if consent and type(consent.status) == "function" then
                return consent.status(id)
            end
            return nil, "consent-unavailable"
        end,
        --[[ @summary Host/MCP seam: consume an allowed grant once for the expected city. ]]
        consumeConsent = function(id, expected)
            if consent and type(consent.consume) == "function" then
                return consent.consume(id, expected)
            end
            return nil, "consent-unavailable"
        end,
        --[[ @summary Host/MCP seam: revoke pending/allowed grants (city change, menu, reload). ]]
        revokeConsents = function(reason)
            if consent and type(consent.revokeAll) == "function" then
                return consent.revokeAll(reason)
            end
            return false
        end,
        --[[ @summary Host seam: report phase/region/city identity changes to revoke stale consent. ]]
        observeConsentContext = function(context)
            if consent and type(consent.observeContext) == "function" then
                return consent.observeContext(context)
            end
            return false
        end,
        stop = stop,
    })
end

return exports
