// YouTube Enhancer - Ad Blocker
// Blocks various types of YouTube ads

(function() {
  'use strict';
  
  // State management
  const state = {
    enabled: true,
    adCheckInterval: null,
    initialized: false
  };

  // Initialize when the page is fully loaded
  function initialize() {
    // Only initialize once per page
    if (state.initialized) return;
    
    // Load settings
    loadSettings().then(() => {
      if (state.enabled) {
        // Start ad blocking
        startAdBlocking();
      }
      
      // Mark as initialized
      state.initialized = true;
    });
    
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener(handleMessages);
  }

  // Load settings from storage
  function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get('blockAds', (settings) => {
        state.enabled = settings.blockAds !== false; // Enabled by default
        resolve();
      });
    });
  }

  // Start ad blocking mechanisms
  function startAdBlocking() {
    // Apply CSS to hide ad elements
    injectAdBlockStyles();
    
    // Set up mutation observer to detect and remove ads
    setupAdObserver();
    
    // Set up interval to check for video ads
    state.adCheckInterval = setInterval(skipVideoAds, 1000);
    
    // Initial check for ads
    removeAdElements();
    skipVideoAds();
  }

  // Inject CSS styles to hide ad elements
  function injectAdBlockStyles() {
    const styleEl = document.createElement('style');
    styleEl.id = 'youtube-enhancer-ad-blocker-styles';
    
    // CSS to hide various ad elements
    styleEl.textContent = `
      /* Banner ads and sponsored cards */
      .ytd-banner-promo-renderer,
      .ytd-statement-banner-renderer,
      .ytd-video-masthead-ad-v3-renderer,
      .ytd-promoted-video-renderer,
      .ytd-ad-slot-renderer,
      .ytd-compact-promoted-video-renderer,
      .ytd-promoted-sparkles-web-renderer,
      .ytd-display-ad-renderer,
      .ytd-ad-slot-renderer,
      .ytd-in-feed-ad-layout-renderer,
      .ytp-ad-overlay-slot,
      ytd-ad-slot-renderer,
      ytd-in-feed-ad-layout-renderer,
      .ytd-banner-promo-renderer-background,
      .masthead-ad,
      .ytp-ad-module,
      .ytp-ad-image-overlay,
      ytd-merch-shelf-renderer,
      ytd-video-mastheaad-ad-advertiser-info-renderer,
      ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
      .ytd-companion-slot-renderer {
        display: none !important;
      }
      
      /* Hide ads in search results and recommendations */
      ytd-search #contents ytd-item-section-renderer:has(.ytd-promoted-sparkles-web-renderer),
      ytd-browse #contents ytd-rich-item-renderer:has(.ytd-promoted-sparkles-web-renderer),
      ytd-watch-next-secondary-results-renderer #items ytd-compact-video-renderer:has(.ytd-promoted-sparkles-web-renderer) {
        display: none !important;
      }
      
      /* Misc ad elements */
      ytd-channel-releases-sub-menu-item-renderer,
      ytd-channel-promo-ad-section-renderer,
      ytd-reel-shelf-renderer:has(#reel-items yt-formatted-string:has-text("YouTube Shorts")),
      ytd-guide-section-renderer:has(#items ytd-guide-entry-renderer:has-text("Shorts")),
      ytd-guide-entry-renderer:has(#endpoint[title="Shorts"]),
      ytd-mini-guide-entry-renderer:has(a[title="Shorts"]) {
        display: none !important;
      }
    `;
    
    document.head.appendChild(styleEl);
  }

  // Set up a mutation observer to detect and remove ad elements
  function setupAdObserver() {
    const observer = new MutationObserver((mutations) => {
      let shouldRemoveAds = false;
      
      for (const mutation of mutations) {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          shouldRemoveAds = true;
          break;
        }
      }
      
      if (shouldRemoveAds) {
        removeAdElements();
      }
    });
    
    // Start observing the entire document for added nodes
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // Remove ad elements from the page
  function removeAdElements() {
    if (!state.enabled) return;
    
    // Remove various types of ad elements
    const adSelectors = [
      '.ytd-promoted-video-renderer',
      '.ytd-display-ad-renderer',
      '.ytd-compact-promoted-video-renderer',
      '.ytd-promoted-sparkles-web-renderer',
      '.ytd-ad-slot-renderer',
      '.ytd-in-feed-ad-layout-renderer',
      '.ytp-ad-overlay-container',
      'ytd-ad-slot-renderer',
      'ytd-in-feed-ad-layout-renderer',
      'ytd-banner-promo-renderer',
      '.ytd-banner-promo-renderer-background',
      '.masthead-ad',
      '.ytp-ad-module',
      'ytd-merch-shelf-renderer',
      'ytd-video-masthead-ad-advertiser-info-renderer',
      'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"]'
    ];
    
    adSelectors.forEach(selector => {
      const adElements = document.querySelectorAll(selector);
      adElements.forEach(element => {
        element.remove();
      });
    });
    
    // Remove promoted search results
    const searchResults = document.querySelectorAll('ytd-item-section-renderer');
    searchResults.forEach(result => {
      if (result.querySelector('.ytd-promoted-sparkles-web-renderer')) {
        result.remove();
      }
    });
    
    // Remove promoted recommendation items
    const recommendedItems = document.querySelectorAll('ytd-rich-item-renderer, ytd-compact-video-renderer');
    recommendedItems.forEach(item => {
      if (item.querySelector('.ytd-promoted-sparkles-web-renderer')) {
        item.remove();
      }
    });
  }

  // Skip video ads
  function skipVideoAds() {
    if (!state.enabled) return;
    
    // Check if the ad is playing
    const adPlaying = document.querySelector('.ad-showing');
    
    if (adPlaying) {
      // Get video element
      const video = document.querySelector('video');
      
      if (video) {
        // Only skip if duration is finite and greater than 0
        if (Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime = video.duration;
        }
        
        // Find and click skip ad button if available
        const skipButton = document.querySelector('.ytp-ad-skip-button-container') || 
                          document.querySelector('.ytp-ad-skip-button-modern');
        
        if (skipButton) {
          skipButton.click();
        }
      }
    }
  }

  // Handle messages from popup
  function handleMessages(message, sender, sendResponse) {
    if (message.action === 'updateSetting' && message.setting === 'blockAds') {
      state.enabled = message.value;
      
      if (state.enabled && !state.adCheckInterval) {
        startAdBlocking();
      } else if (!state.enabled && state.adCheckInterval) {
        clearInterval(state.adCheckInterval);
        state.adCheckInterval = null;
        
        // Remove ad blocking styles
        const styleEl = document.getElementById('youtube-enhancer-ad-blocker-styles');
        if (styleEl) {
          styleEl.remove();
        }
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

  // Re-initialize when YouTube loads a new video through its SPA navigation
  window.addEventListener('yt-navigate-finish', function() {
    // Clean up old interval
    if (state.adCheckInterval) {
      clearInterval(state.adCheckInterval);
      state.adCheckInterval = null;
    }
    
    // Reset state
    state.initialized = false;
    
    // Re-initialize
    setTimeout(initialize, 1000);
  });
})();
