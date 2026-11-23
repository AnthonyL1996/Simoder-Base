--!strict
--[=[
    GitHub Update Provider for Simoder-Base.
    Supports:
    - 'release' channel: queries `/releases/latest` and compares SemVer tags (e.g. `v1.2.0`).
    - 'commit' channel: queries `/commits/{branch}` and compares git commit SHA hashes.
]=]

local Provider = require("@simoder.base/lib/updater/provider.luau")

local GitHubProvider = setmetatable({}, { __index = Provider })
GitHubProvider.__index = GitHubProvider

local function parseSemVer(vStr: string): { major: number, minor: number, patch: number }
    local clean = string.gsub(vStr, "^[vV]", "")
    local maj, min, pat = string.match(clean, "^(%d+)%.(%d+)%.?(%d*)")
    return {
        major = tonumber(maj) or 0,
        minor = tonumber(min) or 0,
        patch = tonumber(pat) or 0,
    }
end

local function isSemVerNewer(currentStr: string, latestStr: string): boolean
    local c = parseSemVer(currentStr)
    local l = parseSemVer(latestStr)
    if l.major ~= c.major then
        return l.major > c.major
    end
    if l.minor ~= c.minor then
        return l.minor > c.minor
    end
    return l.patch > c.patch
end

function GitHubProvider.new()
    local self = setmetatable(Provider.new("github"), GitHubProvider)
    return self
end

function GitHubProvider:check(modDesc: Provider.ModUpdateDescriptor, hostNet: any): Provider.UpdateCheckResult
    local repo = modDesc.repository
    if not repo or #repo == 0 then
        return {
            hasUpdate = false,
            currentVersion = modDesc.version,
            latestVersion = modDesc.version,
            channel = modDesc.channel or "release",
            error = "Missing repository for GitHub provider",
        }
    end

    local channel: Provider.UpdateChannel = modDesc.channel or "release"

    if not hostNet or type(hostNet.getJson) ~= "function" then
        return {
            hasUpdate = false,
            currentVersion = modDesc.version,
            latestVersion = modDesc.version,
            channel = channel,
            error = "Host network capability unavailable",
        }
    end

    if channel == "commit" then
        local branch = modDesc.branch or "main"
        local url = string.format("https://api.github.com/repos/%s/commits/%s", repo, branch)
        local res = hostNet.getJson(url)
        if type(res) ~= "table" or res.ok ~= true or type(res.body) ~= "string" then
            return {
                hasUpdate = false,
                currentVersion = modDesc.version,
                latestVersion = modDesc.version,
                channel = channel,
                error = tostring((res and res.error) or "Failed querying GitHub commits"),
            }
        end

        local sha = string.match(res.body, '"sha"%s*:%s*"([a-f0-9]+)"')
        if not sha then
            return {
                hasUpdate = false,
                currentVersion = modDesc.version,
                latestVersion = modDesc.version,
                channel = channel,
                error = "Could not parse commit SHA from GitHub response",
            }
        end

        local shortSha = string.sub(sha, 1, 7)
        local currentClean = string.sub(modDesc.version, 1, 7)
        local hasUpdate = shortSha ~= currentClean
        local zipUrl = string.format("https://github.com/%s/archive/refs/heads/%s.zip", repo, branch)
        local htmlUrl = string.format("https://github.com/%s/commit/%s", repo, sha)

        return {
            hasUpdate = hasUpdate,
            currentVersion = modDesc.version,
            latestVersion = shortSha,
            channel = channel,
            downloadUrl = zipUrl,
            releaseNotes = "Latest commit: " .. shortSha,
            htmlUrl = htmlUrl,
        }
    else
        -- Release channel.
        local url = string.format("https://api.github.com/repos/%s/releases/latest", repo)
        local res = hostNet.getJson(url)
        if type(res) ~= "table" or res.ok ~= true or type(res.body) ~= "string" then
            return {
                hasUpdate = false,
                currentVersion = modDesc.version,
                latestVersion = modDesc.version,
                channel = channel,
                error = tostring((res and res.error) or "Failed querying GitHub releases"),
            }
        end

        local tag = string.match(res.body, '"tag_name"%s*:%s*"([^"]+)"')
        if not tag then
            return {
                hasUpdate = false,
                currentVersion = modDesc.version,
                latestVersion = modDesc.version,
                channel = channel,
                error = "Could not parse release tag from GitHub response",
            }
        end

        local cleanTag = string.gsub(tag, "^[vV]", "")
        local hasUpdate = isSemVerNewer(modDesc.version, cleanTag)
        local htmlUrl = string.match(res.body, '"html_url"%s*:%s*"([^"]+)"') or string.format("https://github.com/%s/releases/latest", repo)
        local zipUrl = string.match(res.body, '"browser_download_url"%s*:%s*"([^"]+%.zip)"')
        if not zipUrl then
            zipUrl = string.match(res.body, '"zipball_url"%s*:%s*"([^"]+)"')
        end
        if not zipUrl then
            zipUrl = string.format("https://github.com/%s/archive/refs/tags/%s.zip", repo, tag)
        end

        local bodySnippet = string.match(res.body, '"body"%s*:%s*"([^"]*)"') or ""

        return {
            hasUpdate = hasUpdate,
            currentVersion = modDesc.version,
            latestVersion = cleanTag,
            channel = channel,
            downloadUrl = zipUrl,
            releaseNotes = bodySnippet,
            htmlUrl = htmlUrl,
        }
    end
end

return GitHubProvider
