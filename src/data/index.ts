import type { Block, BlockMeta } from '../types/block';

const htmlFiles = import.meta.glob('./blocks/*/block.html', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const metaFiles = import.meta.glob('./blocks/*/meta.json', {
  eager: true,
}) as Record<string, { default: BlockMeta }>;

let _cache: Block[] | null = null;

export function loadBlocks(): Block[] {
  if (_cache) return _cache;
  _cache = Object.entries(htmlFiles).map(([htmlPath, html]) => {
    const slug = htmlPath.match(/\.\/blocks\/([^/]+)\/block\.html/)?.[1];
    if (!slug) throw new Error(`Could not extract slug from: ${htmlPath}`);
    const metaPath = `./blocks/${slug}/meta.json`;
    const meta = (metaFiles[metaPath] as { default: BlockMeta })?.default;
    if (!meta) throw new Error(`Missing meta.json for block: ${slug}`);
    return { ...meta, slug, html } satisfies Block;
  });
  return _cache;
}

export function getBlockBySlug(slug: string): Block | undefined {
  return loadBlocks().find(b => b.slug === slug);
}
