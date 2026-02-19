import { useState, useRef, useEffect, useCallback } from 'react';
import type { Block, TokenMap } from '../../types/block';
import { loadBlocks } from '../../data';
import { BlockPreview } from '../preview/BlockPreview';
import { buildConfluenceHtml, copyToClipboard } from '../../lib/clipboard';
import { SHARED_TOKENS } from '../../data/tokens/shared';
import { buildTokenCss } from '../../lib/html-utils';
import { CATEGORY_LABELS } from '../gallery/BlockCard';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// -- Data model --

type LayoutType = '1-col' | '2-col-equal' | '2-col-wide-left' | '2-col-wide-right' | '3-col-equal';

interface BlockInColumn {
  id: string;
  block: Block;
  editedHtml: string | null;
}

interface PageRow {
  id: string;
  layout: LayoutType;
  columns: BlockInColumn[][];
}

interface PageBuilderProps {
  themeId: string;
  themeTokens: TokenMap;
  onClose: () => void;
}

const LAYOUT_OPTIONS: { value: LayoutType; label: string; cols: number }[] = [
  { value: '1-col', label: 'Full Width', cols: 1 },
  { value: '2-col-equal', label: '2 Columns (50/50)', cols: 2 },
  { value: '2-col-wide-left', label: '2 Columns (66/33)', cols: 2 },
  { value: '2-col-wide-right', label: '2 Columns (33/66)', cols: 2 },
  { value: '3-col-equal', label: '3 Columns (33/33/33)', cols: 3 },
];

function getLayoutConfig(layout: LayoutType) {
  return LAYOUT_OPTIONS.find((l) => l.value === layout) ?? LAYOUT_OPTIONS[0];
}

let idCounter = 0;
function uid() { return `b-${++idCounter}-${Date.now()}`; }

function buildEditableSectionDoc(html: string, themeTokens: TokenMap): string {
  const merged = { ...SHARED_TOKENS, ...themeTokens };
  const tokenCss = buildTokenCss(merged);

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<style>
:root {
${tokenCss}
}
body { margin:0; padding:16px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; color:#1a1a1a; }
[data-editable]:hover { outline:2px solid rgba(59,130,246,0.5); outline-offset:2px; border-radius:3px; cursor:text; }
[data-editable]:focus { outline:2px solid rgba(59,130,246,0.8); outline-offset:2px; border-radius:3px; }
</style></head><body>${html}
<script>
(function(){
  var tags=['H1','H2','H3','H4','H5','H6','P','SPAN','LI','TD','TH','LABEL','STRONG','EM','B','I','A','BLOCKQUOTE','DIV'];
  function isText(el){for(var j=0;j<el.childNodes.length;j++)if(el.childNodes[j].nodeType===3&&el.childNodes[j].textContent.trim())return true;return false}
  var w=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT);
  var cands=[];var n;
  while(n=w.nextNode()){if(tags.indexOf(n.tagName)>=0&&isText(n))cands.push(n)}
  var i=0;
  for(var k=cands.length-1;k>=0;k--){if(!cands[k].querySelector('[data-editable]')){cands[k].contentEditable='true';cands[k].setAttribute('data-editable',i++);cands[k].style.minHeight='1em'}}
  document.body.addEventListener('input',function(){
    var c=document.body.cloneNode(true);
    c.querySelectorAll('[data-editable]').forEach(function(e){e.removeAttribute('contenteditable');e.removeAttribute('data-editable');e.style.removeProperty('min-height')});
    c.querySelectorAll('script').forEach(function(s){s.remove()});
    window.parent.postMessage({type:'section-update',html:c.innerHTML},'*');
  });

  window.addEventListener('message',function(e){
    if(e.data&&e.data.type==='format'){
      var cmd=e.data.command,val=e.data.value;
      if(cmd==='bold')document.execCommand('bold',false);
      else if(cmd==='italic')document.execCommand('italic',false);
      else if(cmd==='underline')document.execCommand('underline',false);
      else if(cmd==='color'){var s=window.getSelection();if(s&&s.rangeCount>0&&!s.isCollapsed){var r=s.getRangeAt(0);var sp=document.createElement('span');sp.style.color=val;r.surroundContents(sp)}}
      else if(cmd==='fontSize'){var s2=window.getSelection();if(s2&&s2.rangeCount>0&&!s2.isCollapsed){var r2=s2.getRangeAt(0);var sp2=document.createElement('span');sp2.style.fontSize=val;r2.surroundContents(sp2)}}
      else if(cmd==='insertParagraph'){var s3=window.getSelection();if(s3&&s3.rangeCount>0){var r3=s3.getRangeAt(0);r3.deleteContents();var pp=document.createElement('div');pp.style.margin='12px 0';pp.style.minHeight='1em';pp.textContent='New paragraph';pp.contentEditable='true';pp.setAttribute('data-editable','new');r3.insertNode(pp);var nr=document.createRange();nr.selectNodeContents(pp);s3.removeAllRanges();s3.addRange(nr)}else{var pp2=document.createElement('div');pp2.style.margin='12px 0';pp2.style.minHeight='1em';pp2.textContent='New paragraph';pp2.contentEditable='true';pp2.setAttribute('data-editable','new');document.body.appendChild(pp2)}}
      else if(cmd==='insertImage'){var img=document.createElement('img');img.src=val;img.style.maxWidth='100%';img.style.height='auto';img.style.borderRadius='8px';img.style.margin='12px 0';var s4=window.getSelection();if(s4&&s4.rangeCount>0){s4.getRangeAt(0).insertNode(img)}else{document.body.appendChild(img)}}
      setTimeout(function(){
        var c2=document.body.cloneNode(true);
        c2.querySelectorAll('[data-editable]').forEach(function(el){el.removeAttribute('contenteditable');el.removeAttribute('data-editable');el.style.removeProperty('min-height')});
        c2.querySelectorAll('script').forEach(function(s3){s3.remove()});
        window.parent.postMessage({type:'section-update',html:c2.innerHTML},'*');
      },50);
    }
  });

  window.parent.postMessage({type:'section-ready',count:i},'*');
})();
</script></body></html>`;
}

// -- Draggable sidebar block --

function DraggableSidebarBlock({ block, themeTokens }: { block: Block; themeTokens: TokenMap }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `sidebar:${block.slug}`,
    data: { type: 'sidebar-block', block },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`p-2 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm cursor-grab active:cursor-grabbing transition-all bg-white ${isDragging ? 'opacity-40' : ''}`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[11px] font-medium text-gray-800 truncate">{block.name}</span>
        <span className="text-[9px] uppercase tracking-wider text-gray-400 flex-shrink-0">
          {CATEGORY_LABELS[block.category] ?? block.category}
        </span>
      </div>
      <div className="mt-1 rounded overflow-hidden border border-gray-100">
        <BlockPreview key={`sb-${block.slug}`} html={block.html} themeTokens={themeTokens} scale={0.14} />
      </div>
    </div>
  );
}

// -- Droppable column --

function DroppableColumn({
  rowId,
  colIdx,
  flexVal,
  children,
}: {
  rowId: string;
  colIdx: number;
  flexVal: number;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${rowId}:${colIdx}`,
    data: { type: 'column', rowId, colIdx },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ flex: flexVal }}
      className={`bg-white min-h-[80px] p-2 transition-colors ${isOver ? 'bg-blue-50' : ''}`}
    >
      {children}
    </div>
  );
}

// -- Droppable canvas (for creating new rows) --

function DroppableCanvas({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'canvas',
    data: { type: 'canvas' },
  });

  return (
    <main
      ref={setNodeRef}
      className={`flex-1 overflow-y-auto p-6 transition-colors ${isOver ? 'bg-blue-50/30' : ''}`}
    >
      {children}
    </main>
  );
}

// -- Sortable row wrapper --

function SortableRow({
  row,
  rowIdx,
  totalRows,
  children,
  onMoveUp,
  onMoveDown,
  onRemove,
  onChangeLayout,
}: {
  row: PageRow;
  rowIdx: number;
  totalRows: number;
  children: React.ReactNode;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  onChangeLayout: (layout: LayoutType) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Row toolbar */}
      <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Drag handle */}
          <button
            {...attributes}
            {...listeners}
            className="text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing px-1"
            title="Drag to reorder"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <circle cx="5" cy="3" r="1.5" /><circle cx="11" cy="3" r="1.5" />
              <circle cx="5" cy="8" r="1.5" /><circle cx="11" cy="8" r="1.5" />
              <circle cx="5" cy="13" r="1.5" /><circle cx="11" cy="13" r="1.5" />
            </svg>
          </button>
          <select
            value={row.layout}
            onChange={(e) => onChangeLayout(e.target.value as LayoutType)}
            className="text-xs border border-gray-200 rounded px-2 py-1 bg-white text-gray-600"
          >
            {LAYOUT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onMoveUp} disabled={rowIdx === 0} className="text-xs px-1.5 py-1 text-gray-400 hover:text-gray-600 disabled:opacity-30">&uarr;</button>
          <button onClick={onMoveDown} disabled={rowIdx === totalRows - 1} className="text-xs px-1.5 py-1 text-gray-400 hover:text-gray-600 disabled:opacity-30">&darr;</button>
          <button onClick={onRemove} className="text-xs px-1.5 py-1 text-red-400 hover:text-red-600">&times;</button>
        </div>
      </div>
      {children}
    </div>
  );
}

// -- Main component --

export function PageBuilder({ themeId, themeTokens, onClose }: PageBuilderProps) {
  const allBlocks = loadBlocks();
  const [rows, setRows] = useState<PageRow[]>([]);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAddRow, setShowAddRow] = useState(false);
  const editIframeRefs = useRef<Map<string, HTMLIFrameElement>>(new Map());
  // CRITICAL: Store srcdocs in a ref so they don't change on every state update.
  // Recomputing srcdoc while editing reloads the iframe and kills contentEditable focus.
  const editSrcdocs = useRef<Map<string, string>>(new Map());
  const [editHeights, setEditHeights] = useState<Record<string, number>>({});
  const [activeDragBlock, setActiveDragBlock] = useState<Block | null>(null);
  const [blockPicker, setBlockPicker] = useState<{ rowId: string; colIdx: number } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // Listen for edits from any iframe
  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data?.type === 'section-update' && editingBlockId) {
        setRows((prev) =>
          prev.map((row) => ({
            ...row,
            columns: row.columns.map((col) =>
              col.map((b) => (b.id === editingBlockId ? { ...b, editedHtml: e.data.html } : b))
            ),
          }))
        );
      }
      if (e.data?.type === 'section-ready' && editingBlockId) {
        const iframe = editIframeRefs.current.get(editingBlockId);
        if (iframe?.contentDocument?.body) {
          setEditHeights((prev) => ({
            ...prev,
            [editingBlockId]: Math.max(200, iframe.contentDocument!.body.scrollHeight + 32),
          }));
        }
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [editingBlockId]);

  const totalBlocks = rows.reduce((sum, row) => sum + row.columns.reduce((s, col) => s + col.length, 0), 0);
  const rowIds = rows.map((r) => r.id);

  // -- Drag handlers --

  function handleDragStart(event: DragStartEvent) {
    const { active } = event;
    const id = String(active.id);
    if (id.startsWith('sidebar:')) {
      const data = active.data.current as { block: Block } | undefined;
      if (data?.block) setActiveDragBlock(data.block);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragBlock(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    // Sidebar block dropped onto column
    if (activeId.startsWith('sidebar:') && overId.startsWith('column:')) {
      const data = active.data.current as { block: Block } | undefined;
      const overData = over.data.current as { rowId: string; colIdx: number } | undefined;
      if (data?.block && overData) {
        addBlockToColumn(data.block, overData.rowId, overData.colIdx);
      }
      return;
    }

    // Sidebar block dropped onto canvas (create new row)
    if (activeId.startsWith('sidebar:') && overId === 'canvas') {
      const data = active.data.current as { block: Block } | undefined;
      if (data?.block) {
        setRows((prev) => [
          ...prev,
          {
            id: uid(),
            layout: '1-col',
            columns: [[{ id: uid(), block: data.block, editedHtml: null }]],
          },
        ]);
      }
      return;
    }

    // Row reordering (sortable)
    if (!activeId.startsWith('sidebar:') && !activeId.startsWith('column:')) {
      const oldIndex = rows.findIndex((r) => r.id === activeId);
      const newIndex = rows.findIndex((r) => r.id === overId);
      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        setRows((prev) => arrayMove(prev, oldIndex, newIndex));
      }
    }
  }

  // -- Row operations --

  function addRow(layout: LayoutType) {
    const config = getLayoutConfig(layout);
    const columns: BlockInColumn[][] = Array.from({ length: config.cols }, () => []);
    setRows((prev) => [...prev, { id: uid(), layout, columns }]);
    setShowAddRow(false);
  }

  function removeRow(rowId: string) {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  }

  function moveRow(rowId: string, dir: -1 | 1) {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === rowId);
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      return arrayMove(prev, idx, newIdx);
    });
  }

  function changeLayout(rowId: string, layout: LayoutType) {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const config = getLayoutConfig(layout);
        const allBlocksFlat = row.columns.flat();
        const newColumns: BlockInColumn[][] = Array.from({ length: config.cols }, () => []);
        allBlocksFlat.forEach((b, i) => {
          newColumns[i % config.cols].push(b);
        });
        return { ...row, layout, columns: newColumns };
      })
    );
  }

  // -- Block operations --

  function addBlockToColumn(block: Block, rowId: string, colIdx: number) {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const newCols = row.columns.map((col, i) =>
          i === colIdx ? [...col, { id: uid(), block, editedHtml: null }] : col
        );
        return { ...row, columns: newCols };
      })
    );
  }

  function removeBlock(blockId: string) {
    if (editingBlockId === blockId) setEditingBlockId(null);
    editSrcdocs.current.delete(blockId);
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        columns: row.columns.map((col) => col.filter((b) => b.id !== blockId)),
      }))
    );
  }

  function startEditing(itemId: string, html: string) {
    editSrcdocs.current.set(itemId, buildEditableSectionDoc(html, themeTokens));
    setEditingBlockId(itemId);
  }

  function stopEditing() {
    setEditingBlockId(null);
  }

  // -- Format toolbar --

  function sendFormat(command: string, value?: string) {
    if (!editingBlockId) return;
    const iframe = editIframeRefs.current.get(editingBlockId);
    iframe?.contentWindow?.postMessage({ type: 'format', command, value }, '*');
  }

  // -- Export --

  function handleCopyAll() {
    const htmlParts: string[] = [];
    for (const row of rows) {
      const config = getLayoutConfig(row.layout);
      const colHtmls = row.columns.map((col) =>
        col.map((b) => buildConfluenceHtml(b.editedHtml ?? b.block.html, themeId)).join('\n')
      );

      if (config.cols === 1) {
        htmlParts.push(colHtmls[0] || '');
      } else {
        const flexWidths = row.layout === '2-col-wide-left' ? [2, 1]
          : row.layout === '2-col-wide-right' ? [1, 2]
          : colHtmls.map(() => 1);

        const colDivs = colHtmls.map((html, i) =>
          `<div style="flex:${flexWidths[i]};min-width:0;">${html}</div>`
        ).join('\n');

        htmlParts.push(
          `<div style="display:flex;gap:16px;margin-bottom:24px;">\n${colDivs}\n</div>`
        );
      }
    }

    const allHtml = htmlParts.join('\n\n');
    copyToClipboard(allHtml).then((r) => {
      if (r.success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }

  // -- Unsaved changes warning --

  const handleClose = useCallback(() => {
    if (totalBlocks > 0) {
      if (!window.confirm('You have unsaved work in the page builder. Leave anyway?')) return;
    }
    onClose();
  }, [totalBlocks, onClose]);

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="fixed inset-0 bg-gray-100 z-50 flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={handleClose} className="text-sm text-gray-500 hover:text-gray-700">&larr; Back to Gallery</button>
            <h1 className="text-sm font-semibold text-gray-900">Page Builder</h1>
            <span className="text-xs text-gray-400">{totalBlocks} block{totalBlocks !== 1 ? 's' : ''} in {rows.length} row{rows.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="flex items-center gap-3">
            {totalBlocks > 0 && (
              <button onClick={handleCopyAll} className="text-sm px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium">
                {copied ? 'Copied!' : 'Copy All HTML'}
              </button>
            )}
          </div>
        </header>

        {/* Format toolbar — shown when editing */}
        {editingBlockId && (
          <div className="bg-white border-b border-gray-100 px-6 py-2 flex items-center gap-1 flex-shrink-0">
            <span className="text-xs text-gray-400 mr-2">Format:</span>
            <button onClick={() => sendFormat('bold')} className="px-2 py-1 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded">B</button>
            <button onClick={() => sendFormat('italic')} className="px-2 py-1 text-xs italic text-gray-600 hover:bg-gray-100 rounded">I</button>
            <button onClick={() => sendFormat('underline')} className="px-2 py-1 text-xs underline text-gray-600 hover:bg-gray-100 rounded">U</button>
            <div className="w-px h-4 bg-gray-200 mx-1" />
            <label className="flex items-center gap-1 text-xs text-gray-500">
              Color
              <input type="color" defaultValue="#000000" onChange={(e) => sendFormat('color', e.target.value)} className="w-5 h-5 border border-gray-300 rounded cursor-pointer" />
            </label>
            <div className="w-px h-4 bg-gray-200 mx-1" />
            <select defaultValue="" onChange={(e) => { if (e.target.value) sendFormat('fontSize', e.target.value); e.target.value = ''; }} className="text-xs border border-gray-200 rounded px-1.5 py-1 text-gray-600 bg-white">
              <option value="" disabled>Size</option>
              <option value="12px">12</option>
              <option value="14px">14</option>
              <option value="16px">16</option>
              <option value="20px">20</option>
              <option value="24px">24</option>
              <option value="32px">32</option>
            </select>
            <div className="w-px h-4 bg-gray-200 mx-1" />
            <button onClick={() => sendFormat('insertParagraph')} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded">+ Para</button>
            <button
              onClick={() => { const url = prompt('Image URL:'); if (url) sendFormat('insertImage', url); }}
              className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded"
            >+ Image</button>
          </div>
        )}

        <div className="flex-1 flex overflow-hidden">
          {/* Block picker sidebar */}
          <aside className="w-56 bg-white border-r border-gray-200 overflow-y-auto flex-shrink-0 p-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Blocks</p>
            <div className="space-y-2">
              {allBlocks.map((block) => (
                <DraggableSidebarBlock key={block.slug} block={block} themeTokens={themeTokens} />
              ))}
            </div>
          </aside>

          {/* Canvas */}
          <DroppableCanvas>
            {rows.length === 0 && !showAddRow ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="text-5xl text-gray-200 mb-3">+</div>
                  <p className="text-gray-400 text-sm">Drag blocks from the sidebar, or</p>
                  <button
                    onClick={() => setShowAddRow(true)}
                    className="mt-3 text-xs px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
                  >
                    Add a row
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-4">
                <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
                  {rows.map((row, rowIdx) => {
                    const config = getLayoutConfig(row.layout);
                    return (
                      <SortableRow
                        key={row.id}
                        row={row}
                        rowIdx={rowIdx}
                        totalRows={rows.length}
                        onMoveUp={() => moveRow(row.id, -1)}
                        onMoveDown={() => moveRow(row.id, 1)}
                        onRemove={() => removeRow(row.id)}
                        onChangeLayout={(layout) => changeLayout(row.id, layout)}
                      >
                        {/* Columns */}
                        <div className={`flex ${config.cols > 1 ? 'gap-px bg-gray-100' : ''}`}>
                          {row.columns.map((col, colIdx) => {
                            const flexVal = row.layout === '2-col-wide-left' ? (colIdx === 0 ? 2 : 1)
                              : row.layout === '2-col-wide-right' ? (colIdx === 0 ? 1 : 2) : 1;

                            return (
                              <DroppableColumn key={colIdx} rowId={row.id} colIdx={colIdx} flexVal={flexVal}>
                                {col.length === 0 ? (
                                  <div className="h-full min-h-[60px] flex flex-col items-center justify-center gap-2">
                                    <div className="border-2 border-dashed border-gray-200 rounded-lg w-full flex-1 min-h-[40px] flex items-center justify-center text-xs text-gray-400">
                                      Drag block here
                                    </div>
                                    <button
                                      onClick={() => setBlockPicker({ rowId: row.id, colIdx })}
                                      className="text-[10px] px-2 py-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                                    >
                                      + Add block
                                    </button>
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    {col.map((item) => {
                                      const isEditing = editingBlockId === item.id;
                                      return (
                                        <div key={item.id} className={`border rounded-lg overflow-hidden ${isEditing ? 'border-blue-300 ring-1 ring-blue-100' : 'border-gray-200'}`}>
                                          <div className="px-2 py-1 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                                            <span className="text-[10px] font-medium text-gray-500 truncate">{item.block.name}</span>
                                            <div className="flex items-center gap-0.5">
                                              <button
                                                onClick={() => isEditing ? stopEditing() : startEditing(item.id, item.editedHtml ?? item.block.html)}
                                                className={`text-[10px] px-1.5 py-0.5 rounded ${isEditing ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:text-gray-600'}`}
                                              >
                                                {isEditing ? 'Done' : 'Edit'}
                                              </button>
                                              <button onClick={() => removeBlock(item.id)} className="text-[10px] px-1 py-0.5 text-red-400 hover:text-red-600">&times;</button>
                                            </div>
                                          </div>

                                          {isEditing ? (
                                            <iframe
                                              ref={(el) => {
                                                if (el) editIframeRefs.current.set(item.id, el);
                                                else editIframeRefs.current.delete(item.id);
                                              }}
                                              srcDoc={editSrcdocs.current.get(item.id) || ''}
                                              sandbox="allow-same-origin allow-scripts"
                                              title="Section editor"
                                              onLoad={() => {
                                                const iframe = editIframeRefs.current.get(item.id);
                                                if (iframe?.contentDocument?.body) {
                                                  setEditHeights((prev) => ({
                                                    ...prev,
                                                    [item.id]: Math.max(150, iframe.contentDocument!.body.scrollHeight + 32),
                                                  }));
                                                }
                                              }}
                                              style={{ border: 'none', width: '100%', height: `${editHeights[item.id] ?? 300}px`, display: 'block' }}
                                            />
                                          ) : (
                                            <div
                                              className="cursor-pointer"
                                              onClick={() => startEditing(item.id, item.editedHtml ?? item.block.html)}
                                              title="Click to edit"
                                            >
                                              <BlockPreview
                                                key={`cv-${item.id}`}
                                                html={item.editedHtml ?? item.block.html}
                                                themeTokens={themeTokens}
                                                autoHeight
                                              />
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                    <button
                                      onClick={() => setBlockPicker({ rowId: row.id, colIdx })}
                                      className="w-full text-[10px] py-1 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded text-center"
                                    >
                                      + Add block
                                    </button>
                                  </div>
                                )}
                              </DroppableColumn>
                            );
                          })}
                        </div>
                      </SortableRow>
                    );
                  })}
                </SortableContext>

                {/* Add row */}
                {showAddRow ? (
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <p className="text-xs font-medium text-gray-600 mb-3">Choose row layout:</p>
                    <div className="flex flex-wrap gap-2">
                      {LAYOUT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => addRow(opt.value)}
                          className="text-xs px-3 py-2 border border-gray-200 rounded-lg hover:border-gray-400 hover:bg-gray-50 text-gray-600"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setShowAddRow(false)} className="mt-2 text-xs text-gray-400 hover:text-gray-600">Cancel</button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAddRow(true)}
                    className="w-full border-2 border-dashed border-gray-200 rounded-xl py-4 text-center text-gray-400 text-xs hover:border-gray-300 hover:text-gray-500 transition-colors"
                  >
                    + Add row
                  </button>
                )}
              </div>
            )}
          </DroppableCanvas>
        </div>
      </div>

      {/* Block picker popover */}
      {blockPicker && (
        <div className="fixed inset-0 z-[60]" onClick={() => setBlockPicker(null)}>
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-xl shadow-2xl border border-gray-200 w-80 max-h-[60vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <p className="text-sm font-medium text-gray-700">Choose a block</p>
              <button onClick={() => setBlockPicker(null)} className="text-gray-400 hover:text-gray-600">&times;</button>
            </div>
            <div className="overflow-y-auto p-2 space-y-1">
              {allBlocks.map((block) => (
                <button
                  key={block.slug}
                  onClick={() => {
                    addBlockToColumn(block, blockPicker.rowId, blockPicker.colIdx);
                    setBlockPicker(null);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-3 group"
                >
                  <div className="w-16 h-10 rounded border border-gray-100 overflow-hidden flex-shrink-0">
                    <BlockPreview html={block.html} themeTokens={themeTokens} scale={0.08} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-700 truncate group-hover:text-gray-900">{block.name}</p>
                    <p className="text-[10px] text-gray-400 truncate">{block.bestFor}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Drag overlay — ghost preview while dragging from sidebar */}
      <DragOverlay dropAnimation={null}>
        {activeDragBlock && (
          <div className="w-48 rounded-lg border border-blue-300 bg-white shadow-lg p-2 opacity-90">
            <p className="text-[11px] font-medium text-gray-800 truncate mb-1">{activeDragBlock.name}</p>
            <div className="rounded overflow-hidden border border-gray-100">
              <BlockPreview html={activeDragBlock.html} themeTokens={themeTokens} scale={0.12} />
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
