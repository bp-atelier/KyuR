import type { Dict } from '../../i18n';
import type {
  InnerEyeShape,
  ModuleShape,
  OuterEyeShape,
  QrStyleConfig,
} from '../../types/kyur';

interface ShapesTabProps {
  style: QrStyleConfig;
  onChange: (patch: Partial<QrStyleConfig>) => void;
  t: Dict;
}

function ModuleGlyph({ shape }: { shape: ModuleShape }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true">
      {shape === 'square' && (
        <>
          <rect x="2" y="2" width="10" height="10" />
          <rect x="16" y="2" width="10" height="10" />
          <rect x="2" y="16" width="10" height="10" />
          <rect x="16" y="16" width="10" height="10" />
        </>
      )}
      {shape === 'rounded' && (
        <>
          <rect x="2" y="2" width="10" height="10" rx="3" />
          <rect x="16" y="2" width="10" height="10" rx="3" />
          <rect x="2" y="16" width="10" height="10" rx="3" />
          <rect x="16" y="16" width="10" height="10" rx="3" />
        </>
      )}
      {shape === 'dots' && (
        <>
          <circle cx="7" cy="7" r="5" />
          <circle cx="21" cy="7" r="5" />
          <circle cx="7" cy="21" r="5" />
          <circle cx="21" cy="21" r="5" />
        </>
      )}
      {shape === 'classy-rounded' && (
        <path d="M7,2h19v19a5,5 0 0 1 -5,5h-19v-19a5,5 0 0 1 5,-5z" opacity="0.9" />
      )}
      {shape === 'bars-h' && (
        <>
          <rect x="2" y="4" width="24" height="6" rx="3" />
          <rect x="2" y="18" width="24" height="6" rx="3" />
        </>
      )}
      {shape === 'bars-v' && (
        <>
          <rect x="4" y="2" width="6" height="24" rx="3" />
          <rect x="18" y="2" width="6" height="24" rx="3" />
        </>
      )}
    </svg>
  );
}

function OuterEyeGlyph({ shape }: { shape: OuterEyeShape }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true">
      {shape === 'square' && <rect x="4" y="4" width="20" height="20" />}
      {shape === 'rounded' && <rect x="4" y="4" width="20" height="20" rx="5" />}
      {shape === 'circle' && <circle cx="14" cy="14" r="10" />}
      {shape === 'leaf' && <path d="M10,4H24V18Q24,24 18,24H4V10Q4,4 10,4Z" />}
    </svg>
  );
}

function InnerEyeGlyph({ shape }: { shape: InnerEyeShape }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {shape === 'square' && <rect x="5" y="5" width="14" height="14" />}
      {shape === 'rounded' && <rect x="5" y="5" width="14" height="14" rx="4" />}
      {shape === 'circle' && <circle cx="12" cy="12" r="7" />}
      {shape === 'diamond' && <path d="M12 3L21 12L12 21L3 12Z" />}
    </svg>
  );
}

export function ShapesTab({ style, onChange, t }: ShapesTabProps) {
  const moduleShapes: Array<{ id: ModuleShape; label: string }> = [
    { id: 'square', label: t.shapeSquare },
    { id: 'rounded', label: t.shapeRounded },
    { id: 'dots', label: t.shapeDots },
    { id: 'classy-rounded', label: t.shapeClassy },
    { id: 'bars-h', label: t.shapeBarsH },
    { id: 'bars-v', label: t.shapeBarsV },
  ];

  const outerEyes: Array<{ id: OuterEyeShape; label: string }> = [
    { id: 'square', label: t.shapeSquare },
    { id: 'rounded', label: t.shapeRounded },
    { id: 'circle', label: t.eyeCircle },
    { id: 'leaf', label: t.eyeLeaf },
  ];

  const innerEyes: Array<{ id: InnerEyeShape; label: string }> = [
    { id: 'square', label: t.shapeSquare },
    { id: 'rounded', label: t.shapeRounded },
    { id: 'circle', label: t.eyeCircle },
    { id: 'diamond', label: t.eyeDiamond },
  ];

  return (
    <div className="panel-card">
      <div>
        <p className="section-label">{t.moduleShape}</p>
        <div className="shape-grid">
          {moduleShapes.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`shape-card ${style.moduleShape === s.id ? 'active' : ''}`}
              onClick={() => onChange({ moduleShape: s.id })}
            >
              <ModuleGlyph shape={s.id} />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="section-label">{t.outerEyeShape}</p>
        <div className="shape-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {outerEyes.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`shape-card ${style.outerEyeShape === s.id ? 'active' : ''}`}
              onClick={() => onChange({ outerEyeShape: s.id })}
            >
              <OuterEyeGlyph shape={s.id} />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="section-label">{t.innerEyeShape}</p>
        <div className="shape-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {innerEyes.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`shape-card ${style.innerEyeShape === s.id ? 'active' : ''}`}
              onClick={() => onChange({ innerEyeShape: s.id })}
            >
              <InnerEyeGlyph shape={s.id} />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="qr-qz">{t.quietZone}</label>
        <div className="slider-row">
          <input
            id="qr-qz"
            type="range"
            min={1}
            max={6}
            step={1}
            value={style.quietZone}
            onChange={(e) => onChange({ quietZone: Number(e.target.value) })}
          />
          <span className="slider-value">{style.quietZone}</span>
        </div>
      </div>
    </div>
  );
}
