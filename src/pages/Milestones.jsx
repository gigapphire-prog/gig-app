import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Plus, Calendar, Tag, Image as ImageIcon, Sparkles, Pin, Grid3x3, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PageTransition from '@/components/common/PageTransition';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import MilestoneCard from '@/components/milestones/MilestoneCard';
import MilestoneForm from '@/components/milestones/MilestoneForm';
import TimelineView from '@/components/milestones/TimelineView';
import { showErrorToast, showSuccessToast } from '@/components/utils/toast';

export default function Milestones() {
  const [showForm, setShowForm] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');
  const [viewMode, setViewMode] = useState('timeline'); // 'grid' or 'timeline'
  const queryClient = useQueryClient();

  const { data: milestones = [], isLoading, error } = useQuery({
    queryKey: ['milestones'],
    queryFn: () => base44.entities.Milestone.list('-date')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Milestone.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones'] });
      showSuccessToast('Milestone deleted successfully');
    },
    onError: (error) => {
      showErrorToast('Failed to delete milestone. Please try again.');
      console.error('Delete error:', error);
    }
  });

  // Show error toast if query fails
  React.useEffect(() => {
    if (error) {
      showErrorToast('Failed to load milestones. Please refresh the page.');
    }
  }, [error]);

  const handleEdit = (milestone) => {
    setEditingMilestone(milestone);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this milestone?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingMilestone(null);
  };

  const filteredMilestones = filterCategory === 'all' 
    ? milestones 
    : milestones.filter(m => m.category === filterCategory);

  const categories = [
    { value: 'all', label: 'All Moments', icon: Sparkles },
    { value: 'career', label: 'Career', icon: Tag },
    { value: 'personal', label: 'Personal', icon: Tag },
    { value: 'family', label: 'Family', icon: Tag },
    { value: 'travel', label: 'Travel', icon: Tag },
    { value: 'achievement', label: 'Achievement', icon: Tag },
    { value: 'relationship', label: 'Relationship', icon: Tag },
    { value: 'education', label: 'Education', icon: Tag },
    { value: 'health', label: 'Health', icon: Tag },
    { value: 'financial', label: 'Financial', icon: Tag },
    { value: 'creative', label: 'Creative', icon: Tag },
    { value: 'other', label: 'Other', icon: Tag }
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <LoadingSpinner size="lg" message="Loading your milestones..." />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-[#0a0a0a] text-white pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-20 md:pt-8">
          <PageHeader
            title="Life Milestones"
            subtitle="Pin your most important moments"
            icon={Pin}
          />

          {/* Action Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-4 mb-8"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => setShowForm(true)}
                className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white gap-2 shadow-lg shadow-orange-500/30"
              >
                <Plus className="w-4 h-4" />
                Add Milestone
              </Button>

              {/* View Toggle */}
              <div className="flex gap-2 bg-white/5 p-1 rounded-xl">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    viewMode === 'grid'
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                      : 'text-gray-400 hover:bg-white/5'
                  }`}
                >
                  <Grid3x3 className="w-4 h-4" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  onClick={() => setViewMode('timeline')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    viewMode === 'timeline'
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                      : 'text-gray-400 hover:bg-white/5'
                  }`}
                >
                  <List className="w-4 h-4" />
                  <span className="hidden sm:inline">Timeline</span>
                </button>
              </div>
            </div>

            {/* Category Filter */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setFilterCategory(cat.value)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    filterCategory === cat.value
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Milestones Display */}
          {filteredMilestones.length === 0 ? (
            <EmptyState
              icon={Pin}
              title={filterCategory === 'all' ? "No milestones yet" : `No ${filterCategory} milestones`}
              message="Start pinning your most important life moments"
              action={{
                label: "Add Your First Milestone",
                onClick: () => setShowForm(true)
              }}
            />
          ) : viewMode === 'timeline' ? (
            <TimelineView
              milestones={filteredMilestones}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              <AnimatePresence mode="popLayout">
                {filteredMilestones.map((milestone, index) => (
                  <MilestoneCard
                    key={milestone.id}
                    milestone={milestone}
                    index={index}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Milestone Form Modal */}
        <AnimatePresence>
          {showForm && (
            <MilestoneForm
              milestone={editingMilestone}
              onClose={handleCloseForm}
            />
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}