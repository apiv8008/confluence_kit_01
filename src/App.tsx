import { useState, useMemo } from 'react';
import { loadBlocks } from './data';
import { THEMES } from './data/tokens/themes';
import type { BlockCategory } from './types/block';
import { BlockCard } from './components/gallery/BlockCard';
import { CategoryFilter } from './components/gallery/CategoryFilter';
import { SortControls, type SortMode } from './components/gallery/SortControls';

const THEME_IDS = Object.keys(THEMES);

function App() {
  const allBlocks = loadBlocks();

  const [selectedTheme, setSelectedTheme] = useState<string>(THEME_IDS[0]);
  const [sortMode, setSortMode] = useState<SortMode>('az');

  // Derive available categories from actual blocks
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

            {/* Theme selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400 mr-1">Theme</span>
              {THEME_IDS.map((id) => (
                <button
                  key={id}
                  onClick={() => setSelectedTheme(id)}
                  className={`text-xs px-3 py-1 rounded-full border font-medium transition-colors ${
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
      </header>

      {/* Toolbar */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
          <CategoryFilter
            selected={selectedCategories}
            available={availableCategories}
            onChange={setSelectedCategories}
          />
          <SortControls mode={sortMode} onChange={setSortMode} />
        </div>
      </div>

      {/* Gallery grid */}
      <main className="max-w-6xl mx-auto px-6 py-6">
        {filteredBlocks.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400 text-sm">
              No blocks match the current filters.
            </p>
            <button
              onClick={() => setSelectedCategories(new Set(availableCategories))}
              className="mt-3 text-xs text-gray-500 underline hover:text-gray-700"
            >
              Show all blocks
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBlocks.map((block) => (
              <BlockCard
                key={block.slug}
                block={block}
                themeId={selectedTheme}
                themeTokens={themeTokens}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
