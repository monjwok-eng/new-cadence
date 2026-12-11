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

  function sanitizeImageSrc(raw) {
    if (typeof raw !== 'string') return '';
    var trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return '';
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

  function buildCadenceLogoSvg() {
    return (
      '<div style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;z-index:2147483646;border-radius:9999px;background-color:transparent;margin:0px;">' +
      '<svg width="52%" height="52%" viewBox="0 0 32 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:block;flex-shrink:0;">' +
      '<path d="M5 12.5C5 6.5 11 3.5 19.5 3.5C24.5 3.5 27.5 6 27.5 9.2C27.5 12.1 24.2 13.8 19.5 13.8C14.2 13.8 10.2 12.2 6.2 14.2C5.4 14.6 5 13.8 5 12.5Z" fill="currentColor"></path>' +
      '<path d="M27 15.5C27 21.5 21 24.5 12.5 24.5C7.5 24.5 4.5 22 4.5 18.8C4.5 15.9 7.8 14.2 12.5 14.2C17.8 14.2 21.8 15.8 25.8 13.8C26.6 13.4 27 14.2 27 15.5Z" fill="currentColor"></path>' +
      '</svg>' +
      '</div>'
    );
  }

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
    var wc = cfg.widgetConfig && typeof cfg.widgetConfig === 'object' ? cfg.widgetConfig : {};

    var primaryColor = sanitizeColor(wc.brandColor, sanitizeColor(cfg.accentColor, '#000000'));
    var textColor = sanitizeColor(wc.brandTextColor, '#FFFFFF');
    var iconBgColor = sanitizeColor(wc.iconBackgroundColor, primaryColor);
    var iconBgTransparent = Boolean(wc.iconBackgroundTransparent);
    var bubbleIconSrc = sanitizeImageSrc(wc.bubbleIconSrc || wc.customIconSrc);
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
    popup.style.transform = 'translateY(12px) scale(0.96)';
    popup.style.transition =
      'opacity 180ms cubic-bezier(0.16, 1, 0.3, 1), transform 180ms cubic-bezier(0.16, 1, 0.3, 1), width 200ms ease, height 200ms ease';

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
    button.title = 'Chat with ' + agentName;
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

      var targetState = isOpen ? 'open' : (bubbleIconSrc ? 'custom' : 'logo');
      if (lastRenderedState !== targetState) {
        lastRenderedState = targetState;
        if (isOpen) {
          button.innerHTML = buildCloseSvg();
        } else if (bubbleIconSrc) {
          button.innerHTML = '';
          var img = document.createElement('img');
          img.src = bubbleIconSrc;
          img.alt = agentName;
          img.style.width = '100%';
          img.style.height = '100%';
          img.style.objectFit = 'cover';
          img.style.display = 'block';
          img.style.borderRadius = borderRadiusValue;
          button.appendChild(img);
        } else {
          button.innerHTML = buildCadenceLogoSvg();
        }
      }

      if (isOpen) {
        button.setAttribute('aria-expanded', 'true');
        button.setAttribute('aria-label', 'Close ' + agentName);
        button.title = 'Close ' + agentName;
      } else {
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', 'Open ' + agentName);
        button.title = 'Chat with ' + agentName;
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
        popup.style.transform = 'translateY(0) scale(1)';
      });
    }

    function closePanel() {
      isOpen = false;
      popup.setAttribute('aria-hidden', 'true');
      popup.style.opacity = '0';
      popup.style.transform = 'translateY(12px) scale(0.96)';
      syncLayout();
      window.setTimeout(function () {
        if (!isOpen) popup.style.display = 'none';
      }, 190);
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
