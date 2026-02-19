import { useState } from 'react';
import type { Block, TokenMap } from '../../types/block';
import { BlockPreview } from '../preview/BlockPreview';
import { buildConfluenceHtml, copyToClipboard } from '../../lib/clipboard';

export const CATEGORY_LABELS: Record<string, string> = {
  cards: 'Card',
  callouts: 'Callout',
  ctas: 'CTA',
  'split-panels': 'Split Panel',
  headers: 'Header',
  footers: 'Footer',
  'steps-lists': 'Steps',
  text: 'Text',
  tables: 'Table',
  metrics: 'Metrics',
  dividers: 'Divider',
};

interface BlockCardProps {
  block: Block;
  themeId: string;
  themeTokens: TokenMap;
  view: 'grid' | 'list';
  onPreview: (block: Block) => void;
  onShowHtml: (block: Block) => void;
  onEdit: (block: Block) => void;
}

export function BlockCard({
  block,
  themeId,
  themeTokens,
  view,
  onPreview,
  onShowHtml,
  onEdit,
}: BlockCardProps) {
  const [copied, setCopied] = useState(false);

  function handleCopy(e: React.MouseEvent) {
    e.stopPropagation();
    const resolved = buildConfluenceHtml(block.html, themeId);
    copyToClipboard(resolved).then((r) => {
      if (r.success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }

  if (view === 'list') {
    return (
      <div className="bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all flex overflow-hidden">
        {/* Thumbnail */}
        <div
          className="w-48 flex-shrink-0 bg-gray-50 border-r border-gray-100 cursor-pointer"
          onClick={() => onPreview(block)}
        >
          <BlockPreview
            key={`${block.slug}-${themeId}-list`}
            html={block.html}
            themeTokens={themeTokens}
            scale={0.18}
          />
        </div>

        {/* Info */}
        <div className="flex-1 px-4 py-3 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-gray-900 truncate">
                {block.name}
              </h3>
              <span className="text-[10px] font-medium uppercase tracking-wider px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded flex-shrink-0">
                {CATEGORY_LABELS[block.category] ?? block.category}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              {block.bestFor}
            </p>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <button
              onClick={() => onEdit(block)}
              className="text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 font-medium"
            >
              Edit & Copy
            </button>
            <button
              onClick={handleCopy}
              className="text-xs px-3 py-1.5 text-gray-500 rounded-lg hover:text-gray-700 hover:bg-gray-100 font-medium"
            >
              {copied ? 'Copied!' : 'Copy HTML'}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onShowHtml(block); }}
              className="text-xs px-2.5 py-1.5 text-gray-400 hover:text-gray-600"
            >
              View Code
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-gray-300 hover:shadow-sm transition-all flex flex-col">
      {/* Thumbnail — click to preview */}
      <div
        className="relative bg-gray-50 border-b border-gray-100 cursor-pointer"
        onClick={() => onPreview(block)}
      >
        <BlockPreview
          key={`${block.slug}-${themeId}`}
          html={block.html}
          themeTokens={themeTokens}
          scale={0.28}
        />
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <span className="px-3 py-1.5 bg-white/90 text-gray-700 text-xs font-medium rounded-lg shadow-sm">
            Click to preview
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="px-3.5 py-3 flex-1">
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

      {/* Actions */}
      <div className="px-3.5 pb-3 flex items-center gap-2">
        <button
          onClick={() => onEdit(block)}
          className="text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 font-medium flex-1"
        >
          Edit & Copy
        </button>
        <button
          onClick={handleCopy}
          className="text-xs px-2.5 py-1.5 text-gray-500 rounded-lg hover:text-gray-700 hover:bg-gray-100 font-medium"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onShowHtml(block); }}
          className="text-xs px-2 py-1.5 text-gray-400 hover:text-gray-600"
          title="View HTML code"
        >
          {'</>'}
        </button>
      </div>
    </div>
  );
}
