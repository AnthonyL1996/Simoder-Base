/** @summary Calculate the minimum native tab width from its game-font text and available row width. */
export function nativeTabMinWidth(textWidth: number, availableWidth: number): number {
    return Math.min(Math.ceil(Math.max(0, textWidth) + 20), Math.max(0, availableWidth));
}
