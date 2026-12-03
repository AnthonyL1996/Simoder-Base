--[[ @summary Shared common-props helper for Simoder-Base Custom UI widgets. ]]

local exports = {}

exports.withCommon = function(opts, node)
    if type(opts) ~= "table" then return node end
    if opts.style ~= nil and node.style == nil then node.style = opts.style end
    if opts.isVisible ~= nil and node.visible == nil then
        node.visible = opts.isVisible == true
    elseif opts.visible ~= nil and node.visible == nil then
        node.visible = opts.visible == true
    end
    if opts.width ~= nil and node.width == nil then node.width = opts.width end
    if opts.height ~= nil and node.height == nil then node.height = opts.height end
    if opts.children ~= nil and node.children == nil then node.children = opts.children end
    return node
end

return table.freeze(exports)
