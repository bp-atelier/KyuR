import { useRef, useState } from 'react';
import {
  Download,
  Eye,
  Pin,
  PinOff,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Dict } from '../i18n';
import type { QrPreset, ScanRecord } from '../types/kyur';

interface HistoryViewProps {
  scans: ScanRecord[];
  presets: QrPreset[];
  onViewScan: (scan: ScanRecord) => void;
  onTogglePin: (scan: ScanRecord) => void;
  onDeleteScan: (id: string) => void;
  onClearHistory: () => void;
  onApplyPreset: (preset: QrPreset) => void;
  onDeletePreset: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (raw: string) => Promise<void>;
  t: Dict;
}

export function HistoryView({
  scans,
  presets,
  onViewScan,
  onTogglePin,
  onDeleteScan,
  onClearHistory,
  onApplyPreset,
  onDeletePreset,
  onExportBackup,
  onImportBackup,
  t,
}: HistoryViewProps) {
  const [subTab, setSubTab] = useState<'scans' | 'presets'>('scans');
  const [query, setQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const filteredScans = scans.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return s.label.toLowerCase().includes(q) || s.raw.toLowerCase().includes(q) || s.kind.includes(q);
  });

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      await onImportBackup(text);
      setStatusMsg({ text: t.backupSuccess });
    } catch {
      setStatusMsg({ text: t.backupError, isError: true });
    }
    window.setTimeout(() => setStatusMsg(null), 3000);
  };

  return (
    <div className="history-page">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div className="mode-nav" role="tablist">
          <button
            type="button"
            className={`mode-btn ${subTab === 'scans' ? 'active' : ''}`}
            onClick={() => setSubTab('scans')}
          >
            {t.historyScans} ({scans.length})
          </button>
          <button
            type="button"
            className={`mode-btn ${subTab === 'presets' ? 'active' : ''}`}
            onClick={() => setSubTab('presets')}
          >
            {t.historyPresets} ({presets.length})
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-sm" onClick={onExportBackup}>
            <Download size={13} />
            <span>{t.exportBackup}</span>
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              void handleImport(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button type="button" className="btn btn-sm" onClick={() => importRef.current?.click()}>
            <Upload size={13} />
            <span>{t.importBackup}</span>
          </button>
          {subTab === 'scans' && scans.length > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                if (window.confirm(t.confirmClear)) onClearHistory();
              }}
            >
              <Trash2 size={13} />
              <span>{t.clearHistory}</span>
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className={`callout ${statusMsg.isError ? 'danger' : 'safe'}`} role="status">
          <span>{statusMsg.text}</span>
        </div>
      )}

      {subTab === 'scans' ? (
        <>
          <input
            type="search"
            className="input"
            placeholder={t.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          {filteredScans.length === 0 ? (
            <div className="empty-state">{t.noScans}</div>
          ) : (
            <div className="history-list">
              {filteredScans.map((item) => (
                <div key={item.id} className="history-item">
                  <div className="history-meta">
                    <div className="history-label">
                      {item.pinned ? '📌 ' : ''}
                      {item.label}
                    </div>
                    <div className="history-raw">{item.raw}</div>
                    <div className="history-time">
                      {item.kind.toUpperCase()} · {new Date(item.timestamp).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onViewScan(item)}
                      title={t.viewItem}
                      aria-label={t.viewItem}
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onTogglePin(item)}
                      title={item.pinned ? t.unpinItem : t.pinItem}
                      aria-label={item.pinned ? t.unpinItem : t.pinItem}
                    >
                      {item.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onDeleteScan(item.id)}
                      title={t.deleteItem}
                      aria-label={t.deleteItem}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : presets.length === 0 ? (
        <div className="empty-state">{t.noPresets}</div>
      ) : (
        <div className="preset-grid">
          {presets.map((p) => (
            <div key={p.id} className="preset-card">
              <div
                className="preset-swatch"
                style={{
                  background:
                    p.style.colorMode === 'solid'
                      ? p.style.fgColor
                      : `linear-gradient(90deg, ${p.style.fgColor}, ${p.style.fgColor2})`,
                }}
              />
              <div>
                <div className="history-label">{p.name}</div>
                <div className="contrast-meta">
                  {p.style.moduleShape} · {p.style.outerEyeShape}/{p.style.innerEyeShape} · ECC {p.style.ecc}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onApplyPreset(p)} style={{ flex: 1 }}>
                  {t.applyPreset}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onDeletePreset(p.id)}
                  aria-label={t.deleteItem}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
