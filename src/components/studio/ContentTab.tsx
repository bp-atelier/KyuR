import {
  Contact,
  FileText,
  IndianRupee,
  Link2,
  Mail,
  MessageSquare,
  Wifi,
} from 'lucide-react';
import type { Dict } from '../../i18n';
import type { ErrorCorrectionLevel, PayloadState, PayloadType } from '../../types/kyur';

interface ContentTabProps {
  payload: PayloadState;
  onChange: (next: PayloadState) => void;
  ecc: ErrorCorrectionLevel;
  onEccChange: (ecc: ErrorCorrectionLevel) => void;
  t: Dict;
}

export function ContentTab({ payload, onChange, ecc, onEccChange, t }: ContentTabProps) {
  const types: Array<{ id: PayloadType; label: string; icon: typeof Link2 }> = [
    { id: 'url', label: t.typeUrl, icon: Link2 },
    { id: 'text', label: t.typeText, icon: FileText },
    { id: 'wifi', label: t.typeWifi, icon: Wifi },
    { id: 'upi', label: t.typeUpi, icon: IndianRupee },
    { id: 'email', label: t.typeEmail, icon: Mail },
    { id: 'sms', label: t.typeSms, icon: MessageSquare },
    { id: 'vcard', label: t.typeVcard, icon: Contact },
  ];

  const eccLevels: Array<{ id: ErrorCorrectionLevel; label: string }> = [
    { id: 'L', label: t.eccL },
    { id: 'M', label: t.eccM },
    { id: 'Q', label: t.eccQ },
    { id: 'H', label: t.eccH },
  ];

  return (
    <div className="panel-card">
      <div>
        <p className="section-label">{t.payloadType}</p>
        <div className="chip-grid" role="tablist" aria-label={t.payloadType}>
          {types.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`chip ${payload.type === id ? 'active' : ''}`}
              onClick={() => onChange({ ...payload, type: id })}
              role="tab"
              aria-selected={payload.type === id}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {payload.type === 'url' && (
        <div className="field">
          <label htmlFor="qr-url">{t.urlLabel}</label>
          <input
            id="qr-url"
            type="url"
            className="input"
            placeholder={t.urlPlaceholder}
            value={payload.url.url}
            onChange={(e) => onChange({ ...payload, url: { url: e.target.value } })}
          />
        </div>
      )}

      {payload.type === 'text' && (
        <div className="field">
          <label htmlFor="qr-text">{t.textLabel}</label>
          <textarea
            id="qr-text"
            className="textarea"
            placeholder={t.textPlaceholder}
            value={payload.text.text}
            onChange={(e) => onChange({ ...payload, text: { text: e.target.value } })}
          />
        </div>
      )}

      {payload.type === 'wifi' && (
        <>
          <div className="field">
            <label htmlFor="qr-ssid">{t.wifiSsid}</label>
            <input
              id="qr-ssid"
              type="text"
              className="input"
              value={payload.wifi.ssid}
              onChange={(e) =>
                onChange({ ...payload, wifi: { ...payload.wifi, ssid: e.target.value } })
              }
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="qr-wifi-enc">{t.wifiEncryption}</label>
              <select
                id="qr-wifi-enc"
                className="select"
                value={payload.wifi.encryption}
                onChange={(e) =>
                  onChange({
                    ...payload,
                    wifi: {
                      ...payload.wifi,
                      encryption: e.target.value as 'WPA' | 'WEP' | 'nopass',
                    },
                  })
                }
              >
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="qr-wifi-pw">{t.wifiPassword}</label>
              <input
                id="qr-wifi-pw"
                type="text"
                className="input"
                disabled={payload.wifi.encryption === 'nopass'}
                value={payload.wifi.password}
                onChange={(e) =>
                  onChange({ ...payload, wifi: { ...payload.wifi, password: e.target.value } })
                }
              />
            </div>
          </div>
          <label className="toggle-row">
            <span>{t.wifiHidden}</span>
            <input
              type="checkbox"
              checked={payload.wifi.hidden}
              onChange={(e) =>
                onChange({ ...payload, wifi: { ...payload.wifi, hidden: e.target.checked } })
              }
            />
          </label>
        </>
      )}

      {payload.type === 'upi' && (
        <>
          <div className="field">
            <label htmlFor="qr-upi-vpa">{t.upiVpa}</label>
            <input
              id="qr-upi-vpa"
              type="text"
              className="input"
              placeholder={t.upiVpaPlaceholder}
              value={payload.upi.vpa}
              onChange={(e) =>
                onChange({ ...payload, upi: { ...payload.upi, vpa: e.target.value } })
              }
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="qr-upi-name">{t.upiName}</label>
              <input
                id="qr-upi-name"
                type="text"
                className="input"
                value={payload.upi.name}
                onChange={(e) =>
                  onChange({ ...payload, upi: { ...payload.upi, name: e.target.value } })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="qr-upi-amt">{t.upiAmount}</label>
              <input
                id="qr-upi-amt"
                type="number"
                min="0"
                step="0.01"
                className="input"
                value={payload.upi.amount}
                onChange={(e) =>
                  onChange({ ...payload, upi: { ...payload.upi, amount: e.target.value } })
                }
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="qr-upi-note">{t.upiNote}</label>
            <input
              id="qr-upi-note"
              type="text"
              className="input"
              value={payload.upi.note}
              onChange={(e) =>
                onChange({ ...payload, upi: { ...payload.upi, note: e.target.value } })
              }
            />
          </div>
        </>
      )}

      {payload.type === 'email' && (
        <>
          <div className="field">
            <label htmlFor="qr-email-to">{t.emailTo}</label>
            <input
              id="qr-email-to"
              type="email"
              className="input"
              value={payload.email.to}
              onChange={(e) =>
                onChange({ ...payload, email: { ...payload.email, to: e.target.value } })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="qr-email-subj">{t.emailSubject}</label>
            <input
              id="qr-email-subj"
              type="text"
              className="input"
              value={payload.email.subject}
              onChange={(e) =>
                onChange({ ...payload, email: { ...payload.email, subject: e.target.value } })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="qr-email-body">{t.emailBody}</label>
            <textarea
              id="qr-email-body"
              className="textarea"
              value={payload.email.body}
              onChange={(e) =>
                onChange({ ...payload, email: { ...payload.email, body: e.target.value } })
              }
            />
          </div>
        </>
      )}

      {payload.type === 'sms' && (
        <>
          <div className="field">
            <label htmlFor="qr-sms-phone">{t.smsPhone}</label>
            <input
              id="qr-sms-phone"
              type="tel"
              className="input"
              value={payload.sms.phone}
              onChange={(e) =>
                onChange({ ...payload, sms: { ...payload.sms, phone: e.target.value } })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="qr-sms-msg">{t.smsMessage}</label>
            <textarea
              id="qr-sms-msg"
              className="textarea"
              value={payload.sms.message}
              onChange={(e) =>
                onChange({ ...payload, sms: { ...payload.sms, message: e.target.value } })
              }
            />
          </div>
        </>
      )}

      {payload.type === 'vcard' && (
        <>
          <div className="field-row">
            <div className="field">
              <label htmlFor="qr-vc-fn">{t.vcardFirst}</label>
              <input
                id="qr-vc-fn"
                type="text"
                className="input"
                value={payload.vcard.firstName}
                onChange={(e) =>
                  onChange({ ...payload, vcard: { ...payload.vcard, firstName: e.target.value } })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="qr-vc-ln">{t.vcardLast}</label>
              <input
                id="qr-vc-ln"
                type="text"
                className="input"
                value={payload.vcard.lastName}
                onChange={(e) =>
                  onChange({ ...payload, vcard: { ...payload.vcard, lastName: e.target.value } })
                }
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="qr-vc-ph">{t.vcardPhone}</label>
              <input
                id="qr-vc-ph"
                type="tel"
                className="input"
                value={payload.vcard.phone}
                onChange={(e) =>
                  onChange({ ...payload, vcard: { ...payload.vcard, phone: e.target.value } })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="qr-vc-em">{t.vcardEmail}</label>
              <input
                id="qr-vc-em"
                type="email"
                className="input"
                value={payload.vcard.email}
                onChange={(e) =>
                  onChange({ ...payload, vcard: { ...payload.vcard, email: e.target.value } })
                }
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="qr-vc-org">{t.vcardOrg}</label>
              <input
                id="qr-vc-org"
                type="text"
                className="input"
                value={payload.vcard.org}
                onChange={(e) =>
                  onChange({ ...payload, vcard: { ...payload.vcard, org: e.target.value } })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="qr-vc-url">{t.vcardUrl}</label>
              <input
                id="qr-vc-url"
                type="url"
                className="input"
                value={payload.vcard.url}
                onChange={(e) =>
                  onChange({ ...payload, vcard: { ...payload.vcard, url: e.target.value } })
                }
              />
            </div>
          </div>
        </>
      )}

      <div>
        <p className="section-label">{t.eccLabel}</p>
        <div className="chip-grid">
          {eccLevels.map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              className={`chip ${ecc === lvl.id ? 'active' : ''}`}
              onClick={() => onEccChange(lvl.id)}
            >
              {lvl.label}
            </button>
          ))}
        </div>
        <p className="contrast-meta" style={{ margin: '6px 0 0' }}>
          {t.eccHint}
        </p>
      </div>
    </div>
  );
}
