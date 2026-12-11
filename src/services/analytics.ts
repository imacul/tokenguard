// Deliberately send only explicit, enumerated product events.
const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';
const events = new Set(['$pageview', 'emor_screen_view', 'emor_token_search_result', 'emor_token_investigation_started', 'emor_token_investigation_result', 'emor_wallet_investigation_started', 'emor_wallet_investigation_result', 'emor_report_export_requested', 'emor_diagnostic']);
const allowed: Record<string, string[]> = {
  screen: ['home', 'history', 'learn', 'settings', 'loading', 'report', 'wallet-report', 'error'],
  outcome: ['success', 'failure'],
  report_type: ['token', 'wallet'],
  format: ['pdf', 'json'],
  operation: ['token_search', 'token_investigation', 'wallet_investigation', 'runtime'],
  failure: ['http_error', 'network_or_decode', 'runtime_error', 'unhandled_rejection'],
  duration_bucket: ['under_1s', '1_to_3s', '3_to_10s', 'over_10s'],
  http_status: Array.from({ length: 500 }, (_, i) => String(i + 100)),
};
let consent = false;
let visitor: string | undefined;
let session: string | undefined;
let currentScreen = 'home';
export function setAnalyticsConsent(enabled: boolean) {
  consent = enabled;
  if (!enabled) {
    visitor = undefined;
    session = undefined;
    try { localStorage.removeItem('emor:analytics-id'); } catch { /* unavailable */ }
    return;
  }
  if (!visitor) {
    try {
      const stored = localStorage.getItem('emor:analytics-id');
      visitor = stored && /^[0-9a-f-]{36}$/i.test(stored) ? stored : crypto.randomUUID();
      localStorage.setItem('emor:analytics-id', visitor);
    } catch { visitor = crypto.randomUUID(); }
  }
  session ||= crypto.randomUUID();
}
export function capture(event: string, input: Record<string, string> = {}) {
  if (!consent || !token || !visitor || !events.has(event)) return;
  const properties: Record<string, string | boolean> = { distinct_id: visitor, $process_person_profile: false, $session_id: session || '', $lib: 'emor-web' };
  for (const [key, value] of Object.entries(input)) {
    if (allowed[key]?.includes(value)) properties[key] = value;
  }
  if (typeof properties.screen === 'string') currentScreen = properties.screen;
  properties.$pathname = '/' + currentScreen;
  properties.$current_url = location.origin + '/' + currentScreen;
  try {
    const ref = new URL(document.referrer);
    if (ref.protocol === 'https:' || ref.protocol === 'http:') {
      properties.$referrer = ref.origin;
      properties.$referring_domain = ref.hostname;
    }
  } catch { /* no referrer */ }
  const params = new URLSearchParams(location.search);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
    const value = params.get(key);
    if (value && /^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(value)) properties[key] = value;
  }
  void fetch(host.replace(/\/+$/, '') + '/i/v0/e/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: token, event, properties }),
    keepalive: true,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  }).then(response => {
    if (!response.ok) console.warn('[Emor analytics] Event rejected:', event, response.status);
  }).catch(() => { /* Analytics must never interrupt the application. */ });
}

export function diagnostic(operation: string, started: number, outcome: 'success' | 'failure', status?: number, failure?: string) {
  const elapsed = performance.now() - started;
  capture('emor_diagnostic', {
    operation, outcome,
    duration_bucket: elapsed < 1000 ? 'under_1s' : elapsed < 3000 ? '1_to_3s' : elapsed < 10000 ? '3_to_10s' : 'over_10s',
    ...(status !== undefined ? { http_status: String(status) } : {}),
    ...(failure ? { failure } : {}),
  });
}
