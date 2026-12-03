--[[ @summary Aggregated UiKit.Custom namespace for scalable & custom Simoder-Base widgets. ]]

local Buttons = require("./buttons")
local Forms = require("./forms")
local Navigation = require("./navigation")

local Custom = {}
for k, v in pairs(Buttons) do Custom[k] = v end
for k, v in pairs(Forms) do Custom[k] = v end
for k, v in pairs(Navigation) do Custom[k] = v end

return table.freeze(Custom)
