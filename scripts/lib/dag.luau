--[[ @summary Validate and run a bounded dependency graph without global service lookup. ]]
local Dag = {}
local MAX_MODULES = 64
local MAX_ID = 64

--[[ @summary Raise a bounded structural diagnostic. @param code Diagnostic code. @param id Validated identifier. ]]
local function fail(code, id)
    error("BASE_DAG_" .. code .. (id and (":" .. id) or ""), 0)
end

--[[ @summary Validate a module identifier. @param id Candidate identifier. @return Whether the identifier is canonical. ]]
local function validId(id)
    return type(id) == "string" and #id > 0 and #id <= MAX_ID
        and string.match(id, "^[a-z][a-z0-9%-]*$") ~= nil
end

--[[ @summary Validate a dense array before relying on its length. @param value Candidate array. @return Number of entries. ]]
local function arraySize(value)
    if type(value) ~= "table" or getmetatable(value) ~= nil then fail("ARRAY") end
    local count = 0
    for key in pairs(value) do
        if type(key) ~= "number" or key % 1 ~= 0 or key < 1 or key > MAX_MODULES then fail("ARRAY") end
        count += 1
    end
    if count > MAX_MODULES then fail("LIMIT") end
    for index = 1, count do
        if rawget(value, index) == nil then fail("ARRAY") end
    end
    return count
end

--[[ @summary Copy and validate all metadata before executing factories. @param modules Module records. @param required Critical module identifiers. @return Frozen graph and stable dependency order. ]]
local function validate(modules, required)
    local count = arraySize(modules)
    local graph = {}
    local ids = {}
    for index = 1, count do
        local record = modules[index]
        if type(record) ~= "table" or getmetatable(record) ~= nil then fail("MODULE") end
        local id = rawget(record, "id")
        if not validId(id) then fail("ID") end
        if graph[id] then fail("DUPLICATE", id) end
        if type(rawget(record, "critical")) ~= "boolean" or type(rawget(record, "start")) ~= "function"
            or (rawget(record, "stop") ~= nil and type(rawget(record, "stop")) ~= "function") then fail("MODULE", id) end
        local dependencies = rawget(record, "dependencies")
        local dependencyCount = arraySize(dependencies)
        local copy = {}
        local seen = {}
        for dependencyIndex = 1, dependencyCount do
            local dependency = dependencies[dependencyIndex]
            if not validId(dependency) then fail("ID") end
            if dependency == id then fail("SELF", id) end
            if seen[dependency] then fail("DEPENDENCY_DUPLICATE", id) end
            seen[dependency] = true
            copy[dependencyIndex] = dependency
        end
        table.sort(copy)
        table.freeze(copy)
        graph[id] = table.freeze({ id = id, critical = record.critical, dependencies = copy,
            start = record.start, stop = record.stop })
        ids[index] = id
    end
    table.sort(ids)
    local requiredSeen = {}
    for index = 1, arraySize(required) do
        local id = required[index]
        if not validId(id) then fail("ID") end
        if requiredSeen[id] then fail("REQUIRED_DUPLICATE", id) end
        requiredSeen[id] = true
        if not graph[id] then fail("REQUIRED_MISSING", id) end
        if not graph[id].critical then fail("REQUIRED_OPTIONAL", id) end
    end
    for _, id in ipairs(ids) do
        for _, dependency in ipairs(graph[id].dependencies) do
            if not graph[dependency] then fail("MISSING", dependency) end
        end
    end
    local order = {}
    local visited = {}
    while #order < count do
        local selected = nil
        for _, id in ipairs(ids) do
            if not visited[id] then
                local available = true
                for _, dependency in ipairs(graph[id].dependencies) do
                    if not visited[dependency] then available = false; break end
                end
                if available then selected = id; break end
            end
        end
        if not selected then fail("CYCLE") end
        visited[selected] = true
        table.insert(order, selected)
    end
    return table.freeze(graph), table.freeze(order)
end

--[[ @summary Start a fully validated graph with explicit dependency injection. @param modules Authored module records. @param requiredCriticalIds Mandatory critical identifiers. @return Private controller exposing get, status and idempotent stop. ]]
function Dag.start(modules, requiredCriticalIds)
    local graph, order = validate(modules, requiredCriticalIds)
    local values = {}
    local statuses = {}
    local initialized = {}
    local stopped = false
    local cleanupErrors = {}

    --[[ @summary Stop every initialized module in reverse order despite cleanup failures. @return Frozen identifiers of failed cleanups. ]]
    local function stop()
        if stopped then return cleanupErrors end
        stopped = true
        for index = #initialized, 1, -1 do
            local id = initialized[index]
            local cleanup = graph[id].stop
            if cleanup then
                local ok = pcall(cleanup, values[id])
                if not ok then table.insert(cleanupErrors, id) end
            end
            values[id] = nil
            statuses[id] = "stopped"
        end
        table.freeze(cleanupErrors)
        return cleanupErrors
    end

    for _, id in ipairs(order) do
        local record = graph[id]
        local dependencies = {}
        local blocked = false
        for _, dependency in ipairs(record.dependencies) do
            if statuses[dependency] ~= "running" then blocked = true end
            dependencies[dependency] = values[dependency]
        end
        if blocked then
            statuses[id] = "disabled"
        else
            local ok, value = pcall(record.start, table.freeze(dependencies))
            if ok and value ~= nil then
                values[id] = value
                statuses[id] = "running"
                table.insert(initialized, id)
            else
                statuses[id] = "failed"
            end
        end
        if statuses[id] ~= "running" and record.critical then
            stop()
            fail("CRITICAL", id)
        end
    end

    return table.freeze({
        --[[ @summary Get an initialized dependency value. @param id Module identifier. @return Value or nil when unavailable. ]]
        get = function(id) return values[id] end,
        --[[ @summary Inspect module availability without authority implications. @param id Module identifier. @return Internal lifecycle status or nil. ]]
        status = function(id) return statuses[id] end,
        --[[ @summary Stop the graph once. @return Frozen failed cleanup identifiers. ]]
        stop = stop,
    })
end

return table.freeze(Dag)
