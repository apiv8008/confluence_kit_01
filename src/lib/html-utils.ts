import type { TokenMap } from '../types/block';
import { SHARED_TOKENS } from '../data/tokens/shared';

/**
 * Converts a token map to CSS variable declarations string.
 * Each entry becomes a single `  key: value;` line.
 */
export function buildTokenCss(tokens: TokenMap): string {
  return Object.entries(tokens)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');
}

/**
 * Wraps raw block HTML in a complete HTML document for iframe srcdoc.
 * Merges SHARED_TOKENS with the provided themeTokens (theme overrides shared).
 * Injects all tokens as CSS custom properties on :root.
 */
export function wrapForPreview(html: string, themeTokens?: TokenMap, padding = 16): string {
  const merged: TokenMap = { ...SHARED_TOKENS, ...(themeTokens ?? {}) };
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
  padding: ${padding}px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #1a1a1a;
}
</style>
</head>
<body>
${html}
</body>
</html>`;
}
