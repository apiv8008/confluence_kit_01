import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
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

const BUILT_IN_BLOCKS: Block[] = [
  {
    slug: 'builtin-divider', name: 'Divider', category: 'dividers',
    html: '<hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />',
    description: 'Horizontal divider line', bestFor: 'Separating sections',
    tags: ['divider'], keywords: ['line', 'separator', 'hr'],
    compatibleThemes: ['green'], dateAdded: '2025-01-01', confluenceCaveats: '', usageNotes: '',
  },
  {
    slug: 'builtin-spacer', name: 'Spacer', category: 'dividers',
    html: '<div style="height:48px;"></div>',
    description: 'Empty vertical space', bestFor: 'Adding space between sections',
    tags: ['spacer'], keywords: ['space', 'gap', 'padding'],
    compatibleThemes: ['green'], dateAdded: '2025-01-01', confluenceCaveats: '', usageNotes: '',
  },
  {
    slug: 'builtin-table', name: 'Table', category: 'custom',
    html: '<table style="width:100%;border-collapse:collapse;"><thead><tr><th style="border:1px solid #e5e7eb;padding:8px 12px;background:#f9fafb;text-align:left;font-weight:600;">Column 1</th><th style="border:1px solid #e5e7eb;padding:8px 12px;background:#f9fafb;text-align:left;font-weight:600;">Column 2</th><th style="border:1px solid #e5e7eb;padding:8px 12px;background:#f9fafb;text-align:left;font-weight:600;">Column 3</th></tr></thead><tbody><tr><td style="border:1px solid #e5e7eb;padding:8px 12px;">Cell 1</td><td style="border:1px solid #e5e7eb;padding:8px 12px;">Cell 2</td><td style="border:1px solid #e5e7eb;padding:8px 12px;">Cell 3</td></tr><tr><td style="border:1px solid #e5e7eb;padding:8px 12px;">Cell 4</td><td style="border:1px solid #e5e7eb;padding:8px 12px;">Cell 5</td><td style="border:1px solid #e5e7eb;padding:8px 12px;">Cell 6</td></tr></tbody></table>',
    description: 'Editable data table', bestFor: 'Structured data display',
    tags: ['table'], keywords: ['table', 'grid', 'data', 'rows', 'columns'],
    compatibleThemes: ['green'], dateAdded: '2025-01-01', confluenceCaveats: '', usageNotes: '',
  },
  {
    slug: 'builtin-button', name: 'Button / CTA', category: 'ctas',
    html: '<div style="text-align:center;padding:16px 0;"><a href="#" style="display:inline-block;padding:12px 32px;background-color:#1a7f37;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;font-size:16px;">Call to Action</a></div>',
    description: 'Styled clickable button', bestFor: 'Links and call-to-action buttons',
    tags: ['button', 'cta'], keywords: ['button', 'action', 'link'],
    compatibleThemes: ['green'], dateAdded: '2025-01-01', confluenceCaveats: '', usageNotes: '',
  },
];

const PAGE_TEMPLATES: { name: string; description: string; layouts: LayoutType[] }[] = [
  { name: 'Status Report', description: 'Header + 2-col body + footer', layouts: ['1-col', '2-col-equal', '1-col'] },
  { name: 'Newsletter', description: 'Header + content + 3-col cards + CTA', layouts: ['1-col', '1-col', '3-col-equal', '1-col'] },
  { name: 'Dashboard', description: '3-col metrics + 2-col details + footer', layouts: ['3-col-equal', '2-col-wide-left', '1-col'] },
];

function buildEditableSectionDoc(html: string, themeTokens: TokenMap): string {
  const merged = { ...SHARED_TOKENS, ...themeTokens };
  const tokenCss = buildTokenCss(merged);

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<style>
:root {
${tokenCss}
}
body { margin:0; padding:8px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; color:#1a1a1a; }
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

  var savedRange=null;
  document.addEventListener('selectionchange',function(){
    var sel=window.getSelection();
    if(sel&&sel.rangeCount>0&&!sel.isCollapsed){savedRange=sel.getRangeAt(0).cloneRange()}
  });
  function restoreSel(){if(savedRange){var sel=window.getSelection();sel.removeAllRanges();sel.addRange(savedRange)}}

  function notifyUpdate(){
    var c=document.body.cloneNode(true);
    c.querySelectorAll('[data-editable]').forEach(function(e){e.removeAttribute('contenteditable');e.removeAttribute('data-editable');e.style.removeProperty('min-height')});
    c.querySelectorAll('script').forEach(function(s){s.remove()});
    window.parent.postMessage({type:'section-update',html:c.innerHTML},'*');
  }
  document.body.addEventListener('input',notifyUpdate);

  window.addEventListener('message',function(e){
    if(e.data&&e.data.type==='format'){
      var cmd=e.data.command,val=e.data.value;
      if(cmd==='undo')document.execCommand('undo',false);
      else if(cmd==='redo')document.execCommand('redo',false);
      else if(cmd==='bold'){restoreSel();document.execCommand('bold',false)}
      else if(cmd==='italic'){restoreSel();document.execCommand('italic',false)}
      else if(cmd==='underline'){restoreSel();document.execCommand('underline',false)}
      else if(cmd==='strikethrough'){restoreSel();document.execCommand('strikethrough',false)}
      else if(cmd==='alignLeft'){restoreSel();document.execCommand('justifyLeft',false)}
      else if(cmd==='alignCenter'){restoreSel();document.execCommand('justifyCenter',false)}
      else if(cmd==='alignRight'){restoreSel();document.execCommand('justifyRight',false)}
      else if(cmd==='insertUnorderedList'){restoreSel();document.execCommand('insertUnorderedList',false)}
      else if(cmd==='insertOrderedList'){restoreSel();document.execCommand('insertOrderedList',false)}
      else if(cmd==='createLink'){restoreSel();document.execCommand('createLink',false,val)}
      else if(cmd==='heading'){restoreSel();document.execCommand('formatBlock',false,val)}
      else if(cmd==='color'){restoreSel();var s=window.getSelection();if(s&&s.rangeCount>0&&!s.isCollapsed){var f=s.getRangeAt(0).extractContents();var sp=document.createElement('span');sp.style.color=val;sp.appendChild(f);s.getRangeAt(0).insertNode(sp)}}
      else if(cmd==='fontSize'){restoreSel();var s2=window.getSelection();if(s2&&s2.rangeCount>0&&!s2.isCollapsed){var f2=s2.getRangeAt(0).extractContents();var sp2=document.createElement('span');sp2.style.fontSize=val;sp2.appendChild(f2);s2.getRangeAt(0).insertNode(sp2)}}
      else if(cmd==='insertParagraph'){restoreSel();var s3=window.getSelection();if(s3&&s3.rangeCount>0){var r3=s3.getRangeAt(0);r3.deleteContents();var pp=document.createElement('div');pp.style.margin='12px 0';pp.style.minHeight='1em';pp.textContent='New paragraph';pp.contentEditable='true';pp.setAttribute('data-editable','new');r3.insertNode(pp);var nr=document.createRange();nr.selectNodeContents(pp);s3.removeAllRanges();s3.addRange(nr)}else{var pp2=document.createElement('div');pp2.style.margin='12px 0';pp2.style.minHeight='1em';pp2.textContent='New paragraph';pp2.contentEditable='true';pp2.setAttribute('data-editable','new');document.body.appendChild(pp2)}}
      else if(cmd==='deleteBack'){document.execCommand('delete',false)}
      else if(cmd==='insertHR'){restoreSel();document.execCommand('insertHTML',false,'<hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />')}
      else if(cmd==='insertImage'){var img=document.createElement('img');img.src=val;img.style.maxWidth='100%';img.style.height='auto';img.style.borderRadius='8px';img.style.margin='12px 0';restoreSel();var s4=window.getSelection();if(s4&&s4.rangeCount>0){s4.getRangeAt(0).insertNode(img)}else{document.body.appendChild(img)}}
      else if(cmd==='toggleFrame'){if(rootEl&&origFrame){if(val==='off'){rootEl.style.border='none';rootEl.style.borderRadius='0';rootEl.style.background='transparent';rootEl.style.boxShadow='none'}else{rootEl.style.border=origFrame.border;rootEl.style.borderRadius=origFrame.borderRadius;rootEl.style.background=origFrame.background;rootEl.style.boxShadow=origFrame.boxShadow}}}
      else if(cmd==='deleteElement'){var de=document.querySelector('[data-editable="'+val+'"]');if(de)de.remove()}
      else if(cmd==='duplicateElement'){var du=document.querySelector('[data-editable="'+val+'"]');if(du){var cl=du.cloneNode(true);cl.setAttribute('data-editable','dup-'+Date.now());du.parentNode.insertBefore(cl,du.nextSibling)}}
      else if(cmd==='copyElementHtml'){var ce=document.querySelector('[data-editable="'+val+'"]');if(ce){var cc=ce.cloneNode(true);cc.removeAttribute('contenteditable');cc.removeAttribute('data-editable');cc.style.removeProperty('min-height');window.parent.postMessage({type:'copy-element-html',html:cc.outerHTML},'*')}}
      setTimeout(notifyUpdate,50);
    }
  });

  var rootEl=document.body.firstElementChild;
  var origFrame=null;
  if(rootEl){origFrame={border:rootEl.style.border,borderRadius:rootEl.style.borderRadius,background:rootEl.style.background,boxShadow:rootEl.style.boxShadow}}

  document.addEventListener('keydown',function(e){
    var ctrl=e.ctrlKey||e.metaKey;
    if(ctrl&&e.shiftKey&&(e.key==='z'||e.key==='Z')){e.preventDefault();document.execCommand('redo',false);setTimeout(notifyUpdate,50)}
    else if(ctrl&&!e.shiftKey){
      if(e.key==='z'){e.preventDefault();document.execCommand('undo',false);setTimeout(notifyUpdate,50)}
      else if(e.key==='y'){e.preventDefault();document.execCommand('redo',false);setTimeout(notifyUpdate,50)}
      else if(e.key==='b'){e.preventDefault();document.execCommand('bold',false);setTimeout(notifyUpdate,50)}
      else if(e.key==='i'){e.preventDefault();document.execCommand('italic',false);setTimeout(notifyUpdate,50)}
      else if(e.key==='u'){e.preventDefault();document.execCommand('underline',false);setTimeout(notifyUpdate,50)}
    }
  });

  document.body.addEventListener('contextmenu',function(e){
    var target=e.target;
    while(target&&target!==document.body&&!target.hasAttribute('data-editable'))target=target.parentElement;
    if(!target||target===document.body)return;
    e.preventDefault();
    window.parent.postMessage({type:'element-context-menu',x:e.clientX,y:e.clientY,elementIndex:target.getAttribute('data-editable'),tagName:target.tagName,textPreview:(target.textContent||'').substring(0,40)},'*');
  });

  document.body.addEventListener('keyup',function(e){if(e.key==='/'&&!e.ctrlKey&&!e.metaKey){var sel=window.getSelection();if(sel&&sel.rangeCount>0){var rect=sel.getRangeAt(0).getBoundingClientRect();window.parent.postMessage({type:'slash-command',x:rect.left,y:rect.bottom},'*')}}});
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
      className={`bg-white min-h-[60px] transition-colors ${isOver ? 'bg-blue-50' : ''}`}
    >
      {children}
    </div>
  );
}

// -- Droppable canvas --

function DroppableCanvas({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'canvas',
    data: { type: 'canvas' },
  });

  return (
    <main
      ref={setNodeRef}
      className={`flex-1 overflow-y-auto p-4 transition-colors ${isOver ? 'bg-blue-50/30' : ''}`}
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
      <div className="px-3 py-1.5 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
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
            className="text-xs border border-gray-200 rounded px-2 py-0.5 bg-white text-gray-600"
          >
            {LAYOUT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onMoveUp} disabled={rowIdx === 0} className="text-xs px-1.5 py-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30">&uarr;</button>
          <button onClick={onMoveDown} disabled={rowIdx === totalRows - 1} className="text-xs px-1.5 py-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30">&darr;</button>
          <button onClick={onRemove} className="text-xs px-1.5 py-0.5 text-red-400 hover:text-red-600">&times;</button>
        </div>
      </div>
      {children}
    </div>
  );
}

// -- Main component --

export function PageBuilder({ themeId, themeTokens, onClose }: PageBuilderProps) {
  const allBlocks = loadBlocks();
  const [rows, setRows] = useState<PageRow[]>(() => {
    try {
      const saved = localStorage.getItem('confluence-kit-builder-rows');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { /* ignore */ }
    return [];
  });
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAddRow, setShowAddRow] = useState(false);
  const editIframeRefs = useRef<Map<string, HTMLIFrameElement>>(new Map());
  const editSrcdocs = useRef<Map<string, string>>(new Map());
  const [editHeights, setEditHeights] = useState<Record<string, number>>({});
  const [activeDragBlock, setActiveDragBlock] = useState<Block | null>(null);
  const [blockPicker, setBlockPicker] = useState<{ rowId: string; colIdx: number } | null>(null);
  const [showImportHtml, setShowImportHtml] = useState(false);
  const [importHtml, setImportHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [slashMenu, setSlashMenu] = useState<{ x: number; y: number } | null>(null);
  const [previewWidth, setPreviewWidth] = useState<'desktop' | 'mobile'>('desktop');
  const [showSource, setShowSource] = useState(false);
  const [savedBlocks, setSavedBlocks] = useState<Block[]>(() => {
    try {
      const s = localStorage.getItem('confluence-kit-saved-blocks');
      if (s) return JSON.parse(s);
    } catch { /* ignore */ }
    return [];
  });
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; blockId: string; rowId: string; colIdx: number; itemIdx: number; colLength: number; configCols: number } | null>(null);
  const [frameOn, setFrameOn] = useState(true);
  const [elemMenu, setElemMenu] = useState<{ x: number; y: number; index: string; text: string } | null>(null);
  const handleCopyAllRef = useRef<() => void>(() => {});

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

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
      if (e.data?.type === 'slash-command' && editingBlockId) {
        const iframe = editIframeRefs.current.get(editingBlockId);
        if (iframe) {
          const iframeRect = iframe.getBoundingClientRect();
          setSlashMenu({ x: iframeRect.left + e.data.x, y: iframeRect.top + e.data.y });
        }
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
      if (e.data?.type === 'element-context-menu' && editingBlockId) {
        const iframe = editIframeRefs.current.get(editingBlockId);
        if (iframe) {
          const rect = iframe.getBoundingClientRect();
          setElemMenu({
            x: rect.left + e.data.x,
            y: rect.top + e.data.y,
            index: e.data.elementIndex,
            text: e.data.textPreview,
          });
        }
      }
      if (e.data?.type === 'copy-element-html') {
        copyToClipboard(e.data.html);
      }
    }
    function dismissElemMenu() { setElemMenu(null); }
    window.addEventListener('message', handleMessage);
    window.addEventListener('click', dismissElemMenu);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('click', dismissElemMenu);
    };
  }, [editingBlockId]);

  // Click outside editing area to deactivate editing
  useEffect(() => {
    if (!editingBlockId) return;
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (target.closest('[data-editing-area]') || target.closest('[data-format-toolbar]')) return;
      setEditingBlockId(null);
    }
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleOutsideClick);
    }, 100);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [editingBlockId]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleCopyAllRef.current();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'h') {
        e.preventDefault();
        setShowFindReplace(prev => !prev);
      }
      if (e.key === 'Escape') {
        if (slashMenu) setSlashMenu(null);
        else if (showFindReplace) { setShowFindReplace(false); setFindText(''); setReplaceText(''); }
        else if (editingBlockId) setEditingBlockId(null);
        else if (showPreview) setShowPreview(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [editingBlockId, showPreview, slashMenu, showFindReplace]);

  // Save saved-blocks library
  useEffect(() => {
    localStorage.setItem('confluence-kit-saved-blocks', JSON.stringify(savedBlocks));
  }, [savedBlocks]);

  // Close context menu on any click
  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [contextMenu]);

  // Autosave to localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      if (rows.length > 0) {
        localStorage.setItem('confluence-kit-builder-rows', JSON.stringify(rows));
      } else {
        localStorage.removeItem('confluence-kit-builder-rows');
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [rows]);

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

    if (activeId.startsWith('sidebar:') && overId.startsWith('column:')) {
      const data = active.data.current as { block: Block } | undefined;
      const overData = over.data.current as { rowId: string; colIdx: number } | undefined;
      if (data?.block && overData) {
        addBlockToColumn(data.block, overData.rowId, overData.colIdx);
      }
      return;
    }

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

  function duplicateBlock(blockId: string) {
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        columns: row.columns.map((col) => {
          const idx = col.findIndex((b) => b.id === blockId);
          if (idx === -1) return col;
          const original = col[idx];
          const dup: BlockInColumn = {
            id: uid(),
            block: original.block,
            editedHtml: original.editedHtml,
          };
          const newCol = [...col];
          newCol.splice(idx + 1, 0, dup);
          return newCol;
        }),
      }))
    );
  }

  function moveBlockInColumn(blockId: string, dir: -1 | 1) {
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        columns: row.columns.map((col) => {
          const idx = col.findIndex((b) => b.id === blockId);
          if (idx === -1) return col;
          const newIdx = idx + dir;
          if (newIdx < 0 || newIdx >= col.length) return col;
          const newCol = [...col];
          [newCol[idx], newCol[newIdx]] = [newCol[newIdx], newCol[idx]];
          return newCol;
        }),
      }))
    );
  }

  function applyTemplate(layouts: LayoutType[]) {
    const newRows = layouts.map(layout => {
      const config = getLayoutConfig(layout);
      return { id: uid(), layout, columns: Array.from({ length: config.cols }, () => []) as BlockInColumn[][] };
    });
    setRows(newRows);
  }

  function saveBlockToLibrary(blockId: string) {
    const item = rows.flatMap(r => r.columns.flat()).find(b => b.id === blockId);
    if (!item) return;
    const block: Block = {
      ...item.block,
      slug: `saved-${Date.now()}`,
      name: `${item.block.name} (saved)`,
      html: item.editedHtml ?? item.block.html,
    };
    setSavedBlocks(prev => [...prev, block]);
  }

  function removeSavedBlock(slug: string) {
    setSavedBlocks(prev => prev.filter(b => b.slug !== slug));
  }

  function transformBlock(blockId: string, newTag: string) {
    setRows(prev => prev.map(row => ({
      ...row,
      columns: row.columns.map(col =>
        col.map(item => {
          if (item.id !== blockId) return item;
          const html = item.editedHtml ?? item.block.html;
          const parser = new DOMParser();
          const doc = parser.parseFromString(`<body>${html}</body>`, 'text/html');
          const first = doc.body.firstElementChild;
          if (first) {
            const newEl = doc.createElement(newTag);
            newEl.innerHTML = first.innerHTML;
            Array.from(first.attributes).forEach(attr => newEl.setAttribute(attr.name, attr.value));
            first.replaceWith(newEl);
            return { ...item, editedHtml: doc.body.innerHTML };
          }
          return item;
        })
      ),
    })));
    editSrcdocs.current.delete(blockId);
    if (editingBlockId === blockId) setEditingBlockId(null);
  }

  function moveBlockBetweenColumns(blockId: string, rowId: string, fromColIdx: number, toColIdx: number) {
    if (editingBlockId === blockId) setEditingBlockId(null);
    editSrcdocs.current.delete(blockId);
    setRows(prev => prev.map(row => {
      if (row.id !== rowId) return row;
      const block = row.columns[fromColIdx]?.find(b => b.id === blockId);
      if (!block) return row;
      return {
        ...row,
        columns: row.columns.map((col, ci) => {
          if (ci === fromColIdx) return col.filter(b => b.id !== blockId);
          if (ci === toColIdx) return [...col, block];
          return col;
        }),
      };
    }));
  }

  function startEditing(itemId: string, html: string) {
    editSrcdocs.current.set(itemId, buildEditableSectionDoc(html, themeTokens));
    setEditingBlockId(itemId);
  }

  function stopEditing() {
    setEditingBlockId(null);
  }

  // -- Import custom HTML --

  function handleImportHtml() {
    if (!importHtml.trim()) return;
    const customBlock: Block = {
      slug: `custom-${Date.now()}`,
      name: 'Custom Block',
      category: 'custom',
      html: importHtml.trim(),
      description: 'Custom imported HTML',
      bestFor: 'Custom content',
      tags: [],
      keywords: [],
      compatibleThemes: ['green'],
      dateAdded: new Date().toISOString().slice(0, 10),
      confluenceCaveats: '',
      usageNotes: '',
    };
    setRows((prev) => [
      ...prev,
      {
        id: uid(),
        layout: '1-col',
        columns: [[{ id: uid(), block: customBlock, editedHtml: null }]],
      },
    ]);
    setImportHtml('');
    setShowImportHtml(false);
  }

  // -- Find & Replace --

  const findMatchCount = useMemo(() => {
    if (!findText) return 0;
    return rows.reduce((sum, row) =>
      sum + row.columns.reduce((s, col) =>
        s + col.reduce((c, item) => {
          const html = item.editedHtml ?? item.block.html;
          return c + (html.split(findText).length - 1);
        }, 0), 0), 0);
  }, [findText, rows]);

  function handleReplaceAll() {
    if (!findText) return;
    if (editingBlockId) setEditingBlockId(null);
    editSrcdocs.current.clear();
    setRows(prev => prev.map(row => ({
      ...row,
      columns: row.columns.map(col =>
        col.map(item => {
          const html = item.editedHtml ?? item.block.html;
          if (!html.includes(findText)) return item;
          return { ...item, editedHtml: html.replaceAll(findText, replaceText) };
        })
      ),
    })));
  }

  // -- Format toolbar --

  function sendFormat(command: string, value?: string) {
    if (!editingBlockId) return;
    const iframe = editIframeRefs.current.get(editingBlockId);
    iframe?.contentWindow?.postMessage({ type: 'format', command, value }, '*');
  }

  function handleSlashSelect(command: string, value?: string) {
    sendFormat('deleteBack');
    setTimeout(() => sendFormat(command, value), 50);
    setSlashMenu(null);
  }

  // -- Export --

  function generateExportHtml(): string {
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
    return htmlParts.join('\n\n');
  }

  function handleCopyAll() {
    const allHtml = generateExportHtml();
    copyToClipboard(allHtml).then((r) => {
      if (r.success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }

  handleCopyAllRef.current = handleCopyAll;

  function handleDownloadHtml() {
    const allHtml = generateExportHtml();
    const blob = new Blob([allHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'confluence-page.html';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handlePreview() {
    setEditingBlockId(null);
    setShowPreview(true);
  }

  const handleClose = useCallback(() => {
    if (totalBlocks > 0) {
      if (!window.confirm('Leave Page Builder? Your work is autosaved and will be restored next time.')) return;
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
          <div className="flex items-center gap-2">
            {totalBlocks > 0 && (
              <>
                <button
                  onClick={() => { if (window.confirm('Start a new page? Current work is autosaved separately.')) { setRows([]); localStorage.removeItem('confluence-kit-builder-rows'); } }}
                  className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium"
                >
                  New Page
                </button>
                <button onClick={() => setShowFindReplace(prev => !prev)} className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium" title="Ctrl+H">
                  Find &amp; Replace
                </button>
                <button onClick={handlePreview} className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium">
                  Preview
                </button>
                <button onClick={handleDownloadHtml} className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium">
                  Download
                </button>
                <button onClick={handleCopyAll} className="text-sm px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium">
                  {copied ? 'Copied!' : 'Copy All HTML'}
                </button>
              </>
            )}
          </div>
        </header>

        {/* Format toolbar — shown when editing */}
        {editingBlockId && (
          <div data-format-toolbar className="bg-white border-b border-gray-100 px-6 py-2 flex items-center gap-1 flex-shrink-0 flex-wrap">
            <span className="text-xs text-gray-400 mr-1">Format:</span>
            <button onClick={() => sendFormat('undo')} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Undo">&#8617;</button>
            <button onClick={() => sendFormat('redo')} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Redo">&#8618;</button>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <button onClick={() => sendFormat('bold')} className="px-1.5 py-1 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded">B</button>
            <button onClick={() => sendFormat('italic')} className="px-1.5 py-1 text-xs italic text-gray-600 hover:bg-gray-100 rounded">I</button>
            <button onClick={() => sendFormat('underline')} className="px-1.5 py-1 text-xs underline text-gray-600 hover:bg-gray-100 rounded">U</button>
            <button onClick={() => sendFormat('strikethrough')} className="px-1.5 py-1 text-xs line-through text-gray-600 hover:bg-gray-100 rounded">S</button>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <button onClick={() => sendFormat('alignLeft')} className="px-1 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Align left">
              <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor"><rect x="0" y="1" width="16" height="2"/><rect x="0" y="5" width="10" height="2"/><rect x="0" y="9" width="14" height="2"/><rect x="0" y="13" width="8" height="2"/></svg>
            </button>
            <button onClick={() => sendFormat('alignCenter')} className="px-1 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Align center">
              <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor"><rect x="0" y="1" width="16" height="2"/><rect x="3" y="5" width="10" height="2"/><rect x="1" y="9" width="14" height="2"/><rect x="4" y="13" width="8" height="2"/></svg>
            </button>
            <button onClick={() => sendFormat('alignRight')} className="px-1 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Align right">
              <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor"><rect x="0" y="1" width="16" height="2"/><rect x="6" y="5" width="10" height="2"/><rect x="2" y="9" width="14" height="2"/><rect x="8" y="13" width="8" height="2"/></svg>
            </button>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <button onClick={() => { const url = prompt('Enter URL:'); if (url) sendFormat('createLink', url); }} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Insert link">Link</button>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <button onClick={() => sendFormat('insertUnorderedList')} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Bullet list">&#8226;</button>
            <button onClick={() => sendFormat('insertOrderedList')} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded" title="Numbered list">1.</button>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <select defaultValue="" onChange={(e) => { if (e.target.value) sendFormat('heading', e.target.value); e.target.value = ''; }} className="text-[11px] border border-gray-200 rounded px-1 py-0.5 text-gray-600 bg-white">
              <option value="" disabled>H</option>
              <option value="<h1>">H1</option>
              <option value="<h2>">H2</option>
              <option value="<h3>">H3</option>
              <option value="<h4>">H4</option>
              <option value="<p>">P</option>
            </select>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <label className="flex items-center gap-0.5 text-xs text-gray-500">
              <input type="color" defaultValue="#000000" onChange={(e) => sendFormat('color', e.target.value)} className="w-4 h-4 border border-gray-300 rounded cursor-pointer" />
            </label>
            <select defaultValue="" onChange={(e) => { if (e.target.value) sendFormat('fontSize', e.target.value); e.target.value = ''; }} className="text-[11px] border border-gray-200 rounded px-1 py-0.5 text-gray-600 bg-white">
              <option value="" disabled>Sz</option>
              <option value="12px">12</option>
              <option value="14px">14</option>
              <option value="16px">16</option>
              <option value="20px">20</option>
              <option value="24px">24</option>
              <option value="32px">32</option>
            </select>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <button onClick={() => sendFormat('insertParagraph')} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded">+P</button>
            <button onClick={() => { const url = prompt('Image URL:'); if (url) sendFormat('insertImage', url); }} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded">+Img</button>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <button
              onClick={() => { const next = !frameOn; setFrameOn(next); sendFormat('toggleFrame', next ? 'on' : 'off'); }}
              className={`px-1.5 py-1 text-xs rounded font-medium ${frameOn ? 'text-gray-600 hover:bg-gray-100' : 'text-blue-600 bg-blue-50'}`}
              title="Toggle outer frame"
            >{frameOn ? 'Frame' : 'No Frame'}</button>
            <div className="w-px h-4 bg-gray-200 mx-0.5" />
            <button onClick={stopEditing} className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded font-medium">Done</button>
          </div>
        )}

        {/* Find & Replace panel */}
        {showFindReplace && (
          <div className="bg-white border-b border-gray-200 px-6 py-2 flex items-center gap-2 flex-shrink-0">
            <span className="text-xs text-gray-400">Find:</span>
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder="Search text..."
              className="text-xs px-2 py-1 border border-gray-200 rounded w-40 focus:outline-none focus:border-blue-300"
              autoFocus
            />
            {findText && <span className="text-xs text-gray-400">{findMatchCount} match{findMatchCount !== 1 ? 'es' : ''}</span>}
            <span className="text-xs text-gray-400 ml-2">Replace:</span>
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="Replace with..."
              className="text-xs px-2 py-1 border border-gray-200 rounded w-40 focus:outline-none focus:border-blue-300"
            />
            <button
              onClick={handleReplaceAll}
              disabled={!findText || findMatchCount === 0}
              className="text-xs px-3 py-1 bg-gray-900 text-white rounded hover:bg-gray-700 font-medium disabled:opacity-40"
            >
              Replace All
            </button>
            <button onClick={() => { setShowFindReplace(false); setFindText(''); setReplaceText(''); }} className="text-xs px-2 py-1 text-gray-400 hover:text-gray-600">&times;</button>
          </div>
        )}

        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar */}
          <aside className="w-56 bg-white border-r border-gray-200 overflow-y-auto flex-shrink-0 p-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Blocks</p>
            <div className="space-y-2">
              {allBlocks.map((block) => (
                <DraggableSidebarBlock key={block.slug} block={block} themeTokens={themeTokens} />
              ))}
            </div>

            {/* Built-in utility blocks */}
            <div className="mt-4 pt-3 border-t border-gray-200">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Utilities</p>
              <div className="space-y-2">
                {BUILT_IN_BLOCKS.map((block) => (
                  <DraggableSidebarBlock key={block.slug} block={block} themeTokens={themeTokens} />
                ))}
              </div>
            </div>

            {/* Saved blocks library */}
            {savedBlocks.length > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-200">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Saved</p>
                <div className="space-y-2">
                  {savedBlocks.map((block) => (
                    <div key={block.slug} className="relative group/saved">
                      <DraggableSidebarBlock block={block} themeTokens={themeTokens} />
                      <button
                        onClick={() => removeSavedBlock(block.slug)}
                        className="absolute top-1 right-1 opacity-0 group-hover/saved:opacity-100 text-[10px] px-1 py-0.5 bg-red-50 text-red-400 hover:text-red-600 rounded transition-opacity"
                        title="Remove from library"
                      >&times;</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Import Custom HTML */}
            <div className="mt-4 pt-3 border-t border-gray-200">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Custom</p>
              {showImportHtml ? (
                <div className="space-y-2">
                  <textarea
                    className="w-full h-32 p-2 text-[11px] font-mono border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-1 focus:ring-blue-200 bg-gray-50"
                    placeholder="Paste your HTML here..."
                    value={importHtml}
                    onChange={(e) => setImportHtml(e.target.value)}
                    autoFocus
                  />
                  <div className="flex gap-1">
                    <button
                      onClick={handleImportHtml}
                      disabled={!importHtml.trim()}
                      className="flex-1 text-[11px] px-2 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-700 disabled:opacity-40 font-medium"
                    >
                      Add to Page
                    </button>
                    <button
                      onClick={() => { setShowImportHtml(false); setImportHtml(''); }}
                      className="text-[11px] px-2 py-1.5 text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowImportHtml(true)}
                  className="w-full text-[11px] px-3 py-2 border border-dashed border-gray-300 rounded-lg text-gray-500 hover:text-gray-700 hover:border-gray-400"
                >
                  + Import HTML Block
                </button>
              )}
            </div>
          </aside>

          {/* Canvas */}
          <DroppableCanvas>
            {rows.length === 0 && !showAddRow ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center max-w-md">
                  <div className="text-5xl text-gray-200 mb-3">+</div>
                  <p className="text-gray-400 text-sm">Drag blocks from the sidebar, or</p>
                  <button
                    onClick={() => setShowAddRow(true)}
                    className="mt-3 text-xs px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
                  >
                    Add a row
                  </button>
                  <div className="mt-6 pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-400 mb-3">Or start from a template:</p>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {PAGE_TEMPLATES.map((t) => (
                        <button
                          key={t.name}
                          onClick={() => applyTemplate(t.layouts)}
                          className="text-xs px-3 py-2 border border-gray-200 rounded-lg hover:border-gray-400 hover:bg-gray-50 text-gray-600 text-left"
                          title={t.description}
                        >
                          <span className="font-medium">{t.name}</span>
                          <span className="block text-[10px] text-gray-400 mt-0.5">{t.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-3">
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
                                  <div>
                                    {col.map((item, itemIdx) => {
                                      const isEditing = editingBlockId === item.id;
                                      return (
                                        <div
                                          key={item.id}
                                          data-editing-area={isEditing ? 'true' : undefined}
                                          className={`group relative ${isEditing ? 'ring-2 ring-blue-300' : ''}`}
                                          onContextMenu={(e) => {
                                            e.preventDefault();
                                            setContextMenu({ x: e.clientX, y: e.clientY, blockId: item.id, rowId: row.id, colIdx, itemIdx, colLength: col.length, configCols: config.cols });
                                          }}
                                        >
                                          {/* Hover overlay controls */}
                                          <div className={`absolute top-0 right-0 z-10 flex items-center gap-0.5 bg-white/90 rounded-bl-lg border-l border-b border-gray-200 px-1 py-0.5 ${isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}>
                                            <span className="text-[9px] font-medium text-gray-400 mr-0.5 truncate max-w-[60px]">{item.block.name}</span>
                                            {config.cols > 1 && (
                                              <>
                                                <button
                                                  onClick={(e) => { e.stopPropagation(); moveBlockBetweenColumns(item.id, row.id, colIdx, colIdx - 1); }}
                                                  disabled={colIdx === 0}
                                                  className="text-[10px] px-0.5 py-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                                                  title="Move to left column"
                                                >&larr;</button>
                                                <button
                                                  onClick={(e) => { e.stopPropagation(); moveBlockBetweenColumns(item.id, row.id, colIdx, colIdx + 1); }}
                                                  disabled={colIdx === config.cols - 1}
                                                  className="text-[10px] px-0.5 py-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                                                  title="Move to right column"
                                                >&rarr;</button>
                                              </>
                                            )}
                                            {col.length > 1 && (
                                              <>
                                                <button
                                                  onClick={(e) => { e.stopPropagation(); moveBlockInColumn(item.id, -1); }}
                                                  disabled={itemIdx === 0}
                                                  className="text-[10px] px-0.5 py-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                                                  title="Move up"
                                                >&uarr;</button>
                                                <button
                                                  onClick={(e) => { e.stopPropagation(); moveBlockInColumn(item.id, 1); }}
                                                  disabled={itemIdx === col.length - 1}
                                                  className="text-[10px] px-0.5 py-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                                                  title="Move down"
                                                >&darr;</button>
                                              </>
                                            )}
                                            <button
                                              onClick={(e) => { e.stopPropagation(); duplicateBlock(item.id); }}
                                              className="text-[10px] px-1 py-0.5 text-gray-400 hover:text-gray-600"
                                              title="Duplicate"
                                            >Dup</button>
                                            <button
                                              onClick={(e) => { e.stopPropagation(); saveBlockToLibrary(item.id); }}
                                              className="text-[10px] px-1 py-0.5 text-gray-400 hover:text-green-600"
                                              title="Save to library"
                                            >Save</button>
                                            {!isEditing && (
                                              <button
                                                onClick={() => startEditing(item.id, item.editedHtml ?? item.block.html)}
                                                className="text-[10px] px-1 py-0.5 text-gray-500 hover:text-blue-600"
                                              >
                                                Edit
                                              </button>
                                            )}
                                            <button onClick={(e) => { e.stopPropagation(); removeBlock(item.id); }} className="text-[10px] px-0.5 py-0.5 text-red-400 hover:text-red-600">&times;</button>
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
                                                    [item.id]: Math.max(150, iframe.contentDocument!.body.scrollHeight + 16),
                                                  }));
                                                }
                                              }}
                                              style={{ border: 'none', width: '100%', height: `${editHeights[item.id] ?? 250}px`, display: 'block' }}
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
                                                padding={4}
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

      {/* Preview overlay */}
      {showPreview && (
        <div className="fixed inset-0 bg-white z-[60] flex flex-col">
          <div className="px-6 py-3 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-gray-900">Preview</h2>
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
                <button onClick={() => setPreviewWidth('desktop')} className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${previewWidth === 'desktop' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>Desktop</button>
                <button onClick={() => setPreviewWidth('mobile')} className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${previewWidth === 'mobile' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>Mobile</button>
              </div>
              <button onClick={() => setShowSource(s => !s)} className={`text-[11px] px-2 py-1 rounded-lg border ${showSource ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'} font-medium`}>
                Source
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleCopyAll} className="text-xs px-3 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium">
                {copied ? 'Copied!' : 'Copy HTML'}
              </button>
              <button onClick={handleDownloadHtml} className="text-xs px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg hover:border-gray-300 font-medium">
                Download
              </button>
              <button
                onClick={() => { setShowPreview(false); setShowSource(false); setPreviewWidth('desktop'); }}
                className="text-xs px-3 py-1.5 text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto bg-gray-50 p-6">
            {showSource ? (
              <div className="max-w-4xl mx-auto">
                <pre className="bg-white rounded-xl border border-gray-200 p-4 text-xs font-mono text-gray-700 whitespace-pre-wrap break-all leading-relaxed overflow-auto max-h-full">
                  {generateExportHtml()}
                </pre>
              </div>
            ) : (
            <div className={`mx-auto bg-white rounded-xl border border-gray-200 overflow-hidden transition-all ${previewWidth === 'mobile' ? 'max-w-[375px]' : 'max-w-4xl'}`}>
              {rows.map((row) => {
                const config = getLayoutConfig(row.layout);
                return (
                  <div key={row.id} className={`flex ${config.cols > 1 ? 'gap-4 p-4' : ''}`}>
                    {row.columns.map((col, colIdx) => {
                      const flexVal = row.layout === '2-col-wide-left' ? (colIdx === 0 ? 2 : 1)
                        : row.layout === '2-col-wide-right' ? (colIdx === 0 ? 1 : 2) : 1;
                      return (
                        <div key={colIdx} style={{ flex: flexVal, minWidth: 0 }}>
                          {col.map((item) => (
                            <BlockPreview
                              key={item.id}
                              html={item.editedHtml ?? item.block.html}
                              themeTokens={themeTokens}
                              autoHeight
                              padding={4}
                            />
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            )}
          </div>
        </div>
      )}

      {/* Right-click context menu */}
      {contextMenu && (
        <div
          style={{ position: 'fixed', left: contextMenu.x, top: contextMenu.y, zIndex: 75 }}
          className="bg-white rounded-lg shadow-xl border border-gray-200 w-44 py-1"
        >
          <button onClick={() => { startEditing(contextMenu.blockId, rows.flatMap(r => r.columns.flat()).find(b => b.id === contextMenu.blockId)?.editedHtml ?? rows.flatMap(r => r.columns.flat()).find(b => b.id === contextMenu.blockId)?.block.html ?? ''); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50">Edit</button>
          <button onClick={() => { duplicateBlock(contextMenu.blockId); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50">Duplicate</button>
          <button onClick={() => { saveBlockToLibrary(contextMenu.blockId); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50">Save to Library</button>
          <div className="border-t border-gray-100 my-1" />
          {contextMenu.colLength > 1 && (
            <>
              <button onClick={() => { moveBlockInColumn(contextMenu.blockId, -1); setContextMenu(null); }} disabled={contextMenu.itemIdx === 0} className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-30">Move Up</button>
              <button onClick={() => { moveBlockInColumn(contextMenu.blockId, 1); setContextMenu(null); }} disabled={contextMenu.itemIdx === contextMenu.colLength - 1} className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-30">Move Down</button>
            </>
          )}
          {contextMenu.configCols > 1 && (
            <>
              <button onClick={() => { moveBlockBetweenColumns(contextMenu.blockId, contextMenu.rowId, contextMenu.colIdx, contextMenu.colIdx - 1); setContextMenu(null); }} disabled={contextMenu.colIdx === 0} className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-30">Move Left</button>
              <button onClick={() => { moveBlockBetweenColumns(contextMenu.blockId, contextMenu.rowId, contextMenu.colIdx, contextMenu.colIdx + 1); setContextMenu(null); }} disabled={contextMenu.colIdx === contextMenu.configCols - 1} className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-30">Move Right</button>
            </>
          )}
          <div className="border-t border-gray-100 my-1" />
          <p className="px-3 py-1 text-[10px] text-gray-400 uppercase tracking-wider">Transform to</p>
          {['h1', 'h2', 'h3', 'p', 'div'].map(tag => (
            <button key={tag} onClick={() => { transformBlock(contextMenu.blockId, tag); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50">
              {tag === 'p' ? 'Paragraph' : tag === 'div' ? 'Div' : tag.toUpperCase()}
            </button>
          ))}
          <div className="border-t border-gray-100 my-1" />
          <button onClick={() => { removeBlock(contextMenu.blockId); setContextMenu(null); }} className="w-full text-left px-3 py-1.5 text-xs text-red-500 hover:bg-red-50">Delete</button>
        </div>
      )}

      {/* Element-level context menu (inside iframe right-click) */}
      {elemMenu && (
        <div
          className="fixed z-[76] bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[160px]"
          style={{ left: elemMenu.x, top: elemMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-1.5 text-[10px] text-gray-400 font-medium uppercase tracking-wider truncate max-w-[200px]">
            {elemMenu.text || 'Element'}
          </div>
          <button
            onClick={() => { sendFormat('duplicateElement', elemMenu.index); setElemMenu(null); }}
            className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
          >
            Duplicate Element
          </button>
          <button
            onClick={() => { sendFormat('copyElementHtml', elemMenu.index); setElemMenu(null); }}
            className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
          >
            Copy Element HTML
          </button>
          <div className="border-t border-gray-100 my-1" />
          <button
            onClick={() => { sendFormat('deleteElement', elemMenu.index); setElemMenu(null); }}
            className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
          >
            Delete Element
          </button>
        </div>
      )}

      {/* Slash command menu */}
      {slashMenu && (
        <div className="fixed inset-0 z-[65]" onClick={() => setSlashMenu(null)}>
          <div
            style={{ position: 'fixed', left: slashMenu.x, top: slashMenu.y }}
            className="bg-white rounded-lg shadow-xl border border-gray-200 w-48 py-1"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="px-3 py-1 text-[10px] text-gray-400 uppercase tracking-wider">Insert</p>
            {[
              { label: 'Paragraph', cmd: 'insertParagraph' },
              { label: 'Heading 1', cmd: 'heading', val: '<h1>' },
              { label: 'Heading 2', cmd: 'heading', val: '<h2>' },
              { label: 'Heading 3', cmd: 'heading', val: '<h3>' },
              { label: 'Bullet List', cmd: 'insertUnorderedList' },
              { label: 'Numbered List', cmd: 'insertOrderedList' },
              { label: 'Divider', cmd: 'insertHR' },
            ].map((item) => (
              <button
                key={item.label}
                onClick={() => handleSlashSelect(item.cmd, item.val)}
                className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 hover:text-gray-900"
              >
                {item.label}
              </button>
            ))}
            <button
              onClick={() => {
                const url = prompt('Image URL:');
                if (url) handleSlashSelect('insertImage', url);
                else setSlashMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 hover:text-gray-900"
            >
              Image...
            </button>
          </div>
        </div>
      )}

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
