import { NextRequest, NextResponse } from 'next/server';
import { SHARED_WIDGET_RUNTIME_JS } from '@/lib/widget-script-builder';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ agentId: string }> }
) {
  const { agentId: rawAgentId } = await context.params;
  const agentId = rawAgentId.replace(/\.js$/, '');
  const hideBubble = req.nextUrl.searchParams.get('hideBubble') === 'true';

  const forwardedHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  const forwardedProto = req.headers.get('x-forwarded-proto') || (req.nextUrl.protocol ? req.nextUrl.protocol.replace(/:$/, '') : 'https');
  const origin = forwardedHost
    ? `${forwardedProto.split(',')[0].trim()}://${forwardedHost.split(',')[0].trim()}`
    : req.nextUrl.origin;

  const script = `(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var agentId = ${JSON.stringify(agentId)};
  var baseOrigin = ${JSON.stringify(origin)};
  var hideBubble = ${JSON.stringify(hideBubble)};

  window.$cadence = window.$cadence || [];
  window.__cadenceWidgetsLoaded = window.__cadenceWidgetsLoaded || {};
  window.__cadenceWidgetConfigs = window.__cadenceWidgetConfigs || {};
  var hostName = window.location.hostname || '';
  var pageUrl = window.location.href || '';

  if (window.__cadenceWidgetsLoaded[agentId]) {
    if (window.__cadenceWidgetConfigs[agentId]) {
      renderInlineContainers(window.__cadenceWidgetConfigs[agentId], baseOrigin, hostName, pageUrl);
    }
    return;
  }
  window.__cadenceWidgetsLoaded[agentId] = true;

  var configUrl = baseOrigin + '/api/widget/' + encodeURIComponent(agentId) + '/config?host=' + encodeURIComponent(hostName);

  fetch(configUrl, { method: 'GET', mode: 'cors' })
    .then(function (res) {
      if (!res.ok) return null;
      return res.json();
    })
    .then(function (data) {
      if (!data || !data.widget) return;
      window.__cadenceWidgetConfigs[agentId] = data.widget;
      renderInlineContainers(data.widget, baseOrigin, hostName, pageUrl);
      if (!hideBubble) {
        renderFloatingWidget(data.widget, baseOrigin, hostName, pageUrl);
      }
    })
    .catch(function () {});

${SHARED_WIDGET_RUNTIME_JS}
})();`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=60',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
