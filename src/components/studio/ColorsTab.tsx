import type { Dict } from '../../i18n';
import type { ColorMode, QrStyleConfig } from '../../types/kyur';

interface ColorsTabProps {
  style: QrStyleConfig;
  onChange: (patch: Partial<QrStyleConfig>) => void;
  t: Dict;
}

const PALETTES: Array<{
  name: string;
  mode: ColorMode;
  fg: string;
  fg2: string;
  bg: string;
}> = [
  { name: 'Classic Ink', mode: 'solid', fg: '#0f172a', fg2: '#0f172a', bg: '#ffffff' },
  { name: 'Teal Atelier', mode: 'linear', fg: '#0f766e', fg2: '#0f172a', bg: '#f8fafc' },
  { name: 'Indigo Dusk', mode: 'linear', fg: '#1e1b4b', fg2: '#4338ca', bg: '#ffffff' },
  { name: 'Emerald Deep', mode: 'radial', fg: '#065f46', fg2: '#022c22', bg: '#ffffff' },
  { name: 'Crimson Studio', mode: 'linear', fg: '#881337', fg2: '#0f172a', bg: '#fffbfa' },
  { name: 'Inverted Dark', mode: 'solid', fg: '#f8fafc', fg2: '#f8fafc', bg: '#0f172a' },
];

export function ColorsTab({ style, onChange, t }: ColorsTabProps) {
  const modes: Array<{ id: ColorMode; label: string }> = [
    { id: 'solid', label: t.solid },
    { id: 'linear', label: t.linear },
    { id: 'radial', label: t.radial },
  ];

  return (
    <div className="panel-card">
      <div>
        <p className="section-label">{t.quickPalettes}</p>
        <div className="swatch-row">
          {PALETTES.map((p) => (
            <button
              key={p.name}
              type="button"
              className="swatch-btn"
              title={p.name}
              aria-label={p.name}
              style={{
                background:
                  p.mode === 'solid'
                    ? p.fg
                    : `linear-gradient(135deg, ${p.fg}, ${p.fg2})`,
              }}
              onClick={() =>
                onChange({
                  colorMode: p.mode,
                  fgColor: p.fg,
                  fgColor2: p.fg2,
                  bgColor: p.bg,
                  bgTransparent: false,
                  logoHaloColor: p.bg,
                })
              }
            />
          ))}
        </div>
      </div>

      <div>
        <p className="section-label">{t.colorMode}</p>
        <div className="chip-grid">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip ${style.colorMode === m.id ? 'active' : ''}`}
              onClick={() => onChange({ colorMode: m.id })}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="qr-fg1">{t.fgColor}</label>
          <div className="color-input-wrap">
            <input
              id="qr-fg1"
              type="color"
              value={style.fgColor}
              onChange={(e) => onChange({ fgColor: e.target.value })}
            />
            <span className="color-hex">{style.fgColor.toUpperCase()}</span>
          </div>
        </div>

        {style.colorMode !== 'solid' && (
          <div className="field">
            <label htmlFor="qr-fg2">{t.fgColor2}</label>
            <div className="color-input-wrap">
              <input
                id="qr-fg2"
                type="color"
                value={style.fgColor2}
                onChange={(e) => onChange({ fgColor2: e.target.value })}
              />
              <span className="color-hex">{style.fgColor2.toUpperCase()}</span>
            </div>
          </div>
        )}
      </div>

      {style.colorMode === 'linear' && (
        <div className="field">
          <label htmlFor="qr-angle">{t.gradientAngle}</label>
          <div className="slider-row">
            <input
              id="qr-angle"
              type="range"
              min={0}
              max={360}
              step={15}
              value={style.gradientAngle}
              onChange={(e) => onChange({ gradientAngle: Number(e.target.value) })}
            />
            <span className="slider-value">{style.gradientAngle}°</span>
          </div>
        </div>
      )}

      <div className="field">
        <label htmlFor="qr-bg">{t.bgColor}</label>
        <div className="color-row">
          <div className="color-input-wrap" style={{ opacity: style.bgTransparent ? 0.5 : 1 }}>
            <input
              id="qr-bg"
              type="color"
              disabled={style.bgTransparent}
              value={style.bgColor}
              onChange={(e) => onChange({ bgColor: e.target.value })}
            />
            <span className="color-hex">{style.bgColor.toUpperCase()}</span>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
            <input
              type="checkbox"
              checked={style.bgTransparent}
              onChange={(e) => onChange({ bgTransparent: e.target.checked })}
            />
            <span>{t.bgTransparent}</span>
          </label>
        </div>
      </div>

      <div className="individual-colors-box">
        <div className="settings-row">
          <p className="section-label" style={{ margin: 0 }}>{t.individualColors}</p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              onChange({
                eyeColorMatch: true,
                eyeOuterColor: style.fgColor,
                eyeInnerColor: style.fgColor,
              })
            }
          >
            {t.syncColors}
          </button>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="qr-eye-outer">{t.eyeOuterColor}</label>
            <div className="color-input-wrap">
              <input
                id="qr-eye-outer"
                type="color"
                value={style.eyeColorMatch ? style.fgColor : style.eyeOuterColor}
                onChange={(e) =>
                  onChange({
                    eyeColorMatch: false,
                    eyeOuterColor: e.target.value,
                    eyeInnerColor: style.eyeColorMatch ? style.fgColor : style.eyeInnerColor,
                  })
                }
              />
              <span className="color-hex">
                {(style.eyeColorMatch ? style.fgColor : style.eyeOuterColor).toUpperCase()}
              </span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="qr-eye-inner">{t.eyeInnerColor}</label>
            <div className="color-input-wrap">
              <input
                id="qr-eye-inner"
                type="color"
                value={style.eyeColorMatch ? style.fgColor : style.eyeInnerColor}
                onChange={(e) =>
                  onChange({
                    eyeColorMatch: false,
                    eyeInnerColor: e.target.value,
                    eyeOuterColor: style.eyeColorMatch ? style.fgColor : style.eyeOuterColor,
                  })
                }
              />
              <span className="color-hex">
                {(style.eyeColorMatch ? style.fgColor : style.eyeInnerColor).toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
