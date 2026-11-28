import React, { useState } from 'react';
import { useBuilderStore } from '../../../stores/builderStore';
import { MousePointer2, Settings2, Loader2, AlertCircle, CheckCircle2, Palette, Type, Layers } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { workspaceRepository, type ThemeTokens } from '../../../repositories/workspaceRepository';

interface InspectorPanelProps {
  sessionId?: string;
  themeData?: ThemeTokens;
  onMutationSuccess?: (opId?: number) => void;
  onMutationStart?: () => number;
  onMutationError?: (err: any, opId?: number) => void;
}

const SPACING_TOKENS = [
  'none',
  'spacing-xs',
  'spacing-sm',
  'spacing-md',
  'spacing-lg',
  'spacing-xl',
  'spacing-2xl'
];

const TYPOGRAPHY_TOKENS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'body',
  'small'
];

const ALIGNMENT_TOKENS = ['start', 'center', 'end'];
const WIDTH_MODES = ['narrow', 'standard', 'wide', 'full'];
const COLOR_REFS = ['primary', 'secondary', 'accent', 'background', 'surface', 'text', 'text-secondary', 'border', 'muted'];
const RADIUS_TOKENS = ['none', 'radius-sm', 'radius-md', 'radius-lg'];
const SHADOW_TOKENS = ['none', 'shadow-sm', 'shadow-md', 'shadow-lg'];

// Canonical ThemeEngine Schema Constants
const PALETTE_FAMILIES = [
  { id: 'warm_stone', label: 'Warm Stone (Bronze / Editorial)', primary: '#8a5a2b', bg: '#faf9f7' },
  { id: 'ink_champagne', label: 'Ink Champagne (Minimal Luxury)', primary: '#1c1917', bg: '#f7f5f2' },
  { id: 'dark_neon', label: 'Dark Neon (Cyber / Tech)', primary: '#22d3ee', bg: '#0b1220' },
  { id: 'deep_indigo', label: 'Deep Indigo (SaaS / Platform)', primary: '#4338ca', bg: '#f8f7ff' },
  { id: 'sage', label: 'Sage (Health / Wellness)', primary: '#2f6b4f', bg: '#f7faf7' },
  { id: 'terracotta', label: 'Terracotta (Food / Hospitality)', primary: '#9a3412', bg: '#fdf9f5' },
  { id: 'slate', label: 'Slate (Professional Default)', primary: '#3f5c76', bg: '#f8fafc' },
  { id: 'linen', label: 'Linen (Craft Retail / Warm)', primary: '#6b5d4f', bg: '#faf8f5' },
  { id: 'gallery', label: 'Gallery (Visual Portfolio)', primary: '#23262d', bg: '#fcfcfc' },
];

const FONT_PAIRS = [
  { id: 'editorial_serif', label: 'Editorial Serif (Playfair + Source Sans)' },
  { id: 'grotesk_tech', label: 'Grotesk Tech (Space Grotesk + Inter)' },
  { id: 'humanist_serif', label: 'Humanist Serif (Lora + Inter)' },
  { id: 'garamond_craft', label: 'Garamond Craft (Cormorant + Work Sans)' },
  { id: 'geometric_clean', label: 'Geometric Clean (DM Sans + Inter)' },
  { id: 'modern_workhorse', label: 'Modern Workhorse (Work Sans + DM Sans)' },
];

const WEBFONTS = [
  'Inter', 'Playfair Display', 'Source Sans 3', 'Space Grotesk',
  'Lora', 'Cormorant Garamond', 'Work Sans', 'DM Sans'
];

const DENSITY_SCALES = [
  { id: 'compact', label: 'Compact', desc: 'Data-dense' },
  { id: 'standard', label: 'Standard', desc: 'Balanced' },
  { id: 'airy', label: 'Airy', desc: 'Generous whitespace' },
];

const CORNER_SCALES = [
  { id: 'sharp', label: 'Sharp', desc: 'Architectural (2-6px)' },
  { id: 'soft', label: 'Soft', desc: 'Modern (4-12px)' },
  { id: 'rounded', label: 'Rounded', desc: 'Organic (8-20px)' },
];

const DEPTH_SCALES = [
  { id: 'flat', label: 'Flat', desc: 'No shadows' },
  { id: 'subtle', label: 'Subtle', desc: 'Soft elevation' },
  { id: 'elevated', label: 'Elevated', desc: 'High dimension' },
];

interface ColorInputRowProps {
  label: string;
  tokenKey: string;
  value: string;
  disabled: boolean;
  onApply: (property: string, value: string) => void;
}

const ColorInputRow: React.FC<ColorInputRowProps> = ({
  label,
  tokenKey,
  value,
  disabled,
  onApply,
}) => {
  const [draft, setDraft] = useState(value || '#000000');

  React.useEffect(() => {
    setDraft(value || '#000000');
  }, [value]);

  const commitColor = (newVal: string) => {
    const trimmed = newVal.trim();
    if (/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
      if (trimmed.toLowerCase() !== (value || '').toLowerCase()) {
        onApply(tokenKey, trimmed);
      }
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', flex: 1 }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <input
          type="color"
          value={draft && draft.startsWith('#') && draft.length >= 7 ? draft.slice(0, 7) : '#3f5c76'}
          disabled={disabled}
          onChange={(e) => {
            setDraft(e.target.value);
            commitColor(e.target.value);
          }}
          style={{
            width: '24px',
            height: '24px',
            padding: 0,
            border: '1px solid var(--border-color)',
            borderRadius: '4px',
            backgroundColor: 'transparent',
            cursor: disabled ? 'not-allowed' : 'pointer'
          }}
          title={`Pick ${label} color`}
        />
        <input
          type="text"
          value={draft}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commitColor(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitColor(draft);
            }
          }}
          style={{
            width: '74px',
            padding: '3px 6px',
            fontSize: '11px',
            fontFamily: 'monospace',
            borderRadius: '4px',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            opacity: disabled ? 0.5 : 1
          }}
        />
      </div>
    </div>
  );
};

export const InspectorPanel: React.FC<InspectorPanelProps> = ({ 
  sessionId, 
  themeData,
  onMutationSuccess,
  onMutationStart,
  onMutationError
}) => {
  const selectedNodeIds = useBuilderStore(state => state.selectedNodeIds);
  const hoveredNodeId = useBuilderStore(state => state.hoveredNodeId);
  const getNode = useBuilderStore(state => state.getNode);

  // Active view tab: 'element' for selected node, 'theme' for global design tokens
  const [activeTab, setActiveTab] = useState<'element' | 'theme'>('element');

  // Selection takes precedence over hover
  const targetId = selectedNodeIds.length > 0 ? selectedNodeIds[0] : hoveredNodeId;
  const isSelected = selectedNodeIds.length > 0;
  
  const targetNode = targetId ? getNode(targetId) : null;
  const currentPadding = (targetNode?.properties?.layout as any)?.padding || 'none';
  const currentGap = (targetNode?.properties?.layout as any)?.gap || 'none';
  const currentMaxWidth = (targetNode?.properties?.layout as any)?.max_width || '';
  const currentAlign = (targetNode?.properties?.layout as any)?.align || '';
  const currentHeadingSize = (targetNode?.properties?.typography as any)?.heading_size || '';
  const currentBodySize = (targetNode?.properties?.typography as any)?.body_size || '';
  const currentBackground = (targetNode?.properties?.appearance as any)?.background || '';
  const currentForeground = (targetNode?.properties?.appearance as any)?.foreground || '';
  const currentBorderRadius = (targetNode?.properties?.appearance as any)?.border_radius || '';
  const currentShadow = (targetNode?.properties?.appearance as any)?.shadow || '';

  const canonicalHeading = (targetNode?.properties?.content as any)?.heading || '';
  const canonicalBody = (targetNode?.properties?.content as any)?.body || '';

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const [draftHeading, setDraftHeading] = useState<string>(canonicalHeading);
  const [draftBody, setDraftBody] = useState<string>(canonicalBody);

  React.useEffect(() => {
    setDraftHeading(canonicalHeading);
    setDraftBody(canonicalBody);
    setSuccess(false);
    setError(null);
  }, [targetId, canonicalHeading, canonicalBody]);

  const hasUnsavedContent = draftHeading !== canonicalHeading || draftBody !== canonicalBody;

  const runMutation = async (property: string, value: string): Promise<boolean> => {
    if (!targetId || !sessionId || pending) return false;

    setPending(true);
    setError(null);
    setSuccess(false);
    const opId = onMutationStart?.();
    let ok = false;
    try {
      await workspaceRepository.mutateComposition(sessionId, targetId, property, value);
      ok = true;
    } catch (err: any) {
      // Repository already sanitised the message; drafts and selection are preserved.
      setError(err?.message || 'Mutation failed');
      try { onMutationError?.(err, opId); } catch (cbErr) { console.error('onMutationError failed', cbErr); }
    } finally {
      setPending(false);
    }
    if (ok) {
      try { onMutationSuccess?.(opId); } catch (cbErr) { console.error('onMutationSuccess failed', cbErr); }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    }
    return ok;
  };

  const runThemeMutation = async (property: string, value: string): Promise<boolean> => {
    if (!sessionId || pending) return false;

    setPending(true);
    setError(null);
    setSuccess(false);
    const opId = onMutationStart?.();
    let ok = false;
    try {
      await workspaceRepository.mutateThemeToken(sessionId, property, value);
      ok = true;
    } catch (err: any) {
      setError(err?.message || 'Theme update failed');
      try { onMutationError?.(err, opId); } catch (cbErr) { console.error('onMutationError failed', cbErr); }
    } finally {
      setPending(false);
    }
    if (ok) {
      try { onMutationSuccess?.(opId); } catch (cbErr) { console.error('onMutationSuccess failed', cbErr); }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    }
    return ok;
  };

  const handlePropertyChange = (property: string) => async (e: React.ChangeEvent<HTMLSelectElement>) => {
    await runMutation(property, e.target.value);
  };

  const handleContentApply = async (property: 'heading' | 'body') => {
    const value = property === 'heading' ? draftHeading : draftBody;
    const canonical = property === 'heading' ? canonicalHeading : canonicalBody;
    if (value === canonical) return;
    await runMutation(property, value || '');
  };

  const handleContentCancel = (property: 'heading' | 'body') => {
    if (property === 'heading') setDraftHeading(canonicalHeading);
    if (property === 'body') setDraftBody(canonicalBody);
  };

  const currentPalette = themeData?.palette_family || 'slate';
  const themeColors = themeData?.colors || {};
  const currentFontPair = themeData?.font_pair || 'grotesk_tech';
  const currentFontHeading = themeData?.font_heading || 'Inter';
  const currentFontBody = themeData?.font_body || 'Inter';
  const currentDensity = themeData?.density || 'standard';
  const currentCorner = themeData?.corner_style || 'soft';
  const currentDepth = themeData?.depth_level || 'subtle';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-primary)' }}>
      {/* Header with Segmented Tabs */}
      <div className="nx-ide-panel-header" style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Settings2 size={14} />
          <div style={{ display: 'flex', gap: '2px', backgroundColor: 'var(--bg-secondary)', padding: '2px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('element')}
              style={{
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: activeTab === 'element' ? 600 : 400,
                borderRadius: '3px',
                border: 'none',
                backgroundColor: activeTab === 'element' ? 'var(--bg-primary)' : 'transparent',
                color: activeTab === 'element' ? 'var(--text-primary)' : 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              Element
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('theme')}
              style={{
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: activeTab === 'theme' ? 600 : 400,
                borderRadius: '3px',
                border: 'none',
                backgroundColor: activeTab === 'theme' ? 'var(--bg-primary)' : 'transparent',
                color: activeTab === 'theme' ? 'var(--text-primary)' : 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Palette size={11} /> Theme
            </button>
          </div>
        </div>
        {success && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--success)', fontSize: '11px', fontWeight: 500 }}>
            <CheckCircle2 size={12} /> Saved
          </div>
        )}
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
        {error && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px', 
            color: 'var(--destructive)', 
            fontSize: '11px', 
            padding: '8px 10px', 
            backgroundColor: 'var(--destructive-foreground)', 
            border: '1px solid var(--destructive)', 
            borderRadius: '4px',
            marginBottom: '12px'
          }}>
            <AlertCircle size={14} style={{ flexShrink: 0 }} />
            <span style={{ wordBreak: 'break-word', lineHeight: 1.4 }}>{error}</span>
          </div>
        )}

        {/* ===================== THEME TOKENS TAB ===================== */}
        {activeTab === 'theme' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Global Design Tokens</span>
              {pending && <Loader2 size={12} className="animate-spin" />}
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
              Website-wide design tokens governing colors, webfonts, and component scales.
            </p>

            {/* Palette Family Preset */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Palette size={13} /> Palette Family
              </label>
              <select
                value={currentPalette}
                disabled={pending || !sessionId}
                onChange={(e) => runThemeMutation('palette_family', e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  fontSize: '12px',
                  borderRadius: '4px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  opacity: pending ? 0.5 : 1
                }}
              >
                {PALETTE_FAMILIES.map(p => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Brand & Accent Colors */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)' }}>
                Brand & Accent Colors
              </div>
              <ColorInputRow
                label="Primary Brand"
                tokenKey="primary"
                value={themeColors.primary || '#3f5c76'}
                disabled={pending || !sessionId}
                onApply={runThemeMutation}
              />
              <ColorInputRow
                label="Secondary"
                tokenKey="secondary"
                value={themeColors.secondary || '#475569'}
                disabled={pending || !sessionId}
                onApply={runThemeMutation}
              />
              <ColorInputRow
                label="Accent"
                tokenKey="accent"
                value={themeColors.accent || '#0e7490'}
                disabled={pending || !sessionId}
                onApply={runThemeMutation}
              />
            </div>

            {/* Background & Surface Colors */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)' }}>
                Background & Surface
              </div>
              <ColorInputRow
                label="Canvas Background"
                tokenKey="background"
                value={themeColors.background || '#f8fafc'}
                disabled={pending || !sessionId}
                onApply={runThemeMutation}
              />
              <ColorInputRow
                label="Surface / Card"
                tokenKey="surface"
                value={themeColors.surface || themeColors.card || '#ffffff'}
                disabled={pending || !sessionId}
                onApply={runThemeMutation}
              />
              <ColorInputRow
                label="Foreground Text"
                tokenKey="foreground"
                value={themeColors.foreground || themeColors.text || '#0f172a'}
                disabled={pending || !sessionId}
                onApply={runThemeMutation}
              />
              <ColorInputRow
                label="Muted Text"
                tokenKey="muted"
                value={themeColors.muted || '#5f6b7a'}
                disabled={pending || !sessionId}
                onApply={runThemeMutation}
              />
              <ColorInputRow
                label="Border"
                tokenKey="border"
                value={themeColors.border || '#e2e8f0'}
                disabled={pending || !sessionId}
                onApply={runThemeMutation}
              />
            </div>

            {/* Typography Tokens */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Type size={12} /> Typography
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Font Pair Preset</label>
                <select
                  value={currentFontPair}
                  disabled={pending || !sessionId}
                  onChange={(e) => runThemeMutation('font_pair', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '12px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    opacity: pending ? 0.5 : 1
                  }}
                >
                  {FONT_PAIRS.map(fp => (
                    <option key={fp.id} value={fp.id}>{fp.label}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Heading Webfont</label>
                <select
                  value={currentFontHeading}
                  disabled={pending || !sessionId}
                  onChange={(e) => runThemeMutation('font_heading', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '12px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    opacity: pending ? 0.5 : 1
                  }}
                >
                  {WEBFONTS.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Body Webfont</label>
                <select
                  value={currentFontBody}
                  disabled={pending || !sessionId}
                  onChange={(e) => runThemeMutation('font_body', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '12px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    opacity: pending ? 0.5 : 1
                  }}
                >
                  {WEBFONTS.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Scales: Density, Corner, Depth */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Layers size={12} /> Design Scales
              </div>

              {/* Density */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Spacing Density</label>
                  <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>{currentDensity}</span>
                </div>
                <select
                  value={currentDensity}
                  disabled={pending || !sessionId}
                  onChange={(e) => runThemeMutation('density', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '12px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    opacity: pending ? 0.5 : 1
                  }}
                >
                  {DENSITY_SCALES.map(d => (
                    <option key={d.id} value={d.id}>{d.label} — {d.desc}</option>
                  ))}
                </select>
              </div>

              {/* Corner Radius */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Corner Radius</label>
                  <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>{currentCorner}</span>
                </div>
                <select
                  value={currentCorner}
                  disabled={pending || !sessionId}
                  onChange={(e) => runThemeMutation('corner_style', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '12px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    opacity: pending ? 0.5 : 1
                  }}
                >
                  {CORNER_SCALES.map(c => (
                    <option key={c.id} value={c.id}>{c.label} — {c.desc}</option>
                  ))}
                </select>
              </div>

              {/* Depth / Shadow */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Shadow Elevation</label>
                  <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>{currentDepth}</span>
                </div>
                <select
                  value={currentDepth}
                  disabled={pending || !sessionId}
                  onChange={(e) => runThemeMutation('depth_level', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    fontSize: '12px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    opacity: pending ? 0.5 : 1
                  }}
                >
                  {DEPTH_SCALES.map(ds => (
                    <option key={ds.id} value={ds.id}>{ds.label} — {ds.desc}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ===================== ELEMENT INSPECTOR TAB ===================== */}
        {activeTab === 'element' && (
          !targetNode ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', opacity: 0.8, gap: '12px', padding: '24px 12px', textAlign: 'center' }}>
              <MousePointer2 size={28} style={{ opacity: 0.5 }} />
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
                Select or hover an element in the preview to inspect it.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('theme')}
                style={{
                  padding: '6px 12px',
                  fontSize: '11px',
                  fontWeight: 500,
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Palette size={12} /> Edit Global Design Tokens
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: 600 }}>{targetNode.type}</span>
                <Badge variant={isSelected ? 'default' : 'outline'} className={isSelected ? 'bg-primary text-white' : ''} style={{ fontSize: '10px' }}>
                  {isSelected ? 'Selected' : 'Hovered'}
                </Badge>
              </div>
              <div style={{ fontSize: '12px', fontFamily: 'monospace', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                {targetNode.id}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '12px' }}>
                <span style={{ color: 'var(--text-secondary)', marginRight: '8px' }}>Provider:</span>
                <span style={{ fontFamily: 'monospace' }}>{targetNode.name}</span>
              </div>
              <div style={{ fontSize: '12px' }}>
                <span style={{ color: 'var(--text-secondary)', marginRight: '8px' }}>Parent:</span>
                <span style={{ fontFamily: 'monospace' }}>{targetNode.parentId || 'None'}</span>
              </div>
              <div style={{ fontSize: '12px' }}>
                <span style={{ color: 'var(--text-secondary)', marginRight: '8px' }}>Children:</span>
                <span>{targetNode.children?.length || 0}</span>
              </div>
            </div>

            {targetNode.type !== 'document' && targetNode.type !== 'page' && (
              <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Layout</span>
                  {pending && <Loader2 size={12} className="animate-spin" />}
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Padding</label>
                    <select 
                      value={currentPadding} 
                      onChange={handlePropertyChange('padding')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', 
                        padding: '6px', 
                        fontSize: '12px', 
                        borderRadius: '4px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        opacity: pending ? 0.5 : 1
                      }}
                    >
                      {SPACING_TOKENS.map(token => (
                        <option key={token} value={token}>{token}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Gap</label>
                    <select 
                      value={currentGap} 
                      onChange={handlePropertyChange('gap')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', 
                        padding: '6px', 
                        fontSize: '12px', 
                        borderRadius: '4px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        opacity: pending ? 0.5 : 1
                      }}
                    >
                      {SPACING_TOKENS.map(token => (
                        <option key={token} value={token}>{token}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Max Width</label>
                    <select 
                      value={currentMaxWidth} 
                      onChange={handlePropertyChange('max_width')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', 
                        padding: '6px', 
                        fontSize: '12px', 
                        borderRadius: '4px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        opacity: pending ? 0.5 : 1
                      }}
                    >
                      <option value="">Inherit / Default</option>
                      {WIDTH_MODES.map(token => (
                        <option key={token} value={token}>{token}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Align</label>
                    <select 
                      value={currentAlign} 
                      onChange={handlePropertyChange('align')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', 
                        padding: '6px', 
                        fontSize: '12px', 
                        borderRadius: '4px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        opacity: pending ? 0.5 : 1
                      }}
                    >
                      <option value="">Inherit / Default</option>
                      {ALIGNMENT_TOKENS.map(token => (
                        <option key={token} value={token}>{token}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {targetNode.type !== 'document' && targetNode.type !== 'page' && (
              <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Typography</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Heading Size</label>
                    <select 
                      value={currentHeadingSize} 
                      onChange={handlePropertyChange('heading_size')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', 
                        padding: '6px', 
                        fontSize: '12px', 
                        borderRadius: '4px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        opacity: pending ? 0.5 : 1
                      }}
                    >
                      <option value="">Inherit / Default</option>
                      {TYPOGRAPHY_TOKENS.map(token => (
                        <option key={token} value={token}>{token}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Body Size</label>
                    <select 
                      value={currentBodySize} 
                      onChange={handlePropertyChange('body_size')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', 
                        padding: '6px', 
                        fontSize: '12px', 
                        borderRadius: '4px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        opacity: pending ? 0.5 : 1
                      }}
                    >
                      <option value="">Inherit / Default</option>
                      {TYPOGRAPHY_TOKENS.map(token => (
                        <option key={token} value={token}>{token}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {targetNode.type !== 'document' && targetNode.type !== 'page' && (
              <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Appearance</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Background</label>
                    <select 
                      value={currentBackground} 
                      onChange={handlePropertyChange('background')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', padding: '6px', fontSize: '12px', borderRadius: '4px',
                        border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)', opacity: pending ? 0.5 : 1
                      }}
                    >
                      <option value="">Inherit / Default</option>
                      {COLOR_REFS.map(token => <option key={token} value={token}>{token}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Foreground (Text)</label>
                    <select 
                      value={currentForeground} 
                      onChange={handlePropertyChange('foreground')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', padding: '6px', fontSize: '12px', borderRadius: '4px',
                        border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)', opacity: pending ? 0.5 : 1
                      }}
                    >
                      <option value="">Inherit / Default</option>
                      {COLOR_REFS.map(token => <option key={token} value={token}>{token}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Border Radius</label>
                    <select 
                      value={currentBorderRadius} 
                      onChange={handlePropertyChange('border_radius')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', padding: '6px', fontSize: '12px', borderRadius: '4px',
                        border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)', opacity: pending ? 0.5 : 1
                      }}
                    >
                      <option value="">Inherit / Default</option>
                      {RADIUS_TOKENS.map(token => <option key={token} value={token}>{token}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Shadow</label>
                    <select 
                      value={currentShadow} 
                      onChange={handlePropertyChange('shadow')}
                      disabled={pending || !sessionId}
                      style={{ 
                        width: '100%', padding: '6px', fontSize: '12px', borderRadius: '4px',
                        border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)', opacity: pending ? 0.5 : 1
                      }}
                    >
                      <option value="">Inherit / Default</option>
                      {SHADOW_TOKENS.map(token => <option key={token} value={token}>{token}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Content properties available for canonical sections */}
            {targetNode.type === 'section' && (
              <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>Content</span>
                    {hasUnsavedContent && (
                      <Badge variant="outline" style={{ fontSize: '9px', padding: '0 4px', borderColor: 'var(--warning)', color: 'var(--warning)' }}>Unsaved</Badge>
                    )}
                  </div>
                  {pending && <Loader2 size={12} className="animate-spin" />}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Heading</label>
                    <input 
                      type="text"
                      value={draftHeading} 
                      onChange={(e) => setDraftHeading(e.target.value)}
                      disabled={pending || !sessionId}
                      placeholder="Inherit / Default"
                      maxLength={2000}
                      style={{ 
                        width: '100%', padding: '6px', fontSize: '12px', borderRadius: '4px',
                        border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)', opacity: pending ? 0.5 : 1
                      }}
                    />
                    {draftHeading !== canonicalHeading && (
                      <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                        <button 
                          onClick={() => handleContentApply('heading')}
                          disabled={pending}
                          style={{ flex: 1, padding: '4px', fontSize: '11px', backgroundColor: 'var(--primary)', color: 'white', border: 'none', borderRadius: '4px', cursor: pending ? 'not-allowed' : 'pointer' }}
                        >
                          Apply
                        </button>
                        <button 
                          onClick={() => handleContentCancel('heading')}
                          disabled={pending}
                          style={{ flex: 1, padding: '4px', fontSize: '11px', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: pending ? 'not-allowed' : 'pointer' }}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Body</label>
                    <textarea 
                      value={draftBody} 
                      onChange={(e) => setDraftBody(e.target.value)}
                      disabled={pending || !sessionId}
                      placeholder="Inherit / Default"
                      rows={4}
                      maxLength={2000}
                      style={{ 
                        width: '100%', padding: '6px', fontSize: '12px', borderRadius: '4px',
                        border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-primary)', opacity: pending ? 0.5 : 1, resize: 'vertical'
                      }}
                    />
                    {draftBody !== canonicalBody && (
                      <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                        <button 
                          onClick={() => handleContentApply('body')}
                          disabled={pending}
                          style={{ flex: 1, padding: '4px', fontSize: '11px', backgroundColor: 'var(--primary)', color: 'white', border: 'none', borderRadius: '4px', cursor: pending ? 'not-allowed' : 'pointer' }}
                        >
                          Apply
                        </button>
                        <button 
                          onClick={() => handleContentCancel('body')}
                          disabled={pending}
                          style={{ flex: 1, padding: '4px', fontSize: '11px', backgroundColor: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: pending ? 'not-allowed' : 'pointer' }}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              </div>
            )}



            {targetNode.properties && Object.keys(targetNode.properties).length > 0 && (
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '8px', borderTop: '1px solid var(--border-color)', marginTop: '16px', paddingTop: '16px' }}>
                  Editor Props
                </div>
                <div style={{ 
                  backgroundColor: 'var(--bg-secondary)', 
                  padding: '8px', 
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  maxHeight: '200px',
                  overflowY: 'auto'
                }}>
                  {JSON.stringify(targetNode.properties, null, 2)}
                </div>
              </div>
            )}
          </div>
          )
        )}
      </div>
    </div>
  );
};
