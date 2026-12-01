import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Calendar, MapPin, TrendingUp, TrendingDown, 
  AlertCircle, Target, Cake, DollarSign, ChevronDown, ChevronUp, RefreshCw,
  CheckSquare, Trophy, Zap, Lightbulb
} from 'lucide-react';
import { format, differenceInDays, isSameDay, parseISO } from 'date-fns';

export default function PersonalAssistant({ mode = 'dashboard', aiFeatures = [] }) {
  const [isHovered, setIsHovered] = useState(false);
  const [marketData, setMarketData] = useState(null);
  const [loadingMarket, setLoadingMarket] = useState(false);
  const [isEnabled, setIsEnabled] = useState(() => {
    const saved = localStorage.getItem('personalAssistantEnabled');
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    const handleStorageChange = () => {
      const saved = localStorage.getItem('personalAssistantEnabled');
      setIsEnabled(saved === null ? true : saved === 'true');
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('personalAssistantToggle', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('personalAssistantToggle', handleStorageChange);
    };
  }, []);

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.Goal.list()
  });

  const { data: trips = [] } = useQuery({
    queryKey: ['trips'],
    queryFn: () => base44.entities.Trip.list()
  });

  const { data: events = [] } = useQuery({
    queryKey: ['calendarevents'],
    queryFn: () => base44.entities.CalendarEvent.list()
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list()
  });

  const { data: bets = [] } = useQuery({
    queryKey: ['bets'],
    queryFn: () => base44.entities.Bet.list('-date')
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list()
  });

  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [loadingAI, setLoadingAI] = useState(false);

  const fetchMarketData = async () => {
    setLoadingMarket(true);
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Get current real-time market prices for: Tesla stock (TSLA), Bitcoin (BTC), and Gold (per ounce).
        
Return ONLY the current prices with brief trend analysis and buying recommendation.
Format: For each asset provide current price, 24h change %, and whether it's a good buying opportunity (yes/no with brief reason).

Be concise and factual. Today's date: ${format(new Date(), 'MMM d, yyyy')}`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            tesla: {
              type: "object",
              properties: {
                price: { type: "number" },
                change_24h: { type: "number" },
                buying_opportunity: { type: "boolean" },
                reason: { type: "string" }
              }
            },
            bitcoin: {
              type: "object",
              properties: {
                price: { type: "number" },
                change_24h: { type: "number" },
                buying_opportunity: { type: "boolean" },
                reason: { type: "string" }
              }
            },
            gold: {
              type: "object",
              properties: {
                price: { type: "number" },
                change_24h: { type: "number" },
                buying_opportunity: { type: "boolean" },
                reason: { type: "string" }
              }
            }
          }
        }
      });
      setMarketData(result);
    } catch (error) {
      console.error('Failed to fetch market data:', error);
    }
    setLoadingMarket(false);
  };

  const generateAISuggestions = async () => {
    setLoadingAI(true);
    try {
      // Prepare context about user's data
      const recentGoals = goals.slice(0, 5).map(g => `${g.title} (${g.progress}% complete, ${g.priority} priority)`).join('; ');
      const recentBets = bets.slice(0, 10);
      const betStats = {
        totalBets: recentBets.length,
        wins: recentBets.filter(b => b.result === 'win').length,
        losses: recentBets.filter(b => b.result === 'loss').length,
        avgOdds: recentBets.length > 0 ? (recentBets.reduce((sum, b) => sum + b.odds, 0) / recentBets.length).toFixed(2) : 0,
        sports: [...new Set(recentBets.map(b => b.sport))]
      };
      const todayTaskCount = tasks.filter(t => isSameDay(new Date(t.date), today) && !t.completed).length;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a personal productivity and strategy coach. Based on the user's data, provide 3-4 concise, actionable, and personalized suggestions.

User's Current Data:
- Active Goals: ${recentGoals || 'None'}
- Today's Tasks: ${todayTaskCount} pending
- Recent Betting: ${betStats.totalBets} bets, ${betStats.wins}W-${betStats.losses}L, avg odds ${betStats.avgOdds}, sports: ${betStats.sports.join(', ')}
- High Priority Goals: ${urgentGoals.length} goals need attention

Provide suggestions in these categories (choose 3-4 most relevant):
1. Goal Management: New goal ideas based on their current goals, or ways to accelerate progress
2. Task Optimization: Suggestions for better task planning
3. Betting Strategy: Insights on their betting patterns (risk management, diversification, etc.)
4. Productivity: Time management or habit formation tips

Be specific, actionable, and encouraging. Keep each suggestion to 1-2 sentences.`,
        response_json_schema: {
          type: "object",
          properties: {
            suggestions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category: { type: "string" },
                  text: { type: "string" },
                  icon: { type: "string", enum: ["target", "zap", "trophy", "sparkles"] }
                }
              }
            }
          }
        }
      });
      setAiSuggestions(result);
    } catch (error) {
      console.error('Failed to generate AI suggestions:', error);
    }
    setLoadingAI(false);
  };

  useEffect(() => {
    fetchMarketData();
    generateAISuggestions();
  }, []);

  // Today's tasks from goals and task entity
  const today = new Date();
  const todaysTasks = goals.filter(goal => {
    if (!goal.work_dates) return false;
    return goal.work_dates.some(date => isSameDay(parseISO(date), today));
  });

  const todayTasksFromEntity = tasks.filter(t => isSameDay(new Date(t.date), today) && !t.completed);
  const allTodaysTasks = [...todaysTasks, ...todayTasksFromEntity];

  // Today's events
  const todaysEvents = events.filter(event => {
    const eventDate = new Date(event.start_date);
    return isSameDay(eventDate, today) && !event.completed;
  }).sort((a, b) => new Date(a.start_date) - new Date(b.start_date));

  // Upcoming trips
  const upcomingTrips = trips
    .filter(trip => new Date(trip.arrival_date) > today)
    .sort((a, b) => new Date(a.arrival_date) - new Date(b.arrival_date))
    .slice(0, 3);

  // Upcoming birthdays
  const upcomingBirthdays = events
    .filter(event => event.category === 'birthday' && new Date(event.start_date) >= today)
    .sort((a, b) => new Date(a.start_date) - new Date(b.start_date))
    .slice(0, 3);

  // High priority incomplete goals
  const urgentGoals = goals
    .filter(goal => goal.priority === 'high' && !goal.completed && goal.progress < 100)
    .slice(0, 3);

  // Financial insights
  const thisMonth = new Date().getMonth();
  const monthTransactions = transactions.filter(t => {
    const tDate = new Date(t.date);
    return tDate.getMonth() === thisMonth;
  });
  const monthExpenses = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const monthIncome = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);

  // Betting performance (last 30 days)
  const last30Days = new Date();
  last30Days.setDate(last30Days.getDate() - 30);
  const recentBets = bets.filter(b => new Date(b.date) >= last30Days);
  const settledRecentBets = recentBets.filter(b => b.result === 'win' || b.result === 'loss');
  const recentWins = recentBets.filter(b => b.result === 'win').length;
  const recentWinRate = settledRecentBets.length > 0 ? ((recentWins / settledRecentBets.length) * 100).toFixed(0) : 0;
  const recentPL = recentBets.reduce((sum, b) => sum + (b.profit_loss || 0), 0);

  const getMarketIcon = (change) => {
    if (change > 0) return <TrendingUp className="w-4 h-4 text-green-400" />;
    if (change < 0) return <TrendingDown className="w-4 h-4 text-red-400" />;
    return <DollarSign className="w-4 h-4 text-gray-400" />;
  };

  const getSuggestionIcon = (iconName) => {
    switch(iconName) {
      case 'target': return <Target className="w-4 h-4" />;
      case 'trophy': return <Trophy className="w-4 h-4" />;
      case 'zap': return <Zap className="w-4 h-4" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
  };

  if (!isEnabled) return null;

  return (
    <div 
      className="fixed top-24 right-0 z-30 hidden md:block"
      onMouseEnter={() => { setIsHovered(true); if (!marketData) fetchMarketData(); }}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Glass-style toggle */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="relative cursor-pointer"
      >
        <motion.div
          animate={{
            x: isHovered ? -8 : 0
          }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 30
          }}
          className="relative"
        >
          {/* Glass toggle button */}
          <div className="w-8 h-24 rounded-l-2xl bg-gradient-to-l from-white/10 to-white/5 backdrop-blur-md border-l border-t border-b border-white/20 shadow-lg flex flex-col items-center justify-center gap-2 hover:from-orange-500/20 hover:to-orange-600/10 transition-all">
            <motion.div
              animate={{
                rotate: [0, 10, -10, 0]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <Sparkles className="w-4 h-4 text-orange-400" />
            </motion.div>
            
            {/* Notification Badge */}
            {(todaysEvents.length > 0 || urgentGoals.length > 0 || allTodaysTasks.length > 0) && (
              <motion.div
                animate={{
                  scale: [1, 1.15, 1]
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity
                }}
                className="absolute -left-1 top-2 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white border border-[#0a0a0a] shadow-lg shadow-red-500/50"
              >
                {todaysEvents.length + urgentGoals.length + allTodaysTasks.length}
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>

      {/* Hover Panel - appears to the left */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            onWheel={(e) => e.stopPropagation()}
            className="absolute top-0 right-10 z-50 w-[420px] max-h-[calc(100vh-8rem)] overflow-y-auto bg-gradient-to-br from-[#1a1a1a] to-[#111] border border-orange-500/30 rounded-2xl shadow-2xl shadow-orange-500/20 scrollbar-thin scrollbar-thumb-orange-500/20 scrollbar-track-transparent"
          >
            {/* Header */}
            <div className="sticky top-0 bg-gradient-to-br from-orange-500/20 to-orange-600/10 backdrop-blur-sm border-b border-orange-500/30 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-orange-400" />
                  <h3 className="text-base font-bold text-white">
                    {mode === 'travel' ? 'Travel AI Features' : 'Personal Assistant'}
                  </h3>
                </div>
                {mode === 'dashboard' && (
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); generateAISuggestions(); }}
                      className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                      disabled={loadingAI}
                      title="Refresh AI suggestions"
                    >
                      <Lightbulb className={`w-4 h-4 text-purple-400 ${loadingAI ? 'animate-pulse' : ''}`} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); fetchMarketData(); }}
                      className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                      disabled={loadingMarket}
                      title="Refresh market data"
                    >
                      <RefreshCw className={`w-4 h-4 text-gray-400 ${loadingMarket ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {mode === 'travel' ? 'AI-powered travel planning tools' : 'Your daily briefing & insights'}
              </p>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {mode === 'travel' && aiFeatures.length > 0 ? (
                <div className="space-y-3">
                  {aiFeatures.map((feature, index) => (
                    <motion.button
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        feature.onClick();
                      }}
                      className="w-full text-left p-4 bg-white/5 hover:bg-orange-500/20 border border-white/10 hover:border-orange-500/30 rounded-lg transition-all group"
                    >
                      <h4 className="text-sm font-semibold text-white group-hover:text-orange-400 mb-1 transition-colors">
                        {feature.name}
                      </h4>
                      <p className="text-xs text-gray-400">{feature.description}</p>
                    </motion.button>
                  ))}
                </div>
              ) : mode === 'dashboard' ? (
                <React.Fragment>
              {/* AI Suggestions */}
              {aiSuggestions?.suggestions && aiSuggestions.suggestions.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-purple-400 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4" />
                    AI Suggestions for You
                  </h4>
                  <div className="space-y-2">
                    {aiSuggestions.suggestions.map((suggestion, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="p-4 bg-gradient-to-r from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-lg"
                      >
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400 mt-0.5">
                            {getSuggestionIcon(suggestion.icon)}
                          </div>
                          <div className="flex-1">
                            <p className="text-xs font-semibold text-purple-300 mb-1">{suggestion.category}</p>
                            <p className="text-sm text-white leading-relaxed">{suggestion.text}</p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Today's Tasks (Enhanced) */}
              {allTodaysTasks.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-orange-400 flex items-center gap-2">
                    <CheckSquare className="w-4 h-4" />
                    Key Tasks Today ({allTodaysTasks.length})
                  </h4>
                  <div className="space-y-2">
                    {todayTasksFromEntity.slice(0, 3).map(task => (
                      <div key={task.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                        <div className="flex-1">
                          <p className="text-sm text-white font-medium">{task.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              task.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                              task.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                              'bg-blue-500/20 text-blue-400'
                            }`}>
                              {task.priority}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {todaysTasks.slice(0, 2).map(goal => (
                      <div key={goal.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                        <div className="flex-1">
                          <p className="text-sm text-white font-medium">{goal.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 bg-white/10 rounded-full h-1.5 max-w-[100px]">
                              <div 
                                className="bg-orange-500 h-full rounded-full transition-all"
                                style={{ width: `${goal.progress}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-400">{goal.progress}%</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Today's Schedule */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-orange-400 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Today's Schedule
                </h4>
                {todaysEvents.length === 0 ? (
                  <p className="text-sm text-gray-500">No events scheduled for today</p>
                ) : (
                  <div className="space-y-2">
                    {todaysEvents.map(event => (
                      <div key={event.id} className="flex items-start gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                        <div className="text-xs text-gray-400 min-w-[60px]">
                          {format(new Date(event.start_date), 'HH:mm')}
                        </div>
                        <div>
                          <p className="text-sm text-white font-medium">{event.title}</p>
                          {event.description && (
                            <p className="text-xs text-gray-400 mt-0.5">{event.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Goal Progress Updates */}
              {urgentGoals.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-orange-400 flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    Active Goal Progress
                  </h4>
                  <div className="space-y-2">
                    {urgentGoals.map(goal => (
                      <div key={goal.id} className="p-3 bg-gradient-to-r from-orange-500/10 to-orange-600/5 rounded-lg border border-orange-500/20">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm text-white font-medium">{goal.title}</p>
                          <span className="text-xs font-bold text-orange-400">{goal.progress}%</span>
                        </div>
                        <div className="bg-white/10 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-orange-500 to-orange-600 h-full rounded-full transition-all"
                            style={{ width: `${goal.progress}%` }}
                          />
                        </div>
                        {goal.deadline && (
                          <p className="text-xs text-gray-400 mt-2">
                            Due: {format(new Date(goal.deadline), 'MMM d')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Betting Performance Summary */}
              {recentBets.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-yellow-400 flex items-center gap-2">
                    <Trophy className="w-4 h-4" />
                    Betting Performance (30 Days)
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 bg-white/5 rounded-lg">
                      <p className="text-xs text-gray-400 mb-1">Win Rate</p>
                      <p className={`text-lg font-bold ${recentWinRate >= 50 ? 'text-green-400' : 'text-red-400'}`}>
                        {recentWinRate}%
                      </p>
                    </div>
                    <div className="p-3 bg-white/5 rounded-lg">
                      <p className="text-xs text-gray-400 mb-1">Total P/L</p>
                      <p className={`text-lg font-bold ${recentPL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {recentPL >= 0 ? '+' : ''}{recentPL.toFixed(0)}
                      </p>
                    </div>
                  </div>
                  <div className="p-3 bg-gradient-to-r from-yellow-500/10 to-yellow-600/5 border border-yellow-500/20 rounded-lg">
                    <p className="text-xs text-gray-400 mb-1">Recent Activity</p>
                    <p className="text-sm text-white">
                      {recentBets.length} bets • {recentWins}W-{settledRecentBets.length - recentWins}L
                    </p>
                  </div>
                </div>
              )}

              {/* Upcoming Trips */}
              {upcomingTrips.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-orange-400 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Upcoming Trips
                  </h4>
                  <div className="space-y-2">
                    {upcomingTrips.map(trip => {
                      const daysUntil = differenceInDays(new Date(trip.arrival_date), today);
                      return (
                        <div key={trip.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                          <div>
                            <p className="text-sm text-white font-medium">{trip.destination}, {trip.country}</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {format(new Date(trip.arrival_date), 'MMM d, yyyy')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-orange-400">{daysUntil}</p>
                            <p className="text-xs text-gray-400">days</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Upcoming Birthdays */}
              {upcomingBirthdays.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-orange-400 flex items-center gap-2">
                    <Cake className="w-4 h-4" />
                    Upcoming Birthdays
                  </h4>
                  <div className="space-y-2">
                    {upcomingBirthdays.map(birthday => {
                      const daysUntil = differenceInDays(new Date(birthday.start_date), today);
                      return (
                        <div key={birthday.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                          <p className="text-sm text-white">{birthday.title}</p>
                          <p className="text-xs text-gray-400">
                            {daysUntil === 0 ? 'Today!' : `in ${daysUntil} days`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Financial Health */}
              {monthIncome > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-green-400 flex items-center gap-2">
                    <DollarSign className="w-4 h-4" />
                    This Month
                  </h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                      <span className="text-sm text-gray-400">Income</span>
                      <span className="text-sm font-semibold text-green-400">+{(monthIncome/1000).toFixed(1)}k</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                      <span className="text-sm text-gray-400">Expenses</span>
                      <span className="text-sm font-semibold text-red-400">-{(monthExpenses/1000).toFixed(1)}k</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-orange-500/10 rounded-lg border border-orange-500/20">
                      <span className="text-sm text-white">Spending Rate</span>
                      <span className={`text-sm font-bold ${(monthExpenses/monthIncome) > 0.9 ? 'text-red-400' : 'text-green-400'}`}>
                        {((monthExpenses/monthIncome) * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Market Insights */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-orange-400 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Market Watch
                </h4>
                {loadingMarket ? (
                  <div className="p-4 bg-white/5 rounded-lg text-center">
                    <RefreshCw className="w-5 h-5 text-gray-400 animate-spin mx-auto mb-2" />
                    <p className="text-xs text-gray-400">Fetching live prices...</p>
                  </div>
                ) : marketData ? (
                  <div className="space-y-2">
                    {/* Tesla */}
                    <div className={`p-3 rounded-lg border ${marketData.tesla?.buying_opportunity ? 'bg-green-500/10 border-green-500/30' : 'bg-white/5 border-white/10'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-white">Tesla (TSLA)</span>
                          {getMarketIcon(marketData.tesla?.change_24h)}
                        </div>
                        <span className="text-sm font-bold text-white">${marketData.tesla?.price?.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={marketData.tesla?.change_24h >= 0 ? 'text-green-400' : 'text-red-400'}>
                          {marketData.tesla?.change_24h >= 0 ? '+' : ''}{marketData.tesla?.change_24h?.toFixed(2)}%
                        </span>
                        {marketData.tesla?.buying_opportunity && (
                          <span className="text-green-400 font-medium">🎯 Buy opportunity</span>
                        )}
                      </div>
                      {marketData.tesla?.reason && (
                        <p className="text-xs text-gray-400 mt-2">{marketData.tesla.reason}</p>
                      )}
                    </div>

                    {/* Bitcoin */}
                    <div className={`p-3 rounded-lg border ${marketData.bitcoin?.buying_opportunity ? 'bg-green-500/10 border-green-500/30' : 'bg-white/5 border-white/10'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-white">Bitcoin (BTC)</span>
                          {getMarketIcon(marketData.bitcoin?.change_24h)}
                        </div>
                        <span className="text-sm font-bold text-white">${marketData.bitcoin?.price?.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={marketData.bitcoin?.change_24h >= 0 ? 'text-green-400' : 'text-red-400'}>
                          {marketData.bitcoin?.change_24h >= 0 ? '+' : ''}{marketData.bitcoin?.change_24h?.toFixed(2)}%
                        </span>
                        {marketData.bitcoin?.buying_opportunity && (
                          <span className="text-green-400 font-medium">🎯 Buy opportunity</span>
                        )}
                      </div>
                      {marketData.bitcoin?.reason && (
                        <p className="text-xs text-gray-400 mt-2">{marketData.bitcoin.reason}</p>
                      )}
                    </div>

                    {/* Gold */}
                    <div className={`p-3 rounded-lg border ${marketData.gold?.buying_opportunity ? 'bg-green-500/10 border-green-500/30' : 'bg-white/5 border-white/10'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-white">Gold (oz)</span>
                          {getMarketIcon(marketData.gold?.change_24h)}
                        </div>
                        <span className="text-sm font-bold text-white">${marketData.gold?.price?.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={marketData.gold?.change_24h >= 0 ? 'text-green-400' : 'text-red-400'}>
                          {marketData.gold?.change_24h >= 0 ? '+' : ''}{marketData.gold?.change_24h?.toFixed(2)}%
                        </span>
                        {marketData.gold?.buying_opportunity && (
                          <span className="text-green-400 font-medium">🎯 Buy opportunity</span>
                        )}
                      </div>
                      {marketData.gold?.reason && (
                        <p className="text-xs text-gray-400 mt-2">{marketData.gold.reason}</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 p-3 bg-white/5 rounded-lg">
                    Click refresh to load market data
                  </p>
                )}
              </div>
              </React.Fragment>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}