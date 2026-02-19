import { useMemo, useEffect, useRef, useState } from 'react';
import type { TokenMap } from '../../types/block';
import { wrapForPreview } from '../../lib/html-utils';

interface BlockPreviewProps {
  html: string;
  themeTokens?: TokenMap;
  scale?: number;      // for thumbnails: 0.2-0.3; default 1
  autoHeight?: boolean; // for drawer: reads scrollHeight; default false
  padding?: number;     // body padding in iframe; default 16
}

export function BlockPreview({
  html,
  themeTokens,
  scale = 1,
  autoHeight = false,
  padding = 16,
}: BlockPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeHeight, setIframeHeight] = useState(400);

  // Memoize srcdoc to avoid unnecessary iframe re-renders
  const srcdoc = useMemo(
    () => wrapForPreview(html, themeTokens, padding),
    [html, themeTokens, padding]
  );

  useEffect(() => {
    if (!autoHeight) return;

    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      const scrollHeight = iframe.contentDocument?.body?.scrollHeight ?? 400;
      setIframeHeight(scrollHeight + 32); // +32px buffer for body padding
    };

    iframe.addEventListener('load', handleLoad);
    return () => iframe.removeEventListener('load', handleLoad);
  }, [autoHeight, srcdoc]);

  const isThumbnail = scale < 1;

  if (isThumbnail) {
    return (
      <div
        style={{
          overflow: 'hidden',
          height: `${400 * scale}px`,
          position: 'relative',
        }}
      >
        <iframe
          ref={iframeRef}
          srcDoc={srcdoc}
          sandbox="allow-same-origin"
          title="Block preview"
          style={{
            border: 'none',
            width: `${100 / scale}%`,
            height: '400px',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            display: 'block',
          }}
        />
      </div>
    );
  }

  return (
    <iframe
      ref={iframeRef}
      srcDoc={srcdoc}
      sandbox="allow-same-origin"
      title="Block preview"
      style={{
        border: 'none',
        width: '100%',
        height: autoHeight ? `${iframeHeight}px` : '400px',
        display: 'block',
      }}
    />
  );
}

export default BlockPreview;
