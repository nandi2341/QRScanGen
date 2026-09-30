export interface VCardData {
  firstName: string;
  lastName: string;
  organization?: string;
  title?: string;
  phoneMobile?: string;
  phoneWork?: string;
  email?: string;
  url?: string;
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  note?: string;
}

export interface WifiData {
  ssid: string;
  password?: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden?: boolean;
}

export interface SepaData {
  name: string;
  iban: string;
  bic?: string;
  amount?: number;
  reference?: string;
  remittanceText?: string;
}

export interface EventData {
  title: string;
  location?: string;
  description?: string;
  startDate: string; // YYYYMMDDTHHMMSS
  endDate: string;   // YYYYMMDDTHHMMSS
}

export interface GeoData {
  latitude: number;
  longitude: number;
  label?: string;
}

export class AdvancedTemplatesService {
  /**
   * Generates standard vCard 3.0 string
   */
  static buildVCard(data: VCardData): string {
    const lines: string[] = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${data.lastName || ''};${data.firstName || ''};;;`,
      `FN:${data.firstName || ''} ${data.lastName || ''}`.trim(),
    ];

    if (data.organization) lines.push(`ORG:${data.organization}`);
    if (data.title) lines.push(`TITLE:${data.title}`);
    if (data.phoneMobile) lines.push(`TEL;TYPE=CELL:${data.phoneMobile}`);
    if (data.phoneWork) lines.push(`TEL;TYPE=WORK:${data.phoneWork}`);
    if (data.email) lines.push(`EMAIL;TYPE=INTERNET:${data.email}`);
    if (data.url) lines.push(`URL:${data.url}`);
    
    if (data.street || data.city || data.postalCode || data.country) {
      lines.push(`ADR;TYPE=WORK:;;${data.street || ''};${data.city || ''};${data.state || ''};${data.postalCode || ''};${data.country || ''}`);
    }

    if (data.note) lines.push(`NOTE:${data.note}`);
    lines.push('END:VCARD');

    return lines.join('\n');
  }

  /**
   * Generates standard WIFI string
   */
  static buildWifi(data: WifiData): string {
    const escapeStr = (str: string) => str.replace(/([\\;:,])/g, '\\$1');
    const ssid = escapeStr(data.ssid);
    const pass = data.password ? escapeStr(data.password) : '';
    const hidden = data.hidden ? 'H:true;' : '';

    return `WIFI:S:${ssid};T:${data.encryption};P:${pass};${hidden};`;
  }

  /**
   * Generates SEPA / EPC Bank Transfer QR content (European Payments Council)
   */
  static buildSepa(data: SepaData): string {
    const formattedAmount = data.amount ? `EUR${data.amount.toFixed(2)}` : '';
    const lines = [
      'BCD',
      '002',
      '1',
      'SCT',
      data.bic || '',
      data.name,
      data.iban.replace(/\s+/g, '').toUpperCase(),
      formattedAmount,
      '',
      data.reference || '',
      data.remittanceText || '',
    ];

    return lines.join('\n');
  }

  /**
   * Generates iCal VEVENT string
   */
  static buildEvent(data: EventData): string {
    const formatDate = (dt: string) => dt.replace(/[-:]/g, '');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:${data.title}`,
    ];

    if (data.location) lines.push(`LOCATION:${data.location}`);
    if (data.description) lines.push(`DESCRIPTION:${data.description}`);
    if (data.startDate) lines.push(`DTSTART:${formatDate(data.startDate)}`);
    if (data.endDate) lines.push(`DTEND:${formatDate(data.endDate)}`);

    lines.push('END:VEVENT');
    lines.push('END:VCALENDAR');

    return lines.join('\n');
  }

  /**
   * Generates Geo Location string
   */
  static buildGeo(data: GeoData): string {
    if (data.label) {
      return `geo:${data.latitude},${data.longitude}?q=${encodeURIComponent(data.label)}`;
    }
    return `geo:${data.latitude},${data.longitude}`;
  }
}
