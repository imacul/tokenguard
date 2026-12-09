import posthog from 'posthog-js';

const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.VITE_POSTHOG_HOST;

function reportMissing(name: string) {
  if (import.meta.env.DEV) {
    throw new Error(
      `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`,
    );
  }
}

if (token && host) {
  posthog.init(token, {
    api_host: host,
    defaults: '2025-11-30',
    // Global handler: wraps window.onerror and window.onunhandledrejection
    capture_exceptions: true,
    // Only explicit posthog.logger calls are exported; console capture stays off.
    logs: {
      serviceName: 'tokenguard-web',
      environment: import.meta.env.MODE,
    },
  });
} else {
  if (!token) reportMissing('VITE_POSTHOG_PROJECT_TOKEN');
  if (!host) reportMissing('VITE_POSTHOG_HOST');
}

export default posthog;
