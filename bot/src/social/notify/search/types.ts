export type CreatorSuggestion = { name: string; value: string };

export function truncateChoice(label: string): string {
  return label.length > 100 ? `${label.slice(0, 97)}...` : label;
}
