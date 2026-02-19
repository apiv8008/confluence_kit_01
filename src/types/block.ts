/** Map of CSS custom property names to their values */
export type TokenMap = Record<string, string>;

/** Single category per block — keeps filter UI simple */
export type BlockCategory =
  | 'cards'
  | 'callouts'
  | 'ctas'
  | 'split-panels'
  | 'headers'
  | 'footers'
  | 'steps-lists'
  | 'dividers'
  | 'text'
  | 'tables'
  | 'metrics'
  | 'custom';

/** JSON metadata paired with each block.html */
export interface BlockMeta {
  name: string;
  slug: string;
  category: BlockCategory;
  tags: string[];
  description: string;
  bestFor: string;
  keywords: string[];
  compatibleThemes: string[];
  dateAdded: string; // ISO 8601
  confluenceCaveats: string;
  usageNotes: string;
}

/** A color theme with its token overrides */
export interface Theme {
  id: string;
  name: string;
  description: string;
  tokens: TokenMap;
}

/** A fully-loaded block: metadata + raw HTML string */
export interface Block extends BlockMeta {
  html: string;
}
