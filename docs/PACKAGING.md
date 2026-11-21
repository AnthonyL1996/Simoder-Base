# Offline Base artifact candidates

The Rust developer tool `simoder-base-packager` (owned by `Simoder-DevTools/crates/simoder-base-packager`) produces a deterministic,
unapproved Base archive candidate from this pure-Luau repository. The runtime and end users do not need developer build tools.
The tool never downloads, installs, updates Core selection, grants permissions or modifies an installed Base.

From a prepared checkout, run from `Simoder-DevTools` and choose an existing ordinary local staging parent and
a fresh immediate child name:

```powershell
cargo run --release --bin simoder-base-packager -- --source C:\work\Simoder-Base --output C:\stage\base-candidate
cargo run --release --bin simoder-base-reader -- C:\stage\base-candidate\base.tar C:\stage\reader-receipt --source C:\work\Simoder-Base
```

`package-files.json` explicitly selects source membership and notice status.
It contains no trusted digest, key, URL or publisher approval. Unknown JSON
keys, duplicate decoded keys, folded duplicate names, traversal, streams,
noncanonical paths, unsupported file categories and unselected script files
are refused. Documentation, tests and developer tools are outside the payload.
The unchanged original `LICENSE` is the single notice member.

The finite profile matches the native archive reader: 3–65 regular members,
at most 4 MiB executable source, 64 KiB notice bytes and 8 MiB total archive.
Only `mod.toml`, canonical `scripts/**/*.luau` and `LICENSE` are admitted.
USTAR metadata is fixed to mode 0644, uid/gid/mtime zero, empty user/group names
and no links, devices, extended headers or compression. Captured files are
ordered by canonical name. Payload bytes are preserved without newline or
encoding normalization.

The source and staging ancestry are opened component by component from a fixed
drive directory. Each later open/create is relative to the actual retained
ordinary directory handle and uses no-reparse semantics. Opened source files
must be ordinary disk files with one link, matching actual final volume/path
and retained identity; source handles deny write/delete sharing through the
finite capture and output operation. Directory enumeration is by actual handle,
not by following absolute mutable names. This does **not** claim that holding
directory handles freezes reparse metadata or makes the namespace immortal.
The captured map is an observed source scan; runtime trust remains independent.

The output directory and its files use exclusive fresh creation. Existing
directories/files are not adopted or overwritten. A failure can leave private
partial output for inspection; the tool never recursively deletes evidence or
replays an unknown write. Successful output contains `base.tar` and
`base.provenance.json`. Provenance records exact emitted size/digest, each
captured member, notice status and selector digest, and is explicitly marked
`unapproved-build-candidate`. It contains no private source paths.

The provenance file is **not** an input to runtime trust. Promotion requires
independent selection/review of the exact artifact and complete native content
map. Core's `SelectedBaseDependency` must never be synthesized from this emitted
sidecar, an imported archive or current installed files. Official source URLs
and signed Beta publishing remain separate decisions.

`Simoder-DevTools/crates/simoder-base-packager/tests/base_tests.rs` exercises the real Windows builder,
Luau 0.654 VM execution of `tests/runner.luau` and `tests/services.luau`,
actual Core `Snapshot::Capture` roundtrip verification against independently
selected native pins (not generated provenance), determinism,
license preservation, unknown/duplicate selectors, no-overwrite, unselected script members,
traversal attempts, foreign maps and altered archive bytes.
These are source/package checks; they do not qualify installation,
updates, uninstall, recovery, Base VM startup in the game or a real MCP client.
