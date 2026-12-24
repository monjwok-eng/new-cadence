import {
  buildAgentWidgetScript,
  buildUniversalWidgetScript,
} from '../../lib/widget-script-builder';

export interface Env {
  APP_ORIGIN: string;
}

const DEFAULT_APP_ORIGIN = 'https://cadence-seven-lime.vercel.app';
const AGENT_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

function jsResponse(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    },
  });
}

const worker: ExportedHandler<Env> = {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    if (request.method !== 'GET') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const url = new URL(request.url);
    const appOrigin = (env.APP_ORIGIN || DEFAULT_APP_ORIGIN).replace(/\/$/, '');

    if (url.pathname === '/health') {
      return Response.json({ ok: true, appOrigin });
    }

    if (url.pathname === '/widget.js') {
      return jsResponse(
        buildUniversalWidgetScript({
          defaultOrigin: appOrigin,
        })
      );
    }

    const widgetMatch = url.pathname.match(/^\/widget\/([^/]+?)(?:\.js)?$/);
    if (widgetMatch) {
      const agentId = decodeURIComponent(widgetMatch[1]);
      if (!AGENT_ID_PATTERN.test(agentId)) {
        return new Response('Invalid chatbot id', { status: 400 });
      }
      const hideBubble = url.searchParams.get('hideBubble') === 'true';
      return jsResponse(
        buildAgentWidgetScript({
          agentId,
          baseOrigin: appOrigin,
          hideBubble,
        })
      );
    }

    return new Response('Not Found', { status: 404 });
  },
};

export default worker;
