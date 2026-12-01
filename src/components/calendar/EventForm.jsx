import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Calendar, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function EventForm({ event, onSave, onClose, defaultDate }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_date: '',
    end_date: '',
    category: 'event',
    priority: 'medium',
    reminder: false,
    color: 'orange',
    completed: false
  });

  useEffect(() => {
    if (event) {
      // Convert from ISO string to local datetime-local format
      const formatDateForInput = (isoString) => {
        if (!isoString) return '';
        const date = new Date(isoString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
      };
      
      setFormData({
        ...event,
        start_date: formatDateForInput(event.start_date),
        end_date: formatDateForInput(event.end_date)
      });
    } else if (defaultDate) {
      const date = new Date(defaultDate);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}T09:00`;
      setFormData(prev => ({ ...prev, start_date: dateStr, end_date: dateStr }));
    }
  }, [event, defaultDate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Convert datetime-local format to ISO string without timezone shift
    const formatDateForSave = (dateTimeLocal) => {
      if (!dateTimeLocal) return '';
      // dateTimeLocal is in format: "2026-01-15T14:30"
      // Convert to ISO string maintaining local date/time
      return dateTimeLocal + ':00.000Z';
    };
    
    const dataToSave = {
      ...formData,
      start_date: formatDateForSave(formData.start_date),
      end_date: formData.end_date ? formatDateForSave(formData.end_date) : formatDateForSave(formData.start_date)
    };
    
    onSave(dataToSave);
  };

  const categoryIcons = {
    event: '📅',
    reminder: '⏰',
    meeting: '🤝',
    deadline: '📌',
    birthday: '🎂',
    holiday: '🎉',
    other: '📝'
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-[#111] border border-orange-500/30 rounded-2xl w-full max-w-lg p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">{event ? 'Edit Event' : 'New Event'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 mb-2 block">Title</label>
            <Input
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              placeholder="Event title"
              className="bg-white/5 border-white/10 text-white"
              required
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 block">Description</label>
            <Textarea
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              placeholder="Event description"
              className="bg-white/5 border-white/10 text-white h-20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Start
              </label>
              <Input
                type="datetime-local"
                value={formData.start_date}
                onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                className="bg-white/5 border-white/10 text-white"
                required
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block flex items-center gap-1">
                <Clock className="w-3 h-3" /> End
              </label>
              <Input
                type="datetime-local"
                value={formData.end_date}
                onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Category</label>
              <Select value={formData.category} onValueChange={value => setFormData({ ...formData, category: value })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(categoryIcons).map(([key, icon]) => (
                    <SelectItem key={key} value={key}>
                      {icon} {key.charAt(0).toUpperCase() + key.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Priority</label>
              <Select value={formData.priority} onValueChange={value => setFormData({ ...formData, priority: value })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 block">Color</label>
            <div className="flex gap-2">
              {['orange', 'red', 'green', 'blue', 'purple', 'yellow', 'gray'].map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className={`w-8 h-8 rounded-lg transition-all ${
                    formData.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-[#111]' : ''
                  }`}
                  style={{ backgroundColor: color === 'orange' ? '#f97316' : color === 'gray' ? '#6b7280' : color }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.reminder}
              onChange={e => setFormData({ ...formData, reminder: e.target.checked })}
              className="rounded"
            />
            <label className="text-sm text-gray-400 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> Enable reminder
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" onClick={onClose} variant="outline" className="flex-1 border-white/10">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-orange-500 hover:bg-orange-600">
              {event ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}