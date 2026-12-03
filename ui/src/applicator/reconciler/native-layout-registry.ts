/** @summary Manage private scrui registrations for dependencies of mounted game layouts. */
interface RegisteredLayout {
    source: string;
    key: string;
    tree: any;
    cache: Record<string, any>;
}

/** @summary Clone an original layout and redirect its dependency paths to private registrations. */
export function cloneMountLayout(host: any, manager: any, original: any): any {
    const registrations: RegisteredLayout[] = host.nativeLayoutRegistrations || (host.nativeLayoutRegistrations = []);
    const cache = manager && manager.mCachedLayouts;
    const layouts = host.gameLayouts;

    function clone(node: any): any {
        const tree = JSON.parse(JSON.stringify(node));
        rewrite(tree);
        return tree;
    }

    function rewrite(node: any): void {
        if (!node || typeof node !== "object") return;
        ["itemLayoutPath", "panelLayoutPath"].forEach(function (property) {
            const source = node[property];
            if (typeof source !== "string" || !cache || !layouts || !layouts[source]) return;
            let registration: RegisteredLayout | undefined;
            for (let i = 0; i < registrations.length; ++i) {
                if (registrations[i].source === source && registrations[i].cache === cache) {
                    registration = registrations[i];
                    break;
                }
            }
            if (!registration) {
                let key: string;
                do {
                    host.nativeLayoutSequence = (host.nativeLayoutSequence || 0) + 1;
                    key = "simoder/private/native-" + host.nativeLayoutSequence;
                } while (key in cache);
                registration = { source: source, key: key, tree: null, cache: cache };
                registrations.push(registration);
                registration.tree = clone(layouts[source]);
                cache[key] = registration.tree;
            }
            node[property] = registration.key;
        });
        const children = node.children || [];
        for (let i = 0; i < children.length; ++i) rewrite(children[i]);
    }

    return clone(original);
}

/** @summary Release only aliases still owned by the previous mount. */
export function releaseMountLayouts(host: any): void {
    const registrations: RegisteredLayout[] = host.nativeLayoutRegistrations || [];
    for (let i = 0; i < registrations.length; ++i) {
        const registration = registrations[i];
        if (registration.cache[registration.key] === registration.tree) {
            delete registration.cache[registration.key];
        }
    }
    host.nativeLayoutRegistrations = [];
}

/** @summary Show an inert diagnostic when an original scrui control cannot be mounted. */
export function nativeControlUnavailable(doc: Document, id: string, source: string, reason: string): HTMLElement {
    if (typeof console !== "undefined" && typeof console.error === "function" && reason !== "scrui runtime unavailable") {
        console.error("[Simoder UI] Native control unavailable: " + (id || "(unnamed)") + " [" + (source || "missing source") + "] (" + reason + ")");
    }
    const diagnostic = doc.createElement("div");
    diagnostic.className = "simoder-text-muted";
    diagnostic.setAttribute("data-simoder-native-unavailable", reason);
    diagnostic.textContent = "Native game control unavailable: " + (id || "(unnamed)") + " [" + (source || "missing source") + "] (" + reason + ")";
    return diagnostic;
}

/** @summary Keep scrui deserialization failures local to the control being mounted. */
export function deserializeGameControl(scrui: any, tree: any, parent: any, sourceRef?: string): any {
    try {
        return scrui.cControlBase.Deserialize(tree, parent);
    } catch (error) {
        if (typeof console !== "undefined" && typeof console.error === "function") {
            console.error("[Simoder UI] scrui.cControlBase.Deserialize threw for " + (sourceRef || (tree && tree.type) || "layout") + ":", error);
        }
        return null;
    }
}
