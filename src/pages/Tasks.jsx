import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckSquare, Plus, Trash2, Calendar, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, addDays, startOfToday } from 'date-fns';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import TaskItem from '@/components/tasks/TaskItem';
import TaskForm from '@/components/tasks/TaskForm';
import { GoalProgressAutomation } from '@/components/goals/GoalProgressAutomation';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Tasks() {
  const [showForm, setShowForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState(startOfToday());
  const [showClearAllDialog, setShowClearAllDialog] = useState(false);
  const queryClient = useQueryClient();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list('-date')
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.Goal.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Task.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Task.update(id, data),
    onSuccess: async (_, { data }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      // Auto-update related goals
      await GoalProgressAutomation.updateGoalsFromTask(data, goals);
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Task.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] })
  });

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      const deletePromises = tasks.map(t => base44.entities.Task.delete(t.id));
      await Promise.all(deletePromises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setShowClearAllDialog(false);
    }
  });

  const handleToggleComplete = (task) => {
    updateMutation.mutate({
      id: task.id,
      data: { ...task, completed: !task.completed }
    });
  };

  const handleMoveToNextDay = (task) => {
    const nextDay = addDays(new Date(task.date), 1);
    updateMutation.mutate({
      id: task.id,
      data: { ...task, date: format(nextDay, 'yyyy-MM-dd') }
    });
  };

  // Group tasks by date
  const groupedTasks = tasks.reduce((acc, task) => {
    const date = task.date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(task);
    return acc;
  }, {});

  // Sort dates
  const sortedDates = Object.keys(groupedTasks).sort((a, b) => new Date(b) - new Date(a));

  // Today's stats
  const today = format(startOfToday(), 'yyyy-MM-dd');
  const todayTasks = tasks.filter(t => t.date === today);
  const completedToday = todayTasks.filter(t => t.completed).length;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Daily Tasks"
          subtitle="Organize and track your daily to-dos"
          icon={CheckSquare}
        />

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-4 mb-6"
        >
          <div className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/20 rounded-2xl p-5">
            <p className="text-sm text-gray-400 mb-1">Today's Tasks</p>
            <p className="text-2xl font-bold text-orange-400">{todayTasks.length}</p>
          </div>
          <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-2xl p-5">
            <p className="text-sm text-gray-400 mb-1">Completed</p>
            <p className="text-2xl font-bold text-green-400">{completedToday}</p>
          </div>
          <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-2xl p-5">
            <p className="text-sm text-gray-400 mb-1">Remaining</p>
            <p className="text-2xl font-bold text-blue-400">{todayTasks.length - completedToday}</p>
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center justify-between mb-6"
        >
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-400" />
            <span className="text-gray-400">{format(selectedDate, 'EEEE, MMMM d, yyyy')}</span>
          </div>
          <div className="flex gap-2">
            {tasks.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowClearAllDialog(true)}
                className="border-red-500/30 text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear All
              </Button>
            )}
            <Button
              onClick={() => setShowForm(true)}
              className="bg-orange-500 hover:bg-orange-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Task
            </Button>
          </div>
        </motion.div>

        {/* Task List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/10 rounded-2xl p-6"
        >
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks yet"
              description="Add your first task to get started"
              actionLabel="Add Task"
              onAction={() => setShowForm(true)}
            />
          ) : (
            <div className="space-y-6">
              {sortedDates.map((date) => (
                <div key={date}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-gray-400">
                      {date === today ? 'Today' : format(new Date(date), 'EEEE, MMM d')}
                    </h3>
                    <span className="text-xs text-gray-500">
                      {groupedTasks[date].filter(t => t.completed).length} / {groupedTasks[date].length} completed
                    </span>
                  </div>
                  <div className="space-y-2">
                    {groupedTasks[date].map((task) => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        onToggle={handleToggleComplete}
                        onDelete={(id) => deleteMutation.mutate(id)}
                        onMoveToNextDay={handleMoveToNextDay}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Form Modal */}
        <AnimatePresence>
          {showForm && (
            <TaskForm
              date={selectedDate}
              onSave={(data) => createMutation.mutate(data)}
              onClose={() => setShowForm(false)}
            />
          )}
        </AnimatePresence>

        {/* Clear All Dialog */}
        <AlertDialog open={showClearAllDialog} onOpenChange={setShowClearAllDialog}>
          <AlertDialogContent className="bg-[#1a1a1a] border border-red-500/30">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                Clear All Tasks?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-gray-400">
                This will permanently delete all {tasks.length} task{tasks.length !== 1 ? 's' : ''}. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-white/5 border-white/10 text-white hover:bg-white/10">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => clearAllMutation.mutate()}
                disabled={clearAllMutation.isPending}
                className="bg-red-500 hover:bg-red-600 text-white"
              >
                {clearAllMutation.isPending ? 'Deleting...' : 'Delete All'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}