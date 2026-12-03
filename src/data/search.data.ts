export interface SearchScenario {
  /** What the user types into the search box. */
  readonly term: string;
  /** A word at least one result title is expected to contain (case-insensitive). */
  readonly expectedKeyword: string;
}

/** Data-driven input: one test is generated per scenario in search.spec.ts. */
export const searchScenarios: readonly SearchScenario[] = [
  { term: 'wireless mouse', expectedKeyword: 'mouse' },
  { term: 'mechanical keyboard', expectedKeyword: 'keyboard' },
  { term: 'usb c cable', expectedKeyword: 'cable' },
];

export const defaultSearchTerm = 'laptop stand';
