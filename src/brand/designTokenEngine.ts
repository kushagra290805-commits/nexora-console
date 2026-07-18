import type { DesignTokens } from './brandResponse';
import type { ProjectIntelligenceModel } from '../intelligence/projectIntelligence';
import { styleProfileEngine } from './styleProfileEngine';

export class DesignTokenEngine {
  public generate(intelligence?: ProjectIntelligenceModel, overrideStyle?: string): DesignTokens {
    const styleProfile = overrideStyle 
      ? styleProfileEngine.get(overrideStyle) 
      : styleProfileEngine.determineStyle(
          intelligence?.businessProfile.industry, 
          intelligence?.designProfile.aesthetic
        );
    
    const safeProfile = styleProfile || styleProfileEngine.get('modern')!;

    return {
      colors: {
        primary: safeProfile.colorPalette.primary,
        secondary: safeProfile.colorPalette.secondary,
        accent: safeProfile.colorPalette.accent,
        background: safeProfile.colorPalette.bg,
        text: safeProfile.colorPalette.text
      },
      typography: {
        fontFamily: safeProfile.typographyScale,
        fontScale: '1.2'
      },
      borders: {
        radius: safeProfile.borderRadius,
        componentRadius: safeProfile.borderRadius
      },
      effects: {
        shadows: '0px 4px 12px rgba(0,0,0,0.1)',
        elevation: '2'
      },
      spacing: {
        scale: '8px'
      }
    };
  }
}

export const designTokenEngine = new DesignTokenEngine();
