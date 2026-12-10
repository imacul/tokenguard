import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import posthog from 'posthog-js';
import App from './App';
import './styles/tokens.css';

const posthogToken = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
const posthogHost = import.meta.env.VITE_POSTHOG_HOST;

if (posthogToken) {
  posthog.init(posthogToken, {
    api_host: posthogHost || undefined,
    defaults: '2025-05-24',
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    disable_surveys: true,
    opt_out_capturing_by_default: true,
    person_profiles: 'never',
    persistence: 'memory',
    request_batching: false,
    before_send: (event) => {
      if (!event || !(event.event.startsWith('emor_') || event.event === '$pageview')) return null;
      const allowed = ['screen', 'outcome', 'report_type', 'format', '$current_url', '$pathname', '$referrer', '$referring_domain', 'utm_source', 'utm_medium', 'utm_campaign'];
      const properties = Object.fromEntries(Object.entries(event.properties ?? {}).filter(([key]) => allowed.includes(key) || ['token', 'distinct_id', '$session_id', '$process_person_profile', '$lib', '$lib_version'].includes(key)));
      // Never retain raw URLs, arbitrary query strings or external referrer paths.
      const screen = typeof properties.screen === 'string' && /^(home|history|learn|settings|loading|report|wallet-report|error)$/.test(properties.screen) ? properties.screen : 'home';
      const page = '/' + screen;
      properties.$current_url = window.location.origin + page;
      properties.$pathname = page;
      delete properties.$referrer;
      delete properties.$referring_domain;
      for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) delete properties[key];
      const params = new URLSearchParams(window.location.search);
      for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
        const value = params.get(key);
        // Restrict attribution to short campaign labels, not arbitrary user input.
        if (value && /^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(value)) properties[key] = value;
      }
      try {
        if (document.referrer) {
          const referrer = new URL(document.referrer);
          if (referrer.protocol === 'https:' || referrer.protocol === 'http:') {
            properties.$referrer = referrer.origin;
            properties.$referring_domain = referrer.hostname;
          }
        }
      } catch { /* Ignore invalid referrers. */ }
      return { ...event, properties: { ...properties, token: posthogToken } };
    },
  });
}

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Emor could not find the root element.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
