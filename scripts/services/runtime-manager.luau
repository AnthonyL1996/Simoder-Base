--[[ @summary Compose reviewed task routing and lifecycle reads with explicit dependencies. ]]
local Capability = require("../lib/capability")
local RuntimeManager = {}

--[[ @summary Construct the sole runtime semantic manager. @param host Private native capabilities. @param dependencies Direct initialized services. @return Frozen internal semantic facade. ]]
function RuntimeManager.create(host, dependencies)
    local native = Capability.group(host, "runtime", { "request" })
    local registry, lifecycle = dependencies.registry, dependencies.lifecycle
    local stopped = false
    --[[ @summary Refuse routing after reverse graph teardown begins. ]]
    local function active() if stopped then error("BASE_STOPPED", 0) end end
    return table.freeze({
        --[[ @summary Route the existing reserved task through the actual registry. @param method Method ID. @param value Native copied request value. @param invocation Unforgeable native origin and reserved-task lease. @return Native dispatch result or sanitized error. ]]
        dispatch = function(method, value, invocation)
            active()
            local descriptor, reason = registry.resolve(method)
            if not descriptor then return nil, reason end
            if descriptor.kind ~= "task" then return nil, "InvalidArgument" end
            return native.request(descriptor.id, value, invocation)
        end,
        --[[ @summary Read the current lifecycle snapshot without hidden game-thread dispatch. @return Native copied snapshot. ]]
        snapshot = function() active(); return lifecycle.snapshot() end,
        --[[ @summary Subscribe atomically to current state followed by ordered publications. @param callback Owner-bound consumer. @return Native subscription. ]]
        subscribe = function(callback) active(); return lifecycle.subscribe(callback) end,
        --[[ @summary Close manager routing before dependencies are retired. ]]
        stop = function() stopped = true end,
    })
end

return table.freeze(RuntimeManager)
