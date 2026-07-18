export interface BrandIdentity {
  personality: string[];
  tone: string;
  targetAudience: string[];
  positioning: string;
  visualStyle: string;
  emotionalKeywords: string[];
}

export interface DesignTokens {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  };
  typography: {
    fontFamily: string;
    fontScale: string;
  };
  borders: {
    radius: string;
    componentRadius: string;
  };
  effects: {
    shadows: string;
    elevation: string;
  };
  spacing: {
    scale: string;
  };
}

export interface ComponentStyles {
  buttons: Record<string, string>;
  cards: Record<string, string>;
  navigation: Record<string, string>;
  forms: Record<string, string>;
  tables: Record<string, string>;
  hero: Record<string, string>;
  footer: Record<string, string>;
}

export interface AccessibilityRules {
  contrastRatios: string;
  fontSizes: string;
  colorAccessibility: string;
  motionPreferences: string;
  focusIndicators: string;
}

export interface BrandResponse {
  identity: BrandIdentity;
  tokens: DesignTokens;
  componentStyles: ComponentStyles;
  accessibility: AccessibilityRules;
  diagnostics: {
    warnings: string[];
    errors: string[];
  };
}
