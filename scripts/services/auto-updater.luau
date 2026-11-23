--!strict
--[=[
    @summary AutoUpdater service for Simoder-Base.
    Manages update checking, candidate caching, download, extraction,
    and triggering hot-reloading or manual install dialogues.
]=]

local Provider = require("@simoder.base/lib/updater/provider.luau")
local GitHubProvider = require("@simoder.base/lib/updater/github-provider.luau")

local exports = {}

exports.create = function(host: any)
    local hostNet = (type(host) == "table" and type(host.net) == "table") and host.net or nil
    local hostMods = (type(host) == "table" and type(host.mods) == "table") and host.mods or nil
    local hostSys = (type(host) == "table" and type(host.system) == "table") and host.system or nil

    local providers = {
        github = GitHubProvider.new(),
    }

    local updateState: { [string]: Provider.UpdateCheckResult } = {}
    local isChecking = false
    local lastCheckTime = 0

    local function getDescriptorForMod(modItem: any): Provider.ModUpdateDescriptor?
        if type(modItem) ~= "table" then return nil end
        local id = tostring(modItem.id or "")
        local version = tostring(modItem.version or "0.1.0")

        if id == "simoder.base" or id == "base" then
            return {
                id = "simoder.base",
                version = version,
                provider = "github",
                repository = "SimCity13-Modders/Simoder-Base",
                channel = "release",
                isNative = false,
                isCore = false,
            }
        elseif id == "simoder" or id == "core" then
            return {
                id = "simoder",
                version = version,
                provider = "github",
                repository = "SimCity13-Modders/Simoder",
                channel = "release",
                isNative = true,
                isCore = true,
            }
        end

        local repo = modItem.repository or (type(modItem.update) == "table" and modItem.update.repository)
        if repo and #repo > 0 then
            local provName = (type(modItem.update) == "table" and modItem.update.provider) or "github"
            local chan: Provider.UpdateChannel = (type(modItem.update) == "table" and modItem.update.channel == "commit") and "commit" or "release"
            return {
                id = id,
                version = version,
                provider = provName,
                repository = repo,
                channel = chan,
                branch = (type(modItem.update) == "table" and modItem.update.branch) or "main",
                isNative = modItem.isNative == true,
                isCore = false,
            }
        end

        return nil
    end

    local function checkAll(modList: { any })
        if isChecking then return end
        isChecking = true

        local targets: { Provider.ModUpdateDescriptor } = {
            {
                id = "simoder.base",
                version = "0.2.0",
                provider = "github",
                repository = "SimCity13-Modders/Simoder-Base",
                channel = "release",
                isNative = false,
            },
            {
                id = "simoder",
                version = "0.2.0",
                provider = "github",
                repository = "SimCity13-Modders/Simoder",
                channel = "release",
                isNative = true,
                isCore = true,
            },
        }

        if type(modList) == "table" then
            for _, item in ipairs(modList) do
                local desc = getDescriptorForMod(item)
                if desc then
                    table.insert(targets, desc)
                end
            end
        end

        for _, target in ipairs(targets) do
            local prov = providers[target.provider or "github"]
            if prov then
                local res = prov:check(target, hostNet)
                updateState[target.id] = res
            end
        end

        isChecking = false
        lastCheckTime = os.time()
    end

    local function getUpdate(modId: string): Provider.UpdateCheckResult?
        return updateState[modId]
    end

    local function hasAnyUpdate(): boolean
        for _, u in pairs(updateState) do
            if u.hasUpdate then return true end
        end
        return false
    end

    local function countUpdates(): number
        local count = 0
        for _, u in pairs(updateState) do
            if u.hasUpdate then count += 1 end
        end
        return count
    end

    local function performUpdate(modId: string, downloadUrl: string, targetDir: string): (boolean, string?)
        if not hostNet or type(hostNet.downloadFile) ~= "function" then
            return false, "Network download service unavailable"
        end
        if not hostMods or type(hostMods.extractZip) ~= "function" then
            return false, "Archive extraction service unavailable"
        end

        local tempZip = targetDir .. ".download.zip"
        local dlRes = hostNet.downloadFile(downloadUrl, tempZip)
        if type(dlRes) ~= "table" or dlRes.ok ~= true then
            return false, tostring((dlRes and dlRes.error) or "Download failed")
        end

        local extRes = hostMods.extractZip(tempZip, targetDir)
        if type(extRes) ~= "table" or extRes.ok ~= true then
            return false, tostring((extRes and extRes.error) or "Extraction failed")
        end

        -- Clear update flag on success.
        if updateState[modId] then
            updateState[modId].hasUpdate = false
            updateState[modId].currentVersion = updateState[modId].latestVersion
        end

        return true, nil
    end

    local function openManualInstallUrl(url: string)
        if hostSys and type(hostSys.openUrl) == "function" then
            hostSys.openUrl(url)
        end
    end

    return {
        checkAll = checkAll,
        getUpdate = getUpdate,
        hasAnyUpdate = hasAnyUpdate,
        countUpdates = countUpdates,
        performUpdate = performUpdate,
        openManualInstallUrl = openManualInstallUrl,
    }
end

return exports
