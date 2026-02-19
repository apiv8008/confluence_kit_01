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
import { buildConfluenceHtml } from './lib/clipboard';

const THEME_IDS = Object.keys(THEMES);

type ViewMode = 'grid' | 'list';

function App() {
  const allBlocks = loadBlocks();

  const [selectedTheme, setSelectedTheme] = useState<string>(THEME_IDS[0]);
  const [sortMode, setSortMode] = useState<SortMode>('az');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Modals / editors
  const [previewBlock, setPreviewBlock] = useState<Block | null>(null);
  const [htmlBlock, setHtmlBlock] = useState<Block | null>(null);
  const [editBlock, setEditBlock] = useState<Block | null>(null);
  const [showPasteEditor, setShowPasteEditor] = useState(false);
  const [showPageBuilder, setShowPageBuilder] = useState(false);

  // Categories
  const availableCategories = useMemo(
    () => new Set(allBlocks.map((b) => b.category)),
    [allBlocks]
  );
  const [selectedCategories, setSelectedCategories] = useState<Set<BlockCategory>>(
    () => new Set(availableCategories)
  );

  // Filter + sort
  const filteredBlocks = useMemo(() => {
    let blocks = allBlocks.filter(
      (b) => selectedCategories.size === 0 || selectedCategories.has(b.category)
    );
    if (sortMode === 'az') {
      blocks = [...blocks].sort((a, b) => a.name.localeCompare(b.name));
    } else {
      blocks = [...blocks].sort(
        (a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()
      );
    }
    return blocks;
  }, [allBlocks, selectedCategories, sortMode]);

  const themeTokens = THEMES[selectedTheme]?.tokens ?? {};

  // Page builder takes over the whole screen
  if (showPageBuilder) {
    return (
      <PageBuilder
        themeId={selectedTheme}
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

            <div className="flex items-center gap-3">
              {/* Action buttons */}
              <button
                onClick={() => setShowPasteEditor(true)}
                className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium"
              >
                Paste & Edit
              </button>
              <button
                onClick={() => setShowPageBuilder(true)}
                className="text-xs px-3 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
              >
                Page Builder
              </button>

              {/* Theme selector */}
              <div className="flex items-center gap-1 ml-2 pl-3 border-l border-gray-200">
                <span className="text-xs text-gray-400 mr-1">Theme</span>
                {THEME_IDS.map((id) => (
                  <button
                    key={id}
                    onClick={() => setSelectedTheme(id)}
                    className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
                      selectedTheme === id
                        ? 'bg-gray-900 text-white border-gray-900'
                        : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    {THEMES[id].name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
          <CategoryFilter
            selected={selectedCategories}
            available={availableCategories}
            onChange={setSelectedCategories}
          />
          <div className="flex items-center gap-3">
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
            <p className="text-gray-400 text-sm">No blocks match the current filters.</p>
            <button
              onClick={() => setSelectedCategories(new Set(availableCategories))}
              className="mt-3 text-xs text-gray-500 underline hover:text-gray-700"
            >
              Show all blocks
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBlocks.map((block) => (
              <BlockCard
                key={block.slug}
                block={block}
                themeId={selectedTheme}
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
                themeId={selectedTheme}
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

      {/* Full preview modal */}
      {previewBlock && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewBlock(null)}
          title={previewBlock.name}
        >
          <div className="p-2">
            <BlockPreview
              key={`preview-${previewBlock.slug}-${selectedTheme}`}
              html={previewBlock.html}
              themeTokens={themeTokens}
              autoHeight
            />
          </div>
        </Modal>
      )}

      {/* Show HTML modal */}
      {htmlBlock && (
        <Modal
          isOpen={true}
          onClose={() => setHtmlBlock(null)}
          title={`${htmlBlock.name} — HTML Code`}
        >
          <div className="px-6 py-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Resolved HTML (Confluence-ready)
              </span>
            </div>
            <pre className="text-xs text-gray-700 bg-gray-50 p-4 rounded-lg overflow-x-auto leading-relaxed whitespace-pre-wrap break-all border border-gray-200">
              {buildConfluenceHtml(htmlBlock.html, selectedTheme)}
            </pre>
          </div>
        </Modal>
      )}

      {/* Block editor */}
      {editBlock && (
        <BlockEditor
          block={editBlock}
          themeId={selectedTheme}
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
