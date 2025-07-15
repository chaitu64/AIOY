// YouTube Enhancer - Utility Functions
// Shared utility functions for content scripts

(function() {
  'use strict';
  
  // Only define once
  if (window.YouTubeEnhancerUtils) return;
  
  // Create utils object
  window.YouTubeEnhancerUtils = {
    /**
     * Safely wait for an element to exist in the DOM
     * @param {string} selector - CSS selector for the element
     * @param {number} maxWaitTime - Maximum time to wait in milliseconds
     * @param {number} checkInterval - Interval between checks in milliseconds
     * @returns {Promise<Element>} - The found element
     */
    waitForElement: function(selector, maxWaitTime = 10000, checkInterval = 500) {
      return new Promise((resolve, reject) => {
        // Check if element already exists
        const element = document.querySelector(selector);
        if (element) {
          resolve(element);
          return;
        }
        
        // Set up a timeout to stop checking after maxWaitTime
        const timeout = setTimeout(() => {
          clearInterval(intervalId);
          reject(new Error(`Element ${selector} not found after ${maxWaitTime}ms`));
        }, maxWaitTime);
        
        // Set up an interval to check for the element
        const intervalId = setInterval(() => {
          const element = document.querySelector(selector);
          if (element) {
            clearInterval(intervalId);
            clearTimeout(timeout);
            resolve(element);
          }
        }, checkInterval);
      });
    },
    
    /**
     * Create and add a style element to the document head
     * @param {string} id - ID for the style element
     * @param {string} css - CSS rules to add
     * @returns {HTMLStyleElement} - The created style element
     */
    addStyle: function(id, css) {
      let style = document.getElementById(id);
      
      if (!style) {
        style = document.createElement('style');
        style.id = id;
        document.head.appendChild(style);
      }
      
      style.textContent = css;
      return style;
    },
    
    /**
     * Format seconds into a human-readable time string
     * @param {number} seconds - Time in seconds
     * @param {boolean} includeHours - Whether to always include hours
     * @returns {string} - Formatted time string (HH:MM:SS or MM:SS)
     */
    formatTime: function(seconds, includeHours = false) {
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = Math.floor(seconds % 60);
      
      if (hours > 0 || includeHours) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      } else {
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
      }
    },
    
    /**
     * Parse a time string (MM:SS or HH:MM:SS) into seconds
     * @param {string} timeString - Time string to parse
     * @returns {number} - Time in seconds
     */
    parseTimeString: function(timeString) {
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
    },
    
    /**
     * Throttle a function to limit how often it can be called
     * @param {Function} func - Function to throttle
     * @param {number} limit - Minimum time between calls in milliseconds
     * @returns {Function} - Throttled function
     */
    throttle: function(func, limit) {
      let lastCall = 0;
      return function(...args) {
        const now = Date.now();
        if (now - lastCall >= limit) {
          lastCall = now;
          return func.apply(this, args);
        }
      };
    },
    
    /**
     * Get current video ID from URL
     * @returns {string|null} - YouTube video ID or null
     */
    getCurrentVideoId: function() {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('v');
    },
    
    /**
     * Show a temporary notification on screen
     * @param {string} message - Notification message
     * @param {number} duration - Duration in milliseconds
     */
    showNotification: function(message, duration = 2000) {
      // Remove existing notification if any
      const existingNotification = document.getElementById('youtube-enhancer-notification');
      if (existingNotification) {
        existingNotification.remove();
      }
      
      // Create notification element
      const notification = document.createElement('div');
      notification.id = 'youtube-enhancer-notification';
      notification.className = 'youtube-enhancer-notification';
      notification.textContent = message;
      
      // Add to page
      document.body.appendChild(notification);
      
      // Remove after duration
      setTimeout(() => {
        if (notification && notification.parentNode) {
          notification.remove();
        }
      }, duration);
    },
    
    /**
     * Safely execute code inside a try-catch with logging
     * @param {Function} func - Function to execute
     * @param {string} errorMessage - Error message prefix for logging
     * @returns {*} - Return value from func or undefined on error
     */
    safeExecute: function(func, errorMessage = 'Error') {
      try {
        return func();
      } catch (error) {
        console.error(`${errorMessage}:`, error);
        return undefined;
      }
    }
  };
})();
