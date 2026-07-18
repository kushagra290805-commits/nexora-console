export interface AssetSpecification {
  width: number;
  height: number;
  aspectRatio: string;
  format: 'webp' | 'png' | 'jpeg' | 'svg';
  transparency: boolean;
  quality: number;
  usage: string;
}

export const ASSET_SPECS: Record<string, AssetSpecification> = {
  hero: { width: 1920, height: 1080, aspectRatio: '16:9', format: 'webp', transparency: false, quality: 85, usage: 'Hero Banner' },
  gallery: { width: 800, height: 800, aspectRatio: '1:1', format: 'webp', transparency: false, quality: 80, usage: 'Gallery Grid' },
  logo: { width: 512, height: 512, aspectRatio: '1:1', format: 'png', transparency: true, quality: 100, usage: 'Brand Identity' },
  icon: { width: 64, height: 64, aspectRatio: '1:1', format: 'svg', transparency: true, quality: 100, usage: 'UI Iconography' },
  team: { width: 400, height: 400, aspectRatio: '1:1', format: 'webp', transparency: false, quality: 80, usage: 'Team Section' },
  product: { width: 1024, height: 1024, aspectRatio: '1:1', format: 'webp', transparency: true, quality: 90, usage: 'E-commerce Catalog' },
  favicon: { width: 32, height: 32, aspectRatio: '1:1', format: 'png', transparency: true, quality: 100, usage: 'Browser Tab' }
};
