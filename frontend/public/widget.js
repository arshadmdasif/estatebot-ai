(function () {
  if (window.__estateBotWidgetLoaded) return;
  window.__estateBotWidgetLoaded = true;

  var scriptTag = document.currentScript;
  var origin =
    (scriptTag && scriptTag.getAttribute('data-widget-origin')) ||
    (scriptTag && scriptTag.src ? new URL(scriptTag.src).origin : window.location.origin);

  var container = document.createElement('div');
  container.id = 'estatebot-widget-root';
  container.style.position = 'fixed';
  container.style.bottom = '20px';
  container.style.right = '20px';
  container.style.zIndex = '999999';
  container.style.fontFamily = 'Inter, system-ui, sans-serif';

  var iframeWrapper = document.createElement('div');
  iframeWrapper.style.display = 'none';
  iframeWrapper.style.width = '390px';
  iframeWrapper.style.maxWidth = 'calc(100vw - 32px)';
  iframeWrapper.style.height = '560px';
  iframeWrapper.style.maxHeight = 'calc(100vh - 100px)';
  iframeWrapper.style.marginBottom = '12px';
  iframeWrapper.style.borderRadius = '16px';
  iframeWrapper.style.overflow = 'hidden';
  iframeWrapper.style.boxShadow = '0 20px 45px rgba(15, 23, 42, 0.25)';
  iframeWrapper.style.border = '1px solid #e2e8f0';
  iframeWrapper.style.background = '#ffffff';

  var iframe = document.createElement('iframe');
  iframe.src = origin.replace(/\/$/, '') + '/widget';
  iframe.title = 'EstateBot AI Chat Widget';
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = '0';
  iframeWrapper.appendChild(iframe);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Open EstateBot AI Assistant');
  btn.style.width = '56px';
  btn.style.height = '56px';
  btn.style.borderRadius = '9999px';
  btn.style.background = '#059669';
  btn.style.color = '#ffffff';
  btn.style.border = 'none';
  btn.style.cursor = 'pointer';
  btn.style.display = 'flex';
  btn.style.alignItems = 'center';
  btn.style.justifyContent = 'center';
  btn.style.marginLeft = 'auto';
  btn.style.boxShadow = '0 10px 25px rgba(5, 150, 105, 0.35)';
  btn.innerHTML =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';

  var open = false;
  btn.addEventListener('click', function () {
    open = !open;
    iframeWrapper.style.display = open ? 'block' : 'none';
  });

  container.appendChild(iframeWrapper);
  container.appendChild(btn);
  document.body.appendChild(container);
})();
