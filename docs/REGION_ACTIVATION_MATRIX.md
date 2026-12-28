# Region Mods Activation Matrix & Base Services

This document defines the activation rules enforced by `Simoder` (`#69` hybrid live hot-reload) and projected by `Simoder-Base`'s `regions` (`scripts/services/regions.luau`) and `mod-settings` (`scripts/services/mod-settings.luau`) services.

## Activation Matrix

| Change kind | Activation class (`activationClass(kind)`) | Runtime behavior |
| --- | --- | --- |
| `locale`, `text`, `icon`, `ui`, `script` | `hot` | Applied live during an active session (`applied-live` or `applied-live-session-safe`) without disturbing the loaded city's scalar profile. |
| `city-dimensions`, `environment-id`, `active-city-removed`, `eco-side`, `f0-side`, `physics-face`, `control-rt-side`, `layer-variant`, `raster-dimensions`, `region-environment`, `terrain`, `eco`, `routes` | `region-reload` | If no owned city is loaded, applied live (`applied-live`). If an owned city is currently loaded, the active city stays untouched in memory (zero silent `2048 m` degradation) and the update is staged as `pending-next-load` (`code = "REGION_RELOAD_PENDING_NEXT_LOAD"`) until city unload / return to menu / next city load (`promoted-on-next-load`). |
| `native-dll`, `engine-hook`, `startup-config` | `restart` | Requires restarting the game process. |
| Any unrecognized kind | `unknown` | Fail-closed classification; callers must not assume hot application. |

## Usage (`regions` service)

The `regions` service is strictly read-only per mod generation (`forMod(ownerModId, ownerModName, ownerGeneration)`): it never exposes global environment registration, slot allocation, or clear mutators.

```luau
local modRegions = services.regions.forMod("my.region_mod", "My Region", 1)
local profile = modRegions.getActiveProfile()
local status = modRegions.getReloadStatus()
local deposits = modRegions.getClaimDeposits("my-region", "alpha")
local unsubscribe = modRegions.onReloadStatusChanged(function(nextStatus)
    if nextStatus and nextStatus.state == "pending-next-load" then
        print(nextStatus.code, table.concat(nextStatus.changedFields, ","))
    end
end)
```

## Usage (`mod-settings` service)

The `mod-settings` service wraps host per-mod settings (`<installation>/simoder/mod-settings/<modId>/settings.toon`) with own-mod isolation (`forMod(ownerModId, ownerGeneration)`): a mod can never read or mutate another mod's settings.

```luau
local settings = services["mod-settings"].forMod("my.mod", 1)
local values, err = settings.getWithDefaults({ overlay = true, scale = 1.0 })
local merged, patchErr = settings.patch({ scale = 1.25 })
local unsubscribe = settings.onChanged(function(kind, snapshot)
    print(kind, snapshot.scale)
end)
```
