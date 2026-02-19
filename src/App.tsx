import { useState, useMemo } from 'react';
import { loadBlocks } from './data';
import { THEMES } from './data/tokens/themes';
import type { Block, BlockCategory } from './types/block';
import { BlockCard } from './components/gallery/BlockCard';
import { CategoryFilter } from './components/gallery/CategoryFilter';
import { SortControls, type SortMode } from './components/gallery/SortControls';
import { BlockPreview } from './components/preview/BlockPreview';
import { Modal } from './components/ui/Modal';
import { BlockEditor } from './components/editor/BlockEditor';
import { PasteEditor } from './components/editor/PasteEditor';
import { PageBuilder } from './components/builder/PageBuilder';
import { buildConfluenceHtml, copyToClipboard } from './lib/clipboard';

const DEFAULT_THEME = 'green';

type ViewMode = 'grid' | 'list';

function App() {
  const allBlocks = loadBlocks();

  const [sortMode, setSortMode] = useState<SortMode>('az');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals / editors
  const [previewBlock, setPreviewBlock] = useState<Block | null>(null);
  const [htmlBlock, setHtmlBlock] = useState<Block | null>(null);
  const [editBlock, setEditBlock] = useState<Block | null>(null);
  const [showPasteEditor, setShowPasteEditor] = useState(false);
  const [showPageBuilder, setShowPageBuilder] = useState(false);
  const [previewCopied, setPreviewCopied] = useState(false);
  const [htmlCopied, setHtmlCopied] = useState(false);

  // Categories
  const availableCategories = useMemo(
    () => new Set(allBlocks.map((b) => b.category)),
    [allBlocks]
  );
  const [selectedCategories, setSelectedCategories] = useState<Set<BlockCategory>>(
    () => new Set(availableCategories)
  );

  const themeTokens = THEMES[DEFAULT_THEME]?.tokens ?? {};

  // Filter + sort + search
  const filteredBlocks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let blocks = allBlocks.filter(
      (b) => selectedCategories.size === 0 || selectedCategories.has(b.category)
    );
    if (q) {
      blocks = blocks.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.bestFor.toLowerCase().includes(q) ||
          b.tags.some((t) => t.toLowerCase().includes(q)) ||
          b.keywords.some((k) => k.toLowerCase().includes(q))
      );
    }
    if (sortMode === 'az') {
      blocks = [...blocks].sort((a, b) => a.name.localeCompare(b.name));
    } else {
      blocks = [...blocks].sort(
        (a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()
      );
    }
    return blocks;
  }, [allBlocks, selectedCategories, sortMode, searchQuery]);

  function handlePreviewCopy() {
    if (!previewBlock) return;
    const resolved = buildConfluenceHtml(previewBlock.html, DEFAULT_THEME);
    copyToClipboard(resolved).then((r) => {
      if (r.success) {
        setPreviewCopied(true);
        setTimeout(() => setPreviewCopied(false), 2000);
      }
    });
  }

  // Page builder takes over the whole screen
  if (showPageBuilder) {
    return (
      <PageBuilder
        themeId={DEFAULT_THEME}
        themeTokens={themeTokens}
        onClose={() => setShowPageBuilder(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-gray-900 tracking-tight">
                Confluence Kit
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {allBlocks.length} blocks available
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPasteEditor(true)}
                className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium"
              >
                Paste & Edit
              </button>
              <button
                onClick={() => setShowPageBuilder(true)}
                className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium"
              >
                Page Builder
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {/* Search */}
            <div className="relative w-48">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search blocks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-8 pr-7 py-1.5 border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400 text-gray-700 placeholder-gray-400"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              )}
            </div>

            <CategoryFilter
              selected={selectedCategories}
              available={availableCategories}
              onChange={setSelectedCategories}
            />
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {searchQuery && (
              <span className="text-xs text-gray-400">{filteredBlocks.length} results</span>
            )}
            <SortControls mode={sortMode} onChange={setSortMode} />
            {/* View toggle */}
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={`text-xs px-2 py-1 rounded-md font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                title="Grid view"
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 16 16">
                  <rect x="1" y="1" width="6" height="6" rx="1" />
                  <rect x="9" y="1" width="6" height="6" rx="1" />
                  <rect x="1" y="9" width="6" height="6" rx="1" />
                  <rect x="9" y="9" width="6" height="6" rx="1" />
                </svg>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`text-xs px-2 py-1 rounded-md font-medium transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                title="List view"
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 16 16">
                  <rect x="1" y="1" width="14" height="3" rx="1" />
                  <rect x="1" y="6" width="14" height="3" rx="1" />
                  <rect x="1" y="11" width="14" height="3" rx="1" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Gallery */}
      <main className="max-w-6xl mx-auto px-6 py-6">
        {filteredBlocks.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400 text-sm">
              {searchQuery ? `No blocks match "${searchQuery}".` : 'No blocks match the current filters.'}
            </p>
            <button
              onClick={() => { setSelectedCategories(new Set(availableCategories)); setSearchQuery(''); }}
              className="mt-3 text-xs text-gray-500 underline hover:text-gray-700"
            >
              Clear filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBlocks.map((block) => (
              <BlockCard
                key={block.slug}
                block={block}
                themeId={DEFAULT_THEME}
                themeTokens={themeTokens}
                view="grid"
                onPreview={setPreviewBlock}
                onShowHtml={setHtmlBlock}
                onEdit={setEditBlock}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBlocks.map((block) => (
              <BlockCard
                key={block.slug}
                block={block}
                themeId={DEFAULT_THEME}
                themeTokens={themeTokens}
                view="list"
                onPreview={setPreviewBlock}
                onShowHtml={setHtmlBlock}
                onEdit={setEditBlock}
              />
            ))}
          </div>
        )}
      </main>

      {/* Full preview modal — now with Copy button */}
      {previewBlock && (
        <Modal
          isOpen={true}
          onClose={() => { setPreviewBlock(null); setPreviewCopied(false); }}
          title={previewBlock.name}
        >
          <div className="p-2">
            <BlockPreview
              key={`preview-${previewBlock.slug}`}
              html={previewBlock.html}
              themeTokens={themeTokens}
              autoHeight
            />
          </div>
          <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between">
            <p className="text-xs text-gray-400">{previewBlock.bestFor}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setPreviewBlock(null); setEditBlock(previewBlock); }}
                className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium"
              >
                Edit & Copy
              </button>
              <button
                onClick={handlePreviewCopy}
                className="text-xs px-3 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
              >
                {previewCopied ? 'Copied!' : 'Copy HTML'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Show HTML modal */}
      {htmlBlock && (
        <Modal
          isOpen={true}
          onClose={() => { setHtmlBlock(null); setHtmlCopied(false); }}
          title={`${htmlBlock.name} — HTML Code`}
        >
          <div className="px-6 py-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Resolved HTML (Confluence-ready)
              </span>
            </div>
            <pre className="text-xs text-gray-700 bg-gray-50 p-4 rounded-lg overflow-x-auto leading-relaxed whitespace-pre-wrap break-all border border-gray-200">
              {buildConfluenceHtml(htmlBlock.html, DEFAULT_THEME)}
            </pre>
          </div>
          <div className="px-6 py-3 border-t border-gray-100 flex justify-end gap-2">
            <button
              onClick={() => { setHtmlBlock(null); setHtmlCopied(false); }}
              className="text-sm px-4 py-2 text-gray-500 hover:text-gray-700"
            >
              Close
            </button>
            <button
              onClick={() => {
                const resolved = buildConfluenceHtml(htmlBlock.html, DEFAULT_THEME);
                copyToClipboard(resolved).then((r) => {
                  if (r.success) {
                    setHtmlCopied(true);
                    setTimeout(() => setHtmlCopied(false), 2000);
                  }
                });
              }}
              className="text-xs px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
            >
              {htmlCopied ? 'Copied!' : 'Copy HTML'}
            </button>
          </div>
        </Modal>
      )}

      {/* Block editor */}
      {editBlock && (
        <BlockEditor
          block={editBlock}
          themeId={DEFAULT_THEME}
          themeTokens={themeTokens}
          onClose={() => setEditBlock(null)}
        />
      )}

      {/* Paste editor */}
      {showPasteEditor && (
        <PasteEditor onClose={() => setShowPasteEditor(false)} />
      )}
    </div>
  );
}

export default App;
