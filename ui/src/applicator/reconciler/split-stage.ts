/**
 * EAWebKit-2011-safe `SplitView` (NavigationDrawer + Workspace) and `PreviewStage`
 * (`ShadowRoot` isolation in external `AppWindow`s, direct container in EAWebKit).
 */

import stylesCss from "../styles.css";

export function renderSplitViewNode(
    doc: Document,
    node: any,
    renderChild: (childNode: any) => HTMLElement
): HTMLElement {
    const collapsed = node && node.checked === true;
    const drawerW = typeof node?.width === "number" && node.width > 120 ? node.width : 240;

    const root = doc.createElement("div");
    root.className = "simoder-split-view" + (collapsed ? " simoder-split-collapsed" : "");

    const drawerWrap = doc.createElement("div");
    drawerWrap.className = "simoder-split-drawer-wrap";
    if (drawerWrap.style) {
        drawerWrap.style.width = drawerW + "px";
        drawerWrap.style.display = collapsed ? "none" : "block";
    }

    const contentWrap = doc.createElement("div");
    contentWrap.className = "simoder-split-content-wrap";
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
        ? "simoder-preview-stage simoder-preview-stage-dark"
        : (tone === "grid" ? "simoder-preview-stage simoder-preview-stage-grid" : "simoder-preview-stage simoder-preview-stage-light");

    const hostEl = doc.createElement("div");
    hostEl.className = stageCls;

    const children = (node && node.children) || [];
    const canShadow = typeof (hostEl as any).attachShadow === "function" &&
        typeof window !== "undefined" && (window as any).__simoderMockPhase === "app.window";

    if (canShadow) {
        const shadow = (hostEl as any).attachShadow({ mode: "open" });
        const gameLink = doc.createElement("link") as HTMLLinkElement;
        gameLink.rel = "stylesheet";
        gameLink.href = "/game/css/bundle.css";
        shadow.appendChild(gameLink);

        const styleEl = doc.createElement("style");
        styleEl.textContent = stylesCss;
        shadow.appendChild(styleEl);

        const inner = doc.createElement("div");
        inner.className = "simoder-shadow-stage";
        if (inner.style) {
            inner.style.color = "#000000";
            inner.style.fontFamily = "EAAGSimCityStdBk, Arial, Helvetica, sans-serif";
            inner.style.fontSize = "16px";
            inner.style.lineHeight = "normal";
        }
        for (let i = 0; i < children.length; i += 1) {
            inner.appendChild(renderChild(children[i]));
        }
        shadow.appendChild(inner);
    } else {
        for (let i = 0; i < children.length; i += 1) {
            hostEl.appendChild(renderChild(children[i]));
        }
    }

    return hostEl;
}
