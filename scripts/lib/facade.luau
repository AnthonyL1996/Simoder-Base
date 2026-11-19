--[[ @summary Create mod-local presentation over private native origin-bound transport. ]]
local TaskFacade = require("./task-facade")
local Capability = require("./capability")
local Facade = {}

--[[ @summary Bind reviewed project-authored facade code to native capabilities for one actual mod VM. @param host Native immutable primitive table. @return Frozen mod-local facade. ]]
function Facade.create(host)
    local values = Capability.group(host, "values", { "validate", "wire" })
    local tasks = Capability.group(host, "tasks", { "poll", "cancel", "observe", "await" })
    local lifecycle = Capability.group(host, "lifecycle", { "snapshot", "subscribe" })
    local registry = Capability.group(host, "registry", { "descriptors" })
    local runtime = Capability.group(host, "runtime", { "request", "run" })
    local permissions = Capability.group(host, "permissions", { "query" })
    return table.freeze({
        permissions = table.freeze({
            --[[ @summary Inspect this mod's selected rights without treating pending approval as runtime authority. @param name Exact declared capability name. @return Frozen available/granted/effective/restricted view, or nil and a fixed denial. ]]
            query = function(name)
                if type(name) ~= "string" or #name == 0 or #name > 64 then error("BASE_CAPABILITY_INVALID", 0) end
                return permissions.query(name)
            end,
        }),
        values = table.freeze({
            --[[ @summary Decode only through the single native bounded codec. @param wire Tagged text. @param schema Reviewed schema. @return Native copied value. ]]
            validate = function(wire, schema) return values.validate(wire, schema) end,
            --[[ @summary Obtain canonical exact tagged text. @param value Native copied value. @return Wire text. ]]
            wire = function(value) return values.wire(value) end,
        }),
        --[[ @summary Reserve one native task and queue the actual base semantic dispatch. @param method Reviewed method ID. @param value Native copied input. @return Mod-local task facade or nil and denial. ]]
        request = function(method, value)
            local handle, failure = runtime.request(method, value)
            if not handle then return nil, failure end
            return TaskFacade.create(tasks, handle)
        end,
        --[[ @summary Schedule one native-registered owner coroutine on a later script-lane turn. @param callback Coroutine entry. @return Native generation-owned registration. ]]
        run = function(callback)
            if type(callback) ~= "function" then error("BASE_CALLBACK_INVALID", 0) end
            return runtime.run(callback)
        end,
        --[[ @summary Read native copied lifecycle state. @return Current snapshot. ]]
        snapshot = function() return lifecycle.snapshot() end,
        --[[ @summary Reserve atomic current-then-ordered lifecycle delivery. @param callback Consumer. @return Native subscription. ]]
        subscribe = function(callback)
            if type(callback) ~= "function" then error("BASE_CALLBACK_INVALID", 0) end
            return lifecycle.subscribe(callback)
        end,
        --[[ @summary Inspect reviewed metadata; discovery grants no permission. @return Copied descriptor sequence. ]]
        descriptors = function() return registry.descriptors() end,
    })
end

return table.freeze(Facade)
