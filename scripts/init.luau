--[[ @summary Start the actual project-authored critical service graph using private host capabilities. ]]
local Dag = require("./lib/dag")
local Values = require("./services/values")
local Tasks = require("./services/tasks")
local Lifecycle = require("./services/lifecycle")
local Registry = require("./services/registry")
local RuntimeManager = require("./services/runtime-manager")
local UiManager = require("./services/ui-manager")
local AutoUpdater = require("./services/auto-updater")
local ModsUi = require("./services/mods-ui")
local controller = nil
local exports = {}

--[[ @summary Start real services with deterministic dependencies; the host separately issues readiness. ]]
exports.onEnable = function()
    if controller then error("BASE_ALREADY_STARTED", 0) end
    local host = __simoder_base
    --[[ @summary Stop an initialized semantic service. @param service Dependency-owned service. ]]
    local function stop(service) service.stop() end
    controller = Dag.start({
        { id = "values", dependencies = {}, critical = true,
            start = function() return Values.create(host) end },
        { id = "tasks", dependencies = { "values" }, critical = true,
            start = function() return Tasks.create(host) end, stop = stop },
        { id = "lifecycle", dependencies = { "values" }, critical = true,
            start = function() return Lifecycle.create(host) end, stop = stop },
        { id = "registry", dependencies = { "tasks", "lifecycle" }, critical = true,
            start = function() return Registry.create(host) end, stop = stop },
        { id = "runtime-manager", dependencies = { "registry", "tasks", "lifecycle" }, critical = true,
            start = function(dependencies)
                local manager = RuntimeManager.create(host, dependencies)
                dependencies.registry.install("runtime", manager)
                return manager
            end, stop = stop },
        { id = "ui-manager", dependencies = { "registry" }, critical = false,
            start = function(dependencies)
                return UiManager.create(host, dependencies.registry)
            end, stop = stop },
        { id = "auto-updater", dependencies = {}, critical = false,
            start = function()
                return AutoUpdater.create(host)
            end },
        { id = "mods-ui", dependencies = { "ui-manager", "auto-updater" }, critical = false,
            start = function(dependencies)
                return ModsUi.create(host, dependencies["ui-manager"], dependencies["auto-updater"])
            end, stop = stop },
    }, { "values", "tasks", "lifecycle", "registry", "runtime-manager" })
    exports.services = table.freeze({
        values = controller.get("values"), tasks = controller.get("tasks"),
        lifecycle = controller.get("lifecycle"), registry = controller.get("registry"),
        ["runtime-manager"] = controller.get("runtime-manager"),
        ["ui-manager"] = controller.get("ui-manager"),
        ["auto-updater"] = controller.get("auto-updater"),
        ["mods-ui"] = controller.get("mods-ui"),
    })
end

--[[ @summary Remove exports before deterministic reverse cleanup; native closes leases and generations. ]]
exports.onDisable = function()
    exports.services = nil
    if controller then controller.stop(); controller = nil end
end

return exports
