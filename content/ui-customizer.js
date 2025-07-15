// YouTube Enhancer - UI Customizer
// Handles all UI customization features including hiding elements

(function() {
  'use strict';
  
  // State management
  const state = {
    settings: {
      hideSidebar: true,
      hideComments: true,
      hideSuggestions: true,
      hideEndscreens: true,
      hideAnnotations: true,
      hideShorts: true,
      hideLiveChat: true,
      collapseDescription: true
    },
    styleElement: null,
    descriptionObserver: null,
    initialized: false
  };

  // Initialize when the page is fully loaded
  function initialize() {
    // Only initialize once
    if (state.initialized) return;
    
    // Load settings
    loadSettings().then(() => {
      // Apply UI customizations
      applyUICustomizations();
      
      // Set up mutation observer for dynamic elements
      setupDynamicElementsObserver();
      
      // Mark as initialized
      state.initialized = true;
    });
    
    // Listen for messages from popup or background script
    chrome.runtime.onMessage.addListener(handleMessages);
  }

  // Load settings from storage
  function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get([
        'hideSidebar', 
        'hideComments', 
        'hideSuggestions', 
        'hideEndscreens', 
        'hideAnnotations', 
        'hideShorts', 
        'hideLiveChat',
        'collapseDescription'
      ], (settings) => {
        // Update state with loaded settings (default to true if not set)
        Object.keys(state.settings).forEach(key => {
          state.settings[key] = settings[key] !== false;
        });
        
        resolve();
      });
    });
  }

  // Apply UI customizations based on settings
  function applyUICustomizations() {
    // Generate CSS based on current settings
    const customCSS = generateCustomCSS();
    
    // Apply the CSS
    if (state.styleElement) {
      state.styleElement.textContent = customCSS;
    } else {
      state.styleElement = YouTubeEnhancerUtils.addStyle('youtube-enhancer-ui-customizer', customCSS);
    }
    
    // Handle description collapsing
    if (state.settings.collapseDescription) {
      collapseDescription();
    }
  }

  // Generate CSS based on current settings
  function generateCustomCSS() {
    let css = '';
    
    // Hide sidebar
    if (state.settings.hideSidebar) {
      css += `
        /* Hide sidebar */
        #guide-content,
        #guide,
        ytd-mini-guide-renderer,
        ytd-mini-guide-entry-renderer {
          display: none !important;
        }
        
        /* Adjust main content when sidebar is hidden */
        ytd-app:not([is-watch-page]) #page-manager {
          margin-left: 0 !important;
        }
      `;
    }
    
    // Hide comments
    if (state.settings.hideComments) {
      css += `
        /* Hide comments */
        #comments,
        ytd-comments {
          display: none !important;
        }
      `;
    }
    
    // Hide suggested videos
    if (state.settings.hideSuggestions) {
      css += `
        /* Hide suggested videos */
        .ytd-watch-next-secondary-results-renderer,
        #related,
        ytd-watch-next-secondary-results-renderer {
          display: none !important;
        }
      `;
    }
    
    // Hide end screens
    if (state.settings.hideEndscreens) {
      css += `
        /* Hide end screens */
        .ytp-ce-element,
        .ytp-ce-covering-overlay,
        .ytp-ce-element-shadow,
        .ytp-ce-covering-image,
        .ytp-ce-expanding-image,
        .ytp-ce-element.ytp-ce-channel,
        .ytp-ce-element.ytp-ce-video,
        .ytp-ce-element.ytp-ce-playlist {
          display: none !important;
        }
      `;
    }
    
    // Hide annotations
    if (state.settings.hideAnnotations) {
      css += `
        /* Hide annotations */
        .ytp-iv-player-content,
        .iv-branding,
        .ytp-cards-teaser,
        .ytp-cards-button,
        .ytp-cards-button-icon {
          display: none !important;
        }
      `;
    }
    
    // Hide YouTube Shorts
    if (state.settings.hideShorts) {
      css += `
        /* Hide Shorts in feed */
        ytd-rich-section-renderer:has(#content.ytd-rich-section-renderer ytd-rich-shelf-renderer[is-shorts]),
        ytd-rich-grid-renderer:has(.ytd-rich-grid-renderer ytd-rich-grid-row:has(ytd-rich-item-renderer[is-short])),
        ytd-grid-renderer:has(ytd-grid-video-renderer[is-short]),
        ytd-shelf-renderer:has(#content.ytd-shelf-renderer:has(#dismissible.ytd-grid-video-renderer[is-short])),
        ytd-reel-shelf-renderer,
        ytd-rich-shelf-renderer[is-shorts],
        ytd-rich-grid-row:has(ytd-rich-item-renderer[is-short]),
        ytd-grid-video-renderer[is-short],
        ytd-video-renderer[is-short],
        ytd-compact-video-renderer[is-short] {
          display: none !important;
        }
        
        /* Hide Shorts in sidebar */
        ytd-guide-entry-renderer:has(yt-formatted-string:contains("Shorts")),
        ytd-guide-entry-renderer:has(yt-icon[icon="yt-mono/shorts"]),
        ytd-mini-guide-entry-renderer:has(yt-icon[icon="yt-mono/shorts"]) {
          display: none !important;
        }
        
        /* Hide Shorts tab in channel pages */
        tp-yt-paper-tab:has(yt-formatted-string:contains("Shorts")) {
          display: none !important;
        }
      `;
    }
    
    // Hide Live Chat
    if (state.settings.hideLiveChat) {
      css += `
        /* Hide Live Chat */
        #chat,
        ytd-live-chat-frame,
        ytd-toggle-button-renderer.ytd-watch-metadata[button-renderer]:has(yt-icon-button.ytd-toggle-button-renderer:has(yt-icon.ytd-toggle-button-renderer[icon="yt-icons:chat"])),
        #chatframe {
          display: none !important;
        }
        
        /* Adjust video page layout when chat is hidden */
        #columns.ytd-watch-flexy:not([theater]):not([fullscreen]) #primary.ytd-watch-flexy {
          max-width: 100% !important;
        }
      `;
    }
    
    return css;
  }

  // Collapse description
  function collapseDescription() {
    // Find and collapse description if it exists
    const collapseDescription = () => {
      // Look for the "Show more" button for descriptions
      const showMoreButton = document.querySelector('#description tp-yt-paper-button#button, #description-inline-expander button');
      if (showMoreButton) {
        // Check if description is already collapsed
        const isCollapsed = showMoreButton.textContent.includes('more');
        if (!isCollapsed) {
          // Click to collapse
          showMoreButton.click();
        }
      }
    };
    
    // Initial attempt
    collapseDescription();
    
    // Set up observer to watch for description changes
    if (!state.descriptionObserver) {
      state.descriptionObserver = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            // Check if description or its container was added
            const descriptionWasAdded = Array.from(mutation.addedNodes).some(node => {
              if (node.nodeType !== Node.ELEMENT_NODE) return false;
              return node.id === 'description' || 
                node.querySelector('#description') || 
                node.classList.contains('ytd-watch-metadata');
            });
            
            if (descriptionWasAdded) {
              // Wait a bit for description to fully render
              setTimeout(collapseDescription, 500);
              break;
            }
          }
        }
      });
      
      // Start observing video info section
      const metadataSection = document.querySelector('ytd-watch-metadata, #meta');
      if (metadataSection) {
        state.descriptionObserver.observe(metadataSection, {
          childList: true,
          subtree: true
        });
      } else {
        // If metadata section not found, observe broader area
        state.descriptionObserver.observe(document.body, {
          childList: true,
          subtree: false
        });
      }
    }
  }

  // Set up mutation observer for dynamic elements
  function setupDynamicElementsObserver() {
    // For elements that might appear later during browsing
    const observer = new MutationObserver((mutations) => {
      let newShortsAdded = false;
      
      for (const mutation of mutations) {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check if shorts or other hidden elements were added
          const elementsOfInterestAdded = Array.from(mutation.addedNodes).some(node => {
            if (node.nodeType !== Node.ELEMENT_NODE) return false;
            
            // Check if this is a shorts element or contains shorts
            const isShorts = node.hasAttribute && node.hasAttribute('is-short') ||
                           node.querySelector && node.querySelector('[is-short]') ||
                           (node.id === 'content' && node.querySelector && node.querySelector('ytd-rich-shelf-renderer[is-shorts]'));
            
            if (isShorts) newShortsAdded = true;
            
            return isShorts;
          });
          
          if (elementsOfInterestAdded) {
            // Reapply customizations
            applyUICustomizations();
            break;
          }
        }
      }
      
      // If new shorts were added and we're hiding shorts
      if (newShortsAdded && state.settings.hideShorts) {
        // Wait a bit and reapply to catch late-loaded elements
        setTimeout(applyUICustomizations, 500);
      }
    });
    
    // Start observing
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // Handle messages from popup
  function handleMessages(message, sender, sendResponse) {
    if (message.action === 'updateSetting') {
      // Update UI customization settings
      switch (message.setting) {
        case 'hideSidebar':
        case 'hideComments':
        case 'hideSuggestions':
        case 'hideEndscreens':
        case 'hideAnnotations':
        case 'hideShorts':
        case 'hideLiveChat':
        case 'collapseDescription':
          state.settings[message.setting] = message.value;
          applyUICustomizations();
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
    // Don't reset initialized flag, but reapply customizations
    // after a short delay to ensure everything is loaded
    setTimeout(() => {
      applyUICustomizations();
    }, 1000);
  });
})();
