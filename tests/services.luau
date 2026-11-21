--[[ @summary Exercise actual Luau semantic services with explicitly synthetic primitive doubles. Native integration is separate. ]]
local Values = require("./services/values")
local Tasks = require("./services/tasks")
local Lifecycle = require("./services/lifecycle")
local Registry = require("./services/registry")
local RuntimeManager = require("./services/runtime-manager")
local Facade = require("./lib/facade")

return {
    --[[ @summary Verify forwarding, frozen metadata, filtered callbacks, retirement and no fabricated capabilities. ]]
    onEnable = function()
        local queued = {}
        local terminal = table.freeze({ state = "succeeded", committed = true, result = "fixture-result" })
        local handle, invocation, copied = {}, {}, {}
        local current = table.freeze({ epoch = "18446744073709551615", sequence = "2" })
        local nativeCalls = 0
        local selected = table.freeze({ available = true, selected = true, granted = true, effective = false, restricted = true })
        local pendingGrant = table.freeze({ available = true, selected = true, granted = false, effective = false, restricted = true })
        local revokedGrant = table.freeze({ available = false, selected = false, granted = false, effective = false, restricted = false })
        local activeGrant = table.freeze({ available = true, selected = true, granted = true, effective = true, restricted = false })
        local inputDescriptor = { id = "fixture.echo", kind = "task", inputSchema = "fixture.value.v1",
            lane = "script", context = "runtime", capability = "fixture-only", maxResultBytes = 64,
            postcondition = "fixture-confirmed" }
        local observationMode = "ok"
        local host = {
            values = {
                validate = function(wire, schema) assert(wire == "exact-wire" and schema == "fixture.value.v1"); return copied end,
                wire = function(value) assert(value == copied); return "exact-wire" end,
            },
            tasks = {
                poll = function(value) assert(value == handle); return terminal end,
                cancel = function(value) assert(value == handle); return nil, "Busy" end,
                observe = function(value, callback) assert(value == handle); table.insert(queued, callback); return "registration" end,
                await = function(value) assert(value == handle); return nil, "CoroutineNotRegistered" end,
            },
            lifecycle = {
                snapshot = function() return current end,
                subscribe = function(callback) table.insert(queued, function() callback(current) end); return "subscription" end,
            },
            registry = { descriptors = function() return { inputDescriptor }, 2 end },
            permissions = { query = function(name)
                if name == "runtime.observe" then return selected end
                if name == "game.read" then return pendingGrant end
                if name == "game.write" then return revokedGrant end
                if name == "filesystem.read" then return activeGrant end
                if name == "filesystem.write" then return nil, "Revoked" end
                if name == "runtime.mutate" then return nil, "Expired" end
                return nil, "UnsupportedCapability"
            end },
            runtime = { run = function(callback) table.insert(queued, callback); return "coroutine" end,
                request = function(method, value, lease)
                assert(method == "fixture.echo" and value == copied and lease == invocation)
                nativeCalls += 1
                return true
            end,
                observeSession = function(taskArg, genArg, leaseArg)
                    assert(taskArg == handle and leaseArg == invocation)
                    if observationMode == "ok" then
                        return {
                            task = handle,
                            generation = genArg,
                            sequence = "3",
                            revision = "42",
                            state = "succeeded",
                            committed = true,
                            payloadBytes = 10,
                            envelope = "exact-wire",
                        }
                    elseif observationMode == "stale" then
                        return {
                            task = handle,
                            generation = "999",
                            sequence = "3",
                            revision = "42",
                            state = "succeeded",
                            committed = true,
                            payloadBytes = 10,
                            envelope = "exact-wire",
                        }
                    elseif observationMode == "oversized" then
                        return {
                            task = handle,
                            generation = genArg,
                            sequence = "3",
                            revision = "42",
                            state = "succeeded",
                            committed = true,
                            payloadBytes = 1048577,
                            envelope = copied,
                        }
                    elseif observationMode == "malformed" then
                        return {
                            task = handle,
                            generation = genArg,
                            sequence = "0",
                            revision = "42",
                            state = "unknown",
                            committed = true,
                            payloadBytes = 0,
                            envelope = nil,
                        }
                    elseif observationMode == "revoked" then
                        return nil, "Denied"
                    end
                    return nil, "Unavailable"
                end },
        }
        local values = Values.create(host)
        assert(values.validate("exact-wire", "fixture.value.v1") == copied)
        assert(values.wire(copied) == "exact-wire")
        assert(not pcall(function() values.wire = nil end))
        assert(not pcall(Values.create, {}))

        local tasks = Tasks.create(host)
        local task = tasks.wrap(handle)
        assert(task.poll() == terminal)
        local result, reason = task.cancel()
        assert(result == nil and reason == "Busy")
        result, reason = task.await()
        assert(result == nil and reason == "CoroutineNotRegistered")
        local completed, failed = 0, 0
        task.onCompleted(function(record) assert(record == terminal); completed += 1 end)
        task.onFailed(function() failed += 1 end)
        assert(completed == 0 and failed == 0)
        queued[1](terminal); queued[2](terminal)
        assert(completed == 1 and failed == 0)
        assert(not pcall(task.onCompleted, false))

        local lifecycle = Lifecycle.create(host)
        assert(lifecycle.snapshot() == current)
        local observed = nil
        lifecycle.subscribe(function(record) observed = record end)
        assert(observed == nil)
        queued[3]()
        assert(observed == current)

        local registry = Registry.create(host)
        assert(registry.catalogueContract == 2)
        assert(not pcall(function() registry.catalogueContract = 1 end))
        for _, version in ipairs({ 0, 1, 3, -1, 2.5, "2", false, {} }) do
            local wrong = table.clone(host)
            wrong.registry = { descriptors = function() return { inputDescriptor }, version end }
            assert(not pcall(Registry.create, wrong))
        end
        local missing = table.clone(host)
        missing.registry = { descriptors = function() return { inputDescriptor } end }
        assert(not pcall(Registry.create, missing))
        assert(registry.resolve("missing") == nil)
        inputDescriptor.id = "mutated"
        local descriptor = registry.resolve("fixture.echo")
        assert(descriptor.id == "fixture.echo")
        assert(not pcall(function() descriptor.id = "forged" end))
        assert(not pcall(function() registry.descriptors()[1] = {} end))
        local manager = RuntimeManager.create(host, { registry = registry, tasks = tasks, lifecycle = lifecycle })
        registry.install("runtime", manager)
        assert(registry.manager("runtime") == manager)
        assert(not pcall(registry.install, "runtime", manager))
        result, reason = manager.dispatch("missing", copied, invocation)
        assert(result == nil and reason == "Unavailable" and nativeCalls == 0)
        assert(manager.dispatch("fixture.echo", copied, invocation) == true and nativeCalls == 1)
        assert(manager.snapshot() == current)
        local obs, obsReason = manager.observeSession(handle, "7", invocation)
        assert(obs ~= nil and obsReason == nil and table.isfrozen(obs))
        assert(obs.task == handle and obs.generation == "7" and obs.sequence == "3" and obs.revision == "42")
        assert(obs.state == "succeeded" and obs.committed == true and obs.payloadBytes == 10 and obs.envelope == "exact-wire")
        observationMode = "stale"
        obs, obsReason = manager.observeSession(handle, "7", invocation)
        assert(obs == nil and obsReason == "Stale")
        observationMode = "oversized"
        obs, obsReason = manager.observeSession(handle, "7", invocation)
        assert(obs == nil and obsReason == "ResourceLimit")
        observationMode = "malformed"
        obs, obsReason = manager.observeSession(handle, "7", invocation)
        assert(obs == nil and obsReason == "Invalid")
        observationMode = "revoked"
        obs, obsReason = manager.observeSession(handle, "7", invocation)
        assert(obs == nil and obsReason == "Denied")
        obs, obsReason = manager.observeSession("bad-task", "7", invocation)
        assert(obs == nil and obsReason == "Invalid")
        obs, obsReason = manager.observeSession(handle, "07", invocation)
        assert(obs == nil and obsReason == "Invalid")
        local facadeHost = table.clone(host)
        facadeHost.runtime = {
            run = host.runtime.run,
            request = function(method, value)
                assert(method == "fixture.echo" and value == copied)
                return handle
            end,
        }
        local facade = Facade.create(facadeHost)
        local queried = facade.permissions.query("runtime.observe")
        assert(queried ~= nil and table.isfrozen(queried))
        assert(queried.available and queried.selected and queried.granted and queried.restricted and not queried.effective)
        local pendingView = facade.permissions.query("game.read")
        assert(pendingView.available and pendingView.selected and not pendingView.granted and not pendingView.effective and pendingView.restricted)
        local revokedView = facade.permissions.query("game.write")
        assert(not revokedView.available and not revokedView.selected and not revokedView.granted and not revokedView.effective)
        local activeView = facade.permissions.query("filesystem.read")
        assert(activeView.available and activeView.selected and activeView.granted and activeView.effective and not activeView.restricted)
        local revokedDenial, revokedReason = facade.permissions.query("filesystem.write")
        assert(revokedDenial == nil and revokedReason == "Revoked")
        local expiredDenial, expiredReason = facade.permissions.query("runtime.mutate")
        assert(expiredDenial == nil and expiredReason == "Expired")
        local unknownPermission, permissionReason = facade.permissions.query("unknown")
        assert(unknownPermission == nil and permissionReason == "UnsupportedCapability")
        local inconsistentHost = table.clone(facadeHost)
        inconsistentHost.permissions = {
            query = function()
                return { available = true, selected = true, granted = true, effective = true, restricted = true }
            end,
        }
        local inconsistentFacade = Facade.create(inconsistentHost)
        assert(not pcall(inconsistentFacade.permissions.query, "runtime.observe"))
        assert(not pcall(facade.permissions.query, false))
        assert(not pcall(facade.permissions.query, ""))
        assert(not pcall(facade.permissions.query, string.rep("x", 65)))
        assert(not pcall(function() facade.permissions.query = nil end))
        assert(not pcall(function() queried.effective = true end))
        assert(facade.request("fixture.echo", copied).poll() == terminal)
        assert(facade.values.wire(copied) == "exact-wire" and facade.snapshot() == current)
        local ran = false
        facade.run(function() ran = true end)
        assert(not ran)
        queued[4]()
        assert(ran and not pcall(facade.run, false))
        assert(not pcall(function() facade.values = nil end))
        local malformedHost = table.clone(host)
        malformedHost.registry = { descriptors = function() return { [2] = inputDescriptor }, 2 end }
        assert(not pcall(Registry.create, malformedHost))
        malformedHost.registry = { descriptors = function() return { inputDescriptor, inputDescriptor }, 2 end }
        assert(not pcall(Registry.create, malformedHost))
        manager.stop(); manager.stop()
        assert(not pcall(manager.dispatch, "fixture.echo", copied, invocation))
        tasks.stop()
        queued[1](terminal)
        assert(completed == 1 and not pcall(task.poll))
        lifecycle.stop(); registry.stop()
        assert(not pcall(lifecycle.snapshot) and not pcall(registry.descriptors))
    end,
}
