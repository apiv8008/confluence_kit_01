import { useState } from 'react';
import { loadBlocks } from './data';
import { BlockPreview } from './components/preview/BlockPreview';
import { buildConfluenceHtml, copyToClipboard } from './lib/clipboard';
import { THEMES } from './data/tokens/themes';
import { Modal } from './components/ui/Modal';

const THEME_IDS = Object.keys(THEMES);

const PROHIBITED_PATTERNS = [
  'box-shadow',
  'animation',
  '@keyframes',
  'transition',
  'position:fixed',
  'position: fixed',
  'position:sticky',
  'position: sticky',
  'filter:',
  'filter :',
  'backdrop-filter',
  'clip-path',
];

function checkCssSafety(html: string): { safe: boolean; violations: string[] } {
  const violations = PROHIBITED_PATTERNS.filter((p) => html.includes(p));
  return { safe: violations.length === 0, violations };
}

function App() {
  const blocks = loadBlocks();
  const [selectedTheme, setSelectedTheme] = useState<string>(THEME_IDS[0]);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [htmlModalOpen, setHtmlModalOpen] = useState(false);
  const [htmlModalContent, setHtmlModalContent] = useState({ blockName: '', html: '' });

  function handleCopy(blockHtml: string, slug: string) {
    // IMPORTANT: build HTML synchronously before calling copyToClipboard (gesture timing)
    const resolvedHtml = buildConfluenceHtml(blockHtml, selectedTheme);
    copyToClipboard(resolvedHtml).then((result) => {
      if (result.success) {
        setCopiedSlug(slug);
        setTimeout(() => setCopiedSlug(null), 2000);
      } else {
        console.error('[App] Copy failed:', result.error);
      }
    });
  }

  function showHtmlModal(blockName: string, html: string) {
    setHtmlModalContent({ blockName, html });
    setHtmlModalOpen(true);
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">

      {/* Pipeline status header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Confluence Kit</h1>
        <p className="text-gray-500 mt-1 text-sm">Phase 1 — Integration Validation</p>

        <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg">
          <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
          <span className="text-sm font-medium text-green-800">
            {blocks.length} block{blocks.length !== 1 ? 's' : ''} loaded
          </span>
        </div>

        {blocks.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {blocks.map((b) => (
              <span
                key={b.slug}
                className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full"
              >
                {b.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Theme switcher */}
      <div className="mb-6">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Theme</p>
        <div className="flex items-center gap-2">
          {THEME_IDS.map((id) => (
            <button
              key={id}
              onClick={() => setSelectedTheme(id)}
              className={`text-sm px-4 py-1.5 rounded-lg border font-medium transition-colors ${
                selectedTheme === id
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400 hover:text-gray-800'
              }`}
            >
              {THEMES[id].name}
            </button>
          ))}
        </div>
      </div>

      {/* CSS Safety Check Summary */}
      <div className="mb-6">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">CSS Safety Checks</p>
        <div className="flex flex-wrap gap-2">
          {blocks.map((block) => {
            const { safe, violations } = checkCssSafety(block.html);
            return (
              <div
                key={block.slug}
                className={`text-xs px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
                  safe
                    ? 'bg-green-50 border-green-200 text-green-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
                title={safe ? 'No prohibited CSS' : `Violations: ${violations.join(', ')}`}
              >
                <span>{safe ? '✓' : '✗'}</span>
                <span className="font-medium">{block.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Block gallery */}
      {blocks.length === 0 ? (
        <p className="mt-8 text-gray-400 text-sm">
          No blocks found. Add block folders to src/data/blocks/ to see them here.
        </p>
      ) : (
        <div className="space-y-8">
          {blocks.map((block) => {
            const { safe } = checkCssSafety(block.html);
            const isCompatible = block.compatibleThemes?.includes(selectedTheme) ?? true;
            const resolvedHtml = buildConfluenceHtml(block.html, selectedTheme);

            return (
              <div key={block.slug} className="border border-gray-200 rounded-xl overflow-hidden">

                {/* Block header row */}
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-gray-800 truncate">{block.name}</span>
                    <span className="text-xs px-1.5 py-0.5 bg-gray-200 text-gray-500 rounded">
                      {block.category}
                    </span>
                    {!isCompatible && (
                      <span className="text-xs px-1.5 py-0.5 bg-amber-100 text-amber-700 border border-amber-200 rounded">
                        not compatible
                      </span>
                    )}
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded border ${
                        safe
                          ? 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {safe ? '✓ safe' : '✗ unsafe'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => showHtmlModal(block.name, resolvedHtml)}
                      className="text-xs px-2.5 py-1.5 bg-white border border-gray-300 text-gray-600 rounded-lg hover:border-gray-400 hover:text-gray-800"
                    >
                      Show HTML
                    </button>
                    <button
                      onClick={() => handleCopy(block.html, block.slug)}
                      className="text-sm px-3 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-700"
                    >
                      {copiedSlug === block.slug ? 'Copied!' : 'Copy HTML'}
                    </button>
                  </div>
                </div>

                {/* Compatible themes */}
                {block.compatibleThemes && block.compatibleThemes.length > 0 && (
                  <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 flex items-center gap-1.5">
                    <span className="text-xs text-gray-400">Compatible themes:</span>
                    {block.compatibleThemes.map((t) => (
                      <span
                        key={t}
                        className={`text-xs px-1.5 py-0.5 rounded border ${
                          t === selectedTheme
                            ? 'bg-blue-50 text-blue-700 border-blue-200 font-medium'
                            : 'bg-white text-gray-500 border-gray-200'
                        }`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {/* iframe preview */}
                <BlockPreview
                  key={`${block.slug}-${selectedTheme}`}
                  html={block.html}
                  themeTokens={THEMES[selectedTheme]?.tokens}
                  autoHeight
                />

              </div>
            );
          })}
        </div>
      )}

      {/* HTML Modal */}
      <Modal
        isOpen={htmlModalOpen}
        onClose={() => setHtmlModalOpen(false)}
        title={`${htmlModalContent.blockName} — Resolved HTML`}
      >
        <div className="px-6 py-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Resolved HTML (no var() remaining)
            </span>
            <span className="text-xs text-gray-400">
              {htmlModalContent.html.includes('var(--')
                ? '⚠ unresolved var() found'
                : '✓ all vars resolved'}
            </span>
          </div>
          <pre className="text-xs text-gray-700 bg-gray-50 p-4 rounded-lg overflow-x-auto leading-relaxed whitespace-pre-wrap break-all border border-gray-200">
            {htmlModalContent.html}
          </pre>
        </div>
      </Modal>

    </div>
  );
}

export default App;
