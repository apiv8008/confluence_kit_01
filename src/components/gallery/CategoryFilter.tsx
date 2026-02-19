import type { BlockCategory } from '../../types/block';

const ALL_CATEGORIES: { id: BlockCategory; label: string }[] = [
  { id: 'cards', label: 'Cards' },
  { id: 'callouts', label: 'Callouts' },
  { id: 'ctas', label: 'CTAs' },
  { id: 'split-panels', label: 'Split Panels' },
  { id: 'headers', label: 'Headers' },
  { id: 'footers', label: 'Footers' },
  { id: 'steps-lists', label: 'Steps / Lists' },
  { id: 'dividers', label: 'Dividers' },
];

interface CategoryFilterProps {
  selected: Set<BlockCategory>;
  available: Set<BlockCategory>;
  onChange: (next: Set<BlockCategory>) => void;
}

export function CategoryFilter({ selected, available, onChange }: CategoryFilterProps) {
  const allSelected = selected.size === available.size;

  function toggleAll() {
    onChange(allSelected ? new Set() : new Set(available));
  }

  function toggle(cat: BlockCategory) {
    const next = new Set(selected);
    if (next.has(cat)) {
      next.delete(cat);
    } else {
      next.add(cat);
    }
    onChange(next);
  }

  const visibleCategories = ALL_CATEGORIES.filter((c) => available.has(c.id));

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        onClick={toggleAll}
        className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
          allSelected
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
            selected.has(cat.id)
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
