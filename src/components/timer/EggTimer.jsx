import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, Bell, Play, Pause, RotateCcw, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TimerService } from './TimerService';

export default function EggTimer({ onClose }) {
  const [mode, setMode] = useState('countdown'); // 'countdown' or 'standup'
  const [countdownHours, setCountdownHours] = useState(0);
  const [countdownMinutes, setCountdownMinutes] = useState(25);
  const [countdownSeconds, setCountdownSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [standupActive, setStandupActive] = useState(false);
  const [lastStandupTime, setLastStandupTime] = useState(null);
  
  const audioRef = useRef(null);

  // Play sound effect
  const playSound = () => {
    // Create a simple beep sound using Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  };

  // Show browser notification
  const showNotification = (title, body) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '⏰' });
    }
  };

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Sync with timer service on mount
    const state = TimerService.getState();
    setTimeLeft(state.timeLeft);
    setIsRunning(state.isRunning);
    setTotalSeconds(state.totalSeconds);

    // Subscribe to timer updates
    const unsubscribe = TimerService.subscribe((state) => {
      setTimeLeft(state.timeLeft);
      setIsRunning(state.isRunning);
      setTotalSeconds(state.totalSeconds);
    });

    // Listen for timer completion
    const unsubscribeComplete = TimerService.onComplete((type) => {
      if (type === 'standup') {
        playSound();
        showNotification('Stand Up Reminder!', 'Time to stand up and stretch for a minute!');
      } else {
        playSound();
        showNotification('Timer Complete!', 'Your countdown timer has finished.');
      }
    });

    // Sync stand-up reminder state
    const standupState = TimerService.getStandupState();
    setStandupActive(standupState.standupActive);
    setLastStandupTime(standupState.lastStandupTime);

    // Subscribe to stand-up updates
    const unsubscribeStandup = TimerService.subscribeStandup((state) => {
      setStandupActive(state.standupActive);
      setLastStandupTime(state.lastStandupTime);
    });

    return () => {
      unsubscribe();
      unsubscribeComplete();
      unsubscribeStandup();
    };
  }, []);



  const startCountdown = () => {
    const total = (countdownHours * 3600) + (countdownMinutes * 60) + countdownSeconds;
    if (total > 0) {
      TimerService.start(countdownHours, countdownMinutes, countdownSeconds);
    }
  };

  const togglePause = () => {
    if (isRunning) {
      TimerService.pause();
    } else {
      TimerService.resume();
    }
  };

  const resetTimer = () => {
    TimerService.reset();
  };

  const toggleStandupReminder = () => {
    if (!standupActive) {
      TimerService.startStandupReminder();
    } else {
      TimerService.stopStandupReminder();
    }
  };

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const progress = timeLeft > 0 && totalSeconds > 0 ? ((timeLeft / totalSeconds) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="bg-gradient-to-br from-[#111] to-[#0a0a0a] border border-orange-500/30 rounded-3xl w-full max-w-md p-8 shadow-2xl shadow-orange-500/20"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500/10 rounded-xl">
              <Clock className="w-6 h-6 text-orange-500" />
            </div>
            <h3 className="text-xl font-bold text-white">Timer</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <Tabs value={mode} onValueChange={setMode} className="mb-6">
          <TabsList className="bg-white/5 w-full grid grid-cols-2">
            <TabsTrigger value="countdown" className="data-[state=active]:bg-orange-500">
              Countdown
            </TabsTrigger>
            <TabsTrigger value="standup" className="data-[state=active]:bg-orange-500">
              Stand Up Reminder
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Countdown Mode */}
        {mode === 'countdown' && (
          <div className="space-y-6">
            {/* Timer Display */}
            <div className="relative">
              <motion.div
                className="relative w-48 h-48 mx-auto"
                animate={{ rotate: isRunning ? 360 : 0 }}
                transition={{ duration: 60, repeat: isRunning ? Infinity : 0, ease: "linear" }}
              >
                {/* Animated egg shape */}
                <svg viewBox="0 0 200 240" className="w-full h-full">
                  <defs>
                    <linearGradient id="eggGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style={{ stopColor: '#f97316', stopOpacity: 0.2 }} />
                      <stop offset="100%" style={{ stopColor: '#f97316', stopOpacity: 0.05 }} />
                    </linearGradient>
                  </defs>
                  <ellipse
                    cx="100"
                    cy="140"
                    rx="80"
                    ry="100"
                    fill="url(#eggGradient)"
                    stroke="#f97316"
                    strokeWidth="3"
                    className="drop-shadow-lg"
                  />
                  {/* Progress arc */}
                  <circle
                    cx="100"
                    cy="140"
                    r="70"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="6"
                    strokeDasharray={`${(progress / 100) * 440} 440`}
                    strokeLinecap="round"
                    transform="rotate(-90 100 140)"
                    className="transition-all duration-1000"
                  />
                </svg>
              </motion.div>
              
              {/* Time display overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  key={timeLeft}
                  initial={{ scale: 1.1, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-4xl font-bold text-orange-500 tabular-nums"
                >
                  {formatTime(timeLeft)}
                </motion.div>
              </div>
            </div>

            {/* Time Input */}
            {!isRunning && timeLeft === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 justify-center"
              >
                <div className="flex-1 max-w-[80px]">
                  <label className="text-xs text-gray-400 mb-1 block">Hours</label>
                  <Input
                    type="number"
                    min="0"
                    max="23"
                    value={countdownHours}
                    onChange={e => setCountdownHours(Math.max(0, Math.min(23, parseInt(e.target.value) || 0)))}
                    className="bg-white/5 border-white/10 text-white text-center"
                  />
                </div>
                <span className="text-2xl text-gray-500 mt-5">:</span>
                <div className="flex-1 max-w-[80px]">
                  <label className="text-xs text-gray-400 mb-1 block">Minutes</label>
                  <Input
                    type="number"
                    min="0"
                    max="59"
                    value={countdownMinutes}
                    onChange={e => setCountdownMinutes(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                    className="bg-white/5 border-white/10 text-white text-center"
                  />
                </div>
                <span className="text-2xl text-gray-500 mt-5">:</span>
                <div className="flex-1 max-w-[80px]">
                  <label className="text-xs text-gray-400 mb-1 block">Seconds</label>
                  <Input
                    type="number"
                    min="0"
                    max="59"
                    value={countdownSeconds}
                    onChange={e => setCountdownSeconds(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                    className="bg-white/5 border-white/10 text-white text-center"
                  />
                </div>
              </motion.div>
            )}

            {/* Controls */}
            <div className="flex gap-3">
              {timeLeft === 0 ? (
                <Button
                  onClick={startCountdown}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 gap-2"
                  disabled={countdownHours === 0 && countdownMinutes === 0 && countdownSeconds === 0}
                >
                  <Play className="w-4 h-4" />
                  Start
                </Button>
              ) : (
                <>
                  <Button
                    onClick={togglePause}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 gap-2"
                  >
                    {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {isRunning ? 'Pause' : 'Resume'}
                  </Button>
                  <Button
                    onClick={resetTimer}
                    variant="outline"
                    className="flex-1 border-white/10 gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Stand Up Reminder Mode */}
        {mode === 'standup' && (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <motion.div
                animate={{
                  scale: standupActive ? [1, 1.1, 1] : 1,
                  rotate: standupActive ? [0, 5, -5, 0] : 0
                }}
                transition={{
                  duration: 2,
                  repeat: standupActive ? Infinity : 0,
                  ease: "easeInOut"
                }}
                className="w-32 h-32 mx-auto bg-gradient-to-br from-orange-500/20 to-orange-600/10 rounded-full flex items-center justify-center border-2 border-orange-500/30"
              >
                <Bell className={`w-16 h-16 ${standupActive ? 'text-orange-500' : 'text-gray-500'}`} />
              </motion.div>

              <div>
                <h4 className="text-lg font-semibold text-white mb-2">
                  {standupActive ? 'Reminder Active' : 'Start Hourly Reminder'}
                </h4>
                <p className="text-sm text-gray-400">
                  {standupActive
                    ? 'You\'ll receive a notification every hour to stand up and stretch'
                    : 'Get reminded to stand up and stretch every hour'}
                </p>
              </div>

              {standupActive && lastStandupTime && (
                <div className="text-xs text-gray-500">
                  Next reminder in {Math.ceil((3600000 - (Date.now() - lastStandupTime)) / 60000)} minutes
                </div>
              )}
            </div>

            <Button
              onClick={toggleStandupReminder}
              className={`w-full gap-2 ${
                standupActive
                  ? 'bg-red-500 hover:bg-red-600'
                  : 'bg-orange-500 hover:bg-orange-600'
              }`}
            >
              <Bell className="w-4 h-4" />
              {standupActive ? 'Stop Reminder' : 'Start Reminder'}
            </Button>

            <div className="flex items-center gap-2 text-xs text-gray-500 bg-white/5 p-3 rounded-lg">
              <Volume2 className="w-4 h-4" />
              <span>Sound and browser notifications enabled</span>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}