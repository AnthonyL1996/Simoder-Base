--[[ @summary Mod-agnostic 3D world-space overlay service wrapping host.worldOverlay (DrawLayer 0x0BB2_9132). ]]

local exports = {}

local PALETTE = table.freeze({
    valid = 0x22C55E,
    invalid = 0xEF4444,
    warning = 0xF59E0B,
    info = 0x06B6D4,
    accent = 0xA78BFA,
    water = 0x3B82F6,
    neutral = 0xE2E8F0,
})

local function clamp(x, lo, hi)
    if x < lo then return lo end
    if x > hi then return hi end
    return x
end

--[[ @summary Pack alpha (0..255) and 0xRRGGBB into D3DCOLOR (0xAARRGGBB). ]]
local function argb(alpha, rgb)
    local a = math.floor(clamp(alpha, 0, 255) + 0.5)
    local c = bit32.band(math.floor(rgb or 0xFFFFFF), 0x00FFFFFF)
    return bit32.bor(bit32.lshift(a, 24), c)
end

--[[ @summary Blend an 0xRRGGBB color toward white by factor in [0, 1]. ]]
local function lighten(rgb, factor)
    local f = clamp(factor or 0, 0, 1)
    local r = bit32.band(bit32.rshift(rgb, 16), 0xFF)
    local g = bit32.band(bit32.rshift(rgb, 8), 0xFF)
    local b = bit32.band(rgb, 0xFF)
    local nr = math.floor(clamp(r + (255 - r) * f, 0, 255))
    local ng = math.floor(clamp(g + (255 - g) * f, 0, 255))
    local nb = math.floor(clamp(b + (255 - b) * f, 0, 255))
    return bit32.bor(bit32.lshift(nr, 16), bit32.lshift(ng, 8), nb)
end

--[[ @summary Build a double-sided circular annulus primitive. ]]
local function annulus(opts)
    local o = type(opts) == "table" and opts or {}
    return {
        kind = "annulus",
        innerRadius = o.innerRadius or 0,
        outerRadius = o.outerRadius or 10,
        colorInner = o.colorInner or argb(255, PALETTE.valid),
        colorOuter = o.colorOuter or o.colorInner or argb(255, PALETTE.valid),
        segments = o.segments or 48,
        liftMeters = o.liftMeters or 0.35,
        conformToTerrain = o.conformToTerrain ~= false,
    }
end

--[[ @summary Build a terrain-conforming ring band with the given outer radius and stroke width. ]]
local function ring(radius, width, color, opts)
    local o = type(opts) == "table" and opts or {}
    local r = math.max(0.1, radius or 10)
    local w = math.max(0.05, math.min(width or 1.5, r * 0.9))
    return annulus({
        innerRadius = math.max(0.05, r - w),
        outerRadius = r,
        colorInner = color,
        colorOuter = color,
        segments = o.segments or 48,
        liftMeters = o.liftMeters or 0.39,
        conformToTerrain = o.conformToTerrain ~= false,
    })
end

--[[ @summary Build a filled disc with optional radial color/alpha falloff to the outer edge. ]]
local function disc(radius, colorCenter, colorEdge, opts)
    local o = type(opts) == "table" and opts or {}
    return annulus({
        innerRadius = o.innerRadius or 0.05,
        outerRadius = math.max(0.1, radius or 10),
        colorInner = colorCenter,
        colorOuter = colorEdge or colorCenter,
        segments = o.segments or 48,
        liftMeters = o.liftMeters or 0.35,
        conformToTerrain = o.conformToTerrain ~= false,
    })
end

--[[ @summary Build a double-sided diamond center marker primitive. ]]
local function diamond(halfSize, color, opts)
    local o = type(opts) == "table" and opts or {}
    return {
        kind = "diamond",
        halfSize = math.max(0.1, halfSize or 1.5),
        color = color or argb(235, PALETTE.neutral),
        liftMeters = o.liftMeters or 0.45,
        conformToTerrain = o.conformToTerrain ~= false,
    }
end

--[[ @summary Build a double-sided quad ribbon connecting ordered { x, y } points. ]]
local function ribbon(points, width, color, opts)
    local o = type(opts) == "table" and opts or {}
    return {
        kind = "ribbon",
        points = points or {},
        width = width or 1.0,
        color = color or argb(220, PALETTE.info),
        closed = o.closed == true,
        liftMeters = o.liftMeters or 0.35,
        conformToTerrain = o.conformToTerrain ~= false,
    }
end

--[[ @summary Build a closed rectangular outline ribbon from (x0, y0) to (x1, y1). ]]
local function rect(x0, y0, x1, y1, width, color, opts)
    local o = type(opts) == "table" and opts or {}
    return ribbon({
        { x = x0, y = y0 },
        { x = x1, y = y0 },
        { x = x1, y = y1 },
        { x = x0, y = y1 },
    }, width, color, {
        closed = true,
        liftMeters = o.liftMeters or 0.35,
        conformToTerrain = o.conformToTerrain ~= false,
    })
end

--[[ @summary Build a raw V3F_C4B indexed triangle-list mesh primitive. ]]
local function mesh(vertices, indices)
    return {
        kind = "mesh",
        vertices = vertices or {},
        indices = indices or {},
    }
end

--[[ @summary Create the shared world-overlay service wrapping host.worldOverlay. ]]
exports.create = function(host)
    local native = (type(host) == "table" and type(host.worldOverlay) == "table") and host.worldOverlay or nil

    local function setLayer(owner, layerId, spec)
        if not native or type(native.upsert) ~= "function" then
            return false, "WORLD_OVERLAY_UNAVAILABLE"
        end
        return native.upsert(owner, layerId, spec)
    end

    local function clearLayer(owner, layerId)
        if not native or type(native.remove) ~= "function" then
            return false
        end
        return native.remove(owner, layerId)
    end

    local function revokeMod(owner)
        if not native or type(native.clearOwner) ~= "function" then
            return 0
        end
        return native.clearOwner(owner)
    end

    local function stop()
        if native and type(native.clearAll) == "function" then
            pcall(native.clearAll)
        end
    end

    local function forMod(modId, _generation)
        local owner = tostring(modId or "")
        return table.freeze({
            version = 1,
            PALETTE = PALETTE,
            argb = argb,
            lighten = lighten,
            annulus = annulus,
            ring = ring,
            disc = disc,
            diamond = diamond,
            ribbon = ribbon,
            rect = rect,
            mesh = mesh,
            setLayer = function(layerId, spec)
                return setLayer(owner, tostring(layerId or ""), spec)
            end,
            clearLayer = function(layerId)
                return clearLayer(owner, tostring(layerId or ""))
            end,
            clearAll = function()
                return revokeMod(owner)
            end,
        })
    end

    return table.freeze({
        version = 1,
        PALETTE = PALETTE,
        argb = argb,
        lighten = lighten,
        annulus = annulus,
        ring = ring,
        disc = disc,
        diamond = diamond,
        ribbon = ribbon,
        rect = rect,
        mesh = mesh,
        forMod = forMod,
        revokeMod = revokeMod,
        stop = stop,
    })
end

exports.PALETTE = PALETTE
exports.argb = argb
exports.lighten = lighten
exports.annulus = annulus
exports.ring = ring
exports.disc = disc
exports.diamond = diamond
exports.ribbon = ribbon
exports.rect = rect
exports.mesh = mesh

return table.freeze(exports)
