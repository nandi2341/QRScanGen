export type SafetyRiskLevel = 'SAFE' | 'SUSPICIOUS' | 'DANGEROUS';

export interface SafetyReason {
  code: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
}

export interface SafetyAnalysisResult {
  url: string;
  isUrl: boolean;
  riskLevel: SafetyRiskLevel;
  score: number; // 0 (Safe) - 100 (Extremely Dangerous)
  reasons: SafetyReason[];
  cleanDomain: string;
  protocol: string;
  hasSsl: boolean;
}

// Common suspicious TLDs often abused for malware or phishing
const SUSPICIOUS_TLDS = new Set([
  'zip', 'mov', 'kim', 'work', 'top', 'gq', 'cf', 'tk', 'ml', 'ga', 
  'country', 'stream', 'download', 'xin', 'men', 'click', 'link', 'rest'
]);

// Well-known URL shortener domains
const SHORTENER_DOMAINS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'goo.gl', 'buff.ly',
  'ow.ly', 'rb.gy', 'cutt.ly', 'tiny.cc', 'v.gd'
]);

// High target brand names for typosquatting / phishing detection in subdomains
const TARGET_BRANDS = [
  'paypal', 'bank', 'bca', 'mandiri', 'bni', 'bri', 'google', 'apple',
  'microsoft', 'meta', 'facebook', 'instagram', 'whatsapp', 'binance',
  'crypto', 'netflix', 'amazon', 'stripe', 'login', 'verify', 'account'
];

export class UrlSafetyChecker {
  /**
   * Evaluates a raw string to determine if it is a URL and checks for potential safety risks offline.
   */
  static analyze(rawText: string): SafetyAnalysisResult {
    const trimmed = rawText.trim();

    // Basic URL format detection
    const isUrlCandidate = /^(https?:\/\/|ftp:\/\/|[a-z0-9-]+\.[a-z]{2,})/i.test(trimmed);

    if (!isUrlCandidate) {
      return {
        url: trimmed,
        isUrl: false,
        riskLevel: 'SAFE',
        score: 0,
        reasons: [],
        cleanDomain: '',
        protocol: '',
        hasSsl: false,
      };
    }

    let formattedUrl = trimmed;
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'http://' + formattedUrl;
    }

    let parsed: URL;
    try {
      parsed = new URL(formattedUrl);
    } catch {
      return {
        url: trimmed,
        isUrl: false,
        riskLevel: 'SAFE',
        score: 0,
        reasons: [],
        cleanDomain: '',
        protocol: '',
        hasSsl: false,
      };
    }

    const reasons: SafetyReason[] = [];
    let score = 0;
    const hostname = parsed.hostname.toLowerCase();
    const protocol = parsed.protocol.toLowerCase();
    const hasSsl = protocol === 'https:';

    // Rule 1: Dangerous / Executable Schemes
    if (['data:', 'javascript:', 'vbscript:', 'file:'].includes(protocol)) {
      reasons.push({
        code: 'DANGEROUS_SCHEME',
        severity: 'CRITICAL',
        message: `Dangerous protocol scheme detected (${protocol}).`,
      });
      score += 100;
    }

    // Rule 2: Plain HTTP (lack of SSL)
    if (!hasSsl && protocol === 'http:') {
      reasons.push({
        code: 'NO_SSL',
        severity: 'LOW',
        message: 'Connection uses unencrypted HTTP protocol.',
      });
      score += 15;
    }

    // Rule 3: Raw IP Address Hostname
    const isIpAddress = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) || /^\[[a-f0-9:]+\]$/i.test(hostname);
    if (isIpAddress) {
      reasons.push({
        code: 'RAW_IP_HOST',
        severity: 'HIGH',
        message: 'URL directs to a raw IP address instead of a domain name.',
      });
      score += 45;
    }

    // Rule 4: Non-Standard Web Ports
    if (parsed.port && !['80', '443'].includes(parsed.port)) {
      reasons.push({
        code: 'NON_STANDARD_PORT',
        severity: 'MEDIUM',
        message: `URL connects via non-standard port :${parsed.port}.`,
      });
      score += 25;
    }

    // Rule 5: Homograph / Punycode Attacks
    if (hostname.startsWith('xn--')) {
      reasons.push({
        code: 'PUNYCODE_HOMOGRAPH',
        severity: 'HIGH',
        message: 'Domain uses Punycode encoding (potential homograph attack).',
      });
      score += 50;
    }

    // Rule 6: Suspicious TLDs
    const domainParts = hostname.split('.');
    const tld = domainParts.length > 1 ? domainParts[domainParts.length - 1] : '';
    if (SUSPICIOUS_TLDS.has(tld)) {
      reasons.push({
        code: 'SUSPICIOUS_TLD',
        severity: 'MEDIUM',
        message: `Top-Level Domain (.${tld}) has a high incidence of malicious activity.`,
      });
      score += 30;
    }

    // Rule 7: Excessive Subdomain Stacking
    if (domainParts.length > 4 && !isIpAddress) {
      reasons.push({
        code: 'EXCESSIVE_SUBDOMAINS',
        severity: 'MEDIUM',
        message: `URL contains deeply nested subdomains (${domainParts.length} levels).`,
      });
      score += 25;
    }

    // Rule 8: Brand Keywords in Subdomains (Phishing tactic)
    if (domainParts.length > 2) {
      const mainDomain = domainParts.slice(-2).join('.');
      const subdomains = domainParts.slice(0, -2).join('.');
      
      for (const brand of TARGET_BRANDS) {
        if (subdomains.includes(brand) && !mainDomain.includes(brand)) {
          reasons.push({
            code: 'SUBDOMAIN_BRAND_TYPOSQUATTING',
            severity: 'CRITICAL',
            message: `Subdomain references target brand "${brand}" outside official domain (${mainDomain}).`,
          });
          score += 60;
          break;
        }
      }
    }

    // Rule 9: URL Shorteners (Hides destination)
    if (SHORTENER_DOMAINS.has(hostname)) {
      reasons.push({
        code: 'URL_SHORTENER',
        severity: 'LOW',
        message: 'URL is shortened, obfuscating the actual final target.',
      });
      score += 20;
    }

    // Rule 10: Suspicious Query Parameters (Redirect / Executable payloads)
    const searchLower = parsed.search.toLowerCase();
    if (searchLower.includes('redirect=http') || searchLower.includes('url=http') || searchLower.includes('dest=http')) {
      reasons.push({
        code: 'OPEN_REDIRECT_PARAM',
        severity: 'MEDIUM',
        message: 'URL contains open-redirect query parameters.',
      });
      score += 30;
    }

    // Calculate Risk Level
    let riskLevel: SafetyRiskLevel = 'SAFE';
    if (score >= 60) {
      riskLevel = 'DANGEROUS';
    } else if (score >= 20) {
      riskLevel = 'SUSPICIOUS';
    }

    return {
      url: formattedUrl,
      isUrl: true,
      riskLevel,
      score: Math.min(score, 100),
      reasons,
      cleanDomain: hostname,
      protocol: parsed.protocol,
      hasSsl,
    };
  }
}
