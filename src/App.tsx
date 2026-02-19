import { loadBlocks } from './data';
import { BlockPreview } from './components/preview/BlockPreview';

function App() {
  const blocks = loadBlocks();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Confluence Kit</h1>
      <p className="text-gray-500 mt-2">Foundation scaffolding complete.</p>
      <p className="text-gray-400 mt-1 text-sm">Blocks loaded: {blocks.length}</p>
      {/* Dev test: BlockPreview with hardcoded HTML */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold mb-2">BlockPreview Test</h2>
        <BlockPreview
          html='<div style="padding:20px;background:#f0f0f0;"><h1 style="color:red;">Test Block</h1></div>'
          autoHeight
        />
      </div>
    </div>
  );
}

export default App;
