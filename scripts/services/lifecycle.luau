--[[ @summary Reconcile host lifecycle publications without a second context authority. ]]
local Capability = require("../lib/capability")
local Lifecycle = {}

--[[ @summary Construct snapshot and atomic subscription forwarding. @param host Private native capabilities. @return Frozen lifecycle service. ]]
function Lifecycle.create(host)
    local native = Capability.group(host, "lifecycle", { "snapshot", "subscribe" })
    local stopped = false
    --[[ @summary Reject service use after graph retirement. ]]
    local function active()
        if stopped then error("BASE_STOPPED", 0) end
    end
    return table.freeze({
        --[[ @summary Read the current copied context publication without game-thread work. @return Host-owned copied snapshot. ]]
        snapshot = function() active(); return native.snapshot() end,
        --[[ @summary Atomically reserve current state followed by ordered updates. @param callback Owner-bound delivery function. @return Native generation-owned subscription. ]]
        subscribe = function(callback)
            active()
            if type(callback) ~= "function" then error("BASE_CALLBACK_INVALID", 0) end
            return native.subscribe(callback)
        end,
        --[[ @summary Close semantic admission; native generation cleanup retains in-flight resources. ]]
        stop = function() stopped = true end,
    })
end

return table.freeze(Lifecycle)
