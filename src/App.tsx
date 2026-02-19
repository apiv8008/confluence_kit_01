import { loadBlocks } from './data';

function App() {
  const blocks = loadBlocks();
  console.log('loadBlocks():', blocks);
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Confluence Kit</h1>
      <p className="text-gray-500 mt-2">Foundation scaffolding complete.</p>
      <p className="text-gray-400 mt-1 text-sm">Blocks loaded: {blocks.length}</p>
    </div>
  );
}

export default App;
