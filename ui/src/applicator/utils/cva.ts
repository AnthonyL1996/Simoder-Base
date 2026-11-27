/**
 * Lightweight, zero-dependency, ES5-compatible `cx`, `cva`, and `animationVariants`
 * utilities for declarative class composition in `Simoder-Base`.
 */

export type ClassValue =
    | string
    | number
    | boolean
    | null
    | undefined
    | ClassValue[]
    | { [className: string]: boolean | null | undefined };

function appendClass(out: string[], value: ClassValue): void {
    if (!value) {
        return;
    }
    if (typeof value === "string" || typeof value === "number") {
        const s = String(value).replace(/^\s+|\s+$/g, "");
        if (s) {
            out.push(s);
        }
        return;
    }
    if (Object.prototype.toString.call(value) === "[object Array]") {
        const arr = value as ClassValue[];
        for (let i = 0; i < arr.length; i += 1) {
            appendClass(out, arr[i]);
        }
        return;
    }
    if (typeof value === "object") {
        const obj = value as { [key: string]: boolean | null | undefined };
        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key]) {
                out.push(key);
            }
        }
    }
}

/**
 * Join class names conditionally (ES5-compatible `clsx` equivalent).
 */
export function cx(..._inputs: ClassValue[]): string {
    const out: string[] = [];
    for (let i = 0; i < arguments.length; i += 1) {
        appendClass(out, arguments[i]);
    }
    return out.join(" ");
}

export interface CvaConfig<V extends { [variantName: string]: { [variantValue: string]: ClassValue } }> {
    variants?: V;
    defaultVariants?: { [K in keyof V]?: keyof V[K] };
}

/**
 * Create a variant-driven class builder (ES5-compatible `cva` equivalent).
 */
export function cva<V extends { [variantName: string]: { [variantValue: string]: ClassValue } }>(
    base?: ClassValue,
    config?: CvaConfig<V>
): (props?: { [K in keyof V]?: keyof V[K] | null | undefined } & { className?: ClassValue }) => string {
    const variants = (config && config.variants) || ({} as V);
    const defaults = (config && config.defaultVariants) || {};

    return function (props?: { [K in keyof V]?: keyof V[K] | null | undefined } & { className?: ClassValue }): string {
        const classes: ClassValue[] = [base];
        const p = props || {};
        for (const key in variants) {
            if (!Object.prototype.hasOwnProperty.call(variants, key)) {
                continue;
            }
            const variantMap = variants[key];
            const selected = (p as any)[key] !== undefined && (p as any)[key] !== null
                ? (p as any)[key]
                : (defaults as any)[key];
            if (selected !== undefined && selected !== null && Object.prototype.hasOwnProperty.call(variantMap, String(selected))) {
                classes.push(variantMap[String(selected)]);
            }
        }
        if ((p as any).className) {
            classes.push((p as any).className);
        }
        return cx.apply(null, classes);
    };
}

export const animationVariants = cva("", {
    variants: {
        animate: {
            none: "",
            fade: "simoder-anim-fade",
            "slide-up": "simoder-anim-slide-up",
            "slide-down": "simoder-anim-slide-down",
            scale: "simoder-anim-scale",
        },
    },
    defaultVariants: { animate: "none" },
});
