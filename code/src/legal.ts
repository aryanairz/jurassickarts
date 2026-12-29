/** The text of the Privacy and Terms of service pages. Each section is a heading and its paragraphs. Empty for now, so the pages only show their titles. */
export type Section = { heading: string; text: string[] }
export const LEGAL: Record<'privacy' | 'terms', { title: string; sections: Section[] }> = {
  privacy: { title: 'Privacy', sections: [] },
  terms: { title: 'Terms of service', sections: [] },
}
