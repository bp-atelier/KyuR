import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileCode2,
  ScanSearch,
  ShieldAlert,
  Wand2,
} from 'lucide-react';
import type { Dict } from '../i18n';
import type { QrStyleConfig, ScannabilityReport } from '../types/kyur';
import type { QrMatrixData } from '../utils/qrMatrix';
import { findQuickFix, type QuickFixChange, type QuickFixSuggestion } from '../utils/qrQuickFix';
import { buildQrSvg } from '../utils/qrRenderer';
import { copyQrPngToClipboard, downloadPng, downloadSvg } from '../utils/qrExport';
import type { SelfTestResult } from '../utils/scanner';

interface QrPreviewProps {
  matrix: QrMatrixData | null;
  style: QrStyleConfig;
  report: ScannabilityReport | null;
  expectedText: string;
  errorMessage: string | null;
  onSelfTest?: (
    matrix: QrMatrixData,
    style: QrStyleConfig,
    expectedText: string,
    minContrast: number
  ) => Promise<SelfTestResult>;
  onApplyQuickFix?: (patch: Partial<QrStyleConfig>) => void;
  t: Dict;
}

export function QrPreview({
  matrix,
  style,
  report,
  expectedText,
  errorMessage,
  onSelfTest,
  onApplyQuickFix,
  t,
}: QrPreviewProps) {
  const [pngSize, setPngSize] = useState<512 | 1024 | 2048>(1024);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [testing, setTesting] = useState(false);
  const [quickFix, setQuickFix] = useState<QuickFixSuggestion | null>(null);
  const [noAutoFix, setNoAutoFix] = useState(false);

  // Clear stale quick-fix prompt whenever the user edits the QR style or payload
  useEffect(() => {
    setQuickFix(null);
    setNoAutoFix(false);
  }, [style, expectedText]);

  const svgMarkup = useMemo(() => {
    if (!matrix) return '';
    return buildQrSvg(matrix, style, 360, true);
  }, [matrix, style]);

  const showTempFeedback = (text: string, isError = false) => {
    setFeedback({ text, isError });
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handlePng = async () => {
    if (!matrix) return;
    try {
      await downloadPng(matrix, style, pngSize);
    } catch {
      showTempFeedback('Export failed', true);
    }
  };

  const handleSvg = () => {
    if (!matrix) return;
    downloadSvg(matrix, style);
  };

  const handleCopy = async () => {
    if (!matrix) return;
    try {
      const result = await copyQrPngToClipboard(matrix, style, pngSize);
      showTempFeedback(result === 'copied' ? t.copied : t.copyFallback);
    } catch {
      showTempFeedback('Copy failed', true);
    }
  };

  const changeLabel = (c: QuickFixChange): string => {
    switch (c) {
      case 'margin':
        return t.quickFixMargin;
      case 'size':
        return t.quickFixSize;
      case 'length':
        return t.quickFixLength;
      case 'density':
        return t.quickFixDensity;
      case 'colors':
        return t.quickFixColors;
      case 'ecc':
        return t.quickFixEcc;
      case 'logo':
        return t.quickFixLogo;
    }
  };

  const handleSelfTest = async () => {
    if (!matrix || !onSelfTest || !expectedText) return;
    setTesting(true);
    setQuickFix(null);
    setNoAutoFix(false);
    try {
      const res = await onSelfTest(
        matrix,
        style,
        expectedText,
        report?.minStopContrast ?? 0
      );
      if (res.ok) {
        showTempFeedback(t.selfTestPass, false);
      } else {
        if (res.reason === 'contrast') {
          showTempFeedback(t.selfTestFailContrast, true);
        } else if (res.reason === 'camera-blur') {
          showTempFeedback(t.selfTestFailBlur, true);
        } else if (res.reason === 'mismatch') {
          showTempFeedback(t.selfTestFailMismatch, true);
        } else {
          showTempFeedback(t.selfTestFail, true);
        }

        if (onApplyQuickFix) {
          const fix = await findQuickFix(matrix, style, expectedText);
          if (fix) {
            setQuickFix(fix);
          } else {
            setNoAutoFix(true);
          }
        }
      }
    } catch {
      showTempFeedback(t.selfTestFail, true);
    } finally {
      setTesting(false);
    }
  };

  const handleApplyFix = () => {
    if (!quickFix || !onApplyQuickFix) return;
    onApplyQuickFix(quickFix.patch);
    setQuickFix(null);
    setNoAutoFix(false);
    showTempFeedback(t.quickFixApplied, false);
  };

  const statusText =
    report?.status === 'safe'
      ? t.statusSafe
      : report?.issues.includes('critical-contrast') || report?.issues.includes('low-contrast')
        ? t.statusWarn
        : report?.status === 'warn'
          ? t.statusWarn
          : t.statusDense;

  return (
    <aside className="studio-preview-pane" aria-label="QR Code live preview">
      <div className="preview-card">
        <div
          className={`qr-stage ${style.bgTransparent ? 'transparent-checker' : ''}`}
          aria-live="polite"
        >
          {matrix && svgMarkup ? (
            <div
              style={{ width: '100%', height: '100%' }}
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          ) : (
            <p className="contrast-meta" style={{ textAlign: 'center', margin: 0, padding: 8 }}>
              {errorMessage ?? t.emptyPayloadWarn}
            </p>
          )}
        </div>

        <div className="preview-side">
          {report && (
            <span className={`status-pill ${report.status}`}>
              {report.status === 'safe' && <CheckCircle2 size={13} />}
              {report.status === 'warn' && <AlertTriangle size={13} />}
              {report.status === 'dense' && <ShieldAlert size={13} />}
              <span>{statusText}</span>
            </span>
          )}

          {report && (
            <div className="contrast-meta">
              {t.contrastLabel}: <strong>{report.minStopContrast}:1</strong> · {t.modulesLabel}:{' '}
              <strong>{report.moduleCount}×{report.moduleCount}</strong>
            </div>
          )}

          <div className="export-bar">
            <select
              className="size-select"
              aria-label="PNG export resolution"
              value={pngSize}
              onChange={(e) => setPngSize(Number(e.target.value) as 512 | 1024 | 2048)}
            >
              <option value={512}>512px</option>
              <option value={1024}>1024px</option>
              <option value={2048}>2048px</option>
            </select>

            <button type="button" className="btn btn-primary btn-sm" onClick={handlePng} disabled={!matrix}>
              <Download size={13} />
              <span>{t.exportPng}</span>
            </button>

            <button type="button" className="btn btn-sm" onClick={handleSvg} disabled={!matrix}>
              <FileCode2 size={13} />
              <span>{t.exportSvg}</span>
            </button>

            <button type="button" className="btn btn-sm" onClick={handleCopy} disabled={!matrix}>
              <ClipboardCopy size={13} />
              <span>{t.exportCopy}</span>
            </button>

            {onSelfTest && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleSelfTest}
                disabled={!matrix || testing}
              >
                <ScanSearch size={13} />
                <span>{t.selfTest}</span>
              </button>
            )}
          </div>

          {feedback && (
            <div className={`preview-feedback ${feedback.isError ? 'error' : ''}`} role="status">
              {feedback.text}
            </div>
          )}
        </div>
      </div>

      {quickFix && (
        <div className="quick-fix-box" role="alert">
          <div className="quick-fix-copy">
            <strong>{t.quickFixTitle}</strong>
            <span>
              {t.quickFixAdjusts}: {quickFix.changes.map(changeLabel).join(' · ')}
            </span>
            <span className="quick-fix-preserve">{t.quickFixPreserved}</span>
          </div>
          <div className="quick-fix-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={handleApplyFix}>
              <Wand2 size={13} />
              <span>{t.quickFixApply}</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setQuickFix(null)}>
              {t.close}
            </button>
          </div>
        </div>
      )}

      {noAutoFix && (
        <div className="quick-fix-box is-warn" role="status">
          <div className="quick-fix-copy">
            <strong>{t.quickFixManualTitle}</strong>
            <span>{t.quickFixManualHint}</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => setNoAutoFix(false)}>
            {t.close}
          </button>
        </div>
      )}

      {report && report.issues.length > 0 && (
        <div className="contrast-meta" style={{ width: '100%' }}>
          {report.issues.includes('critical-contrast') && <div>• {t.issueCriticalContrast}</div>}
          {report.issues.includes('low-contrast') && <div>• {t.issueLowContrast}</div>}
          {report.issues.includes('high-density') && <div>• {t.issueHighDensity}</div>}
          {report.issues.includes('logo-ecc') && <div>• {t.issueLogoEcc}</div>}
          {report.issues.includes('transparent-bg') && <div>• {t.issueTransparentBg}</div>}
        </div>
      )}
    </aside>
  );
}
