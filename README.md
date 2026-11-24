# Simoder-Base

[![Download Latest (Nightly)](https://img.shields.io/github/last-commit/SimCity13-Modders/Simoder-Base/main?label=Download%20latest%20(nightly)&logo=github)](https://github.com/SimCity13-Modders/Simoder-Base/archive/refs/heads/main.zip)
[![Download Latest Release](https://img.shields.io/github/v/release/SimCity13-Modders/Simoder-Base?label=Download%20latest%20release&logo=github)](https://github.com/SimCity13-Modders/Simoder-Base/releases/latest)
[![Star](https://img.shields.io/github/stars/SimCity13-Modders/Simoder-Base?style=social)](https://github.com/SimCity13-Modders/Simoder-Base/stargazers)

**Simoder-Base** (`simoder.base`) is the required, MIT-licensed pure-Luau semantic layer and declarative UI composition package for **Simoder**. It provides the in-game **Mods**, **Native DLL / Dev UI Trust**, **Region Mods**, and **Keybinds** UI, along with the shared `UiKit` and lifecycle/task abstractions used by sandboxed mods. No EA source code or game assets are included.

## Dependencies & Requirements

- **Runtime**: [Simoder](https://github.com/SimCity13-Modders/Simoder) (`d3d9.dll` placed beside `SimCity.exe`)
- **End users**: No Rust, Node.js, or Luau build toolchain required — `Simoder-Base` runs directly inside Simoder's embedded sandboxed Luau VM.

## Installation

1. Install [Simoder](https://github.com/SimCity13-Modders/Simoder) (`d3d9.dll`) into `<SimCity Install>\SimCity\`.
2. Download `Simoder-Base` from the **Release** or **Nightly** badge above (or clone this repository).
3. Copy the contents into `<SimCity Install>\mods\simoder.base\` so that `mod.toml`, `scripts/`, and `ui/` live directly inside `mods\simoder.base\`:

```text
<SimCity Install>/
  mods/
    simoder.base/
      mod.toml
      package-files.json
      scripts/
      ui/
```

4. Launch SimCity. Simoder validates and boots `simoder.base` automatically on startup (with live hot-reload support when editing scripts or `ui/applicator.js`).

---

## Architecture & Included Services

- **Deterministic DAG Startup (`scripts/lib/dag.luau`)**: Boots critical core services (`values`, `tasks`, `lifecycle`, `registry`, `runtime-manager`) followed by UI services (`ui-manager`, `auto-updater`, `mods-ui`) with clean reverse shutdown.
- **Declarative UI Composition (`ui/applicator.js`, `scripts/lib/ui-kit.luau`)**: Strict-ES5 `EAWebKit` DOM reconciler supporting modals, tabs, search bars, badges, toggles, keybind capture buttons, and multi-mod slot composition (`launcher.menu`, `main.menu`, `ingame.options`, `region.actions`, `modal.overlay`).
- **Mods & Trust UI (`scripts/services/mods-ui.luau`, `scripts/services/mods-ui-keybinds.luau`)**: Unified in-game manager for authoring mods, per-region mod overrides, SHA-256 trust consent for Native `.dll` and `dev_ui` overlays, and global/mod keybind rebinding.
- **Sandboxed Mod Facade (`api.ui`, `api.game`)**: Third-party Luau mods receive frozen, capability-scoped APIs (`ui` slot patches, `api.game.setSkipIntro(enabled)`) and inspectable permissions (`base.permissions.query(name)`), without access to privileged host internals.

## Documentation & Packaging

- [docs/DAG.md](docs/DAG.md) — Deterministic service startup and teardown contract
- [docs/SERVICES.md](docs/SERVICES.md) — Internal service boundaries, `host.keybinds`, and `api.game` facade
- [docs/UI_KIT.md](docs/UI_KIT.md) — Declarative `UiKit` components and JSX/TSX runtime definitions (`ui/jsx-runtime.d.ts`)
- [docs/PACKAGING.md](docs/PACKAGING.md) — Deterministic offline USTAR packaging via `simoder-base-packager` in [Simoder-DevTools](https://github.com/SimCity13-Modders/Simoder-DevTools)
