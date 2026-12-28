/**
 * EAWebKit-2011-safe `SplitView` (NavigationDrawer + Workspace) and `PreviewStage`
 * backed by SimCity `Panel_Background_AllRounded` and `Panel_Recessed_Background` surfaces.
 */

type SplitDrawerElement = HTMLElement & { hiddenScrollTop?: number };

/**
 * @summary Capture named SplitView drawer, content, and TreeTable scroll offsets before reconciliation.
 * @returns A function that restores the offsets on the newly mounted containers.
 */
export function preserveSplitDrawerScroll(doc: Document): () => void {
    const selectors = [
        { attr: "data-simoder-split-drawer", sel: "[data-simoder-split-drawer]" },
        { attr: "data-simoder-split-content", sel: "[data-simoder-split-content]" },
        { attr: "data-simoder-treetable-body", sel: "[data-simoder-treetable-body]" },
        { attr: "data-simoder-scroll-panel", sel: "[data-simoder-scroll-panel]" },
    ];
    const saved: Array<{ attr: string; sel: string; offsets: Record<string, number> }> = [];
    for (let s = 0; s < selectors.length; s += 1) {
        const entry = selectors[s];
        const offsets: Record<string, number> = Object.create(null);
        const nodes = doc.querySelectorAll<SplitDrawerElement>(entry.sel);
        for (let i = 0; i < nodes.length; i += 1) {
            const el = nodes[i];
            const key = el.getAttribute(entry.attr);
            if (!key) continue;
            offsets[key] = el.clientHeight > 0 ? el.scrollTop : (el.hiddenScrollTop || 0);
        }
        saved.push({ attr: entry.attr, sel: entry.sel, offsets: offsets });
    }

    return function () {
        for (let s = 0; s < saved.length; s += 1) {
            const entry = saved[s];
            const mounted = doc.querySelectorAll<SplitDrawerElement>(entry.sel);
            for (let i = 0; i < mounted.length; i += 1) {
                const el = mounted[i];
                const key = el.getAttribute(entry.attr);
                if (!key || entry.offsets[key] === undefined) continue;
                el.hiddenScrollTop = entry.offsets[key];
                if (el.clientHeight > 0) el.scrollTop = entry.offsets[key];
            }
        }
    };
}

/** @summary Render a SplitView with sharp Launcher surfaces and a drawer identified by its patch and node IDs. */
export function renderSplitViewNode(
    doc: Document,
    node: any,
    patchId: string,
    renderChild: (childNode: any) => HTMLElement
): HTMLElement {
    const collapsed = node && node.checked === true;
    const drawerW = typeof node?.width === "number" && node.width > 140 ? node.width : 280;

    const root = doc.createElement("div");
    root.className = "simoder-split-view Panel_Background_AllSharp simoder-sharp-surface" + (collapsed ? " simoder-split-collapsed" : "");
    if (root.style) {
        root.style.width = "100%";
        root.style.height = "100%";
    }

    const drawerWrap = doc.createElement("div");
    drawerWrap.className = "simoder-split-drawer-wrap Panel_Recessed_Background simoder-sharp-surface";
    if (node && node.id) {
        drawerWrap.setAttribute("data-simoder-split-drawer", JSON.stringify([patchId, node.id]));
    }
    if (drawerWrap.style) {
        drawerWrap.style.width = drawerW + "px";
        drawerWrap.style.display = collapsed ? "none" : "block";
    }

    const contentWrap = doc.createElement("div");
    contentWrap.className = "simoder-split-content-wrap Panel_Background_AllSharp simoder-sharp-surface";
    if (node && node.id) {
        contentWrap.setAttribute("data-simoder-split-content", JSON.stringify([patchId, node.id]));
    }
    if (contentWrap.style) {
        contentWrap.style.left = (collapsed ? 0 : drawerW) + "px";
    }

    const children = (node && node.children) || [];
    if (children[0]) {
        drawerWrap.appendChild(renderChild(children[0]));
    }
    if (children[1]) {
        contentWrap.appendChild(renderChild(children[1]));
    }
    for (let i = 2; i < children.length; i += 1) {
        contentWrap.appendChild(renderChild(children[i]));
    }

    root.appendChild(drawerWrap);
    root.appendChild(contentWrap);
    return root;
}

export function renderPreviewStageNode(
    doc: Document,
    node: any,
    renderChild: (childNode: any) => HTMLElement
): HTMLElement {
    const tone = node && typeof node.tone === "string" ? node.tone : "light";
    const stageCls = tone === "dark"
        ? "simoder-preview-stage Panel_Recessed_Background simoder-preview-stage-dark"
        : (tone === "contrast" || tone === "grid"
            ? "simoder-preview-stage Panel_Recessed_Background simoder-preview-stage-contrast"
            : "simoder-preview-stage BuildingRollover_Background_White");

    const hostEl = doc.createElement("div");
    hostEl.className = stageCls;

    const children = (node && node.children) || [];
    const inner = doc.createElement("div");
    inner.className = "simoder-stage-canvas";
    if (inner.style) {
        inner.style.position = "relative";
        inner.style.fontFamily = "EAAGSimCityStdBk, Arial, Helvetica, sans-serif";
    }
    for (let i = 0; i < children.length; i += 1) {
        inner.appendChild(renderChild(children[i]));
    }
    hostEl.appendChild(inner);

    return hostEl;
}
