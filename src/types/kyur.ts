export type AppMode = 'create' | 'scan' | 'history';
export type StudioTab = 'content' | 'presets' | 'shapes' | 'colors' | 'logo';
export type Language = 'en' | 'hi';
export type Theme = 'light' | 'dark';
export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export type PayloadType = 'url' | 'text' | 'wifi' | 'upi' | 'email' | 'sms' | 'vcard';

export interface UrlPayload {
  url: string;
}

export interface TextPayload {
  text: string;
}

export interface WifiPayload {
  ssid: string;
  password: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}

export interface UpiPayload {
  vpa: string;
  name: string;
  amount: string;
  note: string;
}

export interface EmailPayload {
  to: string;
  subject: string;
  body: string;
}

export interface SmsPayload {
  phone: string;
  message: string;
}

export interface VCardPayload {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  org: string;
  url: string;
}

export interface PayloadState {
  type: PayloadType;
  url: UrlPayload;
  text: TextPayload;
  wifi: WifiPayload;
  upi: UpiPayload;
  email: EmailPayload;
  sms: SmsPayload;
  vcard: VCardPayload;
}

export type ModuleShape =
  | 'square'
  | 'rounded'
  | 'dots'
  | 'classy-rounded'
  | 'bars-h'
  | 'bars-v';

export type OuterEyeShape =
  | 'square'
  | 'rounded'
  | 'circle'
  | 'leaf'
  | 'leaf-rev'
  | 'cut-corner'
  | 'shield'
  | 'bracket';
export type InnerEyeShape =
  | 'square'
  | 'rounded'
  | 'circle'
  | 'diamond'
  | 'leaf'
  | 'octagon'
  | 'star'
  | 'teardrop';

export type ColorMode = 'solid' | 'linear' | 'radial';
export type LogoMask = 'rounded' | 'circle' | 'square';

export interface QrStyleConfig {
  ecc: ErrorCorrectionLevel;
  quietZone: number;
  moduleShape: ModuleShape;
  moduleSize: number; // 0.55 - 1.0 (thickness/scale)
  moduleLength: number; // 0.55 - 1.2 (elongation / bridging)
  moduleDensity: number; // 0.65 - 1.0 (ink opacity/weight, keeps center solid)
  outerEyeShape: OuterEyeShape;
  innerEyeShape: InnerEyeShape;
  colorMode: ColorMode;
  fgColor: string;
  fgColor2: string;
  gradientAngle: number;
  eyeColorMatch: boolean;
  eyeOuterColor: string;
  eyeInnerColor: string;
  bgColor: string;
  bgTransparent: boolean;
  logoDataUrl: string | null;
  logoScale: number; // 0.14 - 0.30
  logoPadding: number; // 0 - 16 (in relative % of logo)
  logoMask: LogoMask;
  logoHaloColor: string;
}

export interface AppSettings {
  language: Language;
  theme: Theme;
  haptics: boolean;
  defaultEcc: ErrorCorrectionLevel;
  showSafetyTips: boolean;
}

export type DetectedPayloadKind = 'url' | 'upi' | 'wifi' | 'vcard' | 'email' | 'sms' | 'text';

export interface ScanRecord {
  id: string;
  raw: string;
  kind: DetectedPayloadKind;
  label: string;
  timestamp: number;
  pinned: boolean;
}

export interface QrPreset {
  id: string;
  name: string;
  style: QrStyleConfig;
  payloadType?: PayloadType;
  sampleText?: string;
  createdAt: number;
}

export interface ScannabilityReport {
  status: 'safe' | 'warn' | 'dense';
  contrastRatio: number;
  minStopContrast: number;
  moduleCount: number;
  eccWarning: boolean;
  issues: Array<'low-contrast' | 'critical-contrast' | 'high-density' | 'logo-ecc' | 'transparent-bg'>;
}

export interface Point {
  x: number;
  y: number;
}

export interface ScanResult {
  raw: string;
  points: Point[];
  engine: 'barcode-detector' | 'jsqr';
}

export interface BackupData {
  version: 1;
  exportedAt: number;
  scans: ScanRecord[];
  presets: QrPreset[];
  settings?: Partial<AppSettings>;
}
