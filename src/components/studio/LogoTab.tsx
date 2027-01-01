import { useRef } from 'react';
import { AlertTriangle, ShieldCheck, Trash2, Upload } from 'lucide-react';
import type { Dict } from '../../i18n';
import type { LogoMask, QrStyleConfig } from '../../types/kyur';

interface LogoTabProps {
  style: QrStyleConfig;
  onChange: (patch: Partial<QrStyleConfig>) => void;
  t: Dict;
}

export function LogoTab({ style, onChange, t }: LogoTabProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const shouldRaiseEcc = style.ecc === 'L' || style.ecc === 'M';
        onChange({
          logoDataUrl: reader.result,
          ecc: shouldRaiseEcc ? 'H' : style.ecc,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const masks: Array<{ id: LogoMask; label: string }> = [
    { id: 'rounded', label: t.shapeRounded },
    { id: 'circle', label: t.eyeCircle },
    { id: 'square', label: t.shapeSquare },
  ];

  const isLowEcc = Boolean(style.logoDataUrl && (style.ecc === 'L' || style.ecc === 'M'));

  return (
    <div className="panel-card">
      <div className="color-row" style={{ flexWrap: 'wrap' }}>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          hidden
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={15} />
          <span>{t.logoUpload}</span>
        </button>

        {style.logoDataUrl && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onChange({ logoDataUrl: null })}
          >
            <Trash2 size={15} />
            <span>{t.logoRemove}</span>
          </button>
        )}
      </div>

      <p className="contrast-meta" style={{ margin: 0 }}>
        {t.logoHint}
      </p>

      {style.logoDataUrl && (
        <>
          {isLowEcc ? (
            <div className="callout warn">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span>{t.logoLowEccWarn}</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ width: 'fit-content' }}
                  onClick={() => onChange({ ecc: 'H' })}
                >
                  {t.raiseEccBtn}
                </button>
              </div>
            </div>
          ) : (
            <div className="callout safe">
              <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{t.logoEccNudge}</span>
            </div>
          )}

          <div>
            <p className="section-label">{t.logoMask}</p>
            <div className="chip-grid">
              {masks.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip ${style.logoMask === m.id ? 'active' : ''}`}
                  onClick={() => onChange({ logoMask: m.id })}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="qr-logo-scale">{t.logoScale}</label>
            <div className="slider-row">
              <input
                id="qr-logo-scale"
                type="range"
                min={0.14}
                max={0.28}
                step={0.01}
                value={style.logoScale}
                onChange={(e) => onChange({ logoScale: Number(e.target.value) })}
              />
              <span className="slider-value">{Math.round(style.logoScale * 100)}%</span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="qr-logo-pad">{t.logoPadding}</label>
            <div className="slider-row">
              <input
                id="qr-logo-pad"
                type="range"
                min={0}
                max={20}
                step={2}
                value={style.logoPadding}
                onChange={(e) => onChange({ logoPadding: Number(e.target.value) })}
              />
              <span className="slider-value">{style.logoPadding}%</span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="qr-logo-halo">{t.logoHaloColor}</label>
            <div className="color-input-wrap" style={{ maxWidth: 200 }}>
              <input
                id="qr-logo-halo"
                type="color"
                value={style.logoHaloColor}
                onChange={(e) => onChange({ logoHaloColor: e.target.value })}
              />
              <span className="color-hex">{style.logoHaloColor.toUpperCase()}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
