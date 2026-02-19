import { useState } from 'react';
import { loadBlocks } from './data';
import { BlockPreview } from './components/preview/BlockPreview';
import { buildConfluenceHtml, copyToClipboard } from './lib/clipboard';
import { THEMES } from './data/tokens/themes';

const THEME_IDS = Object.keys(THEMES);

function App() {
  const blocks = loadBlocks();
  const [selectedTheme, setSelectedTheme] = useState<string>(THEME_IDS[0]);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  function handleCopy(blockHtml: string, slug: string) {
    // IMPORTANT: build HTML synchronously before calling copyToClipboard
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

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold">Confluence Kit</h1>
      <p className="text-gray-500 mt-1 text-sm">Block gallery dev harness</p>

      {/* Theme switcher */}
      <div className="mt-4 flex items-center gap-3">
        <label htmlFor="theme-select" className="text-sm font-medium text-gray-700">
          Theme:
        </label>
        <select
          id="theme-select"
          value={selectedTheme}
          onChange={(e) => setSelectedTheme(e.target.value)}
          className="text-sm border border-gray-300 rounded px-2 py-1"
        >
          {THEME_IDS.map((id) => (
            <option key={id} value={id}>
              {THEMES[id].name}
            </option>
          ))}
        </select>
      </div>

      {blocks.length === 0 ? (
        <p className="mt-8 text-gray-400 text-sm">
          No blocks found. Add block folders to src/data/blocks/ to see them here.
        </p>
      ) : (
        <div className="mt-8 space-y-10">
          {blocks.map((block) => (
            <div key={block.slug} className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 flex items-center justify-between">
                <div>
                  <span className="font-medium text-gray-800">{block.name}</span>
                  <span className="ml-2 text-xs text-gray-400">{block.category}</span>
                </div>
                <button
                  onClick={() => handleCopy(block.html, block.slug)}
                  className="text-sm px-3 py-1 bg-gray-800 text-white rounded hover:bg-gray-700 transition-colors"
                >
                  {copiedSlug === block.slug ? 'Copied!' : 'Copy HTML'}
                </button>
              </div>
              <BlockPreview
                html={block.html}
                themeTokens={THEMES[selectedTheme]?.tokens}
                autoHeight
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
