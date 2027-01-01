import {
  CheckCircle2,
  Download,
  Globe,
  Heart,
  Languages,
  Moon,
  Sun,
  Vibrate,
  X,
} from 'lucide-react';
import type { Dict } from '../i18n';
import type { AppSettings } from '../types/kyur';
import { isHapticsSupported, triggerHaptic } from '../utils/haptics';

const WEBSITE_URL = 'https://bp-atelier.github.io/';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  canInstall: boolean;
  isInstalled: boolean;
  onInstallApp: () => Promise<void>;
  onOpenTip: () => void;
  onClose: () => void;
  t: Dict;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  canInstall,
  isInstalled,
  onInstallApp,
  onOpenTip,
  onClose,
  t,
}: SettingsModalProps) {
  const hapticsAvailable = isHapticsSupported();

  const handleToggleHaptics = () => {
    const next = !settings.haptics;
    onUpdateSettings({ haptics: next });
    if (next) {
      triggerHaptic([30]);
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-card settings-card">
        <div className="sheet-header" style={{ alignItems: 'center' }}>
          <h2 id="settings-modal-title" className="sheet-title">
            {t.settingsTitle}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
            <X size={16} />
          </button>
        </div>

        <div className="settings-section">
          <div className="settings-row">
            <span className="settings-label">
              <Languages size={15} />
              <span>{t.settingsLanguage}</span>
            </span>
            <div className="mode-nav" role="group" aria-label={t.settingsLanguage}>
              <button
                type="button"
                className={`mode-btn ${settings.language === 'en' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ language: 'en' })}
              >
                English
              </button>
              <button
                type="button"
                className={`mode-btn ${settings.language === 'hi' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ language: 'hi' })}
              >
                हिन्दी
              </button>
            </div>
          </div>

          <div className="settings-row">
            <span className="settings-label">
              {settings.theme === 'light' ? <Sun size={15} /> : <Moon size={15} />}
              <span>{t.settingsTheme}</span>
            </span>
            <div className="mode-nav" role="group" aria-label={t.settingsTheme}>
              <button
                type="button"
                className={`mode-btn ${settings.theme === 'light' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ theme: 'light' })}
              >
                <Sun size={13} />
                <span>{t.themeLight}</span>
              </button>
              <button
                type="button"
                className={`mode-btn ${settings.theme === 'dark' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ theme: 'dark' })}
              >
                <Moon size={13} />
                <span>{t.themeDark}</span>
              </button>
            </div>
          </div>

          <div className="settings-row" style={{ alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="settings-label">
                <Vibrate size={15} />
                <span>{t.settingsHaptics}</span>
              </span>
              <span className="contrast-meta">
                {hapticsAvailable ? t.settingsHapticsHint : t.scanHapticsUnsupported}
              </span>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${settings.haptics && hapticsAvailable ? 'btn-primary' : ''}`}
              disabled={!hapticsAvailable}
              aria-pressed={settings.haptics && hapticsAvailable}
              onClick={handleToggleHaptics}
            >
              {settings.haptics && hapticsAvailable ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="settings-divider" />

        <div className="settings-section">
          <p className="section-label" style={{ margin: 0 }}>{t.settingsApp}</p>
          {isInstalled ? (
            <div className="callout safe" style={{ padding: '8px 10px' }}>
              <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
              <span>{t.installedBadge}</span>
            </div>
          ) : canInstall ? (
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => void onInstallApp()}
            >
              <Download size={15} />
              <span>{t.installApp}</span>
            </button>
          ) : (
            <p className="contrast-meta" style={{ margin: 0 }}>
              {t.installHintIos}
            </p>
          )}
        </div>

        <div className="settings-divider" />

        <div className="settings-section">
          <p className="section-label" style={{ margin: 0 }}>{t.aboutTitle}</p>
          <p className="contrast-meta" style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.45 }}>
            {t.aboutBody}
          </p>
          <div className="about-actions">
            <a
              href={WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
              style={{ flex: 1, textDecoration: 'none' }}
            >
              <Globe size={15} />
              <span>{t.myWebsite}</span>
            </a>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={onOpenTip}
            >
              <Heart size={15} />
              <span>{t.sendTip}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
