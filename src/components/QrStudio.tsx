import { useMemo, useState } from 'react';
import { BookmarkPlus, FileText, Image as ImageIcon, Palette, Shapes, Sparkles } from 'lucide-react';
import type { Dict } from '../i18n';
import type { PayloadState, QrStyleConfig, StudioTab } from '../types/kyur';
import { evaluateScannability } from '../utils/contrast';
import { buildPayloadString } from '../utils/payloads';
import type { CuratedPreset } from '../utils/presets';
import { buildQrMatrix, type QrMatrixData } from '../utils/qrMatrix';
import type { SelfTestResult } from '../utils/scanner';
import { QrPreview } from './QrPreview';
import { ColorsTab } from './studio/ColorsTab';
import { ContentTab } from './studio/ContentTab';
import { LogoTab } from './studio/LogoTab';
import { PresetsTab } from './studio/PresetsTab';
import { ShapesTab } from './studio/ShapesTab';

interface QrStudioProps {
  payload: PayloadState;
  onPayloadChange: (next: PayloadState) => void;
  style: QrStyleConfig;
  onStyleChange: (patch: Partial<QrStyleConfig>) => void;
  onSavePreset?: (name: string) => void;
  onSelfTest?: (
    matrix: QrMatrixData,
    style: QrStyleConfig,
    expectedText: string,
    minContrast: number
  ) => Promise<SelfTestResult>;
  t: Dict;
}

export function QrStudio({
  payload,
  onPayloadChange,
  style,
  onStyleChange,
  onSavePreset,
  onSelfTest,
  t,
}: QrStudioProps) {
  const [tab, setTab] = useState<StudioTab>('content');
  const [presetName, setPresetName] = useState('');
  const [savedMsg, setSavedMsg] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const payloadString = useMemo(() => buildPayloadString(payload), [payload]);

  const { matrix, errorMessage } = useMemo(() => {
    if (!payloadString) return { matrix: null, errorMessage: t.emptyPayloadWarn };
    try {
      return { matrix: buildQrMatrix(payloadString, style.ecc), errorMessage: null };
    } catch {
      return { matrix: null, errorMessage: t.payloadTooLong };
    }
  }, [payloadString, style.ecc, t.emptyPayloadWarn, t.payloadTooLong]);

  const report = useMemo(() => {
    if (!matrix) return null;
    return evaluateScannability(style, matrix.size);
  }, [matrix, style]);

  const tabs: Array<{ id: StudioTab; label: string; icon: typeof FileText }> = [
    { id: 'content', label: t.tabContent, icon: FileText },
    { id: 'presets', label: t.tabPresets, icon: Sparkles },
    { id: 'shapes', label: t.tabShapes, icon: Shapes },
    { id: 'colors', label: t.tabColors, icon: Palette },
    { id: 'logo', label: t.tabLogo, icon: ImageIcon },
  ];

  const handleSelectCuratedPreset = (preset: CuratedPreset) => {
    setActivePresetId(preset.id);
    onStyleChange({
      ...preset.style,
      logoHaloColor: preset.style.bgColor,
    });
  };

  const handleSavePreset = () => {
    if (!onSavePreset) return;
    const trimmed = presetName.trim() || `${style.moduleShape} · ${style.colorMode}`;
    onSavePreset(trimmed);
    setPresetName('');
    setSavedMsg(true);
    window.setTimeout(() => setSavedMsg(false), 2400);
  };

  return (
    <div className="studio-layout">
      <QrPreview
        matrix={matrix}
        style={style}
        report={report}
        expectedText={payloadString}
        errorMessage={errorMessage}
        onSelfTest={onSelfTest}
        onApplyQuickFix={onStyleChange}
        t={t}
      />

      <section className="studio-controls-pane" aria-label="QR customization controls">
        <div className="studio-tabs" role="tablist">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`tab-btn ${tab === id ? 'active' : ''}`}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {tab === 'content' && (
          <ContentTab
            payload={payload}
            onChange={onPayloadChange}
            ecc={style.ecc}
            onEccChange={(ecc) => onStyleChange({ ecc })}
            t={t}
          />
        )}

        {tab === 'presets' && (
          <PresetsTab
            style={style}
            activePresetId={activePresetId}
            onSelectPreset={handleSelectCuratedPreset}
            t={t}
          />
        )}

        {tab === 'shapes' && <ShapesTab style={style} onChange={onStyleChange} t={t} />}
        {tab === 'colors' && <ColorsTab style={style} onChange={onStyleChange} t={t} />}
        {tab === 'logo' && <LogoTab style={style} onChange={onStyleChange} t={t} />}

        {onSavePreset && (
          <div className="panel-card">
            <div className="preset-save-row">
              <input
                type="text"
                className="input"
                placeholder={t.presetNamePlaceholder}
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSavePreset();
                }}
              />
              <button type="button" className="btn btn-primary" onClick={handleSavePreset} style={{ flexShrink: 0 }}>
                <BookmarkPlus size={15} />
                <span>{t.savePreset}</span>
              </button>
            </div>
            {savedMsg && <span className="preview-feedback" style={{ textAlign: 'left' }}>{t.presetSaved}</span>}
          </div>
        )}
      </section>
    </div>
  );
}
