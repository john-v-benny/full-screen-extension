// content.js
(function() {
  'use strict';
  
  // Check if extension context is still valid
  if (!chrome.runtime || !chrome.runtime.getURL) {
    console.warn('Extension context invalidated, aborting content script');
    return;
  }
  
  // Inject the monitoring script into the page context
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('injected.js');
  script.onload = function() {
    this.remove();
  };
  script.onerror = function() {
    console.error('Failed to load injected script');
    this.remove();
  };
  (document.head || document.documentElement).appendChild(script);
  
  // Listen for messages from injected script
  window.addEventListener('message', function(event) {
    if (event.source !== window || !event.data.type) return;
    
    switch (event.data.type) {
      case 'FULLSCREEN_CHANGE':
        try {
          chrome.runtime.sendMessage({
            action: 'fullscreen_change',
            isFullscreen: event.data.isFullscreen
          });
        } catch (error) {
          console.warn('Extension context invalidated, ignoring message:', error);
        }
        break;
        
      case 'VISIBILITY_CHANGE':
        try {
          chrome.runtime.sendMessage({
            action: 'visibility_change',
            isVisible: event.data.isVisible
          });
        } catch (error) {
          console.warn('Extension context invalidated, ignoring message:', error);
        }
        break;
    }
  });
  
  // Additional content script monitoring
  let isMonitoring = false;
  
  // Initialize monitoring state
  try {
    chrome.runtime.sendMessage({ action: 'get_violations' }, (response) => {
      if (chrome.runtime.lastError) {
        console.warn('Extension context invalidated during initialization:', chrome.runtime.lastError);
        return;
      }
      if (response && response.isMonitoring) {
        isMonitoring = true;
        window.postMessage({ type: 'START_MONITORING' }, '*');
      }
    });
  } catch (error) {
    console.warn('Failed to initialize monitoring state:', error);
  }
  
  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'violation_detected') {
      console.warn('Competition violation detected:', request.violation);
      // You could show a warning to the user here
    } else if (request.action === 'request_fullscreen') {
      // Send message to injected script to request fullscreen with a small delay
      setTimeout(() => {
        window.postMessage({ type: 'REQUEST_FULLSCREEN' }, '*');
      }, 100);
      sendResponse({ success: true });
    } else if (request.action === 'start_monitoring') {
      isMonitoring = true;
      // Notify injected script that monitoring has started with a small delay
      setTimeout(() => {
        window.postMessage({ type: 'START_MONITORING' }, '*');
      }, 100);
      sendResponse({ success: true });
    } else if (request.action === 'stop_monitoring') {
      isMonitoring = false;
      // Notify injected script that monitoring has stopped
      window.postMessage({ type: 'STOP_MONITORING' }, '*');
      sendResponse({ success: true });
    }
  });
  
  // Monitor page unload (potential navigation away)
  window.addEventListener('beforeunload', function() {
    if (isMonitoring) {
      try {
        chrome.runtime.sendMessage({
          action: 'page_unload',
          url: window.location.href,
          timestamp: Date.now()
        });
      } catch (error) {
        console.warn('Extension context invalidated during page unload:', error);
      }
    }
  });
})();