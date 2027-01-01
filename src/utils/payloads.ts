import type { DetectedPayloadKind, PayloadState } from '../types/kyur';

function escapeWifi(val: string): string {
  return val.replace(/([\\;,":])/g, '\\$1');
}

function unescapeWifi(val: string): string {
  return val.replace(/\\([\\;,":])/g, '$1');
}

export function buildPayloadString(state: PayloadState): string {
  switch (state.type) {
    case 'url': {
      const raw = state.url.url.trim();
      if (!raw) return '';
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) return raw;
      return `https://${raw}`;
    }
    case 'text':
      return state.text.text.trim();
    case 'wifi': {
      const ssid = state.wifi.ssid.trim();
      if (!ssid) return '';
      const enc = state.wifi.encryption;
      const parts = [`T:${enc}`, `S:${escapeWifi(ssid)}`];
      if (enc !== 'nopass' && state.wifi.password) {
        parts.push(`P:${escapeWifi(state.wifi.password)}`);
      }
      if (state.wifi.hidden) parts.push('H:true');
      return `WIFI:${parts.join(';')};;`;
    }
    case 'upi': {
      const vpa = state.upi.vpa.trim();
      if (!vpa) return '';
      const params = new URLSearchParams();
      params.set('pa', vpa);
      if (state.upi.name.trim()) params.set('pn', state.upi.name.trim());
      if (state.upi.amount.trim()) params.set('am', state.upi.amount.trim());
      params.set('cu', 'INR');
      if (state.upi.note.trim()) params.set('tn', state.upi.note.trim());
      return `upi://pay?${params.toString()}`;
    }
    case 'email': {
      const to = state.email.to.trim();
      if (!to) return '';
      const params = new URLSearchParams();
      if (state.email.subject.trim()) params.set('subject', state.email.subject.trim());
      if (state.email.body.trim()) params.set('body', state.email.body.trim());
      const q = params.toString();
      return q ? `mailto:${to}?${q}` : `mailto:${to}`;
    }
    case 'sms': {
      const phone = state.sms.phone.trim();
      if (!phone) return '';
      const msg = state.sms.message.trim();
      return msg ? `SMSTO:${phone}:${msg}` : `SMSTO:${phone}`;
    }
    case 'vcard': {
      const { firstName, lastName, phone, email, org, url } = state.vcard;
      if (![firstName, lastName, phone, email, org, url].some((v) => v.trim())) return '';
      const fn = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ') || org.trim() || 'Contact';
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${lastName.trim()};${firstName.trim()};;;`,
        `FN:${fn}`,
      ];
      if (org.trim()) lines.push(`ORG:${org.trim()}`);
      if (phone.trim()) lines.push(`TEL:${phone.trim()}`);
      if (email.trim()) lines.push(`EMAIL:${email.trim()}`);
      if (url.trim()) lines.push(`URL:${url.trim()}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
  }
}

export function detectPayloadKind(raw: string): DetectedPayloadKind {
  const s = raw.trim();
  if (/^upi:\/\/pay/i.test(s)) return 'upi';
  if (/^WIFI:/i.test(s)) return 'wifi';
  if (/^BEGIN:VCARD/i.test(s)) return 'vcard';
  if (/^mailto:/i.test(s)) return 'email';
  if (/^(smsto:|sms:)/i.test(s)) return 'sms';
  if (/^https?:\/\//i.test(s)) return 'url';
  return 'text';
}

// Common two-part public suffixes for practical offline root-domain extraction
const MULTI_PART_TLDS = new Set([
  'co.in', 'net.in', 'org.in', 'gov.in', 'ac.in', 'edu.in', 'gen.in', 'firm.in',
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'com.au', 'net.au', 'org.au', 'co.jp',
  'co.nz', 'com.br', 'com.sg', 'co.za', 'com.mx',
]);

export interface ParsedUrlParts {
  safeToOpen: boolean;
  protocol: string;
  subdomain: string;
  rootDomain: string;
  port: string;
  rest: string;
}

export function parseUrlParts(raw: string): ParsedUrlParts | null {
  try {
    const parsed = new URL(raw.trim());
    const protocol = `${parsed.protocol}//`;
    const safeToOpen = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    const host = parsed.hostname;
    const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(':');
    let subdomain = '';
    let rootDomain = host;

    if (!isIp && host.includes('.')) {
      const labels = host.split('.');
      const lastTwo = labels.slice(-2).join('.').toLowerCase();
      const rootCount = MULTI_PART_TLDS.has(lastTwo) && labels.length >= 3 ? 3 : 2;
      if (labels.length > rootCount) {
        subdomain = labels.slice(0, -rootCount).join('.') + '.';
        rootDomain = labels.slice(-rootCount).join('.');
      }
    }

    return {
      safeToOpen,
      protocol,
      subdomain,
      rootDomain,
      port: parsed.port ? `:${parsed.port}` : '',
      rest: `${parsed.pathname}${parsed.search}${parsed.hash}`,
    };
  } catch {
    return null;
  }
}

export interface ParsedUpi {
  vpa: string;
  name: string;
  amount: string;
  currency: string;
  note: string;
}

export function parseUpi(raw: string): ParsedUpi {
  try {
    const u = new URL(raw.trim());
    return {
      vpa: u.searchParams.get('pa') ?? '',
      name: u.searchParams.get('pn') ?? '',
      amount: u.searchParams.get('am') ?? '',
      currency: u.searchParams.get('cu') ?? 'INR',
      note: u.searchParams.get('tn') ?? '',
    };
  } catch {
    return { vpa: '', name: '', amount: '', currency: 'INR', note: '' };
  }
}

export interface ParsedWifi {
  ssid: string;
  security: string;
  password: string;
  hidden: boolean;
}

export function parseWifi(raw: string): ParsedWifi {
  const body = raw.trim().replace(/^WIFI:/i, '').replace(/;;$/, '');
  const fields: Record<string, string> = {};
  let token = '';
  let key = '';
  let escaped = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (escaped) {
      token += ch;
      escaped = false;
    } else if (ch === '\\') {
      escaped = true;
    } else if (ch === ':' && !key) {
      key = token.toUpperCase();
      token = '';
    } else if (ch === ';') {
      if (key) fields[key] = unescapeWifi(token);
      key = '';
      token = '';
    } else {
      token += ch;
    }
  }
  if (key) fields[key] = unescapeWifi(token);

  return {
    ssid: fields.S ?? '',
    security: fields.T ?? 'WPA',
    password: fields.P ?? '',
    hidden: fields.H?.toLowerCase() === 'true',
  };
}

export interface ParsedVCard {
  name: string;
  phone: string;
  email: string;
  org: string;
  url: string;
}

export function parseVCard(raw: string): ParsedVCard {
  const lines = raw.split(/\r?\n/);
  const get = (prefix: string) => {
    const line = lines.find((l) => l.toUpperCase().startsWith(prefix.toUpperCase()));
    if (!line) return '';
    const idx = line.indexOf(':');
    return idx >= 0 ? line.slice(idx + 1).trim() : '';
  };
  return {
    name: get('FN') || get('N').replace(/;/g, ' ').trim(),
    phone: get('TEL'),
    email: get('EMAIL'),
    org: get('ORG'),
    url: get('URL'),
  };
}

export function getPayloadLabel(raw: string): string {
  const kind = detectPayloadKind(raw);
  if (kind === 'url') {
    const p = parseUrlParts(raw);
    return p ? p.rootDomain : raw.slice(0, 48);
  }
  if (kind === 'upi') {
    const u = parseUpi(raw);
    return u.name ? `${u.name} (${u.vpa})` : u.vpa || raw.slice(0, 48);
  }
  if (kind === 'wifi') {
    const w = parseWifi(raw);
    return w.ssid ? `Wi-Fi: ${w.ssid}` : 'Wi-Fi';
  }
  if (kind === 'vcard') {
    const v = parseVCard(raw);
    return v.name || 'Contact Card';
  }
  return raw.replace(/\s+/g, ' ').slice(0, 60);
}
