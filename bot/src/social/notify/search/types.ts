export type CreatorSuggestion = {
  name: string;
  value: string;
  iconUrl?: string;
  subtitle?: string;
};

export function truncateChoice(label: string): string {
  return label.length > 100 ? `${label.slice(0, 97)}...` : label;
}

export function toAutocompleteChoices(suggestions: CreatorSuggestion[]) {
  return suggestions.slice(0, 25).map(({ name, value }) => ({ name, value }));
}
