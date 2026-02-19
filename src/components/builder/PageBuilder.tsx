import { useState, useRef, useEffect } from 'react';
import type { Block, TokenMap } from '../../types/block';
import { loadBlocks } from '../../data';
import { BlockPreview } from '../preview/BlockPreview';
import { buildConfluenceHtml, copyToClipboard } from '../../lib/clipboard';
import { SHARED_TOKENS } from '../../data/tokens/shared';
import { CATEGORY_LABELS } from '../gallery/BlockCard';

interface PageSection {
  id: string;
  block: Block;
  editedHtml: string | null; // null = not edited, use block.html
}

interface PageBuilderProps {
  themeId: string;
  themeTokens: TokenMap;
  onClose: () => void;
}

let sectionIdCounter = 0;
function nextId() {
  return `section-${++sectionIdCounter}-${Date.now()}`;
}

function buildEditableSectionDoc(html: string, themeTokens: TokenMap): string {
  const merged = { ...SHARED_TOKENS, ...themeTokens };

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<style>
:root { ${Object.entries(merged).map(([k,v]) => `${k}:${v}`).join(';')} }
body { margin:0; padding:16px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; color:#1a1a1a; }
[data-editable]:hover { outline:2px solid rgba(59,130,246,0.5); outline-offset:2px; border-radius:3px; cursor:text; }
[data-editable]:focus { outline:2px solid rgba(59,130,246,0.8); outline-offset:2px; border-radius:3px; }
</style></head><body>${html}
<script>
(function(){
  var tags=['H1','H2','H3','H4','H5','H6','P','SPAN','LI','TD','TH','LABEL','STRONG','EM','B','I','A','BLOCKQUOTE'];
  function isText(el){for(var c of el.childNodes)if(c.nodeType===3&&c.textContent.trim())return true;return false}
  var i=0;
  var w=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT);
  var n;
  while(n=w.nextNode()){if(tags.includes(n.tagName)&&isText(n)){n.contentEditable='true';n.setAttribute('data-editable',i++);n.style.minHeight='1em'}}
  document.body.addEventListener('input',function(){
    var c=document.body.cloneNode(true);
    c.querySelectorAll('[data-editable]').forEach(function(e){e.removeAttribute('contenteditable');e.removeAttribute('data-editable');e.style.removeProperty('min-height')});
    c.querySelectorAll('script').forEach(function(s){s.remove()});
    window.parent.postMessage({type:'section-update',html:c.innerHTML},'*');
  });
  window.parent.postMessage({type:'section-ready',count:i},'*');
})();
</script></body></html>`;
}

export function PageBuilder({ themeId, themeTokens, onClose }: PageBuilderProps) {
  const allBlocks = loadBlocks();
  const [sections, setSections] = useState<PageSection[]>([]);
  const [draggingBlockSlug, setDraggingBlockSlug] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const editIframeRef = useRef<HTMLIFrameElement>(null);
  const [editIframeHeight, setEditIframeHeight] = useState(400);

  // Listen for section edit updates
  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data?.type === 'section-update' && editingSection) {
        setSections((prev) =>
          prev.map((s) => (s.id === editingSection ? { ...s, editedHtml: e.data.html } : s))
        );
      }
      if (e.data?.type === 'section-ready') {
        const iframe = editIframeRef.current;
        if (iframe?.contentDocument?.body) {
          setEditIframeHeight(Math.max(300, iframe.contentDocument.body.scrollHeight + 32));
        }
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [editingSection]);

  function addBlock(block: Block) {
    setSections((prev) => [...prev, { id: nextId(), block, editedHtml: null }]);
  }

  function removeSection(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id));
    if (editingSection === id) setEditingSection(null);
  }

  function moveSection(id: string, direction: -1 | 1) {
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx < 0) return prev;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
      return next;
    });
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const slug = e.dataTransfer.getData('text/plain');
    const block = allBlocks.find((b) => b.slug === slug);
    if (block) addBlock(block);
    setDraggingBlockSlug(null);
  }

  function handleCopyAll() {
    const allHtml = sections
      .map((s) => {
        const html = s.editedHtml ?? s.block.html;
        return buildConfluenceHtml(html, themeId);
      })
      .join('\n\n<!-- section break -->\n\n');

    copyToClipboard(allHtml).then((r) => {
      if (r.success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }

  return (
    <div className="fixed inset-0 bg-gray-100 z-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            &larr; Back to Gallery
          </button>
          <h1 className="text-sm font-semibold text-gray-900">Page Builder</h1>
          <span className="text-xs text-gray-400">{sections.length} section{sections.length !== 1 ? 's' : ''}</span>
        </div>
        <div className="flex items-center gap-3">
          {sections.length > 0 && (
            <button
              onClick={handleCopyAll}
              className="text-sm px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
            >
              {copied ? 'Copied!' : 'Copy All HTML'}
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Block picker sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 overflow-y-auto flex-shrink-0 p-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Drag blocks to canvas
          </p>
          <div className="space-y-2">
            {allBlocks.map((block) => (
              <div
                key={block.slug}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', block.slug);
                  setDraggingBlockSlug(block.slug);
                }}
                onDragEnd={() => setDraggingBlockSlug(null)}
                onClick={() => addBlock(block)}
                className="p-2.5 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm cursor-grab active:cursor-grabbing transition-all bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-800 truncate">
                    {block.name}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-gray-400 flex-shrink-0">
                    {CATEGORY_LABELS[block.category] ?? block.category}
                  </span>
                </div>
                <div className="mt-1.5 rounded overflow-hidden border border-gray-100">
                  <BlockPreview
                    key={`builder-${block.slug}-${themeId}`}
                    html={block.html}
                    themeTokens={themeTokens}
                    scale={0.15}
                  />
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Canvas */}
        <main
          className={`flex-1 overflow-y-auto p-8 ${
            draggingBlockSlug ? 'bg-blue-50/50' : ''
          }`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          {sections.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <div className="text-6xl text-gray-200 mb-4">+</div>
                <p className="text-gray-400 text-sm">
                  Drag blocks from the sidebar or click to add
                </p>
                <p className="text-gray-300 text-xs mt-1">
                  Build your page section by section
                </p>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-4">
              {sections.map((section, idx) => (
                <div
                  key={section.id}
                  className={`bg-white rounded-xl border overflow-hidden ${
                    editingSection === section.id
                      ? 'border-blue-300 ring-2 ring-blue-100'
                      : 'border-gray-200'
                  }`}
                >
                  {/* Section toolbar */}
                  <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-600">
                        {section.block.name}
                      </span>
                      {section.editedHtml && (
                        <span className="text-[10px] text-blue-500">edited</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingSection(editingSection === section.id ? null : section.id)}
                        className={`text-xs px-2 py-1 rounded ${
                          editingSection === section.id
                            ? 'bg-blue-100 text-blue-700'
                            : 'text-gray-400 hover:text-gray-600'
                        }`}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => moveSection(section.id, -1)}
                        disabled={idx === 0}
                        className="text-xs px-1.5 py-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                      >
                        &uarr;
                      </button>
                      <button
                        onClick={() => moveSection(section.id, 1)}
                        disabled={idx === sections.length - 1}
                        className="text-xs px-1.5 py-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                      >
                        &darr;
                      </button>
                      <button
                        onClick={() => removeSection(section.id)}
                        className="text-xs px-1.5 py-1 text-red-400 hover:text-red-600"
                      >
                        &times;
                      </button>
                    </div>
                  </div>

                  {/* Preview or editor */}
                  {editingSection === section.id ? (
                    <iframe
                      ref={editIframeRef}
                      srcDoc={buildEditableSectionDoc(
                        section.editedHtml ?? section.block.html,
                        themeTokens
                      )}
                      sandbox="allow-same-origin allow-scripts"
                      title="Section editor"
                      onLoad={() => {
                        const iframe = editIframeRef.current;
                        if (iframe?.contentDocument?.body) {
                          setEditIframeHeight(Math.max(200, iframe.contentDocument.body.scrollHeight + 32));
                        }
                      }}
                      style={{
                        border: 'none',
                        width: '100%',
                        height: `${editIframeHeight}px`,
                        display: 'block',
                      }}
                    />
                  ) : (
                    <BlockPreview
                      key={`canvas-${section.id}-${themeId}`}
                      html={section.editedHtml ?? section.block.html}
                      themeTokens={themeTokens}
                      autoHeight
                    />
                  )}
                </div>
              ))}

              {/* Drop zone at bottom */}
              <div
                className="border-2 border-dashed border-gray-200 rounded-xl py-6 text-center text-gray-400 text-xs hover:border-gray-300 transition-colors"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
              >
                Drop a block here or pick from the sidebar
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
