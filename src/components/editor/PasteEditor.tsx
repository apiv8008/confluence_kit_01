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
        // Don't make parent editable if children already are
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

  document.body.addEventListener('input', function() {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('[data-editable]').forEach(function(el) {
      el.removeAttribute('contenteditable');
      el.removeAttribute('data-editable');
      el.style.removeProperty('min-height');
    });
    clone.querySelectorAll('script').forEach(function(s) { s.remove(); });
    window.parent.postMessage({ type: 'paste-html-update', html: clone.innerHTML }, '*');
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

  const srcdoc = mode === 'edit' ? buildEditableDoc(rawHtml) : '';

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data?.type === 'paste-html-update') {
        setEditedHtml(e.data.html);
      }
      if (e.data?.type === 'paste-editor-ready') {
        setEditableCount(e.data.editableCount);
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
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
      </div>
    </div>
  );
}
