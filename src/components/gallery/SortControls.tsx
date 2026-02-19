export type SortMode = 'az' | 'newest';

interface SortControlsProps {
  mode: SortMode;
  onChange: (mode: SortMode) => void;
}

export function SortControls({ mode, onChange }: SortControlsProps) {
  return (
    <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
      <button
        onClick={() => onChange('az')}
        className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
          mode === 'az'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        A–Z
      </button>
      <button
        onClick={() => onChange('newest')}
        className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
          mode === 'newest'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        Newest
      </button>
    </div>
  );
}
