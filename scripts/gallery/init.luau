--[[ @summary Lazy component catalog exported by Simoder-Base to simoder.ui_gallery via api.interfaces. ]]

local VanillaButtons = require("./vanilla/buttons")
local VanillaIconButtons = require("./vanilla/icon_buttons")
local VanillaForms = require("./vanilla/forms")
local VanillaNav = require("./vanilla/navigation_containers")
local VanillaTooltip = require("./vanilla/tooltip")
local CustomButtons = require("./custom/buttons")
local CustomForms = require("./custom/forms")
local CustomNav = require("./custom/navigation")

local exports = {}

local PAGE_GROUPS = {
    VanillaButtons,
    VanillaIconButtons,
    VanillaForms,
    VanillaNav,
    VanillaTooltip,
    CustomButtons,
    CustomForms,
    CustomNav,
}

exports.registerAll = function(galleryOrInterfaces)
    if type(galleryOrInterfaces) ~= "table" then
        return 0
    end
    local gallery = type(galleryOrInterfaces.get) == "function"
        and galleryOrInterfaces.get("simoder.ui_gallery")
        or galleryOrInterfaces
    if type(gallery) ~= "table" then
        return 0
    end
    local registerFn = type(gallery.registerComponent) == "function"
        and gallery.registerComponent
        or (type(gallery.register) == "function" and gallery.register or nil)
    if not registerFn then
        return 0
    end
    local registered = 0
    for _, group in ipairs(PAGE_GROUPS) do
        for _, spec in ipairs(group) do
            registerFn(spec)
            registered += 1
        end
    end
    return registered
end

return table.freeze(exports)
