// YouTube Enhancer - Font Size Manager
// Manages font size customization for YouTube

(function() {
  'use strict';
  
  // State management
  const state = {
    fontSize: 16, // Default font size
    styleElement: null,
    initialized: false
  };

  // Initialize when the page is fully loaded
  function initialize() {
    // Only initialize once
    if (state.initialized) return;
    
    // Load settings
    loadSettings().then(() => {
      // Apply font size settings
      applyFontSize();
      
      // Mark as initialized
      state.initialized = true;
    });
    
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener(handleMessages);
  }

  // Load settings from storage
  function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get('fontSize', (settings) => {
        state.fontSize = settings.fontSize || 16; // Default to 16px
        resolve();
      });
    });
  }

  // Apply font size
  function applyFontSize() {
    const fontCSS = generateFontCSS(state.fontSize);
    
    // Apply CSS
    if (state.styleElement) {
      state.styleElement.textContent = fontCSS;
    } else {
      state.styleElement = YouTubeEnhancerUtils.addStyle('youtube-enhancer-font-size', fontCSS);
    }
  }

  // Generate font size CSS
  function generateFontCSS(fontSize) {
    return `
      /* Font size customization */
      :root {
        --yt-enhancer-font-size: ${fontSize}px;
      }
      
      /* Apply font size to various YouTube text elements */
      #container h1,
      #container h2,
      #container h3,
      ytd-video-primary-info-renderer h1,
      ytd-video-secondary-info-renderer,
      ytd-comment-thread-renderer,
      ytd-comment-renderer,
      .ytd-video-meta-block,
      .style-scope.ytd-video-meta-block,
      .ytd-channel-name,
      .ytd-video-meta-block .ytd-channel-name,
      ytd-rich-metadata-renderer,
      ytd-rich-metadata-row-renderer,
      .ytd-rich-metadata-renderer,
      .metadata-line,
      .super-title,
      .title,
      .content,
      .description,
      ytd-structured-description-content-renderer {
        font-size: var(--yt-enhancer-font-size) !important;
      }
      
      /* Video description */
      #description,
      #description-text,
      ytd-video-secondary-info-renderer #description,
      ytd-expandable-video-description-body-renderer {
        font-size: calc(var(--yt-enhancer-font-size) * 0.9) !important;
      }
      
      /* Comments */
      #content-text,
      #comment-content,
      .ytd-comment-renderer #content-text {
        font-size: calc(var(--yt-enhancer-font-size) * 0.85) !important;
      }
      
      /* Video title */
      h1.title,
      .title.style-scope.ytd-video-primary-info-renderer,
      ytd-video-primary-info-renderer .title {
        font-size: calc(var(--yt-enhancer-font-size) * 1.2) !important;
      }
      
      /* Sidebar text */
      #video-title,
      .ytd-video-meta-block #video-title,
      .ytd-compact-video-renderer #video-title,
      ytd-watch-next-secondary-results-renderer #video-title {
        font-size: calc(var(--yt-enhancer-font-size) * 0.9) !important;
      }
      
      /* Channel name and metadata */
      .ytd-channel-name a,
      .ytd-video-owner-renderer .ytd-channel-name a,
      #upload-info #owner-name a,
      #metadata #owner .ytd-channel-name a {
        font-size: calc(var(--yt-enhancer-font-size) * 0.9) !important;
      }
    `;
  }

  // Handle messages from popup
  function handleMessages(message, sender, sendResponse) {
    if (message.action === 'updateSetting' && message.setting === 'fontSize') {
      state.fontSize = message.value;
      applyFontSize();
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
    // Don't reset initialized flag, but reapply font size
    // after a short delay to ensure everything is loaded
    setTimeout(() => {
      applyFontSize();
    }, 1000);
  });
})();
