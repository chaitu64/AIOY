// YouTube Enhancer - Main Content Script
// Handles core YouTube enhancement features and playback controls

(function() {
  'use strict';
  
  // State management
  const state = {
    settings: {},
    currentVideo: null,
    loopSettings: null,
    frameStepAmount: 1/30, // 30 FPS assumption
    initialized: false
  };

  // Initialize when the page is fully loaded
  function initialize() {
    if (state.initialized) return;
    
    // Load settings from storage
    loadSettings().then(() => {
      // Apply initial settings
      applyPlaybackSettings();
      
      // Set up event listeners
      setupEventListeners();
      
      // Mark as initialized
      state.initialized = true;
      
      console.log('YouTube Enhancer: Main script initialized');
    });
    
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener(handleMessages);
  }

  // Load settings from storage
  function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(null, (settings) => {
        state.settings = settings || {};
        resolve();
      });
    });
  }

  // Apply playback settings
  function applyPlaybackSettings() {
    const video = getVideoElement();
    if (!video) return;
    
    // Auto HD
    if (state.settings.autoHD) {
      setVideoQuality('hd1080');
    }
    
    // Disable autoplay
    if (state.settings.disableAutoplay) {
      video.autoplay = false;
    }
    
    // Set playback speed
    if (state.settings.currentSpeed && state.settings.currentSpeed !== 1) {
      video.playbackRate = state.settings.currentSpeed;
    }
    
    // Repeat video
    if (state.settings.repeatVideo) {
      video.loop = true;
    }
  }

  // Set up event listeners
  function setupEventListeners() {
    const video = getVideoElement();
    if (!video) return;
    
    // Auto-pause on tab switch
    if (state.settings.autoPause) {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && !video.paused) {
          video.pause();
        }
      });
    }
    
    // Pause when scrolled away
    if (state.settings.scrollPause) {
      const throttledScrollHandler = YouTubeEnhancerUtils.throttle(() => {
        const videoRect = video.getBoundingClientRect();
        const isVisible = videoRect.top < window.innerHeight && videoRect.bottom > 0;
        
        if (!isVisible && !video.paused) {
          video.pause();
        }
      }, 250);
      
      window.addEventListener('scroll', throttledScrollHandler);
    }
    
    // Loop functionality
    video.addEventListener('timeupdate', handleLoopTimeUpdate);
  }

  // Get video element
  function getVideoElement() {
    return document.querySelector('video');
  }

  // Set video quality
  function setVideoQuality(quality) {
    const video = getVideoElement();
    if (!video) return;
    
    // Try to find and click quality button
    YouTubeEnhancerUtils.safeExecute(() => {
      const settingsButton = document.querySelector('.ytp-settings-button');
      if (settingsButton) {
        settingsButton.click();
        
        setTimeout(() => {
          const qualityOption = document.querySelector('.ytp-quality-menu .ytp-menuitem');
          if (qualityOption) {
            qualityOption.click();
            
            setTimeout(() => {
              const hdOption = Array.from(document.querySelectorAll('.ytp-quality-menu .ytp-menuitem')).find(
                item => item.textContent.includes('1080p') || item.textContent.includes('720p')
              );
              if (hdOption) {
                hdOption.click();
              }
            }, 100);
          }
        }, 100);
      }
    }, 'Failed to set video quality');
  }

  // Handle loop time updates
  function handleLoopTimeUpdate() {
    if (!state.loopSettings) return;
    
    const video = getVideoElement();
    if (!video) return;
    
    const currentTime = video.currentTime;
    
    if (currentTime >= state.loopSettings.endTime) {
      video.currentTime = state.loopSettings.startTime;
    }
  }

  // Set playback speed
  function setPlaybackSpeed(speed) {
    const video = getVideoElement();
    if (!video) return;
    
    video.playbackRate = speed;
    state.settings.currentSpeed = speed;
    
    // Save to storage
    chrome.storage.sync.set({ currentSpeed: speed });
    
    YouTubeEnhancerUtils.showNotification(`Playback speed: ${speed}x`);
  }

  // Frame stepping
  function frameStep(direction) {
    const video = getVideoElement();
    if (!video) return;
    
    const newTime = video.currentTime + (direction * state.frameStepAmount);
    video.currentTime = Math.max(0, Math.min(newTime, video.duration));
  }

  // Set loop
  function setLoop(startTime, endTime) {
    if (startTime >= endTime) return;
    
    state.loopSettings = { startTime, endTime };
    YouTubeEnhancerUtils.showNotification(`Loop set: ${YouTubeEnhancerUtils.formatTime(startTime)} - ${YouTubeEnhancerUtils.formatTime(endTime)}`);
  }

  // Clear loop
  function clearLoop() {
    state.loopSettings = null;
    YouTubeEnhancerUtils.showNotification('Loop cleared');
  }

  // Toggle Picture-in-Picture
  function togglePiP() {
    const video = getVideoElement();
    if (!video) return;

    YouTubeEnhancerUtils.safeExecute(async () => {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        // Only request PiP after metadata is loaded
        if (video.readyState >= 1) {
          await video.requestPictureInPicture();
        } else {
          video.addEventListener('loadedmetadata', async function handler() {
            video.removeEventListener('loadedmetadata', handler);
            await video.requestPictureInPicture();
          }, { once: true });
        }
      }
    }, 'Failed to toggle Picture-in-Picture');
  }

  // Set player size
  function setPlayerSize(size) {
    YouTubeEnhancerUtils.safeExecute(() => {
      switch (size) {
        case 'theater':
          const theaterButton = document.querySelector('.ytp-size-button');
          if (theaterButton && !document.querySelector('ytd-watch-flexy[theater]')) {
            theaterButton.click();
          }
          break;
          
        case 'fullscreen':
          const fullscreenButton = document.querySelector('.ytp-fullscreen-button');
          if (fullscreenButton) {
            fullscreenButton.click();
          }
          break;
          
        case 'default':
          // Exit theater mode if active
          const theaterExitButton = document.querySelector('.ytp-size-button');
          if (theaterExitButton && document.querySelector('ytd-watch-flexy[theater]')) {
            theaterExitButton.click();
          }
          break;
      }
    }, 'Failed to set player size');
  }

  // Handle messages from popup
  function handleMessages(message, sender, sendResponse) {
    switch (message.action) {
      case 'setPlaybackSpeed':
        setPlaybackSpeed(message.speed);
        break;
        
      case 'framePrevious':
        frameStep(-1);
        break;
        
      case 'frameNext':
        frameStep(1);
        break;
        
      case 'setLoop':
        setLoop(message.startTime, message.endTime);
        break;
        
      case 'clearLoop':
        clearLoop();
        break;
        
      case 'togglePiP':
        togglePiP();
        break;
        
      case 'setPlayerSize':
        setPlayerSize(message.size);
        break;
        
      case 'updateSetting':
        // Update local settings and reapply
        state.settings[message.setting] = message.value;
        applyPlaybackSettings();
        break;
        
      case 'getCurrentVideo':
        const videoId = YouTubeEnhancerUtils.getCurrentVideoId();
        const titleElement = document.querySelector('h1.title yt-formatted-string, h1.ytd-video-primary-info-renderer yt-formatted-string');
        const title = titleElement ? titleElement.textContent : null;
        
        sendResponse({
          videoId: videoId,
          title: title
        });
        break;
    }
    
    if (sendResponse) {
      sendResponse({ success: true });
    }
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }

  // Re-initialize on YouTube SPA navigation
  window.addEventListener('yt-navigate-finish', function() {
    state.initialized = false;
    setTimeout(initialize, 1000);
  });

})();
