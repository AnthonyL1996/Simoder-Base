/**
 * Captures EAWebKit console logs, window errors, and late-bound `window.Client`,
 * `window.scrui`, and `window.simcity` telemetry/bridge calls.
 */

function formatArgs(args: IArguments): string {
    const out: string[] = [];
    for (let i = 0; i < args.length; i += 1) {
        const v = args[i];
        if (typeof v === "string") {
            out.push(v);
        } else {
            try {
                out.push(JSON.stringify(v));
            } catch (_e) {
                out.push(String(v));
            }
        }
    }
    return out.join(" ");
}

function tryWrap(obj: any, name: string, makeFn: (orig: any) => any): boolean {
    if (!obj || typeof obj[name] !== "function") {
        return false;
    }
    if (obj[name].__simoderWrapped === true) {
        return true;
    }
    const orig = obj[name];
    const wrapped = makeFn(orig);
    wrapped.__simoderWrapped = true;
    try {
        obj[name] = wrapped;
    } catch (_e) {}
    return !!(obj[name] && obj[name].__simoderWrapped === true);
}

export function pushConsoleLog(host: any, level: string, source: string, message: string): void {
    host.consoleLogs = host.consoleLogs || [];
    if (host.consoleLogs.length >= 64) {
        return;
    }
    let text = String(message === undefined || message === null ? "" : message);
    if (text.length > 512) {
        text = text.substring(0, 512) + "...";
    }
    host.consoleLogs.push({ level: String(level || "info"), source: String(source), message: text });
}

export function installTelemetryHooks(host: any): void {
    const w = window as any;

    if (w.console) {
        const levels = ["log", "info", "warn", "error", "debug"];
        for (let i = 0; i < levels.length; i += 1) {
            const method = levels[i];
            const mapped = method === "log" ? "info" : method;
            tryWrap(w.console, method, (orig) => function (this: any) {
                try { pushConsoleLog(host, mapped, "EAWebKit::Console", formatArgs(arguments)); } catch (_e) {}
                return orig.apply(this, arguments);
            });
        }
    }

    if (!host.errorLogHooked) {
        host.errorLogHooked = true;
        const prev = w.onerror;
        w.onerror = function (msg: any, url?: string, line?: number) {
            try {
                pushConsoleLog(host, "error", "EAWebKit::Console", String(msg || "Script error") + (url ? " (" + url + ":" + (line || 0) + ")" : ""));
            } catch (_e) {}
            if (typeof prev === "function") {
                return prev.apply(this, arguments);
            }
            return false;
        };
    }

    if (w.Client) {
        tryWrap(w.Client, "PostGameCommand", (orig) => function (this: any) {
            if (!host.simoderProbing) {
                try { pushConsoleLog(host, "debug", "EAWebKit::ClientBridge", "PostGameCommand(" + formatArgs(arguments) + ")"); } catch (_e) {}
            }
            return orig.apply(this, arguments);
        });
        tryWrap(w.Client, "SendGameAction", (orig) => function (this: any) {
            try { pushConsoleLog(host, "debug", "EAWebKit::ClientBridge", "SendGameAction(" + formatArgs(arguments) + ")"); } catch (_e) {}
            return orig.apply(this, arguments);
        });
        tryWrap(w.Client, "RequestGameData", (orig) => function (this: any, q: any) {
            if (!host.simoderProbing && typeof q === "string" && q !== "periodTimes/0" && q !== "gamespeed") {
                try { pushConsoleLog(host, "trace", "EAWebKit::ClientBridge", "RequestGameData(" + formatArgs(arguments) + ")"); } catch (_e) {}
            }
            return orig.apply(this, arguments);
        });
    }

    if (w.scrui) {
        tryWrap(w.scrui, "gClient_PostGameCommand", (orig) => function (this: any) {
            if (!host.simoderProbing) {
                try { pushConsoleLog(host, "debug", "EAWebKit::ClientBridge", "PostGameCommand(" + formatArgs(arguments) + ")"); } catch (_e) {}
            }
            return orig.apply(this, arguments);
        });
        if (w.scrui.cUIManager) {
            tryWrap(w.scrui.cUIManager, "ReceiveGameEventFromClient", (orig) => function (this: any) {
                try { pushConsoleLog(host, "debug", "EAWebKit::GameEvent", "ReceiveGameEventFromClient(" + formatArgs(arguments) + ")"); } catch (_e) {}
                return orig.apply(this, arguments);
            });
        }
    }

    if (w.simcity) {
        tryWrap(w.simcity, "AddTelemetry", (orig) => function (this: any) {
            try { pushConsoleLog(host, "debug", "EAWebKit::Telemetry", "AddTelemetry(" + formatArgs(arguments) + ")"); } catch (_e) {}
            return orig.apply(this, arguments);
        });
    }
}
