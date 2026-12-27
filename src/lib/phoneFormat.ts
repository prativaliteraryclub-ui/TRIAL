export interface CountryDialOption {
  iso: string;
  name: string;
  dialCode: string;
  flag: string;
  placeholder: string;
  minDigits: number;
  maxDigits: number;
  groups: number[];
  /** True if domestic users commonly type a leading trunk 0 that must be dropped in E.164 */
  stripLeadingZero?: boolean;
}

export const COUNTRY_DIAL_OPTIONS: CountryDialOption[] = [
  { iso: 'NP', name: 'Nepal', dialCode: '+977', flag: '🇳🇵', placeholder: '984 123 4567', minDigits: 10, maxDigits: 10, groups: [3, 3, 4], stripLeadingZero: true },
  { iso: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', placeholder: '98765 43210', minDigits: 10, maxDigits: 10, groups: [5, 5], stripLeadingZero: true },
  { iso: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', placeholder: '555 234 5678', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', placeholder: '7911 123 456', minDigits: 10, maxDigits: 10, groups: [4, 3, 3], stripLeadingZero: true },
  { iso: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', placeholder: '416 555 0198', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', placeholder: '412 345 678', minDigits: 9, maxDigits: 9, groups: [3, 3, 3], stripLeadingZero: true },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', placeholder: '50 123 4567', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', placeholder: '50 123 4567', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'QA', name: 'Qatar', dialCode: '+974', flag: '🇶🇦', placeholder: '5512 3456', minDigits: 8, maxDigits: 8, groups: [4, 4] },
  { iso: 'KW', name: 'Kuwait', dialCode: '+965', flag: '🇰🇼', placeholder: '5001 2345', minDigits: 8, maxDigits: 8, groups: [4, 4] },
  { iso: 'OM', name: 'Oman', dialCode: '+968', flag: '🇴🇲', placeholder: '9212 3456', minDigits: 8, maxDigits: 8, groups: [4, 4] },
  { iso: 'BH', name: 'Bahrain', dialCode: '+973', flag: '🇧🇭', placeholder: '3600 1234', minDigits: 8, maxDigits: 8, groups: [4, 4] },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', placeholder: '8123 4567', minDigits: 8, maxDigits: 8, groups: [4, 4] },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', placeholder: '12 345 6789', minDigits: 9, maxDigits: 10, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', placeholder: '300 123 4567', minDigits: 10, maxDigits: 10, groups: [3, 3, 4], stripLeadingZero: true },
  { iso: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', placeholder: '1712 345678', minDigits: 10, maxDigits: 10, groups: [4, 6], stripLeadingZero: true },
  { iso: 'LK', name: 'Sri Lanka', dialCode: '+94', flag: '🇱🇰', placeholder: '71 234 5678', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'BT', name: 'Bhutan', dialCode: '+975', flag: '🇧🇹', placeholder: '17 123 456', minDigits: 8, maxDigits: 8, groups: [2, 3, 3] },
  { iso: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', placeholder: '90 1234 5678', minDigits: 10, maxDigits: 10, groups: [2, 4, 4], stripLeadingZero: true },
  { iso: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', placeholder: '10 1234 5678', minDigits: 9, maxDigits: 10, groups: [2, 4, 4], stripLeadingZero: true },
  { iso: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳', placeholder: '138 0013 8000', minDigits: 11, maxDigits: 11, groups: [3, 4, 4], stripLeadingZero: true },
  { iso: 'HK', name: 'Hong Kong', dialCode: '+852', flag: '🇭🇰', placeholder: '5123 4567', minDigits: 8, maxDigits: 8, groups: [4, 4] },
  { iso: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', placeholder: '812 3456 7890', minDigits: 9, maxDigits: 12, groups: [3, 4, 4], stripLeadingZero: true },
  { iso: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', placeholder: '917 123 4567', minDigits: 10, maxDigits: 10, groups: [3, 3, 4], stripLeadingZero: true },
  { iso: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', placeholder: '81 234 5678', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'VN', name: 'Vietnam', dialCode: '+84', flag: '🇻🇳', placeholder: '91 234 5678', minDigits: 9, maxDigits: 10, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', placeholder: '21 123 4567', minDigits: 8, maxDigits: 10, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', placeholder: '151 2345 6789', minDigits: 10, maxDigits: 11, groups: [3, 4, 4], stripLeadingZero: true },
  { iso: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', placeholder: '6 12 34 56 78', minDigits: 9, maxDigits: 9, groups: [1, 2, 2, 2, 2], stripLeadingZero: true },
  { iso: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', placeholder: '612 345 678', minDigits: 9, maxDigits: 9, groups: [3, 3, 3] },
  { iso: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', placeholder: '312 345 6789', minDigits: 9, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', placeholder: '6 1234 5678', minDigits: 9, maxDigits: 9, groups: [1, 4, 4], stripLeadingZero: true },
  { iso: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', placeholder: '79 123 4567', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪', placeholder: '70 123 4567', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'NO', name: 'Norway', dialCode: '+47', flag: '🇳🇴', placeholder: '412 34 567', minDigits: 8, maxDigits: 8, groups: [3, 2, 3] },
  { iso: 'DK', name: 'Denmark', dialCode: '+45', flag: '🇩🇰', placeholder: '20 12 34 56', minDigits: 8, maxDigits: 8, groups: [2, 2, 2, 2] },
  { iso: 'PL', name: 'Poland', dialCode: '+48', flag: '🇵🇱', placeholder: '512 345 678', minDigits: 9, maxDigits: 9, groups: [3, 3, 3] },
  { iso: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹', placeholder: '912 345 678', minDigits: 9, maxDigits: 9, groups: [3, 3, 3] },
  { iso: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪', placeholder: '85 123 4567', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'BE', name: 'Belgium', dialCode: '+32', flag: '🇧🇪', placeholder: '470 12 34 56', minDigits: 9, maxDigits: 9, groups: [3, 2, 2, 2], stripLeadingZero: true },
  { iso: 'AT', name: 'Austria', dialCode: '+43', flag: '🇦🇹', placeholder: '664 123 4567', minDigits: 10, maxDigits: 11, groups: [3, 3, 4], stripLeadingZero: true },
  { iso: 'FI', name: 'Finland', dialCode: '+358', flag: '🇫🇮', placeholder: '40 123 4567', minDigits: 9, maxDigits: 10, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'GR', name: 'Greece', dialCode: '+30', flag: '🇬🇷', placeholder: '691 234 5678', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'RU', name: 'Russia', dialCode: '+7', flag: '🇷🇺', placeholder: '912 345 6789', minDigits: 10, maxDigits: 10, groups: [3, 3, 4], stripLeadingZero: true },
  { iso: 'UA', name: 'Ukraine', dialCode: '+380', flag: '🇺🇦', placeholder: '50 123 4567', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷', placeholder: '532 123 4567', minDigits: 10, maxDigits: 10, groups: [3, 3, 4], stripLeadingZero: true },
  { iso: 'IL', name: 'Israel', dialCode: '+972', flag: '🇮🇱', placeholder: '50 123 4567', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬', placeholder: '100 123 4567', minDigits: 10, maxDigits: 10, groups: [3, 3, 4], stripLeadingZero: true },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', placeholder: '71 234 5678', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', placeholder: '802 123 4567', minDigits: 10, maxDigits: 10, groups: [3, 3, 4], stripLeadingZero: true },
  { iso: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', placeholder: '712 345 678', minDigits: 9, maxDigits: 9, groups: [3, 3, 3], stripLeadingZero: true },
  { iso: 'GH', name: 'Ghana', dialCode: '+233', flag: '🇬🇭', placeholder: '24 123 4567', minDigits: 9, maxDigits: 9, groups: [2, 3, 4], stripLeadingZero: true },
  { iso: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', placeholder: '11 98765 4321', minDigits: 10, maxDigits: 11, groups: [2, 5, 4] },
  { iso: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', placeholder: '55 1234 5678', minDigits: 10, maxDigits: 10, groups: [2, 4, 4] },
  { iso: 'AR', name: 'Argentina', dialCode: '+54', flag: '🇦🇷', placeholder: '11 2345 6789', minDigits: 10, maxDigits: 11, groups: [2, 4, 4] },
  { iso: 'CO', name: 'Colombia', dialCode: '+57', flag: '🇨🇴', placeholder: '300 123 4567', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'CL', name: 'Chile', dialCode: '+56', flag: '🇨🇱', placeholder: '9 1234 5678', minDigits: 9, maxDigits: 9, groups: [1, 4, 4] },
  { iso: 'PE', name: 'Peru', dialCode: '+51', flag: '🇵🇪', placeholder: '912 345 678', minDigits: 9, maxDigits: 9, groups: [3, 3, 3] },
];

export function detectDefaultCountry(): CountryDialOption {
  if (typeof window !== 'undefined') {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kathmandu')) return COUNTRY_DIAL_OPTIONS[0]; // NP
    if (tz.includes('Kolkata') || tz.includes('Calcutta')) {
      return COUNTRY_DIAL_OPTIONS.find((c) => c.iso === 'IN') || COUNTRY_DIAL_OPTIONS[0];
    }
    const lang = navigator.language || '';
    const region = lang.split('-')[1]?.toUpperCase();
    if (region) {
      const match = COUNTRY_DIAL_OPTIONS.find((c) => c.iso === region);
      if (match) return match;
    }
  }
  return COUNTRY_DIAL_OPTIONS[0];
}

/**
 * Strips spaces/dashes/symbols, drops a duplicated country code (if pasted with +code or 00code),
 * and strips a domestic leading trunk zero when appropriate.
 */
export function extractNationalDigits(rawInput: string, country: CountryDialOption): string {
  const trimmed = rawInput.trim();
  const codeDigits = country.dialCode.replace(/\D/g, '');
  let digits = trimmed.replace(/\D/g, '');

  // Handle pasted international prefixes like "+977 9841234567" or "009779841234567"
  if (trimmed.startsWith('+') && digits.startsWith(codeDigits)) {
    digits = digits.slice(codeDigits.length);
  } else if (digits.startsWith(`00${codeDigits}`)) {
    digits = digits.slice(codeDigits.length + 2);
  } else if (digits.length > country.maxDigits && digits.startsWith(codeDigits)) {
    digits = digits.slice(codeDigits.length);
  }

  // Drop domestic trunk leading 0 (e.g., 09841234567 -> 9841234567, 07911123456 -> 7911123456)
  if (country.stripLeadingZero && digits.startsWith('0')) {
    digits = digits.replace(/^0+/, '');
  }

  return digits.slice(0, country.maxDigits);
}

/**
 * Formats national digits into readable groups as the user types or pastes.
 */
export function formatNationalPhone(rawInput: string, country: CountryDialOption): string {
  const digits = extractNationalDigits(rawInput, country);
  if (!digits) return '';

  const parts: string[] = [];
  let cursor = 0;
  for (const size of country.groups) {
    if (cursor >= digits.length) break;
    parts.push(digits.slice(cursor, cursor + size));
    cursor += size;
  }
  if (cursor < digits.length) {
    parts.push(digits.slice(cursor));
  }
  return parts.join(' ');
}

/**
 * Converts any user-typed phone format into clean E.164 (e.g. "+9779841234567")
 * or returns null when the length is invalid for the chosen country.
 */
export function toE164Phone(rawInput: string, country: CountryDialOption): string | null {
  const digits = extractNationalDigits(rawInput, country);
  if (digits.length < country.minDigits || digits.length > country.maxDigits) {
    return null;
  }
  return `${country.dialCode}${digits}`;
}

export function formatDisplayInternational(rawInput: string, country: CountryDialOption): string {
  const formatted = formatNationalPhone(rawInput, country);
  return formatted ? `${country.dialCode} ${formatted}` : country.dialCode;
}
