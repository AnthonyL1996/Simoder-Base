# Simoder Base

MIT-licensed, project-authored Luau semantic-layer source package. No EA source or game assets are included. The native DLL owns execution, identity, memory limits and authority; this package cannot grant permissions or manufacture readiness.

## U3d status

This is infrastructure, **not an installable ready base release**. The real critical services `values`, `tasks`, `lifecycle`, `registry` and `runtime-manager` belong to U3e. `scripts/init.luau` deliberately fails with `BASE_DAG_REQUIRED_MISSING:lifecycle` before any service effect. There are no substitute services or readiness switches. Installation/download integration is a later acceptance unit.

The manifest reuses `simoder.authoring` schema version 2: Luau source, 8 MiB VM declaration and 2 ms callback budget. The host must independently validate the reserved `simoder.base` identity, content pin, version and execution lane. A matching textual ID alone is never privileged.

`scripts/lib/dag.luau` implements bounded deterministic startup, explicit dependency injection and best-effort reverse cleanup. See [DAG contract](docs/DAG.md). `tests/runner.luau` is synthetic fixture source for the isolated Core test host; the host maps it to `scripts/init.luau` alongside the actual library. It is not included in production startup. The test host may use the existing 20 ms maximum callback budget for this combined adversarial battery; the production manifest remains 2 ms.

No standalone executable, network server, compiler download, global service locator or MCP dependency is introduced here. SDK promotion follows actual service conformance, separately.
