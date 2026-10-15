--[[ @summary Check private host primitive shape without manufacturing missing capabilities. ]]
local Capability = {}

--[[ @summary Require an explicit primitive group. @param host Host-injected private record. @param name Group name. @param methods Required functions. @return Validated host group. ]]
function Capability.group(host, name, methods)
    if type(host) ~= "table" then error("BASE_HOST_UNAVAILABLE", 0) end
    local group = host[name]
    if type(group) ~= "table" then error("BASE_HOST_UNAVAILABLE:" .. name, 0) end
    for _, method in ipairs(methods) do
        if type(group[method]) ~= "function" then error("BASE_HOST_UNAVAILABLE:" .. name, 0) end
    end
    return group
end

return table.freeze(Capability)
