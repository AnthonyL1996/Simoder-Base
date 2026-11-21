--[[ @summary Compose reviewed task routing, session observations and lifecycle reads with explicit dependencies. ]]
local Capability = require("../lib/capability")
local RuntimeManager = {}
local validStates = table.freeze({
    queued = true,
    running = true,
    succeeded = true,
    failed = true,
    cancelled = true,
    indeterminate = true,
})
local MAX_OBSERVATION_BYTES = 1048576

--[[ @summary Check canonical positive decimal string syntax for 64-bit identifiers. @param value Candidate string. @param allowZero Permit "0". @return True when valid. ]]
local function isCanonicalDecimal(value, allowZero)
    if type(value) ~= "string" or #value < 1 or #value > 20 then return false end
    if allowZero and value == "0" then return true end
    return string.match(value, "^[1-9][0-9]*$") ~= nil
end

--[[ @summary Construct the sole runtime semantic manager. @param host Private native capabilities. @param dependencies Direct initialized services. @return Frozen internal semantic facade. ]]
function RuntimeManager.create(host, dependencies)
    local native = Capability.group(host, "runtime", { "request" })
    local observeNative = type(native.observeSession) == "function" and native.observeSession or nil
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
        --[[ @summary Retain and compose only the original Core-issued session observation for the current task and generation without Lua reconstruction or replay. @param task Opaque task handle. @param expectedGeneration Exact canonical decimal generation string. @param lease Unforgeable native session observation lease. @return Frozen observation record or nil and sanitized denial. ]]
        observeSession = function(task, expectedGeneration, lease)
            active()
            if (type(task) ~= "table" and type(task) ~= "userdata")
                or not isCanonicalDecimal(expectedGeneration, false)
                or lease == nil then
                return nil, "Invalid"
            end
            if not observeNative then return nil, "Unavailable" end
            local record, denial = observeNative(task, expectedGeneration, lease)
            if record == nil then
                local code = (type(denial) == "string" and #denial > 0 and #denial <= 64) and denial or "Denied"
                return nil, code
            end
            if type(record) ~= "table" or getmetatable(record) ~= nil then
                return nil, "Invalid"
            end
            local generation = rawget(record, "generation")
            if not isCanonicalDecimal(generation, false) then return nil, "Invalid" end
            if generation ~= expectedGeneration then return nil, "Stale" end
            if rawget(record, "task") ~= task then return nil, "Invalid" end
            local sequence = rawget(record, "sequence")
            local revision = rawget(record, "revision")
            local state = rawget(record, "state")
            local committed = rawget(record, "committed")
            local payloadBytes = rawget(record, "payloadBytes")
            local envelope = rawget(record, "envelope")
            if not isCanonicalDecimal(sequence, false)
                or not isCanonicalDecimal(revision, true)
                or type(state) ~= "string" or not validStates[state]
                or type(committed) ~= "boolean"
                or type(payloadBytes) ~= "number" or payloadBytes % 1 ~= 0 or payloadBytes < 0 then
                return nil, "Invalid"
            end
            if payloadBytes > MAX_OBSERVATION_BYTES then
                return nil, "ResourceLimit"
            end
            if envelope ~= nil then
                local envType = type(envelope)
                if envType == "string" then
                    if #envelope > MAX_OBSERVATION_BYTES then return nil, "ResourceLimit" end
                    if #envelope ~= payloadBytes then return nil, "Invalid" end
                elseif envType ~= "table" and envType ~= "userdata" then
                    return nil, "Invalid"
                elseif payloadBytes == 0 then
                    return nil, "Invalid"
                end
            elseif payloadBytes ~= 0 then
                return nil, "Invalid"
            end
            return table.freeze({
                task = task,
                generation = generation,
                sequence = sequence,
                revision = revision,
                state = state,
                committed = committed,
                payloadBytes = payloadBytes,
                envelope = envelope,
            })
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
