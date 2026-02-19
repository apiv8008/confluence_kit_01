import { useRef, useState, useEffect } from 'react';
import type { Block, TokenMap } from '../../types/block';
import { SHARED_TOKENS } from '../../data/tokens/shared';
import { buildConfluenceHtml, copyToClipboard } from '../../lib/clipboard';
import { buildTokenCss } from '../../lib/html-utils';

interface BlockEditorProps {
  block: Block;
  themeId: string;
  themeTokens: TokenMap;
  onClose: () => void;
}

function buildEditablePreview(html: string, themeTokens: TokenMap): string {
  const merged = { ...SHARED_TOKENS, ...themeTokens };
  const tokenCss = buildTokenCss(merged);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
:root {
${tokenCss}
}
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
  var textTags = ['H1','H2','H3','H4','H5','H6','P','SPAN','LI','TD','TH','LABEL','STRONG','EM','B','I','A','BLOCKQUOTE','DIV'];

  function isTextNode(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      if (el.childNodes[i].nodeType === 3 && el.childNodes[i].textContent.trim().length > 0) return true;
    }
    return false;
  }

  // Collect candidates, then process bottom-up so inner elements are editable
  // but outer containers are skipped (avoids nested contentEditable bugs)
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  var candidates = [];
  var node;
  while (node = walker.nextNode()) {
    if (textTags.indexOf(node.tagName) >= 0 && isTextNode(node)) {
      candidates.push(node);
    }
  }

  var editables = [];
  for (var j = candidates.length - 1; j >= 0; j--) {
    if (!candidates[j].querySelector('[data-editable]')) {
      candidates[j].setAttribute('contenteditable', 'true');
      candidates[j].setAttribute('data-editable', editables.length.toString());
      candidates[j].style.minHeight = '1em';
      editables.push(candidates[j]);
    }
  }

  document.body.addEventListener('input', function() {
    var clone = document.body.cloneNode(true);
    clone.querySelectorAll('[data-editable]').forEach(function(el) {
      el.removeAttribute('contenteditable');
      el.removeAttribute('data-editable');
      el.style.removeProperty('min-height');
    });
    clone.querySelectorAll('script').forEach(function(s) { s.remove(); });
    window.parent.postMessage({ type: 'html-update', html: clone.innerHTML }, '*');
  });

  // Listen for format commands from parent toolbar
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'format') {
      var cmd = e.data.command;
      var val = e.data.value;
      if (cmd === 'bold') document.execCommand('bold', false);
      else if (cmd === 'italic') document.execCommand('italic', false);
      else if (cmd === 'underline') document.execCommand('underline', false);
      else if (cmd === 'color') {
        var sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
          var range = sel.getRangeAt(0);
          var span = document.createElement('span');
          span.style.color = val;
          range.surroundContents(span);
        }
      }
      else if (cmd === 'fontSize') {
        var sel2 = window.getSelection();
        if (sel2 && sel2.rangeCount > 0 && !sel2.isCollapsed) {
          var range2 = sel2.getRangeAt(0);
          var span2 = document.createElement('span');
          span2.style.fontSize = val;
          range2.surroundContents(span2);
        }
      }
      else if (cmd === 'insertParagraph') {
        var sel3 = window.getSelection();
        if (sel3 && sel3.rangeCount > 0) {
          // Insert at cursor position within the current editable area
          var range3 = sel3.getRangeAt(0);
          range3.deleteContents();
          var p = document.createElement('div');
          p.style.margin = '12px 0';
          p.style.minHeight = '1em';
          p.textContent = 'New paragraph';
          p.setAttribute('contenteditable', 'true');
          p.setAttribute('data-editable', 'new');
          range3.insertNode(p);
          // Move cursor inside the new element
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
        var sel4 = window.getSelection();
        if (sel4 && sel4.rangeCount > 0) {
          var range4 = sel4.getRangeAt(0);
          range4.insertNode(img);
        } else {
          document.body.appendChild(img);
        }
      }

      // After any formatting, notify parent of changes
      setTimeout(function() {
        var clone2 = document.body.cloneNode(true);
        clone2.querySelectorAll('[data-editable]').forEach(function(el2) {
          el2.removeAttribute('contenteditable');
          el2.removeAttribute('data-editable');
          el2.style.removeProperty('min-height');
        });
        clone2.querySelectorAll('script').forEach(function(s2) { s2.remove(); });
        window.parent.postMessage({ type: 'html-update', html: clone2.innerHTML }, '*');
      }, 50);
    }
  });

  window.parent.postMessage({
    type: 'editor-ready',
    editableCount: editables.length
  }, '*');
})();
</script>
</body>
</html>`;
}

export { buildEditablePreview };

export function BlockEditor({ block, themeId, themeTokens, onClose }: BlockEditorProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [editedHtml, setEditedHtml] = useState(block.html);
  const [editableCount, setEditableCount] = useState(-1); // -1 = loading
  const [copied, setCopied] = useState(false);
  const [iframeHeight, setIframeHeight] = useState(500);
  const [resetKey, setResetKey] = useState(0);

  // CRITICAL: srcdoc must be stable while editing — recomputing it reloads the iframe
  // and kills contentEditable focus. Only rebuild on reset.
  const srcdocRef = useRef(buildEditablePreview(block.html, themeTokens));

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data?.type === 'html-update') {
        setEditedHtml(e.data.html);
      }
      if (e.data?.type === 'editor-ready') {
        setEditableCount(e.data.editableCount);
        const iframe = iframeRef.current;
        if (iframe?.contentDocument?.body) {
          const h = iframe.contentDocument.body.scrollHeight + 32;
          setIframeHeight(Math.max(400, h));
        }
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  function handleIframeLoad() {
    const iframe = iframeRef.current;
    if (iframe?.contentDocument?.body) {
      const h = iframe.contentDocument.body.scrollHeight + 32;
      setIframeHeight(Math.max(400, h));
    }
  }

  function handleCopy() {
    const resolved = buildConfluenceHtml(editedHtml, themeId);
    copyToClipboard(resolved).then((r) => {
      if (r.success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }

  function handleReset() {
    setEditedHtml(block.html);
    setEditableCount(-1);
    srcdocRef.current = buildEditablePreview(block.html, themeTokens);
    setResetKey((k) => k + 1); // Force iframe re-mount with fresh srcdoc
  }

  function sendFormat(command: string, value?: string) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'format', command, value }, '*');
  }

  const isModified = editedHtml !== block.html;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{block.name}</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {editableCount < 0 ? 'Loading editor...' : `Click on any text to edit — ${editableCount} editable areas`}
              {isModified && <span className="text-blue-500 ml-2">Modified</span>}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none" aria-label="Close">&times;</button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-2 border-b border-gray-100 flex items-center gap-1 flex-shrink-0 bg-gray-50">
          <button onClick={() => sendFormat('bold')} className="px-2 py-1 text-xs font-bold text-gray-600 hover:bg-gray-200 rounded" title="Bold">B</button>
          <button onClick={() => sendFormat('italic')} className="px-2 py-1 text-xs italic text-gray-600 hover:bg-gray-200 rounded" title="Italic">I</button>
          <button onClick={() => sendFormat('underline')} className="px-2 py-1 text-xs underline text-gray-600 hover:bg-gray-200 rounded" title="Underline">U</button>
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
          <div className="w-px h-4 bg-gray-300 mx-1" />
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
        </div>

        {/* Editor area */}
        <div className="flex-1 overflow-auto bg-gray-50 p-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <iframe
              key={resetKey}
              ref={iframeRef}
              srcDoc={srcdocRef.current}
              sandbox="allow-same-origin allow-scripts"
              title="Block editor"
              onLoad={handleIframeLoad}
              style={{ border: 'none', width: '100%', height: `${iframeHeight}px`, display: 'block' }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            {isModified && (
              <button onClick={handleReset} className="text-xs px-3 py-1.5 text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg">
                Reset to original
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="text-sm px-4 py-2 text-gray-500 hover:text-gray-700">Cancel</button>
            <button onClick={handleCopy} className="text-sm px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium">
              {copied ? 'Copied!' : 'Copy HTML'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
