--[[ @summary Exercise the DAG with synthetic services only, through the isolated Core host. ]]
local Dag = require("./lib/dag")

--[[ @summary Assert a structural failure causes no factory effects. @param modules Candidate graph. @param code Expected diagnostic. @param required Optional mandatory identifiers. ]]
local function rejects(modules, code, required)
    local ok, diagnostic = pcall(Dag.start, modules, required or {})
    assert(not ok and string.find(tostring(diagnostic), code, 1, true), code)
end

--[[ @summary Construct a synthetic module record. @param id Identifier. @param dependencies Dependencies. @param critical Criticality. @param start Factory. @param stop Cleanup. @return Module record. ]]
local function module(id, dependencies, critical, start, stop)
    return { id = id, dependencies = dependencies, critical = critical, start = start, stop = stop }
end

return {
    --[[ @summary Run structural, ordering, propagation, mutation and cleanup assertions. ]]
    onEnable = function()
        local effects = 0
        local factory = function() effects += 1; return {} end
        rejects({ module("a", { "missing" }, false, factory) }, "BASE_DAG_MISSING")
        rejects({ module("a", { "b" }, false, factory), module("b", { "a" }, false, factory) }, "BASE_DAG_CYCLE")
        rejects({ module("a", { "a" }, false, factory) }, "BASE_DAG_SELF")
        rejects({ module("a", {}, false, factory), module("a", {}, false, factory) }, "BASE_DAG_DUPLICATE")
        rejects({ module("a", {}, false, factory) }, "BASE_DAG_REQUIRED_OPTIONAL", { "a" })
        rejects({}, "BASE_DAG_REQUIRED_MISSING", { "values" })
        rejects({ [2] = module("a", {}, false, factory) }, "BASE_DAG_ARRAY")
        rejects({ module("a", { [2] = "b" }, false, factory) }, "BASE_DAG_ARRAY")
        rejects({ module("a", { "b", "b" }, false, factory), module("b", {}, false, factory) }, "BASE_DAG_DEPENDENCY_DUPLICATE")
        rejects({ module(string.rep("a", 65), {}, false, factory) }, "BASE_DAG_ID")
        local oversized = {}
        for index = 1, 65 do oversized[index] = module("a", {}, false, factory) end
        rejects(oversized, "BASE_DAG_ARRAY")
        assert(effects == 0)

        local order = {}
        local stopOrder = {}
        local modules = {}
        modules[1] = module("z", { "a" }, true, function(dependencies)
            assert(dependencies.a.token == 7)
            assert(not pcall(function() dependencies.a = {} end))
            table.insert(order, "z")
            return {}
        end, function() table.insert(stopOrder, "z"); error("private failure") end)
        modules[2] = module("a", {}, true, function()
            table.insert(order, "a")
            modules[1].start = function() error("mutated callback") end
            modules[1].dependencies[1] = "missing"
            return { token = 7 }
        end, function() table.insert(stopOrder, "a") end)
        modules[3] = module("b", {}, false, function() table.insert(order, "b"); return false end)
        local controller = Dag.start(modules, { "a", "z" })
        assert(table.concat(order, ",") == "a,b,z")
        assert(controller.get("b") == false and controller.status("b") == "running")
        local cleanupErrors = controller.stop()
        assert(#cleanupErrors == 1 and cleanupErrors[1] == "z")
        assert(controller.stop() == cleanupErrors and table.concat(stopOrder, ",") == "z,a")
        assert(controller.get("z") == nil and controller.status("a") == "stopped")

        local independent = false
        local degraded = Dag.start({
            module("a", {}, false, function() error("optional failure") end),
            module("b", { "a" }, false, function() error("must not run") end),
            module("c", {}, false, function() independent = true; return {} end),
        }, {})
        assert(independent and degraded.status("a") == "failed" and degraded.status("b") == "disabled")
        degraded.stop()

        local unwound = {}
        rejects({
            module("a", {}, false, function() return {} end, function() table.insert(unwound, "a") end),
            module("b", {}, false, function() return {} end, function() table.insert(unwound, "b"); error("cleanup") end),
            module("c", {}, false, function() error("failed ancestor") end),
            module("d", { "c" }, true, function() error("must not run") end),
        }, "BASE_DAG_CRITICAL:d")
        assert(table.concat(unwound, ",") == "b,a")
        rejects({ module("a", {}, true, function() return nil end) }, "BASE_DAG_CRITICAL:a")
    end,
}
