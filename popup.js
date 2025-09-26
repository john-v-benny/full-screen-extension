// popup.js
document.addEventListener('DOMContentLoaded', async function() {
  const statusDiv = document.getElementById('status');
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const clearBtn = document.getElementById('clearBtn');
  const violationsDiv = document.getElementById('violations');
  const totalViolationsSpan = document.getElementById('totalViolations');
  const tabSwitchesSpan = document.getElementById('tabSwitches');
  const fullscreenTogglesSpan = document.getElementById('fullscreenToggles');
  
  // Load initial state
  await updateUI();
  
  startBtn.addEventListener('click', async function() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Check if the tab URL is valid for content script injection
      if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:')) {
        alert('Cannot monitor this type of page. Please navigate to a regular website.');
        return;
      }
      
      // Request fullscreen mode on the current tab
      try {
        await chrome.tabs.sendMessage(tab.id, { action: 'request_fullscreen' });
        await chrome.tabs.sendMessage(tab.id, { action: 'start_monitoring' });
      } catch (error) {
        console.warn('Could not communicate with content script:', error);
        alert('Please refresh the page and try again.');
        return;
      }
      
      await chrome.runtime.sendMessage({ action: 'start_monitoring' });
      await updateUI();
    } catch (error) {
      console.error('Error starting monitoring:', error);
      alert('Failed to start monitoring. Please try again.');
    }
  });
  
  stopBtn.addEventListener('click', async function() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Try to send stop message to content script (don't fail if it doesn't work)
      try {
        await chrome.tabs.sendMessage(tab.id, { action: 'stop_monitoring' });
      } catch (error) {
        console.warn('Could not communicate with content script:', error);
        // Continue anyway, the background script can still stop monitoring
      }
      
      await chrome.runtime.sendMessage({ action: 'stop_monitoring' });
      await updateUI();
    } catch (error) {
      console.error('Error stopping monitoring:', error);
      alert('Failed to stop monitoring. Please try again.');
    }
  });
  
  clearBtn.addEventListener('click', async function() {
    await chrome.storage.local.clear();
    await updateUI();
  });
  
  async function updateUI() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'get_violations' });
      const { violations = [], isMonitoring = false } = response || {};
      
      // Update status
      statusDiv.textContent = isMonitoring ? 'Monitoring Active' : 'Not Monitoring';
      statusDiv.className = `status ${isMonitoring ? 'monitoring' : 'not-monitoring'}`;
      
      // Update stats
      const tabSwitches = violations.filter(v => v.type === 'TAB_SWITCH').length;
      const fullscreenToggles = violations.filter(v => v.type === 'FULLSCREEN_TOGGLE').length;
      
      totalViolationsSpan.textContent = violations.length;
      tabSwitchesSpan.textContent = tabSwitches;
      fullscreenTogglesSpan.textContent = fullscreenToggles;
      
      // Update violations list
      if (violations.length === 0) {
        violationsDiv.innerHTML = '<p>No violations detected</p>';
      } else {
        violationsDiv.innerHTML = violations
          .slice(-10) // Show last 10 violations
          .reverse()
          .map(violation => `
            <div class="violation-item">
              <div class="violation-type">${violation.type.replace(/_/g, ' ')}</div>
              <div class="violation-time">${new Date(violation.timestamp).toLocaleString()}</div>
              <div>${violation.details}</div>
            </div>
          `).join('');
      }
    } catch (error) {
      console.error('Error updating UI:', error);
    }
  }
  
  // Auto-refresh every 2 seconds
  setInterval(updateUI, 2000);
});