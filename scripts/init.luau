--[[ @summary Refuse startup until the real critical service graph is implemented and qualified. ]]
local Dag = require("./lib/dag")
local controller = nil

return {
    --[[ @summary Validate actual services; U3d deliberately lacks U3e services and cannot become ready. ]]
    onEnable = function()
        controller = Dag.start({}, { "lifecycle", "registry", "runtime-manager", "tasks", "values" })
    end,
    --[[ @summary Release graph resources if any were initialized. ]]
    onDisable = function()
        if controller then controller.stop(); controller = nil end
    end,
}
