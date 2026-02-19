import { useState, useMemo, useEffect } from 'react';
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
const APP_VERSION = '1.6';

// -- Help Widget (floating ? button + modal with Guide / Changelog) --

function HelpWidget() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'guide' | 'changelog'>('guide');

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-[70] w-10 h-10 bg-gray-900 text-white rounded-full shadow-lg hover:bg-gray-700 flex items-center justify-center text-lg font-bold transition-colors"
        title="Help & Changelog"
      >
        ?
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 z-[80] flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button onClick={() => setTab('guide')} className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${tab === 'guide' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700'}`}>
                  User Guide
                </button>
                <button onClick={() => setTab('changelog')} className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${tab === 'changelog' ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-700'}`}>
                  Changelog
                </button>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 text-sm text-gray-600 leading-relaxed space-y-5">
              {tab === 'guide' ? (
                <>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-2">Getting Started</h3>
                    <p>Confluence Kit helps you build professional Confluence pages using pre-designed HTML blocks. Browse the gallery, customize blocks visually, then copy the HTML into Confluence.</p>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-2">Gallery</h3>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Filter blocks by category using the chips</li>
                      <li>Search by name, description, or keywords</li>
                      <li>Click a thumbnail to preview, then <strong>Copy HTML</strong></li>
                      <li>Click <strong>Edit &amp; Copy</strong> for visual editing before copying</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-2">Page Builder</h3>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Drag blocks from the sidebar into the canvas</li>
                      <li>Choose layouts: full width, 2-column (50/50, 66/33, 33/66), or 3-column</li>
                      <li>Reorder rows with drag handles or arrow buttons</li>
                      <li>Click any block to edit inline with the format toolbar</li>
                      <li>Duplicate or reorder blocks within columns</li>
                      <li>Use <strong>Preview</strong> for a clean view without editing controls</li>
                      <li>Export via <strong>Copy All HTML</strong> or <strong>Download</strong></li>
                      <li><strong>Save</strong> blocks to your library for reuse</li>
                      <li>Right-click any block for a full context menu</li>
                      <li>Start from a template: Status Report, Newsletter, or Dashboard</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-2">Editing</h3>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Click text to start editing &mdash; blue outline shows editable areas</li>
                      <li>Use the toolbar for Bold, Italic, Underline, Strikethrough</li>
                      <li>Align text left, center, or right</li>
                      <li>Insert links, bullet/numbered lists, headings (H1&ndash;H4)</li>
                      <li>Change text color and font size</li>
                      <li>Add paragraphs and images</li>
                      <li>Click outside the block to stop editing</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-2">Paste &amp; Edit</h3>
                    <p>Paste existing Confluence HTML to edit it visually. Click <strong>Paste &amp; Edit</strong> in the header, paste your HTML, then edit and copy back.</p>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-2">Keyboard Shortcuts</h3>
                    <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 items-center">
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Ctrl+S</kbd><span>Copy all HTML (Page Builder)</span>
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Ctrl+H</kbd><span>Find &amp; Replace</span>
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Ctrl+Z</kbd><span>Undo</span>
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Ctrl+Y</kbd><span>Redo</span>
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Ctrl+B</kbd><span>Bold</span>
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Ctrl+I</kbd><span>Italic</span>
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Ctrl+U</kbd><span>Underline</span>
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">/</kbd><span>Slash command (while editing)</span>
                      <kbd className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Escape</kbd><span>Exit editing / close preview</span>
                    </div>
                  </section>
                </>
              ) : (
                <>
                  <section>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-base font-semibold text-gray-900">v1.6</h3>
                      <span className="text-[10px] font-semibold uppercase tracking-wider bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Latest</span>
                    </div>
                    <p className="text-xs text-gray-400 mb-2">Polish &amp; Differentiation</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Saved blocks library &mdash; save and reuse custom block combos</li>
                      <li>Page templates &mdash; start from Status Report, Newsletter, or Dashboard layouts</li>
                      <li>Desktop/mobile preview toggle</li>
                      <li>Source code view &mdash; see raw HTML in preview mode</li>
                      <li>Right-click context menu with all block actions</li>
                      <li>Block transformation &mdash; convert elements between H1&ndash;H3, P, Div</li>
                      <li>Table block support</li>
                      <li>New Page button to start fresh</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">v1.5</h3>
                    <p className="text-xs text-gray-400 mb-2">Power Features</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Autosave &mdash; work is saved automatically, restored on return</li>
                      <li>Find &amp; Replace across all blocks (Ctrl+H)</li>
                      <li>Move blocks between columns (left/right arrows)</li>
                      <li>Slash command (/) &mdash; type / while editing for quick insert menu</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">v1.4</h3>
                    <p className="text-xs text-gray-400 mb-2">Quick Features</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Download HTML file export</li>
                      <li>Preview mode &mdash; clean view without editing chrome</li>
                      <li>Built-in Divider, Spacer, and Button/CTA blocks</li>
                      <li>Keyboard shortcuts (Ctrl+S to copy, Escape to exit)</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">v1.3</h3>
                    <p className="text-xs text-gray-400 mb-2">Essentials</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Text alignment (left, center, right)</li>
                      <li>Link insertion</li>
                      <li>Bullet and numbered lists</li>
                      <li>Heading levels (H1&ndash;H4)</li>
                      <li>Strikethrough formatting</li>
                      <li>Block duplicate and reorder within columns</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">v1.2</h3>
                    <p className="text-xs text-gray-400 mb-2">Rich Text Editing</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Format toolbar: Bold, Italic, Underline</li>
                      <li>Text color picker and font size selector</li>
                      <li>Insert paragraph and image</li>
                      <li>Undo / Redo support</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">v1.1</h3>
                    <p className="text-xs text-gray-400 mb-2">Page Builder</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Multi-column layouts (1/2/3 columns)</li>
                      <li>Drag-and-drop from sidebar</li>
                      <li>Row reorder with drag handles</li>
                      <li>Import custom HTML blocks</li>
                      <li>Click-to-edit with click-outside deactivation</li>
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-base font-semibold text-gray-900 mb-1">v1.0</h3>
                    <p className="text-xs text-gray-400 mb-2">Initial Release</p>
                    <ul className="list-disc pl-5 space-y-1">
                      <li>Block gallery with category filters and search</li>
                      <li>Block preview with Copy HTML</li>
                      <li>Visual block editor</li>
                      <li>Paste &amp; Edit for existing HTML</li>
                      <li>CSS token theme system</li>
                    </ul>
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// -- What's New popup (shows once per version) --

function WhatsNewPopup() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem('confluence-kit-seen-version');
    if (seen !== APP_VERSION) {
      setShow(true);
      localStorage.setItem('confluence-kit-seen-version', APP_VERSION);
    }
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/30 z-[90] flex items-center justify-center p-4" onClick={() => setShow(false)}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 pt-6 pb-2">
          <h2 className="text-lg font-bold text-gray-900">What&apos;s New in Confluence Kit</h2>
          <p className="text-xs text-gray-400 mt-0.5">Version {APP_VERSION}</p>
        </div>
        <div className="px-6 py-4 text-sm text-gray-600 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
            <span><strong>Saved Blocks</strong> &mdash; Save custom blocks to reuse across pages</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
            <span><strong>Page Templates</strong> &mdash; Start from pre-built layouts (Status Report, Newsletter, Dashboard)</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
            <span><strong>Mobile Preview</strong> &mdash; Toggle desktop/mobile view in preview mode</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
            <span><strong>Source View</strong> &mdash; See raw HTML output in preview mode</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
            <span><strong>Right-click Menu</strong> &mdash; Context menu with edit, duplicate, transform, and more</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
            <span><strong>Table Block</strong> &mdash; Editable data tables in the utility blocks</span>
          </div>
        </div>
        <div className="px-6 pb-6 flex justify-end">
          <button onClick={() => setShow(false)} className="text-sm px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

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
  const [activeView, setActiveView] = useState<'gallery' | 'paste-editor' | 'page-builder'>('gallery');
  const [previewCopied, setPreviewCopied] = useState(false);
  const [htmlCopied, setHtmlCopied] = useState(false);

  // Categories — null = "All" mode (show everything)
  const availableCategories = useMemo(
    () => new Set(allBlocks.map((b) => b.category)),
    [allBlocks]
  );
  const [selectedCategories, setSelectedCategories] = useState<Set<BlockCategory> | null>(null);

  const themeTokens = THEMES[DEFAULT_THEME]?.tokens ?? {};

  // Filter + sort + search
  const filteredBlocks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let blocks = allBlocks.filter(
      (b) => selectedCategories === null || selectedCategories.has(b.category)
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
  if (activeView === 'page-builder') {
    return (
      <>
        <PageBuilder
          themeId={DEFAULT_THEME}
          themeTokens={themeTokens}
          onClose={() => setActiveView('gallery')}
        />
        <HelpWidget />
      </>
    );
  }

  const currentView = activeView as string;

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

            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
              <button
                onClick={() => setActiveView('gallery')}
                className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors ${
                  activeView === 'gallery'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Gallery
              </button>
              <button
                onClick={() => setActiveView('paste-editor')}
                className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors ${
                  activeView === 'paste-editor'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Paste & Edit
              </button>
              <button
                onClick={() => setActiveView('page-builder')}
                className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors ${
                  currentView === 'page-builder'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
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
              onClick={() => { setSelectedCategories(null); setSearchQuery(''); }}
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
      {activeView === 'paste-editor' && (
        <PasteEditor onClose={() => setActiveView('gallery')} />
      )}

      <HelpWidget />
      <WhatsNewPopup />
    </div>
  );
}

export default App;
