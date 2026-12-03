/** @summary Calculate the minimum native tab width from its game-font text and available row width. */
export function nativeTabMinWidth(textWidth: number, availableWidth: number): number {
    return Math.min(Math.ceil(Math.max(0, textWidth) + 20), Math.max(0, availableWidth));
}

/** @summary Distribute remaining row space after accounting for each localized label. */
export function nativeTabWidths(minimums: number[], availableWidth: number): number[] {
    let total = 0;
    for (let i = 0; i < minimums.length; i += 1) { total += minimums[i]; }
    const extra = minimums.length ? Math.max(0, Math.floor((availableWidth - total - minimums.length) / minimums.length)) : 0;
    return minimums.map(function (width) { return width + extra; });
}
