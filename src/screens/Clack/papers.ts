// The papers to choose from. Their colours are in clack.css, under [data-clack-paper].
export const PAPERS = ['pink', 'cream', 'white', 'mint', 'blue', 'peach'] as const;
export type Paper = (typeof PAPERS)[number];
