import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const workoutTypes = [
  { value: 'cardio', label: '🏃 Cardio' },
  { value: 'strength', label: '💪 Strength' },
  { value: 'flexibility', label: '🧘 Flexibility' },
  { value: 'sports', label: '⚽ Sports' },
  { value: 'walking', label: '🚶 Walking' },
  { value: 'swimming', label: '🏊 Swimming' },
  { value: 'cycling', label: '🚴 Cycling' },
  { value: 'yoga', label: '🧘 Yoga' },
  { value: 'other', label: '📋 Other' }
];

export default function WorkoutForm({ workout, onSave, onClose }) {
  const [formData, setFormData] = useState({
    type: 'cardio',
    date: new Date().toISOString().split('T')[0],
    duration_minutes: '',
    intensity: 'moderate',
    notes: '',
    completed: true
  });

  useEffect(() => {
    if (workout) {
      setFormData({
        type: workout.type || 'cardio',
        date: workout.date || new Date().toISOString().split('T')[0],
        duration_minutes: workout.duration_minutes || '',
        intensity: workout.intensity || 'moderate',
        notes: workout.notes || '',
        completed: workout.completed !== false
      });
    }
  }, [workout]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      duration_minutes: parseInt(formData.duration_minutes) || 0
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
          className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <h2 className="text-xl font-semibold text-white">
              {workout ? 'Edit Workout' : 'Log Workout'}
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
              <Label className="text-gray-300">Workout Type</Label>
              <Select 
                value={formData.type} 
                onValueChange={v => setFormData({ ...formData, type: v })}
              >
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1a1a] border-white/10">
                  {workoutTypes.map(type => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Date</Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-300">Duration (min)</Label>
                <Input
                  type="number"
                  value={formData.duration_minutes}
                  onChange={e => setFormData({ ...formData, duration_minutes: e.target.value })}
                  placeholder="30"
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-gray-300">Intensity</Label>
              <div className="flex gap-2 mt-1.5">
                {['light', 'moderate', 'intense'].map(intensity => (
                  <button
                    key={intensity}
                    type="button"
                    onClick={() => setFormData({ ...formData, intensity })}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all capitalize ${
                      formData.intensity === intensity 
                        ? intensity === 'light' ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : intensity === 'moderate' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {intensity}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-gray-300">Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="How did it go?"
                className="bg-white/5 border-white/10 text-white mt-1.5 min-h-[80px]"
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
                {workout ? 'Update' : 'Log Workout'}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}