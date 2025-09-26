let violations = [];
let isMonitoring = false;
let currentTabId = null;

// Listen for tab activation changes
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  if (!isMonitoring) return;
  
  const violation = {
    type: 'TAB_SWITCH',
    timestamp: Date.now(),
    fromTab: currentTabId,
    toTab: activeInfo.tabId,
    details: 'User switched to a different tab'
  };
  
  violations.push(violation);
  currentTabId = activeInfo.tabId;
  
  // Store violations
  await chrome.storage.local.set({ violations });
  
  // Send to content script if needed
  try {
    await chrome.tabs.sendMessage(activeInfo.tabId, {
      action: 'violation_detected',
      violation
    });
  } catch (e) {
    // Tab might not have content script loaded
  }
});

// Listen for window focus changes
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (!isMonitoring || windowId === chrome.windows.WINDOW_ID_NONE) return;
  
  const violation = {
    type: 'WINDOW_FOCUS_CHANGE',
    timestamp: Date.now(),
    windowId,
    details: 'Browser window focus changed'
  };
  
  violations.push(violation);
  await chrome.storage.local.set({ violations });
});

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
  switch (request.action) {
    case 'start_monitoring':
      isMonitoring = true;
      violations = [];
      currentTabId = sender.tab?.id;
      await chrome.storage.local.set({ 
        isMonitoring: true, 
        violations: [],
        startTime: Date.now()
      });
      sendResponse({ success: true });
      break;
      
    case 'stop_monitoring':
      isMonitoring = false;
      await chrome.storage.local.set({ isMonitoring: false });
      sendResponse({ success: true });
      break;
      
    case 'get_violations':
      sendResponse({ violations, isMonitoring });
      break;
      
    case 'fullscreen_change':
      if (!isMonitoring) break;
      
      const fullscreenViolation = {
        type: 'FULLSCREEN_TOGGLE',
        timestamp: Date.now(),
        isFullscreen: request.isFullscreen,
        details: request.isFullscreen ? 'Entered fullscreen' : 'Exited fullscreen'
      };
      
      violations.push(fullscreenViolation);
      await chrome.storage.local.set({ violations });
      break;
      
    case 'visibility_change':
      if (!isMonitoring) break;
      
      const visibilityViolation = {
        type: 'TAB_VISIBILITY_CHANGE',
        timestamp: Date.now(),
        isVisible: request.isVisible,
        details: request.isVisible ? 'Tab became visible' : 'Tab became hidden'
      };
      
      violations.push(visibilityViolation);
      await chrome.storage.local.set({ violations });
      break;
  }
});