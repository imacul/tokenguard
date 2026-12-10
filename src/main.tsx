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
      if (!event || !event.event.startsWith('emor_')) return null;
      const allowed = ['screen', 'outcome', 'report_type', 'format'];
      const properties = Object.fromEntries(Object.entries(event.properties ?? {}).filter(([key]) => allowed.includes(key) || ['token', 'distinct_id', '$session_id', '$process_person_profile', '$lib', '$lib_version'].includes(key)));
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
