import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function GoalForm({ goal, onSave, onClose }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'personal',
    time_horizon: 'mid-term',
    priority: 'medium',
    progress: 0,
    deadline: '',
    notes: '',
    work_dates: []
  });

  useEffect(() => {
    if (goal) {
      setFormData({
        title: goal.title || '',
        description: goal.description || '',
        category: goal.category || 'personal',
        time_horizon: goal.time_horizon || 'mid-term',
        priority: goal.priority || 'medium',
        progress: goal.progress || 0,
        deadline: goal.deadline || '',
        notes: goal.notes || '',
        work_dates: goal.work_dates || []
      });
    }
  }, [goal]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    const workDates = formData.work_dates || [];
    
    // If progress increased, add today to work dates
    const updatedWorkDates = goal && formData.progress > goal.progress && !workDates.includes(today)
      ? [...workDates, today]
      : workDates;
    
    onSave({
      ...formData,
      work_dates: updatedWorkDates,
      completed: formData.progress >= 100
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <h2 className="text-xl font-semibold text-white">
              {goal ? 'Edit Goal' : 'New Goal'}
            </h2>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <Label className="text-gray-300">Title</Label>
              <Input
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                placeholder="Enter goal title"
                className="bg-white/5 border-white/10 text-white mt-1.5"
                required
              />
            </div>

            <div>
              <Label className="text-gray-300">Description</Label>
              <Textarea
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your goal..."
                className="bg-white/5 border-white/10 text-white mt-1.5 min-h-[80px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Category</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={v => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="travel">Travel</SelectItem>
                    <SelectItem value="financial">Financial</SelectItem>
                    <SelectItem value="health">Health</SelectItem>
                    <SelectItem value="personal">Personal</SelectItem>
                    <SelectItem value="career">Career</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-gray-300">Time Horizon</Label>
                <Select 
                  value={formData.time_horizon} 
                  onValueChange={v => setFormData({ ...formData, time_horizon: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="short-term">Short-term</SelectItem>
                    <SelectItem value="mid-term">Mid-term</SelectItem>
                    <SelectItem value="long-term">Long-term</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Priority</Label>
                <Select 
                  value={formData.priority} 
                  onValueChange={v => setFormData({ ...formData, priority: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-gray-300">Deadline</Label>
                <Input
                  type="date"
                  value={formData.deadline}
                  onChange={e => setFormData({ ...formData, deadline: e.target.value })}
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-gray-300">Progress</Label>
                <span className="text-orange-500 font-medium">{formData.progress}%</span>
              </div>
              <Slider
                value={[formData.progress]}
                onValueChange={([v]) => setFormData({ ...formData, progress: v })}
                max={100}
                step={5}
                className="py-2"
              />
            </div>

            <div>
              <Label className="text-gray-300">Notes / Reflections</Label>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Add any notes or reflections..."
                className="bg-white/5 border-white/10 text-white mt-1.5 min-h-[60px]"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                className="flex-1 border-white/10 text-gray-300 hover:bg-white/5"
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
              >
                {goal ? 'Update Goal' : 'Create Goal'}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}