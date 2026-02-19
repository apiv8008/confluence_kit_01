import type { Theme, TokenMap } from '../../types/block';

export type { Theme, TokenMap };

export const THEMES: Record<string, Theme> = {
  green: {
    id: 'green',
    name: 'Green',
    description: 'EXANTE teal-green brand palette',
    tokens: {
      '--accent':         '#0b7d5f',
      '--accent-light':   'rgba(11,125,95,0.06)',
      '--accent-mid':     'rgba(11,125,95,0.12)',
      '--accent-strong':  'rgba(11,125,95,0.22)',
      '--border':         'rgba(11,125,95,0.25)',
      '--bar':            '#0b7d5f',
      '--gradient-start': 'rgba(11,125,95,0.06)',
    },
  },
  navy: {
    id: 'navy',
    name: 'Navy',
    description: 'Deep navy brand palette',
    tokens: {
      '--accent':         '#1c3f5e',
      '--accent-light':   'rgba(28,63,94,0.06)',
      '--accent-mid':     'rgba(28,63,94,0.12)',
      '--accent-strong':  'rgba(28,63,94,0.22)',
      '--border':         'rgba(28,63,94,0.25)',
      '--bar':            '#1c3f5e',
      '--gradient-start': 'rgba(28,63,94,0.07)',
    },
  },
  coral: {
    id: 'coral',
    name: 'Coral',
    description: 'Warm coral — for attention and warmth',
    tokens: {
      '--accent':         '#c05a3a',
      '--accent-light':   'rgba(192,90,58,0.06)',
      '--accent-mid':     'rgba(192,90,58,0.12)',
      '--accent-strong':  'rgba(192,90,58,0.22)',
      '--border':         'rgba(192,90,58,0.25)',
      '--bar':            '#c05a3a',
      '--gradient-start': 'rgba(192,90,58,0.06)',
    },
  },
  slate: {
    id: 'slate',
    name: 'Slate',
    description: 'Cool neutral — for understated or reference content',
    tokens: {
      '--accent':         '#475569',
      '--accent-light':   'rgba(71,85,105,0.06)',
      '--accent-mid':     'rgba(71,85,105,0.12)',
      '--accent-strong':  'rgba(71,85,105,0.22)',
      '--border':         'rgba(71,85,105,0.25)',
      '--bar':            '#475569',
      '--gradient-start': 'rgba(71,85,105,0.06)',
    },
  },
};
