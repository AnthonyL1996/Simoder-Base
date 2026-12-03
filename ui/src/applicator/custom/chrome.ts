/**
 * Launcher-style window chrome (`WindowControls` `Close-Button_Tab.png` tray and pinned `AppBar`)
 * for `Simoder-Base` `Custom.*` suite (strict ES5 compatible).
 */

import type { PatchEventWriter } from "../patch-events";
import { renderCustomRoundButtonNode } from "./buttons";
import { attachScalableImageStates } from "./drawable";

const WINDOW_TAB_IMAGES: string[] = [
    "Graphics/Launcher/Close-Button_Tab.png",
];

/**
 * Render the Launcher `Close-Button_Tab.png` window controls tray (`kind: "custom_window_controls"`).
 * At `N = 2` (`Minimize` + `Close`) with `22px` buttons, width is `106×33` (1:1 Vanilla).
 * With `Maximize/Restore` (`N = 3`), width scales cleanly via 9-slice to `133×33`.
 */
export function renderCustomWindowControlsNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const btnSize = typeof node.buttonSize === "number" && node.buttonSize > 0 ? Math.round(node.buttonSize) : 22;
    const gap = Math.max(3, Math.round(btnSize * 0.22));
    const leftPad = Math.round(btnSize * 1.82);
    const rightPad = Math.round(btnSize * 0.77);
    const trayH = typeof node.height === "number" && node.height > 0 ? Math.round(node.height) : Math.round(btnSize * 1.5);

    const winHost = typeof window !== "undefined" ? (window as any).__simoderWindowHost : null;
    const isMaximized = node.maximized === true || (winHost && typeof winHost.isMaximized === "function" && winHost.isMaximized() === true);

    const buttonEls: HTMLElement[] = [];
    const explicitChildren = Array.isArray(node.children) ? node.children : [];
    if (explicitChildren.length > 0) {
        for (let i = 0; i < explicitChildren.length; i += 1) {
            buttonEls.push(renderChild(explicitChildren[i]));
        }
    } else {
        if (node.minimizable !== false) {
            buttonEls.push(renderCustomRoundButtonNode(host, doc, patchId, {
                id: node.minimizeId || "window_minimize",
                action: node.minimizeAction || "minimize",
                icon: "minimize",
                width: btnSize,
                height: btnSize,
                tooltip: node.minimizeTooltip || "Minimize",
            }, renderChild, pushEvent));
        }
        if (node.maximizable === true) {
            buttonEls.push(renderCustomRoundButtonNode(host, doc, patchId, {
                id: node.maximizeId || "window_maximize",
                action: node.maximizeAction || "maximize",
                icon: isMaximized ? "restore" : "maximize",
                width: btnSize,
                height: btnSize,
                nativeMaximize: node.nativeMaximize !== false,
                tooltip: isMaximized ? (node.restoreTooltip || "Restore") : (node.maximizeTooltip || "Maximize"),
            }, renderChild, pushEvent));
        }
        if (node.closable !== false) {
            buttonEls.push(renderCustomRoundButtonNode(host, doc, patchId, {
                id: node.closeId || "window_close",
                action: node.closeAction || "close",
                icon: "close",
                width: btnSize,
                height: btnSize,
                tooltip: node.closeTooltip || "Close",
            }, renderChild, pushEvent));
        }
    }

    const count = Math.max(1, buttonEls.length);
    const autoW = leftPad + count * btnSize + (count - 1) * gap + rightPad;
    const trayW = typeof node.width === "number" && node.width > 0 ? Math.round(node.width) : autoW;

    const tray = doc.createElement("div");
    tray.className = "simoder-window-controls-tray";
    if (tray.style) {
        tray.style.position = node.inline === true ? "relative" : "absolute";
        if (node.inline !== true) {
            tray.style.top = "0px";
            tray.style.right = "0px";
        }
        tray.style.display = node.inline === true ? "inline-block" : "block";
        tray.style.width = trayW + "px";
        tray.style.height = trayH + "px";
        tray.style.boxSizing = "border-box";
    }

    attachScalableImageStates(doc, tray, {
        states: WINDOW_TAB_IMAGES,
        baselineWidth: 106,
        baselineHeight: 33,
        targetWidth: trayW,
        targetHeight: trayH,
        insets: { top: 6, right: 12, bottom: 8, left: 34 },
        interactive: false,
        host: host,
    });

    const btnTop = Math.max(2, Math.round((trayH - btnSize) / 2));
    for (let i = 0; i < buttonEls.length; i += 1) {
        const btn = buttonEls[i];
        if (btn && btn.style) {
            btn.style.position = "absolute";
            btn.style.top = btnTop + "px";
            btn.style.left = (leftPad + i * (btnSize + gap)) + "px";
            btn.style.right = "auto";
            btn.style.zIndex = "3";
        }
        tray.appendChild(btn);
    }

    return tray;
}

/**
 * Render a pinned full-width Launcher-style `AppBar` (`kind: "custom_app_bar"` / `"app_bar"`).
 * Supports native window dragging, `dblclick` maximize/restore, integrated toolbar, and
 * top-right `Close-Button_Tab.png` window controls.
 */
export function renderCustomAppBarNode(
    host: any,
    doc: Document,
    patchId: string,
    node: any,
    renderChild: (childNode: any) => HTMLElement,
    pushEvent: PatchEventWriter
): HTMLElement {
    const bar = doc.createElement("div");
    bar.className = "simoder-custom-appbar Panel_Header simoder-sharp-header";

    const dragTargetId = String(node.dragTarget || node.titleId || (node.id ? node.id + "_drag" : "appbar_drag_target"));
    const topStrip = doc.createElement("div");
    topStrip.className = "simoder-custom-appbar-top";
    topStrip.id = dragTargetId;
    if (topStrip.setAttribute) {
        topStrip.setAttribute("data-simoder-target", dragTargetId);
    }

    const titleSpan = doc.createElement("span");
    titleSpan.className = "simoder-custom-appbar-title textRegionHeader";
    titleSpan.textContent = String(node.title || node.label || "");
    topStrip.appendChild(titleSpan);

    topStrip.onmousedown = function (e: any) {
        if (e && e.defaultPrevented) {
            return;
        }
        const tgt = e ? (e.target || e.srcElement) : null;
        if (tgt && tgt.closest && tgt.closest("button,input,select,textarea,[role='button'],.simoder-window-controls-tray")) {
            return;
        }
        const wh = typeof window !== "undefined" ? (window as any).__simoderWindowHost : null;
        if (wh && typeof wh.drag === "function") {
            wh.drag();
        } else if (wh && typeof wh.dragWindow === "function") {
            wh.dragWindow();
        }
    };
    topStrip.ondblclick = function (e: any) {
        if (e && e.defaultPrevented) {
            return;
        }
        const tgt = e ? (e.target || e.srcElement) : null;
        if (tgt && tgt.closest && tgt.closest("button,input,select,textarea,[role='button'],.simoder-window-controls-tray")) {
            return;
        }
        const wh = typeof window !== "undefined" ? (window as any).__simoderWindowHost : null;
        if (wh && typeof wh.toggleMaximize === "function") {
            wh.toggleMaximize();
        }
        if (node.maximizeAction) {
            pushEvent(host, patchId, node.maximizeAction, dragTargetId, null);
        }
    };

    bar.appendChild(topStrip);

    const wcSpec = node.windowControls && typeof node.windowControls === "object"
        ? node.windowControls
        : (node.closable !== false || node.minimizable || node.maximizable
            ? {
                minimizable: node.minimizable !== false,
                maximizable: node.maximizable === true,
                maximized: node.maximized === true,
                closable: node.closable !== false,
                minimizeId: node.minimizeId,
                minimizeAction: node.minimizeAction,
                maximizeId: node.maximizeId,
                maximizeAction: node.maximizeAction,
                closeId: node.closeId,
                closeAction: node.closeAction,
            }
            : null);

    if (wcSpec) {
        const controls = renderCustomWindowControlsNode(host, doc, patchId, wcSpec, renderChild, pushEvent);
        bar.appendChild(controls);
    }

    const toolbarNodes = Array.isArray(node.toolbar) ? node.toolbar : (Array.isArray(node.children) ? node.children : []);
    if (toolbarNodes.length > 0) {
        const tb = doc.createElement("div");
        tb.className = "simoder-custom-appbar-toolbar";
        for (let i = 0; i < toolbarNodes.length; i += 1) {
            tb.appendChild(renderChild(toolbarNodes[i]));
        }
        bar.appendChild(tb);
    }

    return bar;
}
