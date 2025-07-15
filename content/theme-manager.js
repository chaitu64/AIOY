// YouTube Enhancer - Theme Manager
// Manages theme customization for YouTube

(function() {
  'use strict';
  
  // State management
  const state = {
    darkMode: true,
    themeColor: '#000000', // Default to black
    styleElement: null,
    initialized: false
  };

  // Initialize when the page is fully loaded
  function initialize() {
    // Only initialize once
    if (state.initialized) return;
    
    // Load settings
    loadSettings().then(() => {
      // Apply theme settings
      applyThemeSettings();
      
      // Mark as initialized
      state.initialized = true;
    });
    
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener(handleMessages);
  }

  // Load settings from storage
  function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['darkMode', 'themeColor'], (settings) => {
        state.darkMode = settings.darkMode !== false; // Default to true
        state.themeColor = settings.themeColor || '#000000'; // Default to black
        resolve();
      });
    });
  }

  // Apply theme settings
  function applyThemeSettings() {
    // Apply dark mode
    if (state.darkMode) {
      document.documentElement.setAttribute('youtube-enhancer-dark-mode', 'true');
    } else {
      document.documentElement.removeAttribute('youtube-enhancer-dark-mode');
    }
    
    // Apply theme color
    applyThemeColor(state.themeColor);
  }

  // Apply theme color
  function applyThemeColor(color) {
    // Update state
    state.themeColor = color;
    
    // Generate theme CSS
    const themeCSS = generateThemeCSS(color);
    
    // Apply CSS
    if (state.styleElement) {
      state.styleElement.textContent = themeCSS;
    } else {
      state.styleElement = YouTubeEnhancerUtils.addStyle('youtube-enhancer-theme', themeCSS);
    }
    
    // Update CSS variable
    document.documentElement.style.setProperty('--yt-enhancer-theme-color', color);
  }

  // Generate theme CSS based on color
  function generateThemeCSS(color) {
    return `
      /* Theme color customization */
      :root {
        --yt-enhancer-theme-color: ${color};
      }
      
      /* Apply theme color to YouTube elements */
      ytd-masthead {
        background-color: var(--yt-enhancer-theme-color) !important;
      }
      
      /* Progress bar */
      .ytp-swatch-background-color,
      .ytp-swatch-background-color-secondary,
      .ytp-play-progress {
        background-color: var(--yt-enhancer-theme-color) !important;
      }
      
      /* Buttons and interactive elements */
      .ytp-settings-button.ytp-hd-quality-badge:after,
      .ytp-settings-button.ytp-4k-quality-badge:after,
      .ytp-settings-button.ytp-8k-quality-badge:after,
      .ytp-chrome-controls .ytp-button[aria-pressed="true"],
      .ytp-chrome-controls .ytp-button[aria-pressed="true"]:focus {
        color: var(--yt-enhancer-theme-color) !important;
      }
      
      /* Active tab indicators */
      tp-yt-paper-tab.iron-selected {
        color: var(--yt-enhancer-theme-color) !important;
      }
      
      tp-yt-paper-tab.iron-selected .tp-yt-paper-tab-content {
        border-bottom-color: var(--yt-enhancer-theme-color) !important;
      }
      
      /* Subscribe button */
      ytd-subscribe-button-renderer {
        --yt-spec-brand-button-background: var(--yt-enhancer-theme-color) !important;
      }
      
      /* Link color */
      a.yt-simple-endpoint.yt-formatted-string {
        color: var(--yt-enhancer-theme-color) !important;
      }
    `;
  }

  // Handle messages from popup
  function handleMessages(message, sender, sendResponse) {
    if (message.action === 'updateSetting') {
      switch (message.setting) {
        case 'darkMode':
          state.darkMode = message.value;
          if (state.darkMode) {
            document.documentElement.setAttribute('youtube-enhancer-dark-mode', 'true');
          } else {
            document.documentElement.removeAttribute('youtube-enhancer-dark-mode');
          }
          break;
          
        case 'themeColor':
          applyThemeColor(message.value);
          break;
      }
    }
    
    // Return response if needed
    if (sendResponse) {
      sendResponse({ success: true });
    }
  }

  // Initialize when DOM is fully loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    // DOM is already loaded, initialize now
    initialize();
  }

  // Re-initialize when YouTube loads a new page through its SPA navigation
  window.addEventListener('yt-navigate-finish', function() {
    // Don't reset initialized flag, but reapply theme
    // after a short delay to ensure everything is loaded
    setTimeout(() => {
      applyThemeSettings();
    }, 1000);
  });
})();
