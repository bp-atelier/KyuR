import { useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  ClipboardCopy,
  Download,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Dict } from '../i18n';
import {
  detectPayloadKind,
  parseUpi,
  parseUrlParts,
  parseVCard,
  parseWifi,
} from '../utils/payloads';
import { downloadTextFile } from '../utils/qrExport';

interface SafetySheetProps {
  raw: string;
  onSave: () => void;
  onClose: () => void;
  alreadySaved?: boolean;
  t: Dict;
}

export function SafetySheet({ raw, onSave, onClose, alreadySaved = false, t }: SafetySheetProps) {
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [saved, setSaved] = useState(alreadySaved);

  const kind = detectPayloadKind(raw);
  const urlParts = kind === 'url' ? parseUrlParts(raw) : null;
  const upi = kind === 'upi' ? parseUpi(raw) : null;
  const wifi = kind === 'wifi' ? parseWifi(raw) : null;
  const vcard = kind === 'vcard' ? parseVCard(raw) : null;

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedMsg(label);
      window.setTimeout(() => setCopiedMsg(null), 2000);
    } catch {
      setCopiedMsg(label);
      window.setTimeout(() => setCopiedMsg(null), 2000);
    }
  };

  const tip =
    kind === 'url'
      ? t.safetyUrlTip
      : kind === 'upi'
        ? t.safetyUpiTip
        : kind === 'wifi'
          ? t.safetyWifiTip
          : kind === 'vcard'
            ? t.safetyVcardTip
            : t.safetyTextTip;

  const handleSave = () => {
    if (saved) return;
    onSave();
    setSaved(true);
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-card">
        <div className="sheet-header">
          <div>
            <h2 id="safety-sheet-title" className="sheet-title">
              {t.safetyTitle}
            </h2>
            <span className="contrast-meta">{kind.toUpperCase()}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.scanAgain}>
            <X size={16} />
          </button>
        </div>

        <div className={`callout ${kind === 'url' || kind === 'upi' ? 'warn' : 'safe'}`}>
          {kind === 'url' || kind === 'upi' ? (
            <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          ) : (
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          )}
          <span>{tip}</span>
        </div>

        {kind === 'url' && urlParts && (
          <div>
            <p className="section-label">{t.rootDomain}</p>
            <div className="domain-box">
              <span className="domain-muted">{urlParts.protocol}</span>
              {urlParts.subdomain && <span className="domain-muted">{urlParts.subdomain}</span>}
              <span className="domain-root">{urlParts.rootDomain}</span>
              <span className="domain-muted">
                {urlParts.port}
                {urlParts.rest}
              </span>
            </div>
            {!urlParts.safeToOpen && (
              <div className="callout danger" style={{ marginTop: 8 }}>
                <span>{t.unsafeSchemeWarn}</span>
              </div>
            )}
          </div>
        )}

        {kind === 'upi' && upi && (
          <div className="kv-list">
            <div className="kv-item">
              <span className="kv-key">{t.fieldVpa}</span>
              <span className="kv-val">{upi.vpa || '—'}</span>
            </div>
            {upi.name && (
              <div className="kv-item">
                <span className="kv-key">{t.fieldPayee}</span>
                <span className="kv-val">{upi.name}</span>
              </div>
            )}
            {upi.amount && (
              <div className="kv-item">
                <span className="kv-key">{t.fieldAmount}</span>
                <span className="kv-val">
                  {upi.currency} {upi.amount}
                </span>
              </div>
            )}
            {upi.note && (
              <div className="kv-item">
                <span className="kv-key">{t.fieldNote}</span>
                <span className="kv-val">{upi.note}</span>
              </div>
            )}
          </div>
        )}

        {kind === 'wifi' && wifi && (
          <div className="kv-list">
            <div className="kv-item">
              <span className="kv-key">{t.fieldSsid}</span>
              <span className="kv-val">{wifi.ssid || '—'}</span>
            </div>
            <div className="kv-item">
              <span className="kv-key">{t.fieldSecurity}</span>
              <span className="kv-val">{wifi.security}</span>
            </div>
            {wifi.password && (
              <div className="kv-item">
                <span className="kv-key">{t.fieldPassword}</span>
                <span className="kv-val">{wifi.password}</span>
              </div>
            )}
          </div>
        )}

        {kind === 'vcard' && vcard && (
          <div className="kv-list">
            {vcard.name && (
              <div className="kv-item">
                <span className="kv-key">{t.fieldName}</span>
                <span className="kv-val">{vcard.name}</span>
              </div>
            )}
            {vcard.phone && (
              <div className="kv-item">
                <span className="kv-key">{t.fieldPhone}</span>
                <span className="kv-val">{vcard.phone}</span>
              </div>
            )}
            {vcard.email && (
              <div className="kv-item">
                <span className="kv-key">{t.fieldEmail}</span>
                <span className="kv-val">{vcard.email}</span>
              </div>
            )}
            {vcard.org && (
              <div className="kv-item">
                <span className="kv-key">{t.fieldOrg}</span>
                <span className="kv-val">{vcard.org}</span>
              </div>
            )}
          </div>
        )}

        <div>
          <p className="section-label">{t.rawContent}</p>
          <div className="raw-box">{raw}</div>
        </div>

        {copiedMsg && (
          <div className="preview-feedback" style={{ textAlign: 'left' }} role="status">
            {copiedMsg}
          </div>
        )}

        <div className="sheet-actions">
          <button type="button" className="btn" onClick={() => copyText(raw, t.copied)}>
            <ClipboardCopy size={14} />
            <span>{t.copyRaw}</span>
          </button>

          {kind === 'upi' && upi?.vpa && (
            <button type="button" className="btn btn-primary" onClick={() => copyText(upi.vpa, t.copied)}>
              <ClipboardCopy size={14} />
              <span>{t.copyUpi}</span>
            </button>
          )}

          {kind === 'wifi' && wifi?.password && (
            <button type="button" className="btn btn-primary" onClick={() => copyText(wifi.password, t.copied)}>
              <ClipboardCopy size={14} />
              <span>{t.copyPassword}</span>
            </button>
          )}

          {kind === 'vcard' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => downloadTextFile(raw, 'contact.vcf', 'text/vcard;charset=utf-8')}
            >
              <Download size={14} />
              <span>{t.downloadVcf}</span>
            </button>
          )}

          {kind === 'text' && (
            <button
              type="button"
              className="btn"
              onClick={() => downloadTextFile(raw, 'kyur-scan.txt', 'text/plain;charset=utf-8')}
            >
              <Download size={14} />
              <span>{t.downloadTxt}</span>
            </button>
          )}

          {kind === 'url' && urlParts?.safeToOpen && (
            <a
              href={raw}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={14} />
              <span>{t.openBrowser}</span>
            </a>
          )}

          <button type="button" className="btn" onClick={handleSave} disabled={saved}>
            {saved ? <BookmarkCheck size={14} /> : <BookmarkPlus size={14} />}
            <span>{saved ? t.savedHistory : t.saveHistory}</span>
          </button>
        </div>

        <button type="button" className="btn" onClick={onClose} style={{ width: '100%' }}>
          {t.scanAgain}
        </button>
      </div>
    </div>
  );
}
