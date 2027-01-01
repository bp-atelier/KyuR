import { useCallback, useEffect, useState } from 'react';
import { HistoryView } from './components/HistoryView';
import { QrStudio } from './components/QrStudio';
import { SafetySheet } from './components/SafetySheet';
import { ScannerView } from './components/ScannerView';
import { SettingsModal } from './components/SettingsModal';
import { TipModal } from './components/TipModal';
import { TopBar } from './components/TopBar';
import { getDict } from './i18n';
import type {
  AppMode,
  AppSettings,
  PayloadState,
  QrPreset,
  QrStyleConfig,
  ScanRecord,
} from './types/kyur';
import { detectPayloadKind, getPayloadLabel } from './utils/payloads';
import { downloadTextFile } from './utils/qrExport';
import type { QrMatrixData } from './utils/qrMatrix';
import { renderQrToCanvas } from './utils/qrRenderer';
import { runQrSelfTest, type SelfTestResult } from './utils/scanner';
import {
  buildBackupJson,
  clearUnpinnedScans,
  deletePreset,
  deleteScan,
  getAllPresets,
  getAllScans,
  importBackupJson,
  loadSettings,
  putPreset,
  putScan,
  saveSettings,
} from './utils/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DEFAULT_PAYLOAD: PayloadState = {
  type: 'url',
  url: { url: 'https://bp-atelier.github.io/KyuR/' },
  text: { text: '' },
  wifi: { ssid: '', password: '', encryption: 'WPA', hidden: false },
  upi: { vpa: '', name: '', amount: '', note: '' },
  email: { to: '', subject: '', body: '' },
  sms: { phone: '', message: '' },
  vcard: { firstName: '', lastName: '', phone: '', email: '', org: '', url: '' },
};

const DEFAULT_STYLE: QrStyleConfig = {
  ecc: 'M',
  quietZone: 2,
  moduleShape: 'rounded',
  moduleSize: 1.0,
  moduleLength: 1.0,
  moduleDensity: 1.0,
  outerEyeShape: 'rounded',
  innerEyeShape: 'rounded',
  colorMode: 'linear',
  fgColor: '#0f766e',
  fgColor2: '#0f172a',
  gradientAngle: 135,
  eyeColorMatch: true,
  eyeOuterColor: '#0f172a',
  eyeInnerColor: '#0f766e',
  bgColor: '#ffffff',
  bgTransparent: false,
  logoDataUrl: null,
  logoScale: 0.2,
  logoPadding: 8,
  logoMask: 'rounded',
  logoHaloColor: '#ffffff',
};

function makeId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('create');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [payload, setPayload] = useState<PayloadState>(DEFAULT_PAYLOAD);
  const [style, setStyle] = useState<QrStyleConfig>(() => ({
    ...DEFAULT_STYLE,
    ecc: loadSettings().defaultEcc,
  }));

  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [presets, setPresets] = useState<QrPreset[]>([]);
  const [activeSheet, setActiveSheet] = useState<{ raw: string; alreadySaved: boolean } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );

  const t = getDict(settings.language);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute('lang', settings.language);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const refreshDb = useCallback(async () => {
    const [loadedScans, loadedPresets] = await Promise.all([getAllScans(), getAllPresets()]);
    setScans(loadedScans);
    setPresets(loadedPresets);
  }, []);

  useEffect(() => {
    void refreshDb();
  }, [refreshDb]);

  const handleInstallApp = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  const handleSaveScan = useCallback(
    async (raw: string) => {
      const record: ScanRecord = {
        id: makeId(),
        raw,
        kind: detectPayloadKind(raw),
        label: getPayloadLabel(raw),
        timestamp: Date.now(),
        pinned: false,
      };
      await putScan(record);
      await refreshDb();
    },
    [refreshDb]
  );

  const handleTogglePin = useCallback(
    async (scan: ScanRecord) => {
      await putScan({ ...scan, pinned: !scan.pinned });
      await refreshDb();
    },
    [refreshDb]
  );

  const handleDeleteScan = useCallback(
    async (id: string) => {
      await deleteScan(id);
      await refreshDb();
    },
    [refreshDb]
  );

  const handleClearHistory = useCallback(async () => {
    await clearUnpinnedScans();
    await refreshDb();
  }, [refreshDb]);

  const handleSavePreset = useCallback(
    async (name: string) => {
      const preset: QrPreset = {
        id: makeId(),
        name,
        style: { ...style },
        payloadType: payload.type,
        createdAt: Date.now(),
      };
      await putPreset(preset);
      await refreshDb();
    },
    [payload.type, refreshDb, style]
  );

  const handleDeletePreset = useCallback(
    async (id: string) => {
      await deletePreset(id);
      await refreshDb();
    },
    [refreshDb]
  );

  const handleExportBackup = useCallback(async () => {
    const json = await buildBackupJson(settings);
    downloadTextFile(json, `kyur-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  }, [settings]);

  const handleImportBackup = useCallback(
    async (raw: string) => {
      await importBackupJson(raw);
      await refreshDb();
    },
    [refreshDb]
  );

  const handleSelfTest = useCallback(
    async (
      matrix: QrMatrixData,
      s: QrStyleConfig,
      expectedText: string,
      minContrast: number
    ): Promise<SelfTestResult> => {
      const canvas = await renderQrToCanvas(
        matrix,
        s,
        512,
        s.bgTransparent ? '#ffffff' : undefined
      );
      return runQrSelfTest(canvas, expectedText, minContrast, matrix.size);
    },
    []
  );

  return (
    <div className={`app-shell ${mode === 'scan' ? 'mode-scan-lock' : ''}`}>
      <TopBar
        mode={mode}
        onModeChange={setMode}
        onOpenSettings={() => setSettingsOpen(true)}
        isOnline={isOnline}
        t={t}
      />

      <main className="main-content">
        {mode === 'create' && (
          <QrStudio
            payload={payload}
            onPayloadChange={setPayload}
            style={style}
            onStyleChange={(patch) => setStyle((prev) => ({ ...prev, ...patch }))}
            onSavePreset={(name) => void handleSavePreset(name)}
            onSelfTest={handleSelfTest}
            t={t}
          />
        )}

        {mode === 'scan' && (
          <ScannerView
            haptics={settings.haptics}
            onToggleHaptics={() => setSettings((prev) => ({ ...prev, haptics: !prev.haptics }))}
            onDetected={(raw) => setActiveSheet({ raw, alreadySaved: false })}
            isSheetOpen={Boolean(activeSheet || settingsOpen || tipOpen)}
            t={t}
          />
        )}

        {mode === 'history' && (
          <HistoryView
            scans={scans}
            presets={presets}
            onViewScan={(scan) => setActiveSheet({ raw: scan.raw, alreadySaved: true })}
            onTogglePin={(scan) => void handleTogglePin(scan)}
            onDeleteScan={(id) => void handleDeleteScan(id)}
            onClearHistory={() => void handleClearHistory()}
            onApplyPreset={(preset) => {
              setStyle({
                ...DEFAULT_STYLE,
                ...preset.style,
              });
              setMode('create');
            }}
            onDeletePreset={(id) => void handleDeletePreset(id)}
            onExportBackup={() => void handleExportBackup()}
            onImportBackup={handleImportBackup}
            t={t}
          />
        )}
      </main>

      {activeSheet && (
        <SafetySheet
          raw={activeSheet.raw}
          alreadySaved={activeSheet.alreadySaved}
          onSave={() => void handleSaveScan(activeSheet.raw)}
          onClose={() => setActiveSheet(null)}
          t={t}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
          canInstall={Boolean(deferredPrompt)}
          isInstalled={isInstalled}
          onInstallApp={handleInstallApp}
          onOpenTip={() => {
            setSettingsOpen(false);
            setTipOpen(true);
          }}
          onClose={() => setSettingsOpen(false)}
          t={t}
        />
      )}

      {tipOpen && (
        <TipModal
          onClose={() => setTipOpen(false)}
          t={t}
        />
      )}
    </div>
  );
}
