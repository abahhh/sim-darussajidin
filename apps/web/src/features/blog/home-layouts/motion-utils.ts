import type { WebsiteLayoutPreset } from '../types';

export type MotionPreset = 'classic' | 'editorial' | 'snap' | 'spring';

export function getMotionPreset(preset: WebsiteLayoutPreset): MotionPreset {
  switch (preset) {
    case 'prestige':
    case 'madrasah':
    case 'minimal':
    case 'portal':
    case 'editorial':
      return 'editorial';
    case 'vocational':
    case 'dark-tech':
      return 'snap';
    case 'playful':
    case 'nature':
    case 'liquid-glass':
    case 'neo-pop':
      return 'spring';
    default:
      return 'classic';
  }
}
