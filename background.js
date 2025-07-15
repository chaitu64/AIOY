// YouTube Enhancer - Background Service Worker
// Handles extension lifecycle and settings management

let currentSettings = {};

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  // Set default settings
  const defaultSettings = {
    // Playback settings
    autoHD: true,
    disableAutoplay: true,
    autoPause: true,
    scrollPause: true,
    repeatVideo: false,
    currentSpeed: 1,
    
    // UI customization settings
    hideSidebar: true,
    hideComments: true,
    hideSuggestions: true,
    hideEndscreens: true,
    hideAnnotations: true,
    hideShorts: true,
    hideLiveChat: true,
    collapseDescription: true,
    
    // Theme settings
    darkMode: true,
    themeColor: '#000000',
    
    // Ad blocking
    blockAds: true,
    
    // Font size
    fontSize: 16
  };
  
  // Save default settings
  chrome.storage.sync.set(defaultSettings, () => {
    console.log('YouTube Enhancer: Default settings initialized');
  });
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getSettings') {
    // Get all settings
    chrome.storage.sync.get(null, (settings) => {
      sendResponse({ settings: settings });
    });
    return true; // Keep message channel open for async response
  }
  
  if (message.action === 'updateSetting') {
    // Update a single setting
    const settingUpdate = {};
    settingUpdate[message.setting] = message.value;
    
    chrome.storage.sync.set(settingUpdate, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (message.action === 'getCurrentVideo') {
    // Get current video info from content script
    sendResponse({
      videoId: message.videoId,
      title: message.title
    });
  }
});

// Handle tab updates to inject content scripts if needed
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && tab.url.includes('youtube.com')) {
    // Ensure content scripts are loaded
    chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['content/utils.js']
    }).catch(() => {
      // Script already injected or permission denied
    });
  }
});

// Keep service worker alive
const keepAlive = () => setInterval(chrome.runtime.getPlatformInfo, 20000);
chrome.runtime.onStartup.addListener(keepAlive);
keepAlive();
