export function fitCanvasText(
  ctx: { measureText: (text: string) => { width: number } },
  text: string,
  maxWidth: number,
  ellipsis = '…',
) {
  const value = text.trim() || 'Unknown';
  if (ctx.measureText(value).width <= maxWidth) return value;

  let trimmed = value;
  while (trimmed.length > 0 && ctx.measureText(trimmed + ellipsis).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }

  return trimmed.length > 0 ? `${trimmed}${ellipsis}` : ellipsis;
}
