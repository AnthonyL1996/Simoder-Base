-- Mod-scoped localization service for Simoder-Base (locs/*.toon + BCP-47 fallback).
local exports = {}

local function interpolate(template, params)
    if type(params) ~= "table" then
        return template
    end
    return (string.gsub(template, "{([%w_%.%-]+)}", function(key)
        local val = params[key]
        if val == nil then
            return "{" .. key .. "}"
        end
        return tostring(val)
    end))
end

exports.create = function(host)
    local hostI18n = (type(host) == "table" and type(host.i18n) == "table") and host.i18n or nil
    local listeners = {}
    local currentLocale = "en-us"

    local function getLocale()
        if hostI18n and type(hostI18n.locale) == "function" then
            local ok, loc = pcall(hostI18n.locale)
            if ok and type(loc) == "string" and #loc > 0 then
                currentLocale = loc
            end
        end
        return currentLocale
    end

    local function forMod(ownerModId)
        return table.freeze({
            t = function(key, params)
                if type(key) ~= "string" or #key == 0 then
                    return ""
                end
                local resolved = key
                if hostI18n and type(hostI18n.resolve) == "function" then
                    local ok, text = pcall(hostI18n.resolve, ownerModId, key)
                    if ok and type(text) == "string" then
                        resolved = text
                    end
                end
                return interpolate(resolved, params)
            end,
            locale = getLocale,
            onLocaleChanged = function(callback)
                if type(callback) ~= "function" then
                    error("I18N_CALLBACK_INVALID", 0)
                end
                table.insert(listeners, callback)
                return function()
                    for i, fn in ipairs(listeners) do
                        if fn == callback then
                            table.remove(listeners, i)
                            break
                        end
                    end
                end
            end,
        })
    end

    return table.freeze({
        forMod = forMod,
        locale = getLocale,
        notifyLocaleChanged = function(nextLocale)
            if type(nextLocale) == "string" and nextLocale ~= currentLocale then
                currentLocale = nextLocale
                for _, fn in ipairs(listeners) do
                    pcall(fn, nextLocale)
                end
            end
        end,
    })
end

return table.freeze(exports)
