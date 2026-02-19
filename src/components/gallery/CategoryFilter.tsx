import type { BlockCategory } from '../../types/block';

const ALL_CATEGORIES: { id: BlockCategory; label: string }[] = [
  { id: 'cards', label: 'Cards' },
  { id: 'callouts', label: 'Callouts' },
  { id: 'ctas', label: 'CTAs' },
  { id: 'split-panels', label: 'Split Panels' },
  { id: 'headers', label: 'Headers' },
  { id: 'footers', label: 'Footers' },
  { id: 'steps-lists', label: 'Steps / Lists' },
  { id: 'text', label: 'Text' },
  { id: 'tables', label: 'Tables' },
  { id: 'metrics', label: 'Metrics' },
  { id: 'dividers', label: 'Dividers' },
];

interface CategoryFilterProps {
  selected: Set<BlockCategory> | null; // null = "All" mode
  available: Set<BlockCategory>;
  onChange: (next: Set<BlockCategory> | null) => void;
}

export function CategoryFilter({ selected, available, onChange }: CategoryFilterProps) {
  const isAllMode = selected === null;

  function handleAllClick() {
    onChange(null);
  }

  function toggle(cat: BlockCategory) {
    if (selected === null) {
      // Transitioning from "All" to specific: select only this category
      onChange(new Set([cat]));
    } else {
      const next = new Set(selected);
      if (next.has(cat)) {
        next.delete(cat);
        // If nothing left, go back to "All" mode
        onChange(next.size === 0 ? null : next);
      } else {
        next.add(cat);
        // If all are now selected, go to "All" mode
        onChange(next.size === available.size ? null : next);
      }
    }
  }

  const visibleCategories = ALL_CATEGORIES.filter((c) => available.has(c.id));

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        onClick={handleAllClick}
        className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
          isAllMode
            ? 'bg-gray-900 text-white border-gray-900'
            : 'bg-white text-gray-500 border-gray-300 hover:border-gray-400'
        }`}
      >
        All
      </button>
      {visibleCategories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => toggle(cat.id)}
          className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
            !isAllMode && selected.has(cat.id)
              ? 'bg-gray-900 text-white border-gray-900'
              : 'bg-white text-gray-500 border-gray-300 hover:border-gray-400'
          }`}
        >
          {cat.label}
        </button>
      ))}
    </div>
  );
}
