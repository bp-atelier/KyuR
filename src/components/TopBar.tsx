import { History, Languages, Moon, QrCode, ScanLine, Sun, WifiOff } from 'lucide-react';
import type { Dict } from '../i18n';
import type { AppMode, Language, Theme } from '../types/kyur';

interface TopBarProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  language: Language;
  onToggleLanguage: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  isOnline: boolean;
  t: Dict;
}

export function TopBar({
  mode,
  onModeChange,
  language,
  onToggleLanguage,
  theme,
  onToggleTheme,
  isOnline,
  t,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <img src="./favicon.svg" alt="" className="brand-mark" width={28} height={28} />
        <span>{t.appName}</span>
        <span className="brand-sub">{t.brandTag}</span>
      </div>

      <nav className="mode-nav" aria-label="Primary modes">
        <button
          type="button"
          className={`mode-btn ${mode === 'scan' ? 'active' : ''}`}
          onClick={() => onModeChange('scan')}
          aria-pressed={mode === 'scan'}
        >
          <ScanLine size={15} />
          <span>{t.navScan}</span>
        </button>
        <button
          type="button"
          className={`mode-btn ${mode === 'create' ? 'active' : ''}`}
          onClick={() => onModeChange('create')}
          aria-pressed={mode === 'create'}
        >
          <QrCode size={15} />
          <span>{t.navCreate}</span>
        </button>
        <button
          type="button"
          className={`mode-btn ${mode === 'history' ? 'active' : ''}`}
          onClick={() => onModeChange('history')}
          aria-pressed={mode === 'history'}
        >
          <History size={15} />
          <span>{t.navHistory}</span>
        </button>
      </nav>

      <div className="topbar-actions">
        <span className="offline-badge" title={isOnline ? t.offlineReady : t.offline}>
          {isOnline ? t.offlineReady : (
            <>
              <WifiOff size={11} />
              {t.offline}
            </>
          )}
        </span>
        <button
          type="button"
          className="pill-btn"
          onClick={onToggleLanguage}
          aria-label={t.toggleLang}
          title={t.toggleLang}
        >
          <Languages size={14} />
          <span>{language === 'en' ? 'EN' : 'हिं'}</span>
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={t.toggleTheme}
          title={t.toggleTheme}
        >
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>
      </div>
    </header>
  );
}
