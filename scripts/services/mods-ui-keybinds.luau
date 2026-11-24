local UiKit = require("../lib/ui-kit")

local exports = {}

exports.buildKeybindsSection = function(snapshotKeybinds, keybindSearchQuery, t, actionMap)
    local kbNeedle = string.lower(keybindSearchQuery or "")
    local keybindCards = {}
    for _, kb in ipairs(snapshotKeybinds) do
        local kbId = tostring(kb.id or "")
        local kbTitle = tostring(kb.title or kbId)
        local kbModId = tostring(kb.modId or "")
        local kbCtx = tostring(kb.context or "global")
        local kbChord = kb.boundChord and tostring(kb.boundChord) or ""
        local kbHaystack = string.lower(kbTitle .. " " .. kbId .. " " .. kbModId .. " " .. kbCtx .. " " .. kbChord)
        if kbNeedle == "" or string.find(kbHaystack, kbNeedle, 1, true) then
            local hasConflict = kb.hasConflict == true
            local cardChildren = {
                UiKit.Row({
                    UiKit.Title(kbTitle),
                    UiKit.Badge(kbCtx, UiKit.Tones.Muted),
                    hasConflict and UiKit.Badge(t.conflictBadge, UiKit.Tones.Danger) or nil,
                }),
                UiKit.MutedText(
                    (type(kb.description) == "string" and #kb.description > 0 and (kb.description .. " ") or "")
                        .. "(" .. kbModId .. (kb.defaultChord and (", " .. t.defaultPrefix .. tostring(kb.defaultChord)) or "") .. ")"
                ),
            }
            if hasConflict and type(kb.conflicts) == "table" and #kb.conflicts > 0 then
                local cParts = {}
                for _, c in ipairs(kb.conflicts) do
                    if type(c) == "table" then
                        table.insert(cParts, tostring(c.withTitle or c.withId or "?") .. " [" .. tostring(c.withContext or "global") .. "]")
                    end
                end
                if #cParts > 0 then
                    table.insert(cardChildren, UiKit.Text(t.conflictsWithPrefix .. table.concat(cParts, ", "), UiKit.Tones.Danger))
                end
            end
            local bindBtnId = "kb_bind_" .. kbId
            actionMap[bindBtnId] = { kind = "rebind_key", keybindId = kbId }
            local actionRow = {
                UiKit.Keybind({
                    id = bindBtnId,
                    value = kb.boundChord,
                    placeholder = t.unboundLabel,
                    action = "rebind_key",
                    tone = hasConflict and UiKit.Tones.Danger or nil,
                }),
            }
            if kb.isCustom == true then
                local resetBtnId = "kb_reset_" .. kbId
                actionMap[resetBtnId] = { kind = "reset_keybind", keybindId = kbId }
                table.insert(actionRow, UiKit.Button({
                    id = resetBtnId,
                    label = t.resetLabel,
                    action = "reset_keybind",
                }))
            end
            table.insert(cardChildren, UiKit.Row(actionRow))
            table.insert(keybindCards, UiKit.Panel({
                id = "kb_card_" .. kbId,
                tone = hasConflict and UiKit.Tones.Danger or nil,
                children = cardChildren,
            }))
        end
    end
    if #keybindCards == 0 then
        table.insert(keybindCards, UiKit.MutedText(t.noKeybinds))
    end
    return UiKit.Panel({
        children = {
            UiKit.Title(t.keybindsHeader),
            UiKit.MutedText(t.keybindsNotice),
            UiKit.Input({
                id = "keybinds_search_input",
                value = keybindSearchQuery,
                placeholder = t.keybindsSearchPlaceholder,
                action = "filter_keybinds",
            }),
            UiKit.ScrollPanel({
                id = "mods_keybinds_scroll",
                children = keybindCards,
            }),
        },
    })
end

return exports
