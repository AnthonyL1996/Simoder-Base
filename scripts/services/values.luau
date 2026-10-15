--[[ @summary Expose the single native copied-value codec through an explicit dependency. ]]
local Capability = require("../lib/capability")
local Values = {}

--[[ @summary Construct wrappers without a second parser or numeric conversion. @param host Private native capabilities. @return Frozen value service. ]]
function Values.create(host)
    local native = Capability.group(host, "values", { "validate", "wire" })
    return table.freeze({
        --[[ @summary Validate exact tagged wire data and reserve copied storage. @param wire Canonical envelope text. @param schema Reviewed expected schema. @return Native immutable value. ]]
        validate = function(wire, schema) return native.validate(wire, schema) end,
        --[[ @summary Obtain canonical transport text without decoding integers into doubles. @param value Native immutable value. @return Canonical envelope text. ]]
        wire = function(value) return native.wire(value) end,
    })
end

return table.freeze(Values)
