import type { TokenMap } from '../types/block';
import { SHARED_TOKENS } from '../data/tokens/shared';
import { THEMES } from '../data/tokens/themes';

/**
 * Replaces all var(--token-name) and var(--token-name, fallback) patterns
 * in the HTML string with their static values from the tokens map.
 * If a token is not found in the map, logs a console.warn and keeps the
 * original var() unchanged.
 */
export function resolveTokensToStatic(html: string, tokens: TokenMap): string {
  return html.replace(
    /var\(\s*(--[\w-]+)\s*(?:,\s*[^)]+)?\s*\)/g,
    (original: string, tokenName: string) => {
      if (Object.prototype.hasOwnProperty.call(tokens, tokenName)) {
        return tokens[tokenName];
      }
      console.warn(
        `[clipboard] Token "${tokenName}" not found in token map — keeping original var() reference`
      );
      return original;
    }
  );
}

/**
 * Merges SHARED_TOKENS + THEMES[themeId].tokens into a single TokenMap,
 * then resolves all var() references to static values.
 * Throws if themeId is not found in THEMES.
 */
export function buildConfluenceHtml(blockHtml: string, themeId: string): string {
  const theme = THEMES[themeId];
  if (!theme) {
    throw new Error(
      `[clipboard] Unknown themeId "${themeId}". Available themes: ${Object.keys(THEMES).join(', ')}`
    );
  }

  const merged: TokenMap = { ...SHARED_TOKENS, ...theme.tokens };
  return resolveTokensToStatic(blockHtml, merged);
}

/**
 * Copies text to the system clipboard.
 * Primary path: navigator.clipboard.writeText() (requires secure context).
 * Fallback: document.execCommand('copy') via hidden textarea.
 * Returns { success: true } or { success: false, error: string }.
 */
export async function copyToClipboard(
  text: string
): Promise<{ success: boolean; error?: string }> {
  // Primary path: Clipboard API (requires HTTPS or localhost)
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return { success: true };
    } catch (err) {
      // Fall through to execCommand fallback
    }
  }

  // Fallback: execCommand('copy') via hidden textarea
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (success) {
      return { success: true };
    }
    return { success: false, error: 'execCommand copy returned false' };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown clipboard error',
    };
  }
}
