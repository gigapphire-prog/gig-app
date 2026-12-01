// Haptic feedback utility for touch interactions
export const haptics = {
  light: () => {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate(10);
    }
  },
  
  medium: () => {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate(20);
    }
  },
  
  heavy: () => {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate(30);
    }
  },
  
  success: () => {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate([10, 50, 10]);
    }
  },
  
  error: () => {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate([20, 30, 20, 30, 20]);
    }
  }
};