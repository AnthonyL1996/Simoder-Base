/** @summary Event writer shared by controls mounted from the same patch generation. */
export type PatchEventWriter = (host: any, patchId: string, action: string, targetId?: string | null, value?: string | null) => void;

/** @summary Keep the mounting generation on delayed callbacks, including callbacks after reconciliation. */
export function eventsForGeneration(ownerGeneration: number): PatchEventWriter {
    return function (host, patchId, action, targetId, value) {
        if (!action || host.events.length >= 64) { return; }
        host.events.push({
            patchId: String(patchId),
            ownerGeneration: ownerGeneration,
            action: String(action),
            targetId: targetId ? String(targetId) : null,
            value: value === undefined || value === null ? null : String(value),
        });
        if (typeof window !== "undefined" && typeof (window as any).__simoderNotifyEvent === "function") {
            (window as any).__simoderNotifyEvent();
        }
    };
}
