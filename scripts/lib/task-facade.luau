--[[ @summary Build mod-local immutable task presentation without copying authoritative state. ]]
local TaskFacade = {}

--[[ @summary Bind an opaque task to its host and optional semantic retirement guard. @param native Native task primitive group. @param handle Opaque origin-bound handle. @param active Optional service guard. @return Frozen presentation facade. ]]
function TaskFacade.create(native, handle, active)
    --[[ @summary Check the service guard; native independently checks origin on every call. ]]
    local function check() if active then active() end end
    --[[ @summary Reserve a filtered native terminal observer. @param callback Consumer. @param success Select successful outcome. @return Native registration. ]]
    local function observe(callback, success)
        check()
        if type(callback) ~= "function" then error("BASE_CALLBACK_INVALID", 0) end
        return native.observe(handle, function(record, denial)
            if active and not pcall(active) then return end
            if record == nil then
                if not success then callback(nil, denial) end
            elseif (record.state == "succeeded") == success then callback(record) end
        end)
    end
    return table.freeze({
        --[[ @summary Poll through the native result-access gate. @return Outcome or nil and denial. ]]
        poll = function() check(); return native.poll(handle) end,
        --[[ @summary Request cancellation without implying rollback. @return Native cancellation result. ]]
        cancel = function() check(); return native.cancel(handle) end,
        --[[ @summary Observe success on a later owner-lane turn. @param callback Consumer. @return Native registration. ]]
        onCompleted = function(callback) return observe(callback, true) end,
        --[[ @summary Observe nonsuccess or access denial. @param callback Consumer. @return Native registration. ]]
        onFailed = function(callback) return observe(callback, false) end,
        --[[ @summary Suspend only through native host coroutine registration. @return Native outcome or denial. ]]
        await = function() check(); return native.await(handle) end,
    })
end

return table.freeze(TaskFacade)
