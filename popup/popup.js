// YouTube Enhancer - Popup Script
// Handles the popup UI and communication with content scripts

document.addEventListener('DOMContentLoaded', function() {
  // State management
  const state = {
    settings: {},
    currentVideoId: null,
    currentVideoTitle: null
  };
  
  // Initialize popup
  initPopup();
  
  // Tab switching
  setupTabs();
  
  // Playback controls
  setupPlaybackControls();
  
  // Interface controls
  setupInterfaceControls();
  
  // Theme controls
  setupThemeControls();
  
  // Ad blocking controls
  setupAdBlockControls();
  
  // Initialize popup UI and load settings
  function initPopup() {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      const currentTab = tabs[0];
      
      // Check if we're on YouTube
      if (currentTab.url && currentTab.url.includes('youtube.com')) {
        chrome.tabs.sendMessage(currentTab.id, {action: 'getCurrentVideo'}, function(response) {
          if (chrome.runtime.lastError) {
            // Content script not loaded or not on YouTube - this is normal
            return;
          }
          if (response && response.videoId) {
            state.currentVideoId = response.videoId;
            state.currentVideoTitle = response.title;
          }
        });
      }
      
      // Load all settings
      loadSettings();
    });
  }
  
  // Load settings from storage
  function loadSettings() {
    chrome.storage.sync.get(null, function(settings) {
      state.settings = settings || {};
      
      // Apply settings to UI elements
      applySettings();
      
      // Apply theme based on dark mode setting
      applyPopupTheme();
    });
  }
  
  // Apply loaded settings to UI
  function applySettings() {
    // Playback settings
    document.getElementById('autoHD').checked = state.settings.autoHD !== false;
    document.getElementById('disableAutoplay').checked = state.settings.disableAutoplay !== false;
    document.getElementById('autoPause').checked = state.settings.autoPause !== false;
    document.getElementById('scrollPause').checked = state.settings.scrollPause !== false;
    document.getElementById('repeatVideo').checked = state.settings.repeatVideo === true;
    
    // Update speed buttons
    const currentSpeed = state.settings.currentSpeed || 1;
    document.querySelectorAll('.speed-button').forEach(button => {
      if (parseFloat(button.dataset.speed) === currentSpeed) {
        button.classList.add('active');
      } else {
        button.classList.remove('active');
      }
    });
    
    // Interface settings
    document.getElementById('hideSidebar').checked = state.settings.hideSidebar !== false;
    document.getElementById('hideComments').checked = state.settings.hideComments !== false;
    document.getElementById('hideSuggestions').checked = state.settings.hideSuggestions !== false;
    document.getElementById('hideEndscreens').checked = state.settings.hideEndscreens !== false;
    document.getElementById('hideAnnotations').checked = state.settings.hideAnnotations !== false;
    document.getElementById('hideShorts').checked = state.settings.hideShorts !== false;
    document.getElementById('hideLiveChat').checked = state.settings.hideLiveChat !== false;
    document.getElementById('collapseDescription').checked = state.settings.collapseDescription !== false;
    
    // Theme settings
    document.getElementById('darkMode').checked = state.settings.darkMode !== false;
    document.getElementById('themeColor').value = state.settings.themeColor || '#000000';
    
    // Ad blocking
    document.getElementById('blockAds').checked = state.settings.blockAds !== false;
  }
  
  // Apply popup theme
  function applyPopupTheme() {
    const isDark = state.settings.darkMode !== false;
    document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }
  
  // Set up tab switching
  function setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabPanels = document.querySelectorAll('.tab-panel');
    
    tabButtons.forEach(button => {
      button.addEventListener('click', () => {
        // Get tab ID
        const tabId = button.getAttribute('data-tab');
        
        // Remove active class from all buttons and panels
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabPanels.forEach(panel => panel.classList.remove('active'));
        
        // Add active class to clicked button and corresponding panel
        button.classList.add('active');
        document.getElementById(`${tabId}-panel`).classList.add('active');
      });
    });
  }
  
  // Set up playback controls
  function setupPlaybackControls() {
    // Speed buttons
    document.querySelectorAll('.speed-button').forEach(button => {
      button.addEventListener('click', () => {
        const speed = parseFloat(button.dataset.speed);
        
        // Update active state
        document.querySelectorAll('.speed-button').forEach(btn => {
          btn.classList.remove('active');
        });
        button.classList.add('active');
        
        // Send message to content script
        sendMessageToActiveTab({
          action: 'setPlaybackSpeed',
          speed: speed
        });
        
        // Save setting
        chrome.storage.sync.set({ currentSpeed: speed });
      });
    });
    
    // Frame stepping
    document.getElementById('frame-back').addEventListener('click', () => {
      sendMessageToActiveTab({ action: 'framePrevious' });
    });
    
    document.getElementById('frame-forward').addEventListener('click', () => {
      sendMessageToActiveTab({ action: 'frameNext' });
    });
    
    // Loop controls
    document.getElementById('set-loop').addEventListener('click', () => {
      const startInput = document.getElementById('loop-start').value;
      const endInput = document.getElementById('loop-end').value;
      
      if (!startInput || !endInput) {
        alert('Please enter both start and end times.');
        return;
      }
      
      // Parse time inputs
      const startTime = parseTimeInput(startInput);
      const endTime = parseTimeInput(endInput);
      
      if (startTime >= endTime) {
        alert('End time must be greater than start time.');
        return;
      }
      
      sendMessageToActiveTab({
        action: 'setLoop',
        startTime: startTime,
        endTime: endTime
      });
    });
    
    document.getElementById('clear-loop').addEventListener('click', () => {
      sendMessageToActiveTab({ action: 'clearLoop' });
      
      // Clear inputs
      document.getElementById('loop-start').value = '';
      document.getElementById('loop-end').value = '';
    });
    
    // Picture-in-Picture
    document.getElementById('pip-button').addEventListener('click', () => {
      sendMessageToActiveTab({ action: 'togglePiP' });
    });
    
    // Player size controls
    document.getElementById('player-size-default').addEventListener('click', () => {
      sendMessageToActiveTab({
        action: 'setPlayerSize',
        size: 'default'
      });
    });
    
    document.getElementById('player-size-theater').addEventListener('click', () => {
      sendMessageToActiveTab({
        action: 'setPlayerSize',
        size: 'theater'
      });
    });
    
    document.getElementById('player-size-fullscreen').addEventListener('click', () => {
      sendMessageToActiveTab({
        action: 'setPlayerSize',
        size: 'fullscreen'
      });
    });
    
    // Toggle settings
    const playbackToggles = [
      'autoHD', 'disableAutoplay', 'autoPause', 'scrollPause', 'repeatVideo'
    ];
    
    playbackToggles.forEach(id => {
      document.getElementById(id).addEventListener('change', function() {
        const value = this.checked;
        
        // Save setting
        const setting = {};
        setting[id] = value;
        chrome.storage.sync.set(setting);
        
        // Send message to content script
        sendMessageToActiveTab({
          action: 'updateSetting',
          setting: id,
          value: value
        });
      });
    });
  }
  
  // Set up interface controls
  function setupInterfaceControls() {
    const interfaceToggles = [
      'hideSidebar', 'hideComments', 'hideSuggestions', 'hideEndscreens',
      'hideAnnotations', 'hideShorts', 'hideLiveChat', 'collapseDescription'
    ];
    
    interfaceToggles.forEach(id => {
      document.getElementById(id).addEventListener('change', function() {
        const value = this.checked;
        
        // Save setting
        const setting = {};
        setting[id] = value;
        chrome.storage.sync.set(setting);
        
        // Send message to content script
        sendMessageToActiveTab({
          action: 'updateSetting',
          setting: id,
          value: value
        });
      });
    });
  }
  
  // Set up theme controls
  function setupThemeControls() {
    // Dark mode toggle
    document.getElementById('darkMode').addEventListener('change', function() {
      const value = this.checked;
      
      // Save setting
      chrome.storage.sync.set({ darkMode: value });
      
      // Apply popup theme
      state.settings.darkMode = value;
      applyPopupTheme();
      
      // Send message to content script
      sendMessageToActiveTab({
        action: 'updateSetting',
        setting: 'darkMode',
        value: value
      });
    });
    
    // Theme color picker
    document.getElementById('themeColor').addEventListener('input', function() {
      const value = this.value;
      
      // Save setting
      chrome.storage.sync.set({ themeColor: value });
      
      // Send message to content script
      sendMessageToActiveTab({
        action: 'updateSetting',
        setting: 'themeColor',
        value: value
      });
    });
    
    // Theme presets
    document.querySelectorAll('.preset-button').forEach(button => {
      button.addEventListener('click', () => {
        const color = button.dataset.color;
        
        // Update color picker
        document.getElementById('themeColor').value = color;
        
        // Save setting
        chrome.storage.sync.set({ themeColor: color });
        
        // Send message to content script
        sendMessageToActiveTab({
          action: 'updateSetting',
          setting: 'themeColor',
          value: color
        });
      });
    });
  }
  
  // Set up ad blocking controls
  function setupAdBlockControls() {
    document.getElementById('blockAds').addEventListener('change', function() {
      const value = this.checked;
      
      // Save setting
      chrome.storage.sync.set({ blockAds: value });
      
      // Send message to content script
      sendMessageToActiveTab({
        action: 'updateSetting',
        setting: 'blockAds',
        value: value
      });
    });
  }
  
  // Helper function to parse time input (MM:SS or HH:MM:SS)
  function parseTimeInput(timeString) {
    if (!timeString) return 0;
    
    const parts = timeString.split(':').map(part => parseInt(part, 10));
    
    if (parts.length === 3) {
      // HH:MM:SS
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
      // MM:SS
      return parts[0] * 60 + parts[1];
    } else {
      // Invalid format
      return 0;
    }
  }
  
  // Helper function to send message to active tab
  function sendMessageToActiveTab(message) {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if (tabs[0] && tabs[0].url && tabs[0].url.includes('youtube.com')) {
        chrome.tabs.sendMessage(tabs[0].id, message, function(response) {
          if (chrome.runtime.lastError) {
            // Content script not available - this is normal when not on YouTube
          }
        });
      }
    });
  }
});
