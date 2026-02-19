import { useRef, useState, useCallback, useEffect } from 'react';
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

  // Inject a script that makes text elements editable and sends changes back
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
[data-editable-placeholder]::before {
  content: attr(data-editable-placeholder);
  color: #9ca3af;
  font-style: italic;
}
</style>
</head>
<body>
${html}
<script>
(function() {
  // Make text-containing elements editable
  const textTags = ['H1','H2','H3','H4','H5','H6','P','SPAN','LI','TD','TH','LABEL','STRONG','EM','B','I','A','BLOCKQUOTE'];
  const skipParents = new Set();

  function isTextNode(el) {
    // Has direct text content (not just child elements)
    for (const child of el.childNodes) {
      if (child.nodeType === 3 && child.textContent.trim().length > 0) return true;
    }
    return false;
  }

  function makeEditable(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    const editables = [];
    let node;
    while (node = walker.nextNode()) {
      if (textTags.includes(node.tagName) && isTextNode(node) && !skipParents.has(node.parentElement)) {
        editables.push(node);
      }
    }

    editables.forEach((el, i) => {
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('data-editable', i.toString());
      el.style.minHeight = '1em';
    });
  }

  makeEditable(document.body);

  // Notify parent of changes
  document.body.addEventListener('input', function() {
    // Remove contenteditable and data attributes for export
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('[data-editable]').forEach(function(el) {
      el.removeAttribute('contenteditable');
      el.removeAttribute('data-editable');
      el.style.removeProperty('min-height');
    });
    // Remove the script tag
    clone.querySelectorAll('script').forEach(function(s) { s.remove(); });
    window.parent.postMessage({ type: 'html-update', html: clone.innerHTML }, '*');
  });

  // Send initial editable count
  window.parent.postMessage({
    type: 'editor-ready',
    editableCount: document.querySelectorAll('[data-editable]').length
  }, '*');
})();
</script>
</body>
</html>`;
}

export function BlockEditor({ block, themeId, themeTokens, onClose }: BlockEditorProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [editedHtml, setEditedHtml] = useState(block.html);
  const [editableCount, setEditableCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [iframeHeight, setIframeHeight] = useState(500);

  const srcdoc = buildEditablePreview(editedHtml === block.html ? block.html : editedHtml, themeTokens);

  // Only rebuild srcdoc from original block html + theme (not from edits — edits happen inside iframe)
  const initialSrcdoc = useCallback(
    () => buildEditablePreview(block.html, themeTokens),
    [block.html, themeTokens]
  );

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data?.type === 'html-update') {
        setEditedHtml(e.data.html);
      }
      if (e.data?.type === 'editor-ready') {
        setEditableCount(e.data.editableCount);
        // Auto-resize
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

  // Auto-resize on load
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
    // Force iframe re-render by updating key
    const iframe = iframeRef.current;
    if (iframe) {
      iframe.srcdoc = initialSrcdoc();
    }
  }

  const isModified = editedHtml !== block.html;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {block.name}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Click on any text to edit it directly — {editableCount} editable areas
              {isModified && <span className="text-blue-500 ml-2">Modified</span>}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        {/* Editor area */}
        <div className="flex-1 overflow-auto bg-gray-50 p-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <iframe
              ref={iframeRef}
              srcDoc={srcdoc}
              sandbox="allow-same-origin allow-scripts"
              title="Block editor"
              onLoad={handleIframeLoad}
              style={{
                border: 'none',
                width: '100%',
                height: `${iframeHeight}px`,
                display: 'block',
              }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            {isModified && (
              <button
                onClick={handleReset}
                className="text-xs px-3 py-1.5 text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg"
              >
                Reset to original
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="text-sm px-4 py-2 text-gray-500 hover:text-gray-700"
            >
              Cancel
            </button>
            <button
              onClick={handleCopy}
              className="text-sm px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
            >
              {copied ? 'Copied!' : 'Copy HTML'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
