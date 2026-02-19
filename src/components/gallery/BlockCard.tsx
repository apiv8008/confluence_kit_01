import { useState } from 'react';
import type { Block, TokenMap } from '../../types/block';
import { BlockPreview } from '../preview/BlockPreview';
import { buildConfluenceHtml, copyToClipboard } from '../../lib/clipboard';

const CATEGORY_LABELS: Record<string, string> = {
  cards: 'Card',
  callouts: 'Callout',
  ctas: 'CTA',
  'split-panels': 'Split Panel',
  headers: 'Header',
  footers: 'Footer',
  'steps-lists': 'Steps',
  dividers: 'Divider',
};

interface BlockCardProps {
  block: Block;
  themeId: string;
  themeTokens: TokenMap;
}

export function BlockCard({ block, themeId, themeTokens }: BlockCardProps) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    const resolved = buildConfluenceHtml(block.html, themeId);
    copyToClipboard(resolved).then((r) => {
      if (r.success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }

  return (
    <div className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-gray-300 hover:shadow-sm transition-all">
      {/* Thumbnail */}
      <div className="relative bg-gray-50 border-b border-gray-100">
        <BlockPreview
          key={`${block.slug}-${themeId}`}
          html={block.html}
          themeTokens={themeTokens}
          scale={0.28}
        />
        {/* Copy overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors flex items-end justify-end p-2 opacity-0 group-hover:opacity-100">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 bg-white border border-gray-200 text-gray-700 text-xs font-medium rounded-lg shadow-sm hover:bg-gray-50 transition-colors"
          >
            {copied ? 'Copied!' : 'Copy HTML'}
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="px-3.5 py-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-900 leading-tight">
            {block.name}
          </h3>
          <span className="text-[10px] font-medium uppercase tracking-wider px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded flex-shrink-0">
            {CATEGORY_LABELS[block.category] ?? block.category}
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-1.5 leading-relaxed line-clamp-2">
          {block.bestFor}
        </p>
      </div>
    </div>
  );
}
