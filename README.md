# Simoder Base

MIT-licensed, project-authored Luau semantic-layer source package. No EA source or game assets are included. The native DLL owns execution, identity, memory limits and authority; this package cannot grant permissions or manufacture readiness.

## U3e implementation scope

The critical services `values`, `tasks`, `lifecycle`, `registry` and `runtime-manager` now initialize through the actual deterministic DAG. Each requires explicit private native capabilities; an ordinary mod VM or missing primitive causes startup failure. The native host must independently qualify the real service references and issue its epoch-bound readiness lease. A Lua service table or successful `onEnable` alone is not readiness or authority. Installation/download integration and public SDK promotion remain separate acceptance units.

The manifest reuses `simoder.authoring` schema version 2: Luau source, 8 MiB VM declaration and 2 ms callback budget. The host must independently validate the reserved `simoder.base` identity, content pin, version and execution lane. A matching textual ID alone is never privileged.

`scripts/lib/dag.luau` implements bounded deterministic startup, explicit dependency injection and best-effort reverse cleanup. See [DAG contract](docs/DAG.md). `tests/runner.luau` is synthetic fixture source for the isolated Core test host; the host maps it to `scripts/init.luau` alongside the actual library. It is not included in production startup. The test host may use the existing 20 ms maximum callback budget for this combined adversarial battery; the production manifest remains 2 ms.

No standalone executable, network server, compiler download, global service locator or MCP dependency is introduced here. SDK promotion follows actual service conformance, separately.

See [service contract](docs/SERVICES.md) for internal calls. `tests/services.luau` exercises actual service modules using synthetic primitive doubles; it does not prove native authority, execution-lane, quota or cross-VM correctness. Those require the separate Core integration host and evidence.

Ordinary mods can inspect selected versus effective named rights through
`base.permissions.query(name)`, including a nonauthorizing restricted-mode view
before activation. See the [permission query contract](docs/SERVICES.md).


## Offline artifact candidates

The offline developer packager (`simoder-base-packager` in `Simoder-DevTools`) produces deterministic USTAR candidates
from the explicit `package-files.json` membership. It never installs, downloads or
turns generated provenance into native runtime trust. See [offline packaging](docs/PACKAGING.md)
for the bounded profile, ordinary-source checks, fresh output and actual Core
reader roundtrip tests (`simoder-base-reader` and `cargo test --workspace` inside `Simoder-DevTools`). End users do not need a build toolchain; `Simoder-Base` itself is pure Luau.


## Catalogue contract 2

Base 0.2.0-alpha requires the private native registry descriptors call to return
contract marker 2 as its second result. Missing or mismatched markers fail startup;
there is no implicit legacy fallback. The frozen registry exposes
`catalogueContract = 2` as metadata only. Native Core separately validates selected
Base content, generation, actual services and the genuine runtime source.
The marker cannot grant readiness or permissions.

The native SDK metadata constants live in `Native/catalogue_v2.h`. The reserved
`base.catalogue.snapshot` operation still requires actual current runtime.observe
authority and the existing Root4 task/result/disclosure lifecycle. It does not
invoke registered providers. This source change alone does not establish dynamic
provider registration, tool backend parity or installed-client qualification.
