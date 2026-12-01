// Singleton service to manage timer state across the app
class TimerServiceClass {
  constructor() {
    this.timeLeft = 0;
    this.isRunning = false;
    this.totalSeconds = 0;
    this.timerInterval = null;
    this.listeners = new Set();
    this.completionListeners = new Set();
    
    // Stand-up reminder state
    this.standupActive = false;
    this.lastStandupTime = null;
    this.standupInterval = null;
    this.standupListeners = new Set();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  onComplete(callback) {
    this.completionListeners.add(callback);
    return () => this.completionListeners.delete(callback);
  }

  notifyListeners() {
    this.listeners.forEach(callback => callback({
      timeLeft: this.timeLeft,
      isRunning: this.isRunning,
      totalSeconds: this.totalSeconds
    }));
  }

  notifyCompletion() {
    this.completionListeners.forEach(callback => callback());
  }

  start(hours, minutes, seconds = 0) {
    this.totalSeconds = (hours * 3600) + (minutes * 60) + seconds;
    this.timeLeft = this.totalSeconds;
    this.isRunning = true;
    
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }

    this.timerInterval = setInterval(() => {
      if (this.timeLeft <= 1) {
        this.stop();
        this.notifyCompletion();
        return;
      }
      this.timeLeft -= 1;
      this.notifyListeners();
    }, 1000);

    this.notifyListeners();
  }

  pause() {
    this.isRunning = false;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.notifyListeners();
  }

  resume() {
    if (this.timeLeft > 0) {
      this.isRunning = true;
      
      this.timerInterval = setInterval(() => {
        if (this.timeLeft <= 1) {
          this.stop();
          this.notifyCompletion();
          return;
        }
        this.timeLeft -= 1;
        this.notifyListeners();
      }, 1000);

      this.notifyListeners();
    }
  }

  stop() {
    this.isRunning = false;
    this.timeLeft = 0;
    this.totalSeconds = 0;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.notifyListeners();
  }

  reset() {
    this.stop();
  }

  getState() {
    return {
      timeLeft: this.timeLeft,
      isRunning: this.isRunning,
      totalSeconds: this.totalSeconds
    };
  }

  // Stand-up reminder methods
  subscribeStandup(callback) {
    this.standupListeners.add(callback);
    return () => this.standupListeners.delete(callback);
  }

  notifyStandupListeners() {
    this.standupListeners.forEach(callback => callback({
      standupActive: this.standupActive,
      lastStandupTime: this.lastStandupTime
    }));
  }

  startStandupReminder() {
    this.standupActive = true;
    this.lastStandupTime = Date.now();

    const checkStandupReminder = () => {
      const now = Date.now();
      if (!this.lastStandupTime || now - this.lastStandupTime >= 3600000) { // 1 hour
        this.lastStandupTime = now;
        // Notify listeners (for sound/notification)
        this.completionListeners.forEach(callback => callback('standup'));
      }
    };

    // Check every minute
    this.standupInterval = setInterval(checkStandupReminder, 60000);
    this.notifyStandupListeners();
  }

  stopStandupReminder() {
    this.standupActive = false;
    if (this.standupInterval) {
      clearInterval(this.standupInterval);
      this.standupInterval = null;
    }
    this.notifyStandupListeners();
  }

  getStandupState() {
    return {
      standupActive: this.standupActive,
      lastStandupTime: this.lastStandupTime
    };
  }
}

export const TimerService = new TimerServiceClass();