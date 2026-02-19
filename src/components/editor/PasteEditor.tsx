import { useRef, useState, useEffect } from 'react';
import { copyToClipboard } from '../../lib/clipboard';

interface PasteEditorProps {
  onClose: () => void;
}

function buildEditableDoc(html: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
body {
  margin: 0;
  padding: 16px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #1a1a1a;
}
[data-editable]:hover {
  outline: 2px solid rgba(59, 130, 246, 0.5);
  outline-offset: 2px;
  border-radius: 3px;
  cursor: text;
}
[data-editable]:focus {
  outline: 2px solid rgba(59, 130, 246, 0.8);
  outline-offset: 2px;
  border-radius: 3px;
}
</style>
</head>
<body>
${html}
<script>
(function() {
  const textTags = ['H1','H2','H3','H4','H5','H6','P','SPAN','LI','TD','TH','LABEL','STRONG','EM','B','I','A','BLOCKQUOTE','DIV'];

  function isTextNode(el) {
    for (const child of el.childNodes) {
      if (child.nodeType === 3 && child.textContent.trim().length > 0) return true;
    }
    return false;
  }

  function makeEditable(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let node;
    let i = 0;
    while (node = walker.nextNode()) {
      if (textTags.includes(node.tagName) && isTextNode(node)) {
        const hasEditableChild = node.querySelector('[data-editable]');
        if (!hasEditableChild) {
          node.setAttribute('contenteditable', 'true');
          node.setAttribute('data-editable', (i++).toString());
          node.style.minHeight = '1em';
        }
      }
    }
    return i;
  }

  const count = makeEditable(document.body);

  var savedRange = null;
  document.addEventListener('selectionchange', function() {
    var sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      savedRange = sel.getRangeAt(0).cloneRange();
    }
  });

  function restoreSel() {
    if (savedRange) {
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedRange);
    }
  }

  function notifyUpdate() {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('[data-editable]').forEach(function(el) {
      el.removeAttribute('contenteditable');
      el.removeAttribute('data-editable');
      el.style.removeProperty('min-height');
    });
    clone.querySelectorAll('script').forEach(function(s) { s.remove(); });
    window.parent.postMessage({ type: 'paste-html-update', html: clone.innerHTML }, '*');
  }

  document.body.addEventListener('input', notifyUpdate);

  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'format') {
      var cmd = e.data.command;
      var val = e.data.value;
      if (cmd === 'undo') document.execCommand('undo', false);
      else if (cmd === 'redo') document.execCommand('redo', false);
      else if (cmd === 'bold') { restoreSel(); document.execCommand('bold', false); }
      else if (cmd === 'italic') { restoreSel(); document.execCommand('italic', false); }
      else if (cmd === 'underline') { restoreSel(); document.execCommand('underline', false); }
      else if (cmd === 'strikethrough') { restoreSel(); document.execCommand('strikethrough', false); }
      else if (cmd === 'alignLeft') { restoreSel(); document.execCommand('justifyLeft', false); }
      else if (cmd === 'alignCenter') { restoreSel(); document.execCommand('justifyCenter', false); }
      else if (cmd === 'alignRight') { restoreSel(); document.execCommand('justifyRight', false); }
      else if (cmd === 'insertUnorderedList') { restoreSel(); document.execCommand('insertUnorderedList', false); }
      else if (cmd === 'insertOrderedList') { restoreSel(); document.execCommand('insertOrderedList', false); }
      else if (cmd === 'createLink') { restoreSel(); document.execCommand('createLink', false, val); }
      else if (cmd === 'heading') { restoreSel(); document.execCommand('formatBlock', false, val); }
      else if (cmd === 'color') {
        restoreSel();
        var sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
          var frag = sel.getRangeAt(0).extractContents();
          var span = document.createElement('span');
          span.style.color = val;
          span.appendChild(frag);
          sel.getRangeAt(0).insertNode(span);
        }
      }
      else if (cmd === 'fontSize') {
        restoreSel();
        var sel2 = window.getSelection();
        if (sel2 && sel2.rangeCount > 0 && !sel2.isCollapsed) {
          var frag2 = sel2.getRangeAt(0).extractContents();
          var span2 = document.createElement('span');
          span2.style.fontSize = val;
          span2.appendChild(frag2);
          sel2.getRangeAt(0).insertNode(span2);
        }
      }
      else if (cmd === 'insertParagraph') {
        restoreSel();
        var sel3 = window.getSelection();
        if (sel3 && sel3.rangeCount > 0) {
          var range3 = sel3.getRangeAt(0);
          range3.deleteContents();
          var p = document.createElement('div');
          p.style.margin = '12px 0';
          p.style.minHeight = '1em';
          p.textContent = 'New paragraph';
          p.setAttribute('contenteditable', 'true');
          p.setAttribute('data-editable', 'new');
          range3.insertNode(p);
          var nr = document.createRange();
          nr.selectNodeContents(p);
          sel3.removeAllRanges();
          sel3.addRange(nr);
        } else {
          var p2 = document.createElement('div');
          p2.style.margin = '12px 0';
          p2.style.minHeight = '1em';
          p2.textContent = 'New paragraph';
          p2.setAttribute('contenteditable', 'true');
          p2.setAttribute('data-editable', 'new');
          document.body.appendChild(p2);
        }
      }
      else if (cmd === 'insertImage') {
        var img = document.createElement('img');
        img.src = val;
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        img.style.borderRadius = '8px';
        img.style.margin = '12px 0';
        restoreSel();
        var sel4 = window.getSelection();
        if (sel4 && sel4.rangeCount > 0) {
          sel4.getRangeAt(0).insertNode(img);
        } else { document.body.appendChild(img); }
      }
      else if (cmd === 'toggleFrame') {
        if (rootEl && origFrame) {
          if (val === 'off') {
            rootEl.style.border = 'none';
            rootEl.style.borderRadius = '0';
            rootEl.style.background = 'transparent';
            rootEl.style.boxShadow = 'none';
          } else {
            rootEl.style.border = origFrame.border;
            rootEl.style.borderRadius = origFrame.borderRadius;
            rootEl.style.background = origFrame.background;
            rootEl.style.boxShadow = origFrame.boxShadow;
          }
        }
      }
      else if (cmd === 'deleteElement') {
        var delEl = document.querySelector('[data-editable="' + val + '"]');
        if (delEl) { delEl.remove(); }
      }
      else if (cmd === 'duplicateElement') {
        var dupEl = document.querySelector('[data-editable="' + val + '"]');
        if (dupEl) {
          var cloneEl = dupEl.cloneNode(true);
          cloneEl.setAttribute('data-editable', 'dup-' + Date.now());
          dupEl.parentNode.insertBefore(cloneEl, dupEl.nextSibling);
        }
      }
      else if (cmd === 'copyElementHtml') {
        var cpEl = document.querySelector('[data-editable="' + val + '"]');
        if (cpEl) {
          var cleanClone = cpEl.cloneNode(true);
          cleanClone.removeAttribute('contenteditable');
          cleanClone.removeAttribute('data-editable');
          cleanClone.style.removeProperty('min-height');
          window.parent.postMessage({ type: 'copy-element-html', html: cleanClone.outerHTML }, '*');
        }
      }

      setTimeout(notifyUpdate, 50);
    }
  });

  // Store original frame styles
  var rootEl = document.body.firstElementChild;
  var origFrame = null;
  if (rootEl) {
    origFrame = {
      border: rootEl.style.border,
      borderRadius: rootEl.style.borderRadius,
      background: rootEl.style.background,
      boxShadow: rootEl.style.boxShadow
    };
  }

  // Keyboard shortcuts inside iframe
  document.addEventListener('keydown', function(e) {
    var ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      document.execCommand('redo', false);
      setTimeout(notifyUpdate, 50);
    } else if (ctrl && !e.shiftKey) {
      if (e.key === 'z') { e.preventDefault(); document.execCommand('undo', false); setTimeout(notifyUpdate, 50); }
      else if (e.key === 'y') { e.preventDefault(); document.execCommand('redo', false); setTimeout(notifyUpdate, 50); }
      else if (e.key === 'b') { e.preventDefault(); document.execCommand('bold', false); setTimeout(notifyUpdate, 50); }
      else if (e.key === 'i') { e.preventDefault(); document.execCommand('italic', false); setTimeout(notifyUpdate, 50); }
      else if (e.key === 'u') { e.preventDefault(); document.execCommand('underline', false); setTimeout(notifyUpdate, 50); }
    }
  });

  // Right-click context menu on editable elements
  document.body.addEventListener('contextmenu', function(e) {
    var target = e.target;
    while (target && target !== document.body && !target.hasAttribute('data-editable')) {
      target = target.parentElement;
    }
    if (!target || target === document.body) return;
    e.preventDefault();
    window.parent.postMessage({
      type: 'element-context-menu',
      x: e.clientX,
      y: e.clientY,
      elementIndex: target.getAttribute('data-editable'),
      tagName: target.tagName,
      textPreview: (target.textContent || '').substring(0, 40)
    }, '*');
  });

  window.parent.postMessage({ type: 'paste-editor-ready', editableCount: count }, '*');
})();
</script>
</body>
</html>`;
}

export function PasteEditor({ onClose }: PasteEditorProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [rawHtml, setRawHtml] = useState('');
  const [editedHtml, setEditedHtml] = useState('');
  const [editableCount, setEditableCount] = useState(0);
  const [mode, setMode] = useState<'paste' | 'edit'>('paste');
  const [copied, setCopied] = useState(false);
  const [iframeHeight, setIframeHeight] = useState(500);
  const [frameOn, setFrameOn] = useState(true);
  const [elemMenu, setElemMenu] = useState<{ x: number; y: number; index: string; text: string } | null>(null);

  const srcdoc = mode === 'edit' ? buildEditableDoc(rawHtml) : '';

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data?.type === 'paste-html-update') {
        setEditedHtml(e.data.html);
      }
      if (e.data?.type === 'paste-editor-ready') {
        setEditableCount(e.data.editableCount);
      }
      if (e.data?.type === 'element-context-menu') {
        const iframe = iframeRef.current;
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
    function dismissMenu() { setElemMenu(null); }
    window.addEventListener('message', handleMessage);
    window.addEventListener('click', dismissMenu);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('click', dismissMenu);
    };
  }, []);

  function handleLoad() {
    const iframe = iframeRef.current;
    if (iframe?.contentDocument?.body) {
      const h = iframe.contentDocument.body.scrollHeight + 32;
      setIframeHeight(Math.max(300, h));
    }
  }

  function handleStartEditing() {
    if (!rawHtml.trim()) return;
    setEditedHtml(rawHtml);
    setMode('edit');
  }

  function sendFormat(command: string, value?: string) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'format', command, value }, '*');
  }

  function handleCopy() {
    const html = editedHtml || rawHtml;
    copyToClipboard(html).then((r) => {
      if (r.success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }

  if (mode === 'paste') {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Edit Existing HTML</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Paste HTML from a Confluence page to edit it visually
              </p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
          </div>

          <div className="flex-1 overflow-auto p-6">
            <textarea
              className="w-full h-64 p-4 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300 resize-none"
              placeholder="Paste your HTML here..."
              value={rawHtml}
              onChange={(e) => setRawHtml(e.target.value)}
            />
          </div>

          <div className="px-6 py-4 border-t border-gray-200 flex justify-between">
            <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-700">Cancel</button>
            <button
              onClick={handleStartEditing}
              disabled={!rawHtml.trim()}
              className="text-sm px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Edit Visually
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Edit mode
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Edit HTML</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Click on any text to edit — {editableCount} editable areas
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-2 border-b border-gray-100 flex items-center gap-1 flex-shrink-0 bg-gray-50 flex-wrap">
          <button onClick={() => sendFormat('undo')} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Undo">&#8617;</button>
          <button onClick={() => sendFormat('redo')} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Redo">&#8618;</button>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <button onClick={() => sendFormat('bold')} className="px-2 py-1 text-xs font-bold text-gray-600 hover:bg-gray-200 rounded" title="Bold">B</button>
          <button onClick={() => sendFormat('italic')} className="px-2 py-1 text-xs italic text-gray-600 hover:bg-gray-200 rounded" title="Italic">I</button>
          <button onClick={() => sendFormat('underline')} className="px-2 py-1 text-xs underline text-gray-600 hover:bg-gray-200 rounded" title="Underline">U</button>
          <button onClick={() => sendFormat('strikethrough')} className="px-2 py-1 text-xs line-through text-gray-600 hover:bg-gray-200 rounded" title="Strikethrough">S</button>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <button onClick={() => sendFormat('alignLeft')} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Align left">
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor"><rect x="0" y="1" width="16" height="2"/><rect x="0" y="5" width="10" height="2"/><rect x="0" y="9" width="14" height="2"/><rect x="0" y="13" width="8" height="2"/></svg>
          </button>
          <button onClick={() => sendFormat('alignCenter')} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Align center">
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor"><rect x="0" y="1" width="16" height="2"/><rect x="3" y="5" width="10" height="2"/><rect x="1" y="9" width="14" height="2"/><rect x="4" y="13" width="8" height="2"/></svg>
          </button>
          <button onClick={() => sendFormat('alignRight')} className="px-1.5 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Align right">
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor"><rect x="0" y="1" width="16" height="2"/><rect x="6" y="5" width="10" height="2"/><rect x="2" y="9" width="14" height="2"/><rect x="8" y="13" width="8" height="2"/></svg>
          </button>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <button onClick={() => { const url = prompt('Enter URL:'); if (url) sendFormat('createLink', url); }} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Insert link">Link</button>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <button onClick={() => sendFormat('insertUnorderedList')} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Bullet list">&#8226; List</button>
          <button onClick={() => sendFormat('insertOrderedList')} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Numbered list">1. List</button>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <select
            defaultValue=""
            onChange={(e) => { if (e.target.value) sendFormat('heading', e.target.value); e.target.value = ''; }}
            className="text-xs border border-gray-200 rounded px-1.5 py-1 text-gray-600 bg-white"
          >
            <option value="" disabled>Heading</option>
            <option value="<h1>">H1</option>
            <option value="<h2>">H2</option>
            <option value="<h3>">H3</option>
            <option value="<h4>">H4</option>
            <option value="<p>">Normal</option>
          </select>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <label className="flex items-center gap-1 text-xs text-gray-500">
            <span>Color</span>
            <input
              type="color"
              defaultValue="#000000"
              onChange={(e) => sendFormat('color', e.target.value)}
              className="w-5 h-5 border border-gray-300 rounded cursor-pointer"
            />
          </label>
          <select
            defaultValue=""
            onChange={(e) => { if (e.target.value) sendFormat('fontSize', e.target.value); e.target.value = ''; }}
            className="text-xs border border-gray-200 rounded px-1.5 py-1 text-gray-600 bg-white"
          >
            <option value="" disabled>Size</option>
            <option value="12px">12px</option>
            <option value="14px">14px</option>
            <option value="16px">16px</option>
            <option value="18px">18px</option>
            <option value="20px">20px</option>
            <option value="24px">24px</option>
            <option value="32px">32px</option>
          </select>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <button onClick={() => sendFormat('insertParagraph')} className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded" title="Add paragraph">+ Para</button>
          <button
            onClick={() => {
              const url = prompt('Image URL:');
              if (url) sendFormat('insertImage', url);
            }}
            className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded"
            title="Insert image"
          >
            + Image
          </button>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <button
            onClick={() => {
              const next = !frameOn;
              setFrameOn(next);
              sendFormat('toggleFrame', next ? 'on' : 'off');
            }}
            className={`px-2 py-1 text-xs rounded font-medium ${frameOn ? 'text-gray-600 hover:bg-gray-200' : 'text-blue-600 bg-blue-50'}`}
            title="Toggle outer frame"
          >
            {frameOn ? 'Frame On' : 'Frame Off'}
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-gray-50 p-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <iframe
              ref={iframeRef}
              srcDoc={srcdoc}
              sandbox="allow-same-origin allow-scripts"
              title="HTML editor"
              onLoad={handleLoad}
              style={{
                border: 'none',
                width: '100%',
                height: `${iframeHeight}px`,
                display: 'block',
              }}
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <button
            onClick={() => { setMode('paste'); setEditedHtml(''); }}
            className="text-xs px-3 py-1.5 text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg"
          >
            Back to paste
          </button>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-700">Cancel</button>
            <button
              onClick={handleCopy}
              className="text-sm px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
            >
              {copied ? 'Copied!' : 'Copy HTML'}
            </button>
          </div>
        </div>

        {/* Element context menu */}
        {elemMenu && (
          <div
            className="fixed z-[60] bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[160px]"
            style={{ left: elemMenu.x, top: elemMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-1.5 text-[10px] text-gray-400 font-medium uppercase tracking-wider truncate max-w-[200px]">
              {elemMenu.text || 'Element'}
            </div>
            <button
              onClick={() => { sendFormat('duplicateElement', elemMenu.index); setElemMenu(null); }}
              className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
            >
              Duplicate
            </button>
            <button
              onClick={() => { sendFormat('copyElementHtml', elemMenu.index); setElemMenu(null); }}
              className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 flex items-center gap-2"
            >
              Copy HTML
            </button>
            <div className="border-t border-gray-100 my-1" />
            <button
              onClick={() => { sendFormat('deleteElement', elemMenu.index); setElemMenu(null); }}
              className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
