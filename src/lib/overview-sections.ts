/** Section anchors on the Overview, shared by the rail scroll-spy and the page itself. */
export const OVERVIEW_SECTIONS = [
  { id: 'overview-distribution', label: 'Global distribution' },
  { id: 'overview-gaps', label: 'Neutralization gaps' },
  { id: 'overview-coverage', label: 'Prevalence & coverage' },
  { id: 'overview-syndromes', label: 'Syndromes & therapeutics' },
  { id: 'overview-deep-dive', label: 'Deep-dive analytics' },
  { id: 'overview-taxa', label: 'Venomous taxa' },
] as const;

export type OverviewSectionId = (typeof OVERVIEW_SECTIONS)[number]['id'];
