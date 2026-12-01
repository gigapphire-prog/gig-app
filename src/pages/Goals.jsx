import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Plus, Filter, Search, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import GoalForm from '@/components/goals/GoalForm';
import GoalCard from '@/components/goals/GoalCard';
import GoalsSidebar from '@/components/goals/GoalsSidebar';
import AIAssistant from '@/components/common/AIAssistant';
import ProactiveInsights from '@/components/goals/ProactiveInsights';
import AutoTaskGenerator from '@/components/goals/AutoTaskGenerator';
import AIGoalSuggestions from '@/components/goals/AIGoalSuggestions';

export default function Goals() {
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterHorizon, setFilterHorizon] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showAI, setShowAI] = useState(false);

  const queryClient = useQueryClient();

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.Goal.list('-created_date')
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list()
  });

  const { data: trades = [] } = useQuery({
    queryKey: ['trades'],
    queryFn: () => base44.entities.Trade.list()
  });

  const { data: bets = [] } = useQuery({
    queryKey: ['bets'],
    queryFn: () => base44.entities.Bet.list()
  });

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => base44.entities.Workout.list()
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list()
  });

  const { data: trips = [] } = useQuery({
    queryKey: ['trips'],
    queryFn: () => base44.entities.Trip.list()
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me()
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Goal.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Goal.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setEditingGoal(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Goal.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] })
  });

  const handleSave = (data) => {
    if (editingGoal) {
      updateMutation.mutate({ id: editingGoal.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const filteredGoals = goals.filter(goal => {
    const matchesSearch = goal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (goal.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || goal.category === filterCategory;
    const matchesHorizon = filterHorizon === 'all' || goal.time_horizon === filterHorizon;
    const matchesPriority = filterPriority === 'all' || goal.priority === filterPriority;
    return matchesSearch && matchesCategory && matchesHorizon && matchesPriority;
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Goal Tracking"
          subtitle="Track your progress towards personal and professional goals"
          icon={Target}
        />

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Content */}
          <div className="flex-1">
            {/* Actions Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 mb-6"
            >
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <Input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search goals..."
                    className="pl-10 bg-white/5 border-white/10 text-white"
                  />
                </div>
                <Button
                  onClick={() => setShowAI(true)}
                  variant="outline"
                  className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10 gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Tips
                </Button>
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Goal
                </Button>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap gap-3 mt-4">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <span className="text-sm text-gray-400">Filters:</span>
                </div>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-[130px] bg-white/5 border-white/10 text-gray-300 h-8 text-sm">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="travel">Travel</SelectItem>
                    <SelectItem value="financial">Financial</SelectItem>
                    <SelectItem value="health">Health</SelectItem>
                    <SelectItem value="personal">Personal</SelectItem>
                    <SelectItem value="career">Career</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterHorizon} onValueChange={setFilterHorizon}>
                  <SelectTrigger className="w-[130px] bg-white/5 border-white/10 text-gray-300 h-8 text-sm">
                    <SelectValue placeholder="Time Horizon" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="all">All Horizons</SelectItem>
                    <SelectItem value="short-term">Short-term</SelectItem>
                    <SelectItem value="mid-term">Mid-term</SelectItem>
                    <SelectItem value="long-term">Long-term</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="w-[110px] bg-white/5 border-white/10 text-gray-300 h-8 text-sm">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </motion.div>

            {/* AI Goal Suggestions */}
            <AIGoalSuggestions
              goals={goals}
              transactions={transactions}
              trips={trips}
              workouts={workouts}
              achievements={user?.achievements || []}
            />

            {/* Auto Task Generator */}
            <AutoTaskGenerator />

            {/* Proactive Insights */}
            <ProactiveInsights
              goals={goals}
              transactions={transactions}
              trades={trades}
              bets={bets}
              workouts={workouts}
            />

            {/* Goals Grid */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 h-48 animate-pulse" />
                ))}
              </div>
            ) : filteredGoals.length === 0 ? (
              <EmptyState
                icon={Target}
                title="No goals yet"
                description="Start tracking your goals by creating your first one"
                action={() => setShowForm(true)}
                actionLabel="Create Goal"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AnimatePresence>
                  {filteredGoals.map((goal, index) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      onEdit={setEditingGoal}
                      onDelete={(id) => deleteMutation.mutate(id)}
                      delay={index * 0.05}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-80">
            <GoalsSidebar goals={goals} />
          </div>
        </div>

        {/* Form Modal */}
        {(showForm || editingGoal) && (
          <GoalForm
            goal={editingGoal}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingGoal(null);
            }}
          />
        )}

        {/* AI Assistant */}
        {showAI && (
          <AIAssistant
            context={{
              type: 'goals',
              goals: goals.map(g => ({
                title: g.title,
                category: g.category,
                progress: g.progress,
                priority: g.priority,
                time_horizon: g.time_horizon
              })),
              avgProgress: goals.length > 0 ? Math.round(goals.reduce((acc, g) => acc + (g.progress || 0), 0) / goals.length) : 0
            }}
            onClose={() => setShowAI(false)}
          />
        )}
      </div>
    </div>
  );
}