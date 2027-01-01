import { useMemo } from 'react';
import type { Dict } from '../../i18n';
import type { QrStyleConfig } from '../../types/kyur';
import { CURATED_PRESETS, type CuratedPreset } from '../../utils/presets';
import { buildQrMatrix } from '../../utils/qrMatrix';
import { buildQrSvg } from '../../utils/qrRenderer';

interface PresetsTabProps {
  style: QrStyleConfig;
  activePresetId: string | null;
  onSelectPreset: (preset: CuratedPreset) => void;
  t: Dict;
}

export function PresetsTab({ style, activePresetId, onSelectPreset, t }: PresetsTabProps) {
  const sampleMatrix = useMemo(() => buildQrMatrix('https://bp-atelier.github.io/KyuR/', 'M'), []);

  const thumbnails = useMemo(() => {
    if (!sampleMatrix) return [];
    return CURATED_PRESETS.map((preset) => {
      const merged: QrStyleConfig = {
        ...style,
        ...preset.style,
        ecc: style.ecc,
        logoDataUrl: null,
        logoHaloColor: preset.style.bgColor,
      };
      return {
        preset,
        svg: buildQrSvg(sampleMatrix, merged, 96, false),
      };
    });
  }, [sampleMatrix, style.ecc]);

  return (
    <div className="panel-card">
      <div>
        <p className="section-label">{t.presetsTitle}</p>
        <p className="contrast-meta" style={{ margin: '0 0 10px' }}>
          {t.presetsSubtitle}
        </p>
        <div className="curated-preset-grid">
          {thumbnails.map(({ preset, svg }) => (
            <button
              key={preset.id}
              type="button"
              className={`curated-preset-card ${activePresetId === preset.id ? 'active' : ''}`}
              onClick={() => onSelectPreset(preset)}
            >
              <div
                className="curated-preset-thumb"
                style={{ background: preset.style.bgColor }}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
              <div className="curated-preset-meta">
                <span className="curated-preset-name">{preset.name}</span>
                <span className="curated-preset-tag">{preset.tag}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
