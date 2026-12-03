/** @summary Place an instance after a measured localized label within its panel. */
export function positionAfterText(panelWidth: number, panelHeight: number, left: number, top: number,
    textWidth: number, textHeight: number, itemWidth: number, itemHeight: number, gap: number): { x: number; y: number } {
    let x = left + textWidth + gap;
    let y = top + (textHeight - itemHeight) / 2;
    if (x + itemWidth > panelWidth) {
        x = left;
        const below = top + textHeight + gap;
        y = below + itemHeight <= panelHeight ? below : Math.max(0, top - itemHeight - gap);
    }
    return { x: Math.round(x), y: Math.round(y) };
}
