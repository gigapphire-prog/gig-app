import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { Dumbbell, Plus, Flame, Clock, Calendar, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, startOfWeek, endOfWeek, isWithinInterval, subWeeks } from 'date-fns';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import WorkoutForm from '@/components/fitness/WorkoutForm';
import WorkoutCard from '@/components/fitness/WorkoutCard';
import WeeklyCalendar from '@/components/fitness/WeeklyCalendar';
import GoalCounter from '@/components/fitness/GoalCounter';
import RestDayTracker from '@/components/fitness/RestDayTracker';
import { GoalProgressAutomation } from '@/components/goals/GoalProgressAutomation';

export default function Fitness() {
  const [showForm, setShowForm] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  const queryClient = useQueryClient();

  const { data: workouts = [], isLoading } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => base44.entities.Workout.list('-date')
  });

  const { data: fitnessGoals = [] } = useQuery({
    queryKey: ['fitnessGoals'],
    queryFn: () => base44.entities.FitnessGoal.list('-week_start_date')
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.Goal.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Workout.create(data),
    onSuccess: async (workout) => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      // Auto-update health goals
      await GoalProgressAutomation.updateHealthGoalsFromWorkout(workout, goals);
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setShowForm(false);
      setSelectedDate(null);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Workout.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      setEditingWorkout(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Workout.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workouts'] })
  });

  const handleSave = (data) => {
    if (editingWorkout) {
      updateMutation.mutate({ id: editingWorkout.id, data });
    } else {
      createMutation.mutate(selectedDate ? { ...data, date: format(selectedDate, 'yyyy-MM-dd') } : data);
    }
  };

  const handleDayClick = (day) => {
    setSelectedDate(day);
    setShowForm(true);
  };

  // This week stats
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  
  const thisWeekWorkouts = workouts.filter(w => {
    const wDate = new Date(w.date);
    return isWithinInterval(wDate, { start: weekStart, end: weekEnd });
  });

  // Get active weekly goal
  const activeGoal = fitnessGoals.find(g => g.active) || { target_days_per_week: 4 };
  const uniqueWorkoutDays = new Set(thisWeekWorkouts.map(w => w.date)).size;

  // Last week for comparison
  const lastWeekStart = subWeeks(weekStart, 1);
  const lastWeekEnd = subWeeks(weekEnd, 1);
  const lastWeekWorkouts = workouts.filter(w => {
    const wDate = new Date(w.date);
    return isWithinInterval(wDate, { start: lastWeekStart, end: lastWeekEnd });
  });

  const thisWeekMinutes = thisWeekWorkouts.reduce((sum, w) => sum + (w.duration_minutes || 0), 0);
  const lastWeekMinutes = lastWeekWorkouts.reduce((sum, w) => sum + (w.duration_minutes || 0), 0);
  
  // Streak calculation (consecutive days with workouts)
  const calculateStreak = () => {
    if (workouts.length === 0) return 0;
    
    const sortedDates = [...new Set(workouts.map(w => w.date))].sort().reverse();
    let streak = 0;
    let currentDate = new Date();
    
    for (const dateStr of sortedDates) {
      const workoutDate = new Date(dateStr);
      const diffDays = Math.floor((currentDate - workoutDate) / (1000 * 60 * 60 * 24));
      
      if (diffDays <= 1) {
        streak++;
        currentDate = workoutDate;
      } else {
        break;
      }
    }
    
    return streak;
  };

  const streak = calculateStreak();

  // Workout type breakdown
  const typeBreakdown = workouts.reduce((acc, w) => {
    acc[w.type] = (acc[w.type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Fitness Planner"
          subtitle="Track workouts and build healthy habits"
          icon={Dumbbell}
        />

        {/* Goal Counter */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <GoalCounter 
            targetDays={activeGoal.target_days_per_week}
            completedDays={uniqueWorkoutDays}
            weekRange={`${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d')}`}
          />
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-orange-500/20 rounded-lg">
                <Dumbbell className="w-5 h-5 text-orange-400" />
              </div>
              <span className="text-xs text-gray-500">This Week</span>
            </div>
            <p className="text-sm text-gray-400 mb-1">Workouts</p>
            <p className="text-2xl font-bold text-white">{thisWeekWorkouts.length}</p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Clock className="w-5 h-5 text-green-400" />
              </div>
              <span className="text-xs text-gray-500">This Week</span>
            </div>
            <p className="text-sm text-gray-400 mb-1">Minutes</p>
            <p className="text-2xl font-bold text-green-400">{thisWeekMinutes}</p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <Flame className="w-5 h-5 text-red-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Streak</p>
            <p className="text-2xl font-bold text-red-400">{streak} days</p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <TrendingUp className="w-5 h-5 text-purple-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Total Workouts</p>
            <p className="text-2xl font-bold text-purple-400">{workouts.length}</p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Weekly Calendar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-orange-500" />
                  This Week
                </h2>
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Log Workout
                </Button>
              </div>
              <WeeklyCalendar workouts={workouts} onDayClick={handleDayClick} />
            </motion.div>

            {/* Recent Workouts */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
            >
              <h2 className="text-lg font-semibold text-white mb-4">Recent Activity</h2>
              
              {isLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : workouts.length === 0 ? (
                <EmptyState
                  icon={Dumbbell}
                  title="No workouts yet"
                  description="Start your fitness journey today"
                  actionLabel="Log First Workout"
                  onAction={() => setShowForm(true)}
                />
              ) : (
                <div className="space-y-2">
                  {workouts.slice(0, 10).map((workout, index) => (
                    <WorkoutCard
                      key={workout.id}
                      workout={workout}
                      onEdit={setEditingWorkout}
                      onDelete={(id) => deleteMutation.mutate(id)}
                      delay={index * 0.03}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          {/* Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6"
          >
            {/* Rest Day Tracker */}
            <RestDayTracker />

            {/* Week Comparison */}
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Week Comparison</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-gray-400">This Week</span>
                    <span className="text-sm font-medium text-orange-500">{thisWeekMinutes} min</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((thisWeekMinutes / 300) * 100, 100)}%` }}
                      transition={{ duration: 0.8 }}
                      className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-gray-400">Last Week</span>
                    <span className="text-sm font-medium text-gray-500">{lastWeekMinutes} min</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((lastWeekMinutes / 300) * 100, 100)}%` }}
                      transition={{ duration: 0.8, delay: 0.2 }}
                      className="h-full bg-gray-600 rounded-full"
                    />
                  </div>
                </div>
              </div>
              {thisWeekMinutes > lastWeekMinutes && (
                <p className="text-sm text-green-400 mt-4 flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  +{thisWeekMinutes - lastWeekMinutes} min from last week
                </p>
              )}
            </div>

            {/* Workout Types */}
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Activity Breakdown</h3>
              <div className="space-y-3">
                {Object.entries(typeBreakdown).sort(([,a], [,b]) => b - a).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between">
                    <span className="text-sm text-gray-400 capitalize">{type}</span>
                    <span className="text-sm font-medium text-white bg-white/10 px-2 py-0.5 rounded-md">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Form Modal */}
        {(showForm || editingWorkout) && (
          <WorkoutForm
            workout={editingWorkout}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingWorkout(null);
              setSelectedDate(null);
            }}
          />
        )}
      </div>
    </div>
  );
}