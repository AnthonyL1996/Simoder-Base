# Private critical services

The graph is `values -> tasks/lifecycle -> registry -> runtime-manager`. The
runtime manager is installed once as `runtime` into the registry's private bounded
manager dictionary. Graph startup snapshots metadata before effects and reverses
successful starts on critical failure. Native generation retirement owns pending
callbacks, suspended coroutine references, task retention and readiness revocation.
The Luau `stop` methods close semantic admission; they never destroy native work.

This is an internal host contract, not a published SDK. Methods use dot calls.
Only the dedicated pinned base VM receives the host capability table
`__simoder_base`. Its native functions enforce actual origin, generation, epochs,
readiness and resource limits. No Lua argument naming a mod creates authority.

The host compiles the pinned `scripts/lib/facade.luau` and its pinned dependencies
for each isolated mod VM. Its `create(host)` factory receives only that VM's
native-bound presentation capabilities. Mod-local values/request/run/snapshot/
subscribe/descriptors do not receive the base registry or service objects.
`scripts/lib/task-facade.luau` is shared source for base and mod-local task
presentation, so callback filtering and await forwarding have one implementation.
No closures or tables are moved between independent VM global states.
`base.permissions.query(name)` returns a frozen mod-local permission view with
`available`, `selected`, `granted`, `effective` and `restricted` booleans. The closed names are
`game.read`, `game.write`, `runtime.observe`, `runtime.mutate`, `filesystem.read`
and `filesystem.write`; unknown names return `nil, "UnsupportedCapability"`.
`selected` and `available` describe whether the capability is declared/present for the mod;
`granted` describes the exact selected approval, while `effective` additionally
requires current publication, non-restricted mode and native readiness. During approved entry/onEnable
the view may be available/selected and granted with `effective = false` and `restricted = true`: this exposes only
scalar restricted-mode metadata and permits no live-world read or mutation.
Pending, revoked, expired, foreign or unavailable sources return an ungranted/unavailable view or a sanitized denial (`"Revoked"`, `"Expired"`, `"Denied"`).
The view is not a reusable permission token; native APIs revalidate authority at
every actual effect and delivery. Feature discovery through `simoder.hasCapability`
keeps its separate meaning of API presence.
`run(callback)` asks the native host to schedule a registered coroutine on a later
turn; ordinary coroutine creation cannot replace that admission path.

| Service | Responsibility |
| --- | --- |
| `values.validate(wire, schema)` and `values.wire(value)` | Forward to the single native strict codec; no JSON parser or integer-to-double conversion in Luau. Native values preserve exact 64-bit tags, null, lists, maps and untrusted reference syntax. |
| `tasks.wrap(handle)` | Produce frozen `poll`, `cancel`, `onCompleted`, `onFailed`, `await` presentation closures over the same opaque native record. No terminal-state cache or second task is created. |
| `lifecycle.snapshot()` / `subscribe(callback)` | Forward current copied publication and atomic initial-then-ordered subscription to native origin-bound primitives. Native checks epochs and generations. |
| `registry.descriptors()` / `resolve(id)` | Snapshot and freeze a bounded reviewed catalog requiring exact `catalogueContract = 2`. Discovery is not a grant. Unknown methods remain unavailable. |
| `registry.install(id, manager)` / `manager(id)` | Own one bounded dictionary of authored singleton managers. This private object is never injected into other mod VMs. |
| `runtime-manager.dispatch(method, value, invocation)` | Resolve the declared task method then forward the existing unforgeable native invocation and reserved task. It does not enqueue a second task or replace the originating mod identity. |
| `runtime-manager.observeSession(task, expectedGeneration, lease)` | Retain and compose only the original Core-issued session observation for the current task and generation. Performs no Lua reconstruction or replay of game observations; fails closed on stale generation, revocation, stop, malformed records or payloads exceeding 1 MiB. Core issuer, MCP transport and game acceptance remain separate gates. |
| `host.keybinds` (`list`, `register`, `rebind`, `reset`) | Private host capability table exposed to `Simoder-Base`'s `mods-ui` service for reading registered keybind snapshots (including vanilla/mod conflict detection), registering descriptors, persisting user overrides (`keybinds.toon`), and resetting defaults. |
| `api.game.setSkipIntro(enabled)` | Sandboxed third-party Luau mod facade (`onEnable(api)`) controlling whether `Simoder-Base`'s EAWebKit applicator skips the startup intro movie; automatically revoked when the owning mod is disabled. |

`exports.services` becomes available to the private native host only after the
whole graph starts. Its service objects are frozen. The export is removed before
reverse shutdown; native host references must still be generation-fenced.

Task observation is native-deferred and at most once. Completion callbacks receive
the native immutable outcome record; failure callbacks receive failed/cancelled/
indeterminate outcomes or `nil, sanitized-denial` after an access check fails.
Retirement suppresses callbacks. `await` delegates to native coroutine registration
and yield validation; raw user-created coroutines do not become registered through
the wrapper. Cancellation is a request and never a rollback guarantee.

Descriptor fields are `id`, `kind`, `inputSchema`, `lane`, `context`, `capability`,
`maxResultBytes` and `postcondition`. Core reviews actual descriptors and checks
method schemas/lanes/authority. The Luau catalog imposes structural limits and
copies metadata; it cannot make an unqualified descriptor callable. Snapshot
methods are not silently dispatched as tasks. Runtime lifecycle reads use the
dedicated snapshot primitive. Production privileged operations remain unavailable
without their separately qualified authority provider; fixture methods belong only
to the test host.

No emergency crash hooks, stderr interception, report capture or new file writer
is introduced. Bounded native diagnostic codes and correlation remain the Core
boundary; arbitrary script messages are not claimed anonymous.
