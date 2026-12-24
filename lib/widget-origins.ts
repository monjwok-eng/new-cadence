export const APP_ORIGIN =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
  'https://cadence-seven-lime.vercel.app';

export const WIDGET_SCRIPT_ORIGIN =
  process.env.NEXT_PUBLIC_WIDGET_CDN_URL?.replace(/\/$/, '') ||
  'https://cadence-widget.cadence-widget-worker.workers.dev';
