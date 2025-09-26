// injected.js
(function() {
  'use strict';
  
  let isFullscreen = false;
  let isVisible = !document.hidden;
  let isMonitoringActive = false;
  let warningOverlay = null;
  let freezeOverlay = null;
  
  // Debug logging
  function debugLog(message) {
    console.log('[VIOLATION MONITOR]', message);
  }
  
  // Force fullscreen
  function forceFullscreen() {
    debugLog('Forcing fullscreen...');
    const element = document.documentElement;
    
    if (!document.fullscreenElement) {
      if (element.requestFullscreen) {
        element.requestFullscreen().catch(e => debugLog('Fullscreen failed:', e));
      } else if (element.webkitRequestFullscreen) {
        element.webkitRequestFullscreen();
      } else if (element.mozRequestFullScreen) {
        element.mozRequestFullScreen();
      } else if (element.msRequestFullscreen) {
        element.msRequestFullscreen();
      }
    }
  }
  
  // Create warning overlay
  function createWarningOverlay() {
    debugLog('Creating warning overlay...');
    
    // Remove existing overlays
    const existing = document.getElementById('violation-warning');
    if (existing) existing.remove();
    const existingFreeze = document.getElementById('violation-freeze');
    if (existingFreeze) existingFreeze.remove();
    
    // Create warning overlay
    warningOverlay = document.createElement('div');
    warningOverlay.id = 'violation-warning';
    warningOverlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:linear-gradient(45deg,#ff0000,#ff4444,#ff0000);color:white;display:none;flex-direction:column;justify-content:center;align-items:center;font-size:48px;font-family:Arial,sans-serif;font-weight:bold;text-align:center;z-index:2147483647;cursor:not-allowed;';
    
    // Create freeze overlay
    freezeOverlay = document.createElement('div');
    freezeOverlay.id = 'violation-freeze';
    freezeOverlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.8);display:none;z-index:2147483646;cursor:not-allowed;';
    
    // Add animations
    const style = document.createElement('style');
    style.textContent = '@keyframes shake{0%,100%{transform:translateX(0)}10%{transform:translateX(-15px)}20%{transform:translateX(15px)}30%{transform:translateX(-15px)}40%{transform:translateX(15px)}50%{transform:translateX(-15px)}60%{transform:translateX(15px)}70%{transform:translateX(-15px)}80%{transform:translateX(15px)}90%{transform:translateX(-15px)}}@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.7;transform:scale(1.05)}}@keyframes flash{0%,100%{background:linear-gradient(45deg,#ff0000,#ff4444,#ff0000)}50%{background:linear-gradient(45deg,#cc0000,#ff0000,#cc0000)}}#violation-warning{animation:shake 0.8s infinite,pulse 1.2s infinite,flash 0.6s infinite}';
    document.head.appendChild(style);
    
    // Append to body
    document.body.appendChild(freezeOverlay);
    document.body.appendChild(warningOverlay);
    
    debugLog('Warning overlay created');
  }
  
  // Show violation warning
  function showViolationWarning(violationType, message) {
    debugLog('Showing violation: ' + violationType);
    
    if (!warningOverlay) {
      createWarningOverlay();
    }
    
    // Create warning content
    const warningIcon = document.createElement('div');
    warningIcon.style.cssText = 'font-size:72px;margin-bottom:30px;';
    warningIcon.textContent = '🚨 VIOLATION DETECTED 🚨';
    
    const violationText = document.createElement('div');
    violationText.style.cssText = 'font-size:56px;color:yellow;margin-bottom:20px;';
    violationText.textContent = violationType;
    
    const messageText = document.createElement('div');
    messageText.style.cssText = 'font-size:24px;margin-bottom:20px;';
    messageText.textContent = message;
    
    const instructionText = document.createElement('div');
    instructionText.style.cssText = 'font-size:20px;background:rgba(0,0,0,0.5);padding:15px;border-radius:10px;';
    instructionText.innerHTML = 'This violation has been recorded!<br>Press ESC to continue - Returning to fullscreen...';
    
    // Clear and add content
    warningOverlay.innerHTML = '';
    warningOverlay.appendChild(warningIcon);
    warningOverlay.appendChild(violationText);
    warningOverlay.appendChild(messageText);
    warningOverlay.appendChild(instructionText);
    
    // Show overlays
    freezeOverlay.style.display = 'block';
    warningOverlay.style.display = 'flex';
    
    // Auto return to fullscreen for violations
    if (violationType.includes('EXITED') || violationType.includes('FOCUS') || violationType.includes('TAB')) {
      setTimeout(function() {
        debugLog('Auto-returning to fullscreen');
        forceFullscreen();
      }, 2000);
    }
    
    // Auto-hide after 8 seconds
    setTimeout(function() {
      hideViolationWarning();
    }, 8000);
  }
  
  // Hide warning
  function hideViolationWarning() {
    debugLog('Hiding violation warning');
    if (warningOverlay) warningOverlay.style.display = 'none';
    if (freezeOverlay) freezeOverlay.style.display = 'none';
  }
  
  // Special function for fullscreen exit violations
  function showFullscreenExitWarning() {
    debugLog('Showing MAJOR fullscreen exit violation');
    
    if (!warningOverlay) {
      createWarningOverlay();
    }
    
    // Create enhanced warning content for fullscreen exit
    const warningIcon = document.createElement('div');
    warningIcon.style.cssText = 'font-size:96px;margin-bottom:30px;color:#ff0000;text-shadow:0 0 20px #ff0000;';
    warningIcon.textContent = '🚨 CRITICAL VIOLATION 🚨';
    
    const violationText = document.createElement('div');
    violationText.style.cssText = 'font-size:64px;color:#ffff00;margin-bottom:20px;text-shadow:0 0 10px #ffff00;';
    violationText.textContent = 'FULLSCREEN ESCAPED!';
    
    const messageText = document.createElement('div');
    messageText.style.cssText = 'font-size:32px;margin-bottom:20px;color:#ff6666;';
    messageText.textContent = 'UNAUTHORIZED EXIT FROM FULLSCREEN DETECTED';
    
    const countdownDiv = document.createElement('div');
    countdownDiv.id = 'countdown-timer';
    countdownDiv.style.cssText = 'font-size:28px;background:rgba(255,0,0,0.8);padding:20px;border-radius:15px;margin-top:20px;border:3px solid #ffff00;';
    countdownDiv.innerHTML = 'VIOLATION RECORDED!<br>RETURNING TO FULLSCREEN IN: <span id="countdown">3</span> SECONDS<br>Press ESC to dismiss';
    
    // Clear and add content
    warningOverlay.innerHTML = '';
    warningOverlay.appendChild(warningIcon);
    warningOverlay.appendChild(violationText);
    warningOverlay.appendChild(messageText);
    warningOverlay.appendChild(countdownDiv);
    
    // Show overlays
    freezeOverlay.style.display = 'block';
    warningOverlay.style.display = 'flex';
    
    // Countdown timer
    let countdown = 3;
    const countdownElement = document.getElementById('countdown');
    const countdownInterval = setInterval(function() {
      countdown--;
      if (countdownElement) {
        countdownElement.textContent = countdown;
      }
      if (countdown <= 0) {
        clearInterval(countdownInterval);
      }
    }, 1000);
    
    // Force return to fullscreen after 3 seconds
    setTimeout(function() {
      debugLog('FORCING RETURN TO FULLSCREEN DUE TO VIOLATION');
      forceFullscreen();
      
      // Update warning message
      if (countdownDiv) {
        countdownDiv.innerHTML = 'RETURNING TO FULLSCREEN...<br>DO NOT EXIT FULLSCREEN AGAIN<br>Press ESC to dismiss';
      }
    }, 3000);
    
    // Auto-hide after 10 seconds total
    setTimeout(function() {
      hideViolationWarning();
    }, 10000);
  }
  
  // Monitor fullscreen changes
  function handleFullscreenChange() {
    const newFullscreenState = !!(document.fullscreenElement || 
                                 document.webkitFullscreenElement || 
                                 document.mozFullScreenElement || 
                                 document.msFullscreenElement);
    
    debugLog('Fullscreen changed: ' + isFullscreen + ' -> ' + newFullscreenState);
    
    if (newFullscreenState !== isFullscreen) {
      isFullscreen = newFullscreenState;
      
      if (isMonitoringActive) {
        if (newFullscreenState) {
          showViolationWarning('FULLSCREEN ENTERED', 'Unauthorized fullscreen activation detected');
        } else {
          // MAJOR VIOLATION: Fullscreen escaped - show large warning and force back
          debugLog('MAJOR VIOLATION: Fullscreen escaped during monitoring!');
          showFullscreenExitWarning();
        }
      }
      
      window.postMessage({
        type: 'FULLSCREEN_CHANGE',
        isFullscreen: newFullscreenState
      }, '*');
    }
  }
  
  // Monitor visibility changes
  function handleVisibilityChange() {
    const newVisibleState = !document.hidden;
    
    if (newVisibleState !== isVisible) {
      isVisible = newVisibleState;
      
      if (!newVisibleState && isMonitoringActive) {
        showViolationWarning('TAB SWITCH DETECTED', 'Unauthorized navigation away from exam');
      }
      
      window.postMessage({
        type: 'VISIBILITY_CHANGE',
        isVisible: newVisibleState
      }, '*');
    }
  }
  
  // Request fullscreen
  function requestFullscreen() {
    debugLog('Fullscreen requested');
    forceFullscreen();
  }
  
  // Event listeners
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
  document.addEventListener('mozfullscreenchange', handleFullscreenChange);
  document.addEventListener('MSFullscreenChange', handleFullscreenChange);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  
  // Message listener
  window.addEventListener('message', function(event) {
    if (event.source !== window) return;
    
    switch (event.data.type) {
      case 'REQUEST_FULLSCREEN':
        debugLog('Received fullscreen request');
        requestFullscreen();
        break;
        
      case 'START_MONITORING':
        debugLog('Starting monitoring');
        isMonitoringActive = true;
        createWarningOverlay();
        break;
        
      case 'STOP_MONITORING':
        debugLog('Stopping monitoring');
        isMonitoringActive = false;
        hideViolationWarning();
        break;
    }
  });
  
  // Window focus events
  window.addEventListener('blur', function() {
    if (isMonitoringActive) {
      showViolationWarning('WINDOW FOCUS LOST', 'Unauthorized application switching detected');
    }
    window.postMessage({ type: 'WINDOW_FOCUS', hasFocus: false }, '*');
  });
  
  window.addEventListener('focus', function() {
    window.postMessage({ type: 'WINDOW_FOCUS', hasFocus: true }, '*');
  });
  
  // Keyboard events
  document.addEventListener('keydown', function(e) {
    // ESC to dismiss warning
    if (e.key === 'Escape' && warningOverlay && warningOverlay.style.display === 'flex') {
      hideViolationWarning();
      return;
    }
    
    if (!isMonitoringActive) return;
    
    // Detect violations
    if (e.altKey && e.key === 'Tab') {
      showViolationWarning('ALT+TAB DETECTED', 'Application switching attempt blocked');
      window.postMessage({ type: 'SUSPICIOUS_KEYPRESS', keys: 'Alt+Tab' }, '*');
    }
    
    if (e.ctrlKey && e.key === 'Tab') {
      showViolationWarning('CTRL+TAB DETECTED', 'Tab switching attempt blocked');
      window.postMessage({ type: 'SUSPICIOUS_KEYPRESS', keys: 'Ctrl+Tab' }, '*');
    }
    
    if (e.key === 'Meta' || e.key === 'OS') {
      showViolationWarning('WINDOWS KEY DETECTED', 'System menu access blocked');
      window.postMessage({ type: 'SUSPICIOUS_KEYPRESS', keys: 'Windows Key' }, '*');
    }
    
    if (e.key === 'F12') {
      e.preventDefault();
      showViolationWarning('F12 BLOCKED', 'Developer tools access denied');
      window.postMessage({ type: 'SUSPICIOUS_KEYPRESS', keys: 'F12' }, '*');
    }
    
    if (e.ctrlKey && e.shiftKey && e.key === 'I') {
      e.preventDefault();
      showViolationWarning('DEV TOOLS BLOCKED', 'Developer tools access denied');
      window.postMessage({ type: 'SUSPICIOUS_KEYPRESS', keys: 'Ctrl+Shift+I' }, '*');
    }
    
    if (e.ctrlKey && e.key === 'u') {
      e.preventDefault();
      showViolationWarning('VIEW SOURCE BLOCKED', 'Source code access denied');
    }
  });
  
  // Block right-click
  document.addEventListener('contextmenu', function(e) {
    if (isMonitoringActive) {
      e.preventDefault();
      showViolationWarning('RIGHT CLICK BLOCKED', 'Context menu access denied');
      return false;
    }
  });
  
  debugLog('Violation monitoring system loaded successfully');
})();