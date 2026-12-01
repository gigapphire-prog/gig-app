import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { NotificationService } from '@/components/notifications/NotificationService';
import { AchievementSystem } from '@/components/gamification/AchievementSystem';
import BadgeDisplay, { AchievementUnlockNotification } from '@/components/gamification/BadgeDisplay';
import StreakTracker from '@/components/gamification/StreakTracker';
import AIVisualAlert, { useAIAlerts } from '@/components/notifications/AIVisualAlert';
import { haptics } from '@/components/utils/haptics';
import { 
  Target, Globe, Wallet, BookOpen, ShoppingBag, Dumbbell,
  TrendingUp, MapPin, DollarSign, Book, Heart, Activity, BarChart3, Trophy, Sparkles, Calendar, Settings, CheckSquare, Zap, LogOut, Pin
} from 'lucide-react';
import SectionCard from '@/components/ui/SectionCard';
import StatCard from '@/components/ui/StatCard';
import ProgressRing from '@/components/ui/ProgressRing';
import AIAssistant from '@/components/common/AIAssistant';
import DockStats from '@/components/ui/DockStats';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import PageTransition from '@/components/common/PageTransition';
import PersonalAssistant from '@/components/home/PersonalAssistant';
import DashboardCustomizer from '@/components/dashboard/DashboardCustomizer';
import { Button } from '@/components/ui/button';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import TodayTasksWidget from '@/components/tasks/TodayTasksWidget';
import { addDays, format } from 'date-fns';
import OnboardingGuide from '@/components/onboarding/OnboardingGuide';
import EggTimer from '@/components/timer/EggTimer';
import { Timer } from 'lucide-react';
import { TimerService } from '@/components/timer/TimerService';
import confetti from 'canvas-confetti';
import { AutomationEngine } from '@/components/automation/AutomationEngine';

export default function Home() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAI, setShowAI] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [timerState, setTimerState] = useState({ timeLeft: 0, isRunning: false });
  const [newAchievement, setNewAchievement] = useState(null);
  const [userStats, setUserStats] = useState({ achievements: [], lastLogin: null, streak: 0 });
  const [scrollY, setScrollY] = useState(0);
  
  // Set hasEnteredApp when visiting Home and check for first-time user
  React.useEffect(() => {
    sessionStorage.setItem('hasEnteredApp', 'true');
    
    // Check if user has completed onboarding
    const hasCompletedOnboarding = localStorage.getItem('momentum_onboarding_completed');
    if (!hasCompletedOnboarding) {
      setShowOnboarding(true);
    }
    
    // Handle scroll for mobile header fade with throttling
    let rafId = null;
    const handleScroll = () => {
      if (rafId) return;
      
      rafId = requestAnimationFrame(() => {
        setScrollY(window.scrollY);
        rafId = null;
      });
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Redirect to Home on refresh from other pages
  React.useEffect(() => {
    const handleBeforeUnload = () => {
      sessionStorage.setItem('shouldRedirectHome', 'true');
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Run notification checks and automation on mount
  useEffect(() => {
    NotificationService.runAllChecks();
    AutomationEngine.runAllAutomations();
    
    // Run checks and automation every hour
    const interval = setInterval(() => {
      NotificationService.runAllChecks();
      AutomationEngine.runAllAutomations();
    }, 3600000);

    // Load user stats and update streak
    const loadUserStats = async () => {
      try {
        const userData = await base44.auth.me();
        const today = format(new Date(), 'yyyy-MM-dd');
        const lastLogin = userData.last_login_date;
        const currentStreak = userData.login_streak || 0;

        let newStreak = currentStreak;
        if (!lastLogin || lastLogin !== today) {
          const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');
          if (lastLogin === yesterday) {
            newStreak = currentStreak + 1;
          } else if (!lastLogin || lastLogin < yesterday) {
            newStreak = 1;
          }

          await base44.auth.updateMe({
            last_login_date: today,
            login_streak: newStreak
          });
        }

        setUserStats({
          achievements: userData.achievements || [],
          lastLogin: userData.last_login_date,
          streak: newStreak
        });
      } catch (error) {
        console.error('Failed to load user stats:', error);
      }
    };

    loadUserStats();

    // Subscribe to timer service
    const unsubscribe = TimerService.subscribe((state) => {
      setTimerState(state);
    });

    // Listen for timer completion - use shared audio utility
    const unsubscribeComplete = TimerService.onComplete((type) => {
      // Play alarm sound using shared audio context
      const { getAudioContext } = require('@/components/utils/audioContext');
      const context = getAudioContext();
      
      const playAlarm = () => {
        const oscillator = context.createOscillator();
        const gainNode = context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(context.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.4, context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 1);
        
        oscillator.start(context.currentTime);
        oscillator.stop(context.currentTime + 1);
      };

      playAlarm();

      // Second beep
      setTimeout(() => {
        const osc2 = context.createOscillator();
        const gain2 = context.createGain();
        osc2.connect(gain2);
        gain2.connect(context.destination);
        osc2.frequency.value = 1000;
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0.4, context.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 1);
        osc2.start(context.currentTime);
        osc2.stop(context.currentTime + 1);
      }, 300);

      // Confetti animation only for countdown completion
      if (type !== 'standup') {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#f97316', '#fb923c', '#fdba74']
        });
      }
    });
    
    return () => {
      clearInterval(interval);
      unsubscribe();
      unsubscribeComplete();
    };
  }, []);

  const { data: goals = [], isLoading: goalsLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.Goal.list()
  });

  const { data: trips = [], isLoading: tripsLoading } = useQuery({
    queryKey: ['trips'],
    queryFn: () => base44.entities.Trip.list()
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list()
  });

  const { data: books = [], isLoading: booksLoading } = useQuery({
    queryKey: ['books'],
    queryFn: () => base44.entities.Book.list()
  });

  const { data: wishlistItems = [], isLoading: wishlistLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => base44.entities.WishlistItem.list()
  });

  const { data: workouts = [], isLoading: workoutsLoading } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => base44.entities.Workout.list()
  });

  const { data: trades = [], isLoading: tradesLoading } = useQuery({
    queryKey: ['trades'],
    queryFn: () => base44.entities.Trade.list()
  });

  const { data: bets = [], isLoading: betsLoading } = useQuery({
    queryKey: ['bets'],
    queryFn: () => base44.entities.Bet.list()
  });

  const { data: calendarEvents = [], isLoading: calendarLoading } = useQuery({
    queryKey: ['calendarevents'],
    queryFn: () => base44.entities.CalendarEvent.list()
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list()
  });

  const { data: milestones = [], isLoading: milestonesLoading } = useQuery({
    queryKey: ['milestones'],
    queryFn: () => base44.entities.Milestone.list()
  });

  const { data: layoutData = [] } = useQuery({
    queryKey: ['dashboard-layout'],
    queryFn: () => base44.entities.DashboardLayout.list()
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => base44.entities.Budget.list()
  });

  const isLoading = goalsLoading || tripsLoading || transactionsLoading || 
                    booksLoading || wishlistLoading || workoutsLoading || 
                    tradesLoading || betsLoading || calendarLoading || tasksLoading || milestonesLoading;

  // Check for achievements when data changes
  useEffect(() => {
    const checkAchievements = async () => {
      if (goals.length === 0 && transactions.length === 0) return;

      try {
        const newAchievements = await AchievementSystem.checkAchievements();
        if (newAchievements.length > 0) {
          const firstNew = AchievementSystem.getAchievementDetails(newAchievements[0]);
          if (firstNew) {
            haptics.success();
            setNewAchievement(firstNew);
            const userData = await base44.auth.me();
            setUserStats(prev => ({ ...prev, achievements: userData.achievements || [] }));
          }
        }
      } catch (error) {
        console.error('Failed to check achievements:', error);
      }
    };

    checkAchievements();
  }, [goals.length, transactions.length, trips.length, workouts.length]);

  // AI Alerts
  const aiAlerts = useAIAlerts(transactions, goals, budgets);

  // Calculate stats
  const goalProgress = goals.length > 0 
    ? Math.round(goals.reduce((acc, g) => acc + (g.progress || 0), 0) / goals.length) 
    : 0;
  
  const uniqueCountries = [...new Set(trips.map(t => t.country))].length;
  
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + (t.amount || 0), 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + (t.amount || 0), 0);
  const balance = totalIncome - totalExpenses;
  
  const booksRead = books.filter(b => b.status === 'completed').length;
  const booksPlanned = books.filter(b => b.status === 'wishlist').length;
  
  const wishlistTotal = wishlistItems.filter(w => !w.purchased).reduce((acc, w) => acc + (w.price || 0), 0);
  
  const thisWeekWorkouts = workouts.filter(w => {
    const workoutDate = new Date(w.date);
    const now = new Date();
    const weekAgo = new Date(now.setDate(now.getDate() - 7));
    return workoutDate >= weekAgo;
  }).length;

  // Trading stats
  const tradingPL = trades.reduce((sum, t) => sum + (t.profit_loss || 0), 0);
  const tradingWins = trades.filter(t => t.status === 'win').length;
  const tradingWinRate = trades.length > 0 ? ((tradingWins / trades.length) * 100).toFixed(0) : 0;

  // Betting stats
  const bettingPL = bets.reduce((sum, b) => sum + (b.profit_loss || 0), 0);
  const bettingWins = bets.filter(b => b.result === 'win').length;
  const settledBets = bets.filter(b => b.result === 'win' || b.result === 'loss').length;
  const bettingWinRate = settledBets > 0 ? ((bettingWins / settledBets) * 100).toFixed(0) : 0;

  const upcomingEvents = calendarEvents
    .filter(e => new Date(e.start_date) >= new Date())
    .length;

  // Tasks stats
  const today = format(new Date(), 'yyyy-MM-dd');
  const todayTasks = tasks.filter(t => t.date === today);
  const completedTasks = todayTasks.filter(t => t.completed).length;

  const handleToggleTask = (task) => {
    base44.entities.Task.update(task.id, { ...task, completed: !task.completed })
      .then(() => queryClient.invalidateQueries({ queryKey: ['tasks'] }));
  };

  const handleMoveTaskToNextDay = (task) => {
    const nextDay = addDays(new Date(task.date), 1);
    base44.entities.Task.update(task.id, { ...task, date: format(nextDay, 'yyyy-MM-dd') })
      .then(() => queryClient.invalidateQueries({ queryKey: ['tasks'] }));
  };

  const allSections = [
    {
      id: 'milestones',
      title: 'Life Milestones',
      description: 'Pin your most important life moments',
      icon: Pin,
      pageName: 'Milestones',
      stats: [
        { value: milestones.length, label: 'pinned' }
      ]
    },
    {
      id: 'tasks',
      title: 'Daily Tasks',
      description: 'Organize and track your daily to-dos',
      icon: CheckSquare,
      pageName: 'Tasks',
      stats: [
        { value: todayTasks.length, label: 'today' },
        { value: completedTasks, label: 'done' }
      ]
    },
    {
      id: 'goals',
      title: 'Goal Tracking',
      description: 'Track your short-term, mid-term, and long-term goals',
      icon: Target,
      pageName: 'Goals',
      stats: [
        { value: goals.length, label: 'goals' },
        { value: `${goalProgress}%`, label: 'avg progress' }
      ]
    },
    {
      id: 'calendar',
      title: 'Calendar',
      description: 'Manage events, reminders, and important dates',
      icon: Calendar,
      pageName: 'Calendar',
      stats: [
        { value: calendarEvents.length, label: 'events' },
        { value: upcomingEvents, label: 'upcoming' }
      ]
    },
    {
      id: 'travel',
      title: 'Travel Journal',
      description: 'Document your journeys and build your travel footprint',
      icon: Globe,
      pageName: 'Travel',
      stats: [
        { value: trips.length, label: 'trips' },
        { value: uniqueCountries, label: 'countries' }
      ]
    },
    {
      id: 'finance',
      title: 'Financial Tracking',
      description: 'Monitor your income, expenses, and savings',
      icon: Wallet,
      pageName: 'Finance',
      stats: [
        { value: transactions.length, label: 'transactions' }
      ]
    },
    {
      id: 'reading',
      title: 'Reading Tracker',
      description: 'Track your reading progress and book wishlist',
      icon: BookOpen,
      pageName: 'Reading',
      stats: [
        { value: booksRead, label: 'read' },
        { value: books.filter(b => b.status === 'reading').length, label: 'reading' }
      ]
    },
    {
      id: 'wishlist',
      title: 'Wishlist',
      description: 'Plan your future purchases and track savings',
      icon: ShoppingBag,
      pageName: 'Wishlist',
      stats: [
        { value: wishlistItems.length, label: 'items' }
      ]
    },
    {
      id: 'fitness',
      title: 'Fitness Planner',
      description: 'Plan workouts and track your fitness journey',
      icon: Dumbbell,
      pageName: 'Fitness',
      stats: [
        { value: thisWeekWorkouts, label: 'this week' }
      ]
    },
    {
      id: 'trading',
      title: 'Trading Tracker',
      description: 'Professional day trading journal and analytics',
      icon: BarChart3,
      pageName: 'Trading',
      stats: [
        { value: trades.length, label: 'trades' },
        { value: `${tradingWinRate}%`, label: 'win rate' }
      ]
    },
    {
      id: 'betting',
      title: 'Sports Betting',
      description: 'Track bets, analyze performance, manage bankroll',
      icon: Trophy,
      pageName: 'Betting',
      stats: [
        { value: bets.length, label: 'bets' },
        { value: `${bettingWinRate}%`, label: 'win rate' }
      ]
    }
  ];

  // Get user's layout preferences
  const userLayout = layoutData[0];
  const visibleWidgetIds = userLayout?.visible_widgets || allSections.map(s => s.id);
  const widgetOrder = userLayout?.widget_order || allSections.map(s => s.id);

  // Order sections based on user preferences
  const sections = widgetOrder
    .filter(id => visibleWidgetIds.includes(id))
    .map(id => allSections.find(s => s.id === id))
    .filter(Boolean);

  // Save layout mutation
  const saveLayoutMutation = useMutation({
    mutationFn: async (visibleWidgets) => {
      if (userLayout) {
        await base44.entities.DashboardLayout.update(userLayout.id, {
          visible_widgets: visibleWidgets,
          widget_order: widgetOrder.filter(id => visibleWidgets.includes(id))
        });
      } else {
        await base44.entities.DashboardLayout.create({
          visible_widgets: visibleWidgets,
          widget_order: visibleWidgets
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-layout'] });
    }
  });

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const newOrder = Array.from(widgetOrder);
    const [removed] = newOrder.splice(result.source.index, 1);
    newOrder.splice(result.destination.index, 0, removed);

    if (userLayout) {
      await base44.entities.DashboardLayout.update(userLayout.id, {
        widget_order: newOrder,
        visible_widgets: visibleWidgetIds
      });
    } else {
      await base44.entities.DashboardLayout.create({
        widget_order: newOrder,
        visible_widgets: visibleWidgetIds
      });
    }
    queryClient.invalidateQueries({ queryKey: ['dashboard-layout'] });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <LoadingSpinner size="lg" message="Loading your dashboard..." />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-[#0a0a0a] text-white pb-safe">
        {/* Mobile App Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="md:hidden pb-4 pointer-events-none"
          style={{
            zIndex: scrollY > 50 ? 5 : 30,
            opacity: Math.max(0.05, 1 - scrollY / 150),
          }}
        >
          <div className="flex items-center justify-center gap-3 pt-16 px-4">
            <motion.div
              animate={{ 
                rotate: [0, 5, -5, 0],
                scale: [1, 1.1, 1]
              }}
              transition={{ 
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl blur-xl opacity-50"></div>
              <div className="relative bg-gradient-to-br from-orange-500 to-orange-600 p-3 rounded-2xl shadow-xl">
                <Zap className="w-7 h-7 text-white" fill="currentColor" />
              </div>
            </motion.div>
            
            <div className="flex flex-col">
              <motion.h1 
                className="text-2xl font-bold tracking-tight"
                animate={{ 
                  textShadow: [
                    "0 0 20px rgba(249, 115, 22, 0.3)",
                    "0 0 30px rgba(249, 115, 22, 0.5)",
                    "0 0 20px rgba(249, 115, 22, 0.3)"
                  ]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600">
                  MOMENTUM
                </span>
              </motion.h1>
              <p className="text-xs text-gray-400 tracking-wider">Life Tracker {new Date().getFullYear()}</p>
            </div>
          </div>
        </motion.div>

        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-6 sm:py-8 lg:py-12 pt-6 md:pt-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 md:mb-12"
        >
          <div className="flex items-center gap-2 md:gap-3 mb-2">
            <div className="h-1.5 w-1.5 md:h-2 md:w-2 bg-orange-500 rounded-full animate-pulse" />
            <span className="text-xs md:text-sm text-gray-400 tracking-wider uppercase">{new Date().getFullYear()} Life Dashboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight">
            Your Year of <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-orange-300">Growth</span>
          </h1>
          <p className="text-sm md:text-base text-gray-400 mt-2 md:mt-3 max-w-xl">
            Track your goals, memories, finances, and personal growth throughout {new Date().getFullYear()}.
          </p>

          {/* Gamification Stats */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 mt-4 md:mt-6"
          >
            <StreakTracker lastLoginDate={userStats.lastLogin} currentStreak={userStats.streak} />
            <BadgeDisplay achievements={userStats.achievements} />
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-4 md:mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 md:gap-3"
          >
            <Button
              onClick={() => setShowAI(true)}
              className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white gap-2 shadow-lg shadow-orange-500/30 text-sm md:text-base py-2 md:py-2.5"
            >
              <Sparkles className="w-4 h-4" />
              Get AI Insights
            </Button>
            <Button
              onClick={() => setShowCustomizer(true)}
              variant="outline"
              className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10 gap-2 text-sm md:text-base py-2 md:py-2.5"
            >
              <Settings className="w-4 h-4" />
              Customize
            </Button>
          </motion.div>
        </motion.div>

        {/* Personal Assistant */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-6 md:mb-12"
        >
          <PersonalAssistant />
      
      {/* AI Visual Alerts */}
      <AIVisualAlert alerts={aiAlerts} />

      {/* Achievement Unlock Notification */}
      <AnimatePresence>
        {newAchievement && (
          <AchievementUnlockNotification
            achievement={newAchievement}
            onClose={() => setNewAchievement(null)}
          />
        )}
      </AnimatePresence>
        </motion.div>

        {/* Dock Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mb-6 md:mb-12"
        >
          <DockStats stats={[
            { 
              title: 'Milestones', 
              value: milestones.length, 
              icon: Pin, 
              gradientFrom: '#fb923c', 
              gradientTo: '#f97316',
              glowColor: '#fb923c',
              pageName: 'Milestones'
            },
            { 
              title: 'Today\'s Tasks', 
              value: `${completedTasks}/${todayTasks.length}`, 
              icon: CheckSquare, 
              gradientFrom: '#f97316', 
              gradientTo: '#ea580c',
              glowColor: '#f97316',
              pageName: 'Tasks'
            },
            { 
              title: 'Goals Progress', 
              value: `${goalProgress}%`, 
              icon: Target, 
              gradientFrom: '#f97316', 
              gradientTo: '#ea580c',
              glowColor: '#f97316',
              pageName: 'Goals'
            },
            { 
              title: 'Upcoming Events', 
              value: upcomingEvents, 
              icon: Calendar, 
              gradientFrom: '#8b5cf6', 
              gradientTo: '#7c3aed',
              glowColor: '#8b5cf6',
              pageName: 'Calendar'
            },
            { 
              title: 'Countries Visited', 
              value: uniqueCountries, 
              icon: MapPin, 
              gradientFrom: '#6b7280', 
              gradientTo: '#4b5563',
              glowColor: '#6b7280',
              pageName: 'Travel'
            },
            { 
              title: 'Balance', 
              value: `${balance >= 0 ? '+' : ''}${Math.abs(balance).toLocaleString('en-US', { maximumFractionDigits: 0 })}`, 
              icon: DollarSign, 
              gradientFrom: balance >= 0 ? '#f97316' : '#1f2937', 
              gradientTo: balance >= 0 ? '#ea580c' : '#111827',
              glowColor: balance >= 0 ? '#f97316' : '#1f2937',
              pageName: 'Finance'
            },
            { 
              title: 'Books Read', 
              value: `${booksRead}/${booksRead + booksPlanned}`, 
              icon: Book, 
              gradientFrom: '#9ca3af', 
              gradientTo: '#6b7280',
              glowColor: '#9ca3af',
              pageName: 'Reading'
            },
            { 
              title: 'Wishlist Total', 
              value: `${wishlistTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })}`, 
              icon: Heart, 
              gradientFrom: '#fb923c', 
              gradientTo: '#f97316',
              glowColor: '#fb923c',
              pageName: 'Wishlist'
            },
            { 
              title: 'Workouts This Week', 
              value: thisWeekWorkouts, 
              icon: Activity, 
              gradientFrom: '#4b5563', 
              gradientTo: '#374151',
              glowColor: '#4b5563',
              pageName: 'Fitness'
            },
            { 
              title: 'Trading P/L', 
              value: tradingPL >= 0 ? `+${tradingPL.toFixed(0)}` : tradingPL.toFixed(0), 
              icon: BarChart3, 
              gradientFrom: tradingPL >= 0 ? '#fdba74' : '#1f2937', 
              gradientTo: tradingPL >= 0 ? '#fb923c' : '#111827',
              glowColor: tradingPL >= 0 ? '#fdba74' : '#1f2937',
              pageName: 'Trading'
            },
            { 
              title: 'Betting P/L', 
              value: bettingPL >= 0 ? `+${bettingPL.toFixed(0)}` : bettingPL.toFixed(0), 
              icon: Trophy, 
              gradientFrom: '#d1d5db', 
              gradientTo: '#9ca3af',
              glowColor: '#d1d5db',
              pageName: 'Betting'
            },
            { 
              title: 'Timer', 
              value: timerState.timeLeft > 0 
                ? `${Math.floor(timerState.timeLeft / 60)}:${String(timerState.timeLeft % 60).padStart(2, '0')}`
                : '⏱️', 
              icon: Timer, 
              gradientFrom: '#f59e0b', 
              gradientTo: '#fbbf24',
              glowColor: '#f59e0b',
              onClick: () => setShowTimer(true),
              isActive: timerState.timeLeft > 0
            }
          ]} />
        </motion.div>

        {/* Today's Tasks Widget */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          className="mb-6 md:mb-12"
        >
          <TodayTasksWidget 
            tasks={tasks}
            onToggle={handleToggleTask}
            onMoveToNextDay={handleMoveTaskToNextDay}
          />
        </motion.div>

        {/* Main Sections Grid */}
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="dashboard-widgets">
            {(provided) => (
              <div 
                {...provided.droppableProps}
                ref={provided.innerRef}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-6 mb-6 md:mb-12"
              >
                {sections.map((section, index) => (
                  <Draggable key={section.id} draggableId={section.id} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        style={{
                          ...provided.draggableProps.style,
                          opacity: snapshot.isDragging ? 0.8 : 1,
                        }}
                      >
                        <SectionCard
                          {...section}
                          delay={0.3 + index * 0.1}
                        />
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        {/* Bottom Summary */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="bg-gradient-to-br from-white/[0.05] to-transparent border border-white/10 rounded-2xl md:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xl shadow-black/20"
        >
          <h2 className="text-lg md:text-xl font-semibold mb-4 md:mb-6 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-orange-500" />
            Year Overview
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
            {/* Overall Progress Ring */}
            <div className="flex flex-col items-center">
              <ProgressRing progress={goalProgress} delay={1} />
              <p className="text-sm text-gray-400 mt-3">Overall Goal Progress</p>
            </div>

            {/* Financial Summary */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-400">Financial Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Income</span>
                  <span className="text-green-400 font-medium">+{totalIncome.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Expenses</span>
                  <span className="text-red-400 font-medium">-{totalExpenses.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
                </div>
                <div className="h-px bg-white/10" />
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Balance</span>
                  <span className={`font-semibold ${balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {balance.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Travel Stats */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-400">Travel Footprint</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Destinations</span>
                  <span className="text-white font-medium">{trips.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Countries</span>
                  <span className="text-white font-medium">{uniqueCountries}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Continents</span>
                  <span className="text-white font-medium">{[...new Set(trips.map(t => t.continent))].length}</span>
                </div>
              </div>
            </div>

            {/* Activity Stats */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-400">Activity & Reading</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Books completed</span>
                  <span className="text-white font-medium">{booksRead}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Weekly workouts</span>
                  <span className="text-white font-medium">{thisWeekWorkouts}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Total workouts</span>
                  <span className="text-white font-medium">{workouts.length}</span>
                </div>
              </div>
            </div>

            {/* Trading & Betting */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-400">Trading & Betting</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Trading P/L</span>
                  <span className={`font-medium ${tradingPL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {tradingPL >= 0 ? '+' : ''}{tradingPL.toFixed(0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Trading Win Rate</span>
                  <span className="text-white font-medium">{tradingWinRate}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Betting P/L</span>
                  <span className={`font-medium ${bettingPL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {bettingPL >= 0 ? '+' : ''}{bettingPL.toFixed(0)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Betting Win Rate</span>
                  <span className="text-white font-medium">{bettingWinRate}%</span>
                </div>
              </div>
            </div>
          </div>
          </motion.div>

          {/* Log Out Button */}
          <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="flex justify-center mt-12 mb-6"
          >
          <button
            onClick={() => base44.auth.logout()}
            className="flex items-center gap-2 text-gray-500 hover:text-red-400 transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
          </motion.div>

          {/* AI Assistant, Customizer & Timer */}
        <AnimatePresence>
          {showOnboarding && (
            <OnboardingGuide onComplete={() => setShowOnboarding(false)} />
          )}
          {showTimer && (
            <EggTimer onClose={() => setShowTimer(false)} />
          )}
          {showAI && (
            <AIAssistant
              context={{
                type: 'summary',
                goals: { total: goals.length, avgProgress: goalProgress },
                travel: { trips: trips.length, countries: uniqueCountries },
                finance: { balance, income: totalIncome, expenses: totalExpenses },
                reading: { read: booksRead, reading: books.filter(b => b.status === 'reading').length },
                fitness: { weeklyWorkouts: thisWeekWorkouts, total: workouts.length },
                trading: { pl: tradingPL, winRate: tradingWinRate, totalTrades: trades.length },
                betting: { pl: bettingPL, winRate: bettingWinRate, totalBets: bets.length }
              }}
              onClose={() => setShowAI(false)}
            />
          )}
          {showCustomizer && (
            <DashboardCustomizer
              availableWidgets={allSections}
              visibleWidgets={visibleWidgetIds}
              onSave={(selected) => saveLayoutMutation.mutate(selected)}
              onClose={() => setShowCustomizer(false)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
    </PageTransition>
  );
}