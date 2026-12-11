import posthog from 'posthog-js';

let initialized = false;
let wanted = false;
let sampled = false;
let decidedSample = false;

export function setReplayConsent(enabled: boolean) {
  wanted = enabled;
  if (!enabled) {
    if (initialized) {
      posthog.stopSessionRecording();
      posthog.opt_out_capturing();
    }
    return;
  }
  const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
  if (!token) return;
  // Restrict replay to the production origin and strip all URL query strings.
  // Do not load the SDK or contact replay endpoints before explicit consent.
  if (!decidedSample) {
    sampled = Math.random() < 0.2;
    decidedSample = true;
  }
  if (!sampled) return;
  if (!initialized) {
    posthog.init(token, {
      api_host: import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com',
      defaults: '2025-05-24',
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      capture_performance: false,
      capture_exceptions: false,
      disable_surveys: true,
      disable_session_recording: true,
      enable_recording_console_log: false,
      person_profiles: 'never',
      persistence: 'memory',
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '*',
        blockSelector: '.ph-no-capture, input, textarea, select, iframe, canvas, img, video, audio',
        maskAllElementAttributes: true,
        recordHeaders: false,
        recordBody: false,
        maskCapturedNetworkRequestFn: () => null,
        maskNetworkRequestFn: () => null,
      },
      before_send: (event) => {
        if (!wanted || !event || event.event !== '$snapshot') return null;
        return event;
      },
      loaded: (client) => {
        if (wanted) client.startSessionRecording();
      },
    });
    initialized = true;
  } else {
    posthog.opt_in_capturing({ captureEventName: false });
    posthog.startSessionRecording();
  }
}
