export const SHARED_WIDGET_RUNTIME_JS = String.raw`
  function sanitizeColor(raw, fallback) {
    if (typeof raw === 'string') {
      var trimmed = raw.trim();
      if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
      if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(trimmed)) {
        return trimmed;
      }
    }
    return fallback;
  }

  function numOr(val, fallback) {
    return typeof val === 'number' && isFinite(val) ? val : fallback;
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  var ICON_SIZE_MAP = {
    SMALL: 48,
    MEDIUM: 56,
    LARGE: 64,
    XL: 72,
    '2XL': 80,
    '3XL': 96,
    '4XL': 128,
    '5XL': 156,
  };

  function buildCloseSvg() {
    return (
      '<div style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;z-index:2147483646;border-radius:9999px;background-color:transparent;margin:0px;">' +
      '<svg id="closeIcon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;flex-shrink:0;">' +
      '<path d="M19.5 8.25l-7.5 7.5-7.5-7.5"></path>' +
      '</svg>' +
      '</div>'
    );
  }

  function whenDomReady(fn) {
    if (document.body) {
      fn();
      return;
    }
    document.addEventListener('DOMContentLoaded', fn, { once: true });
  }

  function renderInlineContainers(cfg, baseOrigin, hostName, pageUrl) {
    var agentId = cfg.id;
    var agentName = (cfg.name || 'Cadence Chatbot').trim();
    whenDomReady(function () {
      var selector = '.cadence-chat-widget[data-chatbot-id="' + agentId + '"]';
      var containers = document.querySelectorAll(selector);
      if (!containers.length) {
        containers = document.querySelectorAll('.cadence-chat-widget:not([data-chatbot-id])');
      }
      for (var i = 0; i < containers.length; i++) {
        var container = containers[i];
        if (container.getAttribute('data-cadence-mounted') === 'true') continue;
        container.setAttribute('data-cadence-mounted', 'true');
        var iframe = document.createElement('iframe');
        iframe.src =
          baseOrigin +
          '/embed/widget/' +
          encodeURIComponent(agentId) +
          '?host=' +
          encodeURIComponent(hostName) +
          '&page=' +
          encodeURIComponent(pageUrl);
        iframe.title = agentName + ' - Powered by Cadence';
        iframe.setAttribute('allow', 'microphone; autoplay; clipboard-write');
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = 'none';
        iframe.style.display = 'block';
        iframe.style.background = 'transparent';
        container.innerHTML = '';
        container.appendChild(iframe);
      }
    });
  }

  function renderFloatingWidget(cfg, baseOrigin, hostName, pageUrl) {
    var agentId = cfg.id;
    if (document.getElementById('cadence-widget-root-' + agentId)) return;
    var wc = cfg.widgetConfig && typeof cfg.widgetConfig === 'object' ? cfg.widgetConfig : {};

    var primaryColor = sanitizeColor(wc.brandColor, sanitizeColor(cfg.accentColor, '#000000'));
    var textColor = sanitizeColor(wc.brandTextColor, '#FFFFFF');
    var iconBgColor = sanitizeColor(wc.iconBackgroundColor, primaryColor);
    var iconBgTransparent = Boolean(wc.iconBackgroundTransparent);
    var DEFAULT_BUBBLE_ICON_SRC =
      'https://backend.chatbase.co/storage/v1/object/public/chat-icons/321eb88c-aefe-4a8d-b954-86a1e0e31f21/sOPP2YnPFq7HwIOoWV3qt.gif';
    var isDark = Boolean(wc.enableDarkMode || cfg.widgetTheme === 'dark');

    var isLeft = wc.iconPosition ? wc.iconPosition === 'LEFT' : cfg.widgetPosition === 'bottom-left';
    var iconShape = wc.iconShape === 'SQUARE' ? 'SQUARE' : 'CIRCLE';
    var baseIconPx = ICON_SIZE_MAP[wc.iconSize || 'SMALL'] || 48;
    var borderRadiusValue = iconShape === 'CIRCLE' ? '9999px' : '16px';
    var heightPercent = clamp(numOr(wc.height, 85), 40, 100);

    var desktopBottom = Math.max(8, numOr(wc.distanceFromBottom, 16));
    var mobileBottom = Math.max(8, numOr(wc.distanceFromBottomInMobile, desktopBottom));
    var desktopHorizontal = Math.max(8, numOr(wc.horizontalDistance, 16));
    var mobileHorizontal = Math.max(8, numOr(wc.horizontalDistanceInMobile, desktopHorizontal));

    var welcomeMessage = (cfg.welcomeMessage || 'Hello! How can I assist you today?').trim();
    var tooltipText = (wc.tooltip || welcomeMessage).trim();
    var hideTooltip = Boolean(wc.hideTooltip);
    var agentName = (cfg.name || 'Cadence Chatbot').trim();

    var isOpen = false;
    var isExpanded = false;
    var tooltipDismissed = false;
    var userInteracted = false;
    var iframeEl = null;

    var root = document.createElement('div');
    root.id = 'cadence-widget-root-' + agentId;
    root.setAttribute('data-cadence-widget', agentId);
    root.style.position = 'fixed';
    root.style.zIndex = '2147483000';
    root.style.fontFamily =
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

    // Popup Window Container (anchored cleanly above launcher, matching FloatingChatbotLauncher)
    var popup = document.createElement('div');
    popup.id = 'cadence-widget-popup-' + agentId;
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-label', agentName + ' chatbot');
    popup.setAttribute('aria-hidden', 'true');
    popup.style.position = 'fixed';
    popup.style.zIndex = '2147483001';
    popup.style.display = 'none';
    popup.style.flexDirection = 'column';
    popup.style.overflow = 'hidden';
    popup.style.borderRadius = '16px';
    popup.style.border = isDark ? '1px solid #1f2937' : '1px solid #e5e7eb';
    popup.style.background = isDark ? '#111827' : '#ffffff';
    popup.style.boxShadow = '0 24px 56px -12px rgba(15, 23, 42, 0.24)';
    popup.style.opacity = '0';
    popup.style.transform = 'translateY(8px)';
    popup.style.transition =
      'opacity 100ms ease, transform 100ms ease, width 150ms ease, height 150ms ease';

    // Tooltip Bubble Above Launcher
    var tooltipWrap = null;
    if (!hideTooltip && tooltipText) {
      tooltipWrap = document.createElement('div');
      tooltipWrap.id = 'cadence-widget-tooltip-' + agentId;
      tooltipWrap.className = 'sitegpt-tooltip tooltip-wrapper' + (isDark ? ' dark' : '');
      tooltipWrap.style.position = 'fixed';
      tooltipWrap.style.zIndex = '2147483000';
      tooltipWrap.style.display = 'block';
      tooltipWrap.style.width = 'fit-content';
      tooltipWrap.style.cursor = 'pointer';
      tooltipWrap.style.fontFamily = root.style.fontFamily;

      var tooltipGroup = document.createElement('div');
      tooltipGroup.className = 'group';
      tooltipGroup.style.position = 'relative';
      tooltipGroup.style.width = 'fit-content';
      tooltipGroup.style.maxWidth = '100%';

      var tooltipBtn = document.createElement('div');
      tooltipBtn.className = 'chtl-hovering-message-container tooltip-text';
      tooltipBtn.setAttribute('role', 'button');
      tooltipBtn.setAttribute('tabindex', '0');
      tooltipBtn.style.cursor = 'pointer';
      tooltipBtn.style.padding = '10px 15px';
      tooltipBtn.style.position = 'relative';
      tooltipBtn.style.borderRadius = '10px';
      tooltipBtn.style.width = 'fit-content';
      tooltipBtn.style.maxWidth = '100%';
      tooltipBtn.style.whiteSpace = 'pre-wrap';
      tooltipBtn.style.wordBreak = 'break-word';
      tooltipBtn.style.boxSizing = 'border-box';
      tooltipBtn.style.backgroundColor = isDark ? 'rgb(24, 24, 27)' : 'rgb(255, 255, 255)';
      tooltipBtn.style.fontSize = '15px';
      tooltipBtn.style.lineHeight = '1.4';
      tooltipBtn.style.fontWeight = '400';
      tooltipBtn.style.color = isDark ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)';
      tooltipBtn.style.border = isDark
        ? '1px solid rgba(255, 255, 255, 0.15)'
        : '1px solid rgb(230, 233, 238)';
      tooltipBtn.style.boxShadow = isDark
        ? 'rgba(0, 0, 0, 0.3) -2px 0px 10px'
        : 'rgba(0, 0, 0, 0.05) -2px 0px 10px';

      var tooltipParagraph = document.createElement('p');
      tooltipParagraph.textContent = tooltipText;
      tooltipParagraph.style.margin = '0';
      tooltipParagraph.style.padding = '0';
      tooltipBtn.appendChild(tooltipParagraph);

      var tooltipCone = document.createElement('div');
      tooltipCone.setAttribute('aria-hidden', 'true');
      tooltipCone.style.position = 'absolute';
      tooltipCone.style.bottom = '-5px';
      tooltipCone.style[isLeft ? 'left' : 'right'] = '22px';
      tooltipCone.style.width = '11px';
      tooltipCone.style.height = '11px';
      tooltipCone.style.transform = 'rotate(45deg)';
      tooltipCone.style.backgroundColor = isDark ? 'rgb(24, 24, 27)' : 'rgb(255, 255, 255)';
      tooltipCone.style.borderRight = isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgb(230, 233, 238)';
      tooltipCone.style.borderBottom = isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgb(230, 233, 238)';
      tooltipBtn.appendChild(tooltipCone);

      tooltipBtn.addEventListener('click', function () {
        userInteracted = true;
        openPanel();
      });
      tooltipBtn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          userInteracted = true;
          openPanel();
        }
      });

      var tooltipCloseBtn = document.createElement('button');
      tooltipCloseBtn.type = 'button';
      tooltipCloseBtn.className = 'tooltip-close-btn';
      tooltipCloseBtn.setAttribute('aria-label', 'Close tooltip');
      tooltipCloseBtn.innerHTML =
        '<svg aria-hidden="true" class="close-icon" width="12" height="12" viewBox="0 0 20 20" fill="currentColor" style="width:12px;height:12px;display:block;">' +
        '<path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path>' +
        '</svg>';
      tooltipCloseBtn.style.position = 'absolute';
      tooltipCloseBtn.style.right = '-6px';
      tooltipCloseBtn.style.top = '-6px';
      tooltipCloseBtn.style.display = 'inline-flex';
      tooltipCloseBtn.style.width = '20px';
      tooltipCloseBtn.style.height = '20px';
      tooltipCloseBtn.style.alignItems = 'center';
      tooltipCloseBtn.style.justifyContent = 'center';
      tooltipCloseBtn.style.borderRadius = '9999px';
      tooltipCloseBtn.style.border = 'none';
      tooltipCloseBtn.style.padding = '0';
      tooltipCloseBtn.style.background = 'rgba(24, 24, 27, 0.85)';
      tooltipCloseBtn.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.16)';
      tooltipCloseBtn.style.color = '#ffffff';
      tooltipCloseBtn.style.opacity = '0';
      tooltipCloseBtn.style.pointerEvents = 'none';
      tooltipCloseBtn.style.transition = 'all 100ms';
      tooltipCloseBtn.style.cursor = 'pointer';
      tooltipCloseBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        tooltipDismissed = true;
        syncTooltipVisibility();
      });

      tooltipGroup.addEventListener('mouseenter', function () {
        tooltipCloseBtn.style.opacity = '1';
        tooltipCloseBtn.style.pointerEvents = 'auto';
      });
      tooltipGroup.addEventListener('mouseleave', function () {
        tooltipCloseBtn.style.opacity = '0';
        tooltipCloseBtn.style.pointerEvents = 'none';
      });
      tooltipGroup.addEventListener('focusin', function () {
        tooltipCloseBtn.style.opacity = '1';
        tooltipCloseBtn.style.pointerEvents = 'auto';
      });
      tooltipGroup.addEventListener('focusout', function () {
        tooltipCloseBtn.style.opacity = '0';
        tooltipCloseBtn.style.pointerEvents = 'none';
      });

      tooltipGroup.appendChild(tooltipBtn);
      tooltipGroup.appendChild(tooltipCloseBtn);
      tooltipWrap.appendChild(tooltipGroup);
    }

    // Launcher Button (Matches FloatingChatbotLauncher)
    var button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Open ' + agentName);
    button.style.position = 'fixed';
    button.style.zIndex = '2147483000';
    button.style.display = 'flex';
    button.style.alignItems = 'center';
    button.style.justifyContent = 'center';
    button.style.border = 'none';
    button.style.padding = '0';
    button.style.borderRadius = borderRadiusValue;
    button.style.overflow = 'hidden';
    button.style.color = textColor;
    button.style.cursor = 'pointer';
    button.style.outline = 'none';
    button.style.webkitTapHighlightColor = 'transparent';
    button.style.transition = 'transform 150ms ease, background-color 150ms ease, box-shadow 150ms ease';

    function getViewportState() {
      var isMobile = window.innerWidth < 640;
      var bottomOffset = isMobile ? mobileBottom : desktopBottom;
      var horizontalOffset = isMobile ? mobileHorizontal : desktopHorizontal;
      var renderedIconPx = isMobile ? Math.min(72, Math.max(44, baseIconPx)) : baseIconPx;
      return {
        isMobile: isMobile,
        bottomOffset: bottomOffset,
        horizontalOffset: horizontalOffset,
        renderedIconPx: renderedIconPx,
      };
    }

    var lastRenderedState = '';
    function syncButtonAppearance() {
      var showBg = isOpen || !iconBgTransparent;
      button.style.backgroundColor = showBg ? iconBgColor : 'transparent';
      button.style.color = iconBgTransparent && !isOpen ? primaryColor : textColor;
      button.style.boxShadow = showBg
        ? '0 10px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
        : 'none';

      var targetState = isOpen ? 'open' : 'bubble';
      if (lastRenderedState !== targetState) {
        lastRenderedState = targetState;
        if (isOpen) {
          button.innerHTML = buildCloseSvg();
        } else {
          button.innerHTML = '';
          var imgWrapper = document.createElement('div');
          imgWrapper.style.display = 'flex';
          imgWrapper.style.alignItems = 'center';
          imgWrapper.style.justifyContent = 'center';
          imgWrapper.style.width = '100%';
          imgWrapper.style.height = '100%';
          imgWrapper.style.zIndex = '2147483646';
          imgWrapper.style.borderRadius = 'inherit';
          imgWrapper.style.overflow = 'hidden';
          imgWrapper.style.backgroundColor = 'transparent';
          imgWrapper.style.margin = '0px';

          var img = document.createElement('img');
          img.src = DEFAULT_BUBBLE_ICON_SRC;
          img.alt = 'Chatbase AI Agent';
          img.style.width = '100%';
          img.style.height = '100%';
          img.style.borderRadius = 'inherit';
          img.style.objectFit = 'cover';
          img.style.display = 'block';
          imgWrapper.appendChild(img);
          button.appendChild(imgWrapper);
        }
      }

      if (isOpen) {
        button.setAttribute('aria-expanded', 'true');
        button.setAttribute('aria-label', 'Close ' + agentName);
      } else {
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', 'Open ' + agentName);
      }
    }

    function syncTooltipVisibility() {
      if (!tooltipWrap) return;
      tooltipWrap.style.display = !isOpen && !tooltipDismissed ? 'block' : 'none';
    }

    function syncLayout() {
      var vp = getViewportState();
      var sideProp = isLeft ? 'left' : 'right';
      var clearSideProp = isLeft ? 'right' : 'left';
      var windowBottomOffset = vp.bottomOffset + vp.renderedIconPx + 14;

      button.style.display = isOpen && vp.isMobile ? 'none' : 'flex';
      button.style.bottom = vp.bottomOffset + 'px';
      button.style[sideProp] = vp.horizontalOffset + 'px';
      button.style[clearSideProp] = 'auto';
      button.style.width = vp.renderedIconPx + 'px';
      button.style.height = vp.renderedIconPx + 'px';
      syncButtonAppearance();

      if (tooltipWrap) {
        tooltipWrap.style.bottom = vp.bottomOffset + vp.renderedIconPx + 12 + 'px';
        tooltipWrap.style[sideProp] = vp.horizontalOffset + 'px';
        tooltipWrap.style[clearSideProp] = 'auto';
        tooltipWrap.style.maxWidth = 'min(384px, calc(100vw - ' + (vp.horizontalOffset * 2) + 'px))';
        syncTooltipVisibility();
      }

      if (vp.isMobile) {
        popup.style.top = '0';
        popup.style.bottom = '0';
        popup.style.left = '0';
        popup.style.right = '0';
        popup.style.width = '100%';
        popup.style.height = '100dvh';
        popup.style.maxHeight = '100dvh';
        popup.style.borderRadius = '0';
        popup.style.border = 'none';
      } else {
        popup.style.top = 'auto';
        popup.style.bottom = windowBottomOffset + 'px';
        popup.style[sideProp] = vp.horizontalOffset + 'px';
        popup.style[clearSideProp] = 'auto';
        var targetWidth = isExpanded ? 520 : 395;
        popup.style.width = Math.min(targetWidth, Math.max(280, window.innerWidth - vp.horizontalOffset * 2)) + 'px';
        popup.style.maxHeight = 'calc(100dvh - ' + (windowBottomOffset + 20) + 'px)';
        popup.style.height = isExpanded
          ? 'calc(100dvh - ' + (windowBottomOffset + 24) + 'px)'
          : heightPercent + 'dvh';
        popup.style.borderRadius = '16px';
        popup.style.border = isDark ? '1px solid #1f2937' : '1px solid #e5e7eb';
      }
    }

    function openPanel() {
      if (!iframeEl) {
        iframeEl = document.createElement('iframe');
        iframeEl.src =
          baseOrigin +
          '/embed/widget/' +
          encodeURIComponent(agentId) +
          '?host=' +
          encodeURIComponent(hostName) +
          '&page=' +
          encodeURIComponent(pageUrl);
        iframeEl.title = agentName + ' - Powered by Cadence';
        iframeEl.setAttribute('allow', 'microphone; autoplay; clipboard-write');
        iframeEl.style.width = '100%';
        iframeEl.style.height = '100%';
        iframeEl.style.border = 'none';
        iframeEl.style.display = 'block';
        iframeEl.style.background = 'transparent';
        popup.appendChild(iframeEl);
      }
      isOpen = true;
      popup.style.display = 'flex';
      popup.setAttribute('aria-hidden', 'false');
      syncLayout();
      window.requestAnimationFrame(function () {
        popup.style.opacity = '1';
        popup.style.transform = 'translateY(0)';
      });
    }

    function closePanel() {
      isOpen = false;
      popup.setAttribute('aria-hidden', 'true');
      popup.style.opacity = '0';
      popup.style.transform = 'translateY(8px)';
      syncLayout();
      window.setTimeout(function () {
        if (!isOpen) popup.style.display = 'none';
      }, 110);
    }

    button.addEventListener('click', function () {
      userInteracted = true;
      if (isOpen) {
        closePanel();
      } else {
        openPanel();
      }
    });

    button.addEventListener('mouseenter', function () {
      button.style.transform = 'scale(1.05)';
    });

    button.addEventListener('mouseleave', function () {
      button.style.transform = 'scale(1)';
    });

    window.addEventListener('resize', syncLayout);

    window.addEventListener('message', function (ev) {
      if (!ev || !ev.data || ev.data.agentId !== agentId) return;
      if (ev.origin && ev.origin !== baseOrigin) return;
      if (ev.data.type === 'cadence-widget-close') {
        closePanel();
      } else if (ev.data.type === 'cadence-widget-expand') {
        isExpanded = Boolean(ev.data.expanded);
        syncLayout();
      }
    });

    syncLayout();
    root.appendChild(popup);
    if (tooltipWrap) {
      root.appendChild(tooltipWrap);
    }
    root.appendChild(button);
    whenDomReady(function () {
      if (document.getElementById(root.id)) return;
      document.body.appendChild(root);
    });

    // Auto-Open Delay Handling
    var isMobileNow = window.innerWidth < 640;
    var autoOpenMode = isMobileNow
      ? wc.autoOpenChatWindowInMobile
      : wc.autoOpenChatWindowInDesktop;
    if (autoOpenMode === 'ALWAYS_OPEN_WITH_DELAY') {
      var delaySec = Math.max(
        0,
        numOr(
          isMobileNow
            ? wc.autoOpenChatWindowDelayInMobile
            : wc.autoOpenChatWindowDelayInDesktop,
          5
        )
      );
      window.setTimeout(function () {
        if (!userInteracted && !isOpen) {
          openPanel();
        }
      }, delaySec * 1000);
    }
  }
`;

export function buildAgentWidgetScript({
  agentId,
  baseOrigin,
  hideBubble,
}: {
  agentId: string;
  baseOrigin: string;
  hideBubble: boolean;
}): string {
  const normalizedOrigin = baseOrigin.replace(/\/$/, '');
  return `(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var agentId = ${JSON.stringify(agentId)};
  var baseOrigin = ${JSON.stringify(normalizedOrigin)};
  var hideBubble = ${JSON.stringify(hideBubble)};

  window.$cadence = window.$cadence || [];
  window.__cadenceWidgetsLoaded = window.__cadenceWidgetsLoaded || {};
  window.__cadenceWidgetConfigs = window.__cadenceWidgetConfigs || {};
  var hostName = window.location.hostname || '';
  var pageUrl = window.location.href || '';

  if (window.__cadenceWidgetsLoaded[agentId]) {
    var cached = window.__cadenceWidgetConfigs[agentId];
    if (cached) {
      renderInlineContainers(cached, baseOrigin, hostName, pageUrl);
      if (!hideBubble && !document.getElementById('cadence-widget-root-' + agentId)) {
        renderFloatingWidget(cached, baseOrigin, hostName, pageUrl);
      }
      return;
    }
  }
  window.__cadenceWidgetsLoaded[agentId] = true;

  var configUrl = baseOrigin + '/api/widget/' + encodeURIComponent(agentId) + '/config?host=' + encodeURIComponent(hostName);

  fetch(configUrl, { method: 'GET', mode: 'cors' })
    .then(function (res) {
      if (!res.ok) {
        window.__cadenceWidgetsLoaded[agentId] = false;
        return null;
      }
      return res.json();
    })
    .then(function (data) {
      if (!data || !data.widget) {
        window.__cadenceWidgetsLoaded[agentId] = false;
        return;
      }
      window.__cadenceWidgetConfigs[agentId] = data.widget;
      renderInlineContainers(data.widget, baseOrigin, hostName, pageUrl);
      if (!hideBubble) {
        renderFloatingWidget(data.widget, baseOrigin, hostName, pageUrl);
      }
    })
    .catch(function () {
      window.__cadenceWidgetsLoaded[agentId] = false;
    });

${SHARED_WIDGET_RUNTIME_JS}
})();`;
}

export function buildUniversalWidgetScript({
  defaultOrigin,
}: {
  defaultOrigin: string;
}): string {
  const normalizedOrigin = defaultOrigin.replace(/\/$/, '');
  return `(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function findWidgetScripts() {
    var list = [];
    if (document.currentScript && document.currentScript.getAttribute('data-chatbot-id')) {
      list.push(document.currentScript);
      return list;
    }
    var scripts = document.querySelectorAll('script[data-chatbot-id]');
    for (var i = 0; i < scripts.length; i++) {
      if ((scripts[i].getAttribute('src') || '').indexOf('/widget.js') !== -1) {
        list.push(scripts[i]);
      }
    }
    return list;
  }

  function mountWidget(scriptEl) {
    var agentId = (scriptEl.getAttribute('data-chatbot-id') || '').trim();
    if (!agentId || !/^[a-zA-Z0-9_-]{1,128}$/.test(agentId)) return;

    var baseOrigin = '';
    var hideBubble = false;
    var overrideOrigin = (scriptEl.getAttribute('data-cadence-origin') || '').trim();
    try {
      var parsedSrc = new URL(scriptEl.src, window.location.href);
      baseOrigin = overrideOrigin ? overrideOrigin.replace(/\\/$/, '') : ${JSON.stringify(normalizedOrigin)} || parsedSrc.origin;
      hideBubble = parsedSrc.searchParams.get('hideBubble') === 'true';
    } catch (e) {
      baseOrigin = overrideOrigin ? overrideOrigin.replace(/\\/$/, '') : ${JSON.stringify(normalizedOrigin)};
    }

    var hostName = window.location.hostname || '';
    var pageUrl = window.location.href || '';

    window.__cadenceWidgetsLoaded = window.__cadenceWidgetsLoaded || {};
    window.__cadenceWidgetConfigs = window.__cadenceWidgetConfigs || {};

    if (window.__cadenceWidgetsLoaded[agentId]) {
      var cached = window.__cadenceWidgetConfigs[agentId];
      if (cached) {
        renderInlineContainers(cached, baseOrigin, hostName, pageUrl);
        if (!hideBubble && !document.getElementById('cadence-widget-root-' + agentId)) {
          renderFloatingWidget(cached, baseOrigin, hostName, pageUrl);
        }
        return;
      }
    }
    window.__cadenceWidgetsLoaded[agentId] = true;

    var configUrl =
      baseOrigin +
      '/api/widget/' +
      encodeURIComponent(agentId) +
      '/config?host=' +
      encodeURIComponent(hostName);

    fetch(configUrl, { method: 'GET', mode: 'cors' })
      .then(function (res) {
        if (!res.ok) {
          window.__cadenceWidgetsLoaded[agentId] = false;
          return null;
        }
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.widget) {
          window.__cadenceWidgetsLoaded[agentId] = false;
          return;
        }
        window.__cadenceWidgetConfigs[agentId] = data.widget;
        renderInlineContainers(data.widget, baseOrigin, hostName, pageUrl);
        if (!hideBubble) {
          renderFloatingWidget(data.widget, baseOrigin, hostName, pageUrl);
        }
      })
      .catch(function () {
        window.__cadenceWidgetsLoaded[agentId] = false;
      });
  }

${SHARED_WIDGET_RUNTIME_JS}

  function init() {
    var scripts = findWidgetScripts();
    for (var i = 0; i < scripts.length; i++) {
      mountWidget(scripts[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();`;
}
