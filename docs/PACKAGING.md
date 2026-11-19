# Offline Base artifact candidates

The Windows developer tool `tools/package_base.py` produces a deterministic,
unapproved Base archive candidate. Python is a developer build prerequisite;
the runtime and end users do not need it. The tool never downloads, installs,
updates Core selection, grants permissions or modifies an installed Base.

From a prepared checkout, choose an existing ordinary local staging parent and
a fresh immediate child name:

```powershell
python -I tools/package_base.py --source C:\work\Simoder-Base --output C:\stage\base-candidate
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

`tests/test_package_base.py` exercises the real Windows builder, ordinary
writer conflict, hardlinks, actual junction rejection and an actual
post-enumeration junction race. It preserves its private result tree and invokes
the actual Core `Snapshot::Capture` roundtrip executable against independently
selected native pins, not generated provenance. It also checks determinism,
license preservation, unknown selectors, no-overwrite, foreign maps and altered
archive bytes. These are source/package checks; they do not qualify installation,
updates, uninstall, recovery, Base VM startup, a game or a real MCP client.
