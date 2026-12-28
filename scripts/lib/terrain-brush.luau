--[[ @summary Reusable terrain brush falloff math, stroke applicator, and rectangular delta Undo/Redo stack. ]]

local exports = {}

local CURVES = table.freeze({
    "smoothstep",
    "linear",
    "gaussian",
    "flat",
})

local MAX_RECT_SIDE = 128

local function clamp(x, lo, hi)
    if x < lo then return lo end
    if x > hi then return hi end
    return x
end

--[[ @summary Compute brush falloff weight in [0, 1] for normalized distance [0, 1], hardness [0, 1], and curve name. ]]
exports.computeFalloff = function(distNorm, hardness, curve)
    if distNorm >= 1 then return 0 end
    if distNorm <= 0 then return 1 end
    local h = clamp(type(hardness) == "number" and hardness or 0.5, 0, 1)
    if distNorm <= h or h >= 0.9999 then
        return 1
    end
    local t = (distNorm - h) / (1 - h)
    local c = curve or "smoothstep"
    if c == "flat" then
        return 1
    elseif c == "linear" then
        return 1 - t
    elseif c == "gaussian" then
        return math.exp(-4.5 * t * t)
    else
        -- smoothstep
        local inv = 1 - t
        return inv * inv * (3 - 2 * inv)
    end
end

--[[ @summary Convert a world-space circle to a clamped Store A raster rectangle (max 128x128). ]]
exports.computeRect = function(info, worldX, worldY, radiusMeters)
    if type(info) ~= "table" or type(info.side) ~= "number" or type(info.flatScale) ~= "number" then
        return nil, "TERRAIN_INFO_INVALID"
    end
    if info.side <= 0 or info.flatScale <= 0 then
        return nil, "TERRAIN_INFO_INVALID"
    end
    local rMeters = math.max(1, type(radiusMeters) == "number" and radiusMeters or 32)
    local side = info.side
    local u = (worldX / info.flatScale + 1) * 0.5
    local v = (worldY / info.flatScale + 1) * 0.5
    local cx = u * side - 0.5
    local cy = v * side - 0.5
    local cellMeters = (2 * info.flatScale) / side
    local rCells = math.max(1, math.min(MAX_RECT_SIDE * 0.5 - 1, rMeters / cellMeters))

    local x0 = math.max(0, math.floor(cx - rCells))
    local y0 = math.max(0, math.floor(cy - rCells))
    local x1 = math.min(side - 1, math.ceil(cx + rCells))
    local y1 = math.min(side - 1, math.ceil(cy + rCells))
    if x1 < x0 or y1 < y0 then
        return nil, "RECT_OUT_OF_BOUNDS"
    end
    local w = math.min(MAX_RECT_SIDE, x1 - x0 + 1)
    local h = math.min(MAX_RECT_SIDE, y1 - y0 + 1)
    return {
        x0 = x0,
        y0 = y0,
        w = w,
        h = h,
        centerX = cx,
        centerY = cy,
        radiusCells = rCells,
    }
end

local function cloneArray(src)
    local out = table.create(#src)
    for i = 1, #src do
        out[i] = src[i]
    end
    return out
end

--[[ @summary Apply one brush stroke (raise/lower/smooth/flatten/reset) using generic api.terrain and return its undo delta. ]]
exports.applyStroke = function(terrainApi, worldX, worldY, params)
    if type(terrainApi) ~= "table"
        or type(terrainApi.getInfo) ~= "function"
        or type(terrainApi.readHeightRect) ~= "function"
        or type(terrainApi.writeHeightRect) ~= "function"
    then
        return nil, "TERRAIN_API_UNAVAILABLE"
    end
    local info = terrainApi.getInfo()
    if type(info) ~= "table" then
        return nil, "TERRAIN_NOT_LOADED"
    end
    local p = type(params) == "table" and params or {}
    local mode = p.mode or "raise"
    local rect, rectErr = exports.computeRect(info, worldX, worldY, p.radiusMeters)
    if not rect then
        return nil, rectErr
    end
    local before, readErr = terrainApi.readHeightRect(rect.x0, rect.y0, rect.w, rect.h)
    if not before then
        return nil, readErr or "READ_FAILED"
    end

    local after = cloneArray(before)
    local strength = type(p.strength) == "number" and p.strength or 1.0
    local hardness = type(p.hardness) == "number" and p.hardness or 0.35
    local curve = p.curve or "smoothstep"
    local w = rect.w
    local h = rect.h
    local targetMeters = p.targetMeters

    if mode == "flatten" and type(targetMeters) ~= "number" then
        local cxi = clamp(math.floor(rect.centerX + 0.5) - rect.x0, 0, w - 1)
        local cyi = clamp(math.floor(rect.centerY + 0.5) - rect.y0, 0, h - 1)
        targetMeters = before[cyi * w + cxi + 1] or 0
    end

    local orig = nil
    if mode == "reset" then
        if type(terrainApi.readOriginalHeightRect) ~= "function" then
            return nil, "ORIGINAL_HEIGHT_UNAVAILABLE"
        end
        local origData, origErr = terrainApi.readOriginalHeightRect(rect.x0, rect.y0, rect.w, rect.h)
        if not origData then
            return nil, origErr or "ORIGINAL_READ_FAILED"
        end
        orig = origData
    end

    local mean = 0
    if mode == "smooth" then
        local sum = 0
        for i = 1, #before do
            sum += before[i]
        end
        mean = (#before > 0) and (sum / #before) or 0
    end

    local minH = info.heightBias
    local maxH = info.heightBias + info.maxScale
    for dy = 0, h - 1 do
        local wy = rect.y0 + dy
        for dx = 0, w - 1 do
            local wx = rect.x0 + dx
            local dist = math.sqrt((wx - rect.centerX) ^ 2 + (wy - rect.centerY) ^ 2)
            local distNorm = dist / rect.radiusCells
            if distNorm < 1 then
                local weight = exports.computeFalloff(distNorm, hardness, curve)
                local idx = dy * w + dx + 1
                local z = before[idx]
                local nextZ = z
                if mode == "raise" then
                    nextZ = z + strength * weight
                elseif mode == "lower" then
                    nextZ = z - strength * weight
                elseif mode == "flatten" then
                    local alpha = clamp(strength * weight, 0, 1)
                    nextZ = z + (targetMeters - z) * alpha
                elseif mode == "smooth" then
                    local alpha = clamp(strength * weight, 0, 1)
                    local nSum = 0
                    local nCount = 0
                    for ny = math.max(0, dy - 1), math.min(h - 1, dy + 1) do
                        for nx = math.max(0, dx - 1), math.min(w - 1, dx + 1) do
                            nSum += before[ny * w + nx + 1]
                            nCount += 1
                        end
                    end
                    local avg = (nCount > 0) and (nSum / nCount) or mean
                    nextZ = z + (avg - z) * alpha
                elseif mode == "reset" then
                    local alpha = clamp(strength * weight, 0, 1)
                    local origZ = orig[idx]
                    if type(origZ) == "number" then
                        nextZ = z + (origZ - z) * alpha
                    end
                end
                after[idx] = clamp(nextZ, minH, maxH)
            end
        end
    end

    local written, writeErr = terrainApi.writeHeightRect(rect.x0, rect.y0, rect.w, rect.h, after, p.deferCollision == true)
    if not written then
        return nil, writeErr or "WRITE_FAILED"
    end
    return {
        x0 = rect.x0,
        y0 = rect.y0,
        w = rect.w,
        h = rect.h,
        before = before,
        after = after,
        written = written,
    }
end

--[[ @summary Create a bounded Undo/Redo stack storing rectangular height deltas. ]]
exports.createUndoStack = function(maxDepth)
    local cap = math.max(1, math.floor(type(maxDepth) == "number" and maxDepth or 32))
    local undoList = {}
    local redoList = {}

    return table.freeze({
        push = function(delta)
            if type(delta) ~= "table" then return end
            table.insert(undoList, delta)
            if #undoList > cap then
                table.remove(undoList, 1)
            end
            redoList = {}
        end,
        undo = function(terrainApi)
            local delta = table.remove(undoList)
            if not delta then return false, "UNDO_EMPTY" end
            local written, err = terrainApi.writeHeightRect(delta.x0, delta.y0, delta.w, delta.h, delta.before)
            if not written then
                table.insert(undoList, delta)
                return false, err or "WRITE_FAILED"
            end
            table.insert(redoList, delta)
            return true
        end,
        redo = function(terrainApi)
            local delta = table.remove(redoList)
            if not delta then return false, "REDO_EMPTY" end
            local written, err = terrainApi.writeHeightRect(delta.x0, delta.y0, delta.w, delta.h, delta.after)
            if not written then
                table.insert(redoList, delta)
                return false, err or "WRITE_FAILED"
            end
            table.insert(undoList, delta)
            return true
        end,
        depths = function()
            return #undoList, #redoList
        end,
        clear = function()
            undoList = {}
            redoList = {}
        end,
    })
end

local WorldOverlay = require("../services/world-overlay")

local DEFAULT_PREVIEW_LAYER_ID = "terrain_brush_preview"
local MAX_STRENGTH_METERS = 10.0

local MODE_COLORS = table.freeze({
    raise = WorldOverlay.PALETTE.valid,
    lower = WorldOverlay.PALETTE.warning,
    smooth = WorldOverlay.PALETTE.info,
    flatten = WorldOverlay.PALETTE.accent,
    reset = 0x22C7D6,
    water = WorldOverlay.PALETTE.water,
})

local function defaultAlphas(strength)
    local t = clamp((type(strength) == "number" and strength or 2.5) / MAX_STRENGTH_METERS, 0, 1)
    local outer = math.floor(190 + 65 * t + 0.5)
    local inner = math.floor(145 + 95 * t + 0.5)
    local fill = math.floor(32 + 40 * t + 0.5)
    return outer, inner, fill
end

--[[ @summary Compose a generic cursor-anchored world-overlay layer for a terrain brush preview. ]]
exports.buildPreviewLayer = function(params)
    local p = type(params) == "table" and params or {}
    local mode = type(p.mode) == "string" and p.mode or "raise"
    local baseRgb = MODE_COLORS[mode] or WorldOverlay.PALETTE.neutral
    if type(p.colorRgb) == "number" then
        baseRgb = bit32.band(math.floor(p.colorRgb), 0x00FFFFFF)
    end
    local radius = clamp(type(p.radiusMeters) == "number" and p.radiusMeters or 64, 2, 512)
    local hardness = clamp(type(p.hardness) == "number" and p.hardness or 0.35, 0, 1)
    local strength = clamp(type(p.strength) == "number" and p.strength or 2.5, 0.05, MAX_STRENGTH_METERS)
    local defOuterA, defInnerA, defFillA = defaultAlphas(strength)

    local outerColor = type(p.outlineColor) == "number" and p.outlineColor or WorldOverlay.argb(defOuterA, baseRgb)
    local fillColor = type(p.fillColor) == "number" and p.fillColor or WorldOverlay.argb(defFillA, baseRgb)
    local innerColor = type(p.innerOutlineColor) == "number" and p.innerOutlineColor
        or WorldOverlay.argb(defInnerA, WorldOverlay.lighten(baseRgb, 0.45))

    local outlineW = (type(p.outlineWidthMeters) == "number" and p.outlineWidthMeters > 0)
        and clamp(p.outlineWidthMeters, 0.25, 32)
        or clamp(radius * 0.065, 1.2, 6.0)
    outlineW = math.min(outlineW, radius * 0.9)
    local fillOuterR = math.max(0.2, radius - outlineW * 0.5)
    local innerR = radius * hardness

    local primitives = {}
    if bit32.rshift(fillColor, 24) > 0 then
        local fadeZero = bit32.band(fillColor, 0x00FFFFFF)
        if hardness > 0.05 and innerR > 0.25 and innerR < fillOuterR then
            primitives[#primitives + 1] = WorldOverlay.disc(innerR, fillColor, fillColor, { liftMeters = 0.35 })
            primitives[#primitives + 1] = WorldOverlay.annulus({
                innerRadius = innerR,
                outerRadius = fillOuterR,
                colorInner = fillColor,
                colorOuter = fadeZero,
                liftMeters = 0.35,
            })
        else
            primitives[#primitives + 1] = WorldOverlay.disc(fillOuterR, fillColor, fadeZero, { liftMeters = 0.35 })
        end
    end

    primitives[#primitives + 1] = WorldOverlay.ring(radius, outlineW, outerColor, { liftMeters = 0.39 })

    if hardness > 0.05 and innerR > 1.5 then
        local innerW = math.min(clamp(outlineW * 0.5, 0.4, 2.0), innerR * 0.5)
        primitives[#primitives + 1] = WorldOverlay.ring(innerR, innerW, innerColor, { liftMeters = 0.41 })
    end

    if p.showCenterDot ~= false then
        local dotSize = clamp(radius * 0.045, 0.9, 3.0)
        local dotColor = WorldOverlay.argb(235, WorldOverlay.lighten(baseRgb, 0.7))
        primitives[#primitives + 1] = WorldOverlay.diamond(dotSize, dotColor, { liftMeters = 0.45 })
    end

    return {
        anchor = "cursor",
        visible = true,
        primitives = primitives,
    }
end

--[[ @summary Update the terrain brush preview using the generic worldOverlay service. ]]
exports.setPreview = function(worldOverlay, params, layerId)
    if type(worldOverlay) ~= "table" or type(worldOverlay.setLayer) ~= "function" then
        return false, "WORLD_OVERLAY_UNAVAILABLE"
    end
    local id = layerId or DEFAULT_PREVIEW_LAYER_ID
    if type(params) ~= "table" or params.active == false then
        if type(worldOverlay.clearLayer) == "function" then
            pcall(worldOverlay.clearLayer, id)
        end
        return true
    end
    local ok, err = worldOverlay.setLayer(id, exports.buildPreviewLayer(params))
    return ok, err
end

--[[ @summary Hide the terrain brush preview layer. ]]
exports.clearPreview = function(worldOverlay, layerId)
    if type(worldOverlay) ~= "table" or type(worldOverlay.clearLayer) ~= "function" then
        return false
    end
    pcall(worldOverlay.clearLayer, layerId or DEFAULT_PREVIEW_LAYER_ID)
    return true
end

exports.CURVES = CURVES

return table.freeze(exports)
