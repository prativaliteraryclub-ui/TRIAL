const LS_CONSENT = 'sheetcraft_cookie_consent';
const LS_EVENTS = 'sheetcraft_analytics_events';
const MAX_STORED_EVENTS = 120;

export type CookieConsentChoice = 'accepted' | 'essential' | null;

export interface AnalyticsEvent {
  name: string;
  path: string;
  props?: Record<string, string | number | boolean>;
  ts: string;
}

export function getCookieConsent(): CookieConsentChoice {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(LS_CONSENT);
    if (val === 'accepted' || val === 'essential') return val;
  } catch {
    // ignore storage errors
  }
  return null;
}

export function setCookieConsent(choice: Exclude<CookieConsentChoice, null>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LS_CONSENT, choice);
  } catch {
    // ignore
  }
  if (choice === 'accepted') {
    trackEvent('consent_accepted');
  }
}

/**
 * Privacy-first client analytics helper. Only records events when the user
 * has accepted analytics cookies, keeping data local with zero third-party PII.
 */
export function trackEvent(
  name: string,
  props?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return;
  if (getCookieConsent() !== 'accepted') return;

  const entry: AnalyticsEvent = {
    name,
    path: window.location.pathname || '/',
    props,
    ts: new Date().toISOString(),
  };

  try {
    const raw = window.localStorage.getItem(LS_EVENTS);
    const list: AnalyticsEvent[] = raw ? JSON.parse(raw) : [];
    const next = [...list.slice(-(MAX_STORED_EVENTS - 1)), entry];
    window.localStorage.setItem(LS_EVENTS, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

export function updateCanonicalUrl(path = '/'): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const href = `${window.location.origin}${path.startsWith('/') ? path : `/${path}`}`;
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;

  const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (ogUrl) {
    ogUrl.content = href;
  }
}
