import { History, QrCode, ScanLine, Settings, WifiOff } from 'lucide-react';
import type { Dict } from '../i18n';
import type { AppMode } from '../types/kyur';

interface TopBarProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onOpenSettings: () => void;
  isOnline: boolean;
  t: Dict;
}

export function TopBar({
  mode,
  onModeChange,
  onOpenSettings,
  isOnline,
  t,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <img src="./favicon.svg" alt="" className="brand-mark" width={28} height={28} />
        <span className="brand-title">{t.appName}</span>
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
          className="icon-btn"
          onClick={onOpenSettings}
          aria-label={t.settingsTitle}
          title={t.settingsTitle}
        >
          <Settings size={16} />
        </button>
      </div>
    </header>
  );
}
