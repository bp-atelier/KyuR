import { useState } from 'react';
import { Check, Coffee, Copy, X } from 'lucide-react';
import type { Dict } from '../i18n';

const UPI_ID = '7742059898@ptsbi';
const PAYEE_NAME = 'Bishal Poonia';
const BMAC_URL = 'https://buymeacoffee.com/beeshoepew';

interface TipModalProps {
  onClose: () => void;
  t: Dict;
}

export function TipModal({ onClose, t }: TipModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = UPI_ID;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tip-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-card tip-card">
        <div className="sheet-header" style={{ alignItems: 'center' }}>
          <div>
            <div className="tip-kicker">{t.tipKicker}</div>
            <h2 id="tip-modal-title" className="sheet-title" style={{ marginTop: 2 }}>
              {t.sendTip}
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
            <X size={16} />
          </button>
        </div>

        <p className="tip-intro">{t.tipIntro}</p>

        <div className="tip-qr-wrap">
          <img
            src="./upi-qr.png"
            alt="UPI QR code for Bishal Poonia"
            className="tip-qr-img"
            width={156}
            height={156}
          />
          <span className="tip-apps">{t.tipSupportedApps}</span>
        </div>

        <div className="tip-details">
          <div className="tip-row">
            <span className="kv-key">{t.tipPayeeLabel}</span>
            <span className="tip-val">{PAYEE_NAME}</span>
          </div>
          <div className="tip-row">
            <span className="kv-key">{t.tipUpiLabel}</span>
            <div className="tip-upi-right">
              <span className="tip-mono">{UPI_ID}</span>
              <button
                type="button"
                className={`btn btn-sm tip-copy-btn ${copied ? 'is-copied' : ''}`}
                onClick={() => void handleCopyUpi()}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? t.tipCopied : t.tipCopy}</span>
              </button>
            </div>
          </div>
          <div className="tip-row">
            <span className="kv-key">{t.tipNoteLabel}</span>
            <span className="tip-val">{t.tipNoteValue}</span>
          </div>
        </div>

        <p className="tip-hint">{t.tipHint}</p>

        <a
          href={BMAC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary tip-bmac-btn"
        >
          <Coffee size={15} />
          <span>{t.tipBmac}</span>
        </a>

        <p className="tip-closing">{t.tipClosing}</p>
      </div>
    </div>
  );
}
