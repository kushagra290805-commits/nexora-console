export interface StyleProfile {
  id: string;
  name: string;
  visualStyle: string;
  colorPalette: { primary: string; secondary: string; accent: string; bg: string; text: string };
  typographyScale: string;
  borderRadius: string;
}

class StyleProfileEngine {
  private profiles = new Map<string, StyleProfile>();

  constructor() {
    this.register({
      id: 'luxury',
      name: 'Luxury',
      visualStyle: 'Elegant and Sophisticated',
      colorPalette: { primary: '#1A1A1A', secondary: '#D4AF37', accent: '#000000', bg: '#FFFFFF', text: '#333333' },
      typographyScale: 'Classic Serif',
      borderRadius: '0px'
    });
    this.register({
      id: 'modern',
      name: 'Modern',
      visualStyle: 'Clean and Minimalist',
      colorPalette: { primary: '#0066FF', secondary: '#F5F5F7', accent: '#FF3366', bg: '#FFFFFF', text: '#1D1D1F' },
      typographyScale: 'Geometric Sans',
      borderRadius: '8px'
    });
    this.register({
      id: 'playful',
      name: 'Playful',
      visualStyle: 'Fun and Energetic',
      colorPalette: { primary: '#FF4B4B', secondary: '#FFD166', accent: '#06D6A0', bg: '#F8F9FA', text: '#2B2D42' },
      typographyScale: 'Rounded Sans',
      borderRadius: '24px'
    });
  }

  register(profile: StyleProfile) {
    this.profiles.set(profile.id, profile);
  }

  get(id: string): StyleProfile | undefined {
    return this.profiles.get(id);
  }

  determineStyle(industry?: string, aesthetic?: string[]): StyleProfile {
    // Basic heuristic resolving for foundation
    if (aesthetic?.includes('Modern') || aesthetic?.includes('Clean')) {
      return this.profiles.get('modern')!;
    }
    if (industry === 'restaurant') {
      return this.profiles.get('luxury')!;
    }
    return this.profiles.get('modern')!; // Fallback
  }
}

export const styleProfileEngine = new StyleProfileEngine();
