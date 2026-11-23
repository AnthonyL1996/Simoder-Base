--!strict
--[=[
    Abstract update provider definition for Simoder-Base AutoUpdate.
    Providers inspect mod manifests, query remote sources (GitHub releases, commits, custom APIs),
    and return normalized update candidates.
]=]

export type UpdateChannel = "release" | "commit"

export type UpdateCheckResult = {
    hasUpdate: boolean,
    currentVersion: string,
    latestVersion: string,
    channel: UpdateChannel,
    downloadUrl: string?,
    releaseNotes: string?,
    htmlUrl: string?,
    error: string?,
}

export type ModUpdateDescriptor = {
    id: string,
    version: string,
    provider: string?,
    repository: string?,
    channel: UpdateChannel?,
    branch: string?,
    isNative: boolean?,
    isCore: boolean?,
}

local Provider = {}
Provider.__index = Provider

function Provider.new(name: string)
    local self = setmetatable({
        name = name,
    }, Provider)
    return self
end

function Provider:check(modDesc: ModUpdateDescriptor, hostNet: any): UpdateCheckResult
    return {
        hasUpdate = false,
        currentVersion = modDesc.version,
        latestVersion = modDesc.version,
        channel = modDesc.channel or "release",
        error = "Not implemented in base provider",
    }
end

return Provider
