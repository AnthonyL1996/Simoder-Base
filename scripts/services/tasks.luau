--[[ @summary Offer task ergonomics over one native outcome and owner-bound continuation path. ]]
local Capability = require("../lib/capability")
local TaskFacade = require("../lib/task-facade")
local Tasks = {}

--[[ @summary Construct task facades without copying native task state. @param host Private native capabilities. @return Frozen task service. ]]
function Tasks.create(host)
    local native = Capability.group(host, "tasks", { "poll", "cancel", "observe", "await" })
    local stopped = false
    --[[ @summary Reject requests after service retirement. ]]
    local function active()
        if stopped then error("BASE_STOPPED", 0) end
    end
    return table.freeze({
        --[[ @summary Bind a task facade; every use is revalidated by native origin ownership. @param handle Opaque native task handle. @return Frozen task facade. ]]
        wrap = function(handle)
            active()
            return TaskFacade.create(native, handle, active)
        end,
        --[[ @summary Close new semantic uses; the host owns callback cancellation and drain. ]]
        stop = function() stopped = true end,
    })
end

return table.freeze(Tasks)
