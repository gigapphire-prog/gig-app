import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function DreamTripForm({ trip, onSave, onClose }) {
  const [formData, setFormData] = useState(trip || {
    destination: '',
    country: '',
    continent: 'Europe',
    target_budget: 0,
    saved_amount: 0,
    currency: localStorage.getItem('app_currency') || 'USD',
    target_date: '',
    duration_days: 7,
    interests: [],
    notes: '',
    priority: 'medium',
    status: 'planning'
  });

  const [interestInput, setInterestInput] = useState('');
  const [generatingTips, setGeneratingTips] = useState(false);

  const handleInterestAdd = () => {
    if (interestInput.trim() && !formData.interests.includes(interestInput.trim())) {
      setFormData(prev => ({
        ...prev,
        interests: [...prev.interests, interestInput.trim()]
      }));
      setInterestInput('');
    }
  };

  const handleInterestRemove = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.filter(i => i !== interest)
    }));
  };

  const generateAISuggestions = async () => {
    if (!formData.destination) {
      toast.error('Please enter a destination first');
      return;
    }

    setGeneratingTips(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate travel planning tips for a ${formData.duration_days}-day trip to ${formData.destination}, ${formData.country}. 
Budget: ${formData.target_budget} ${formData.currency}
Interests: ${formData.interests.join(', ') || 'general tourism'}

Provide:
1. Estimated daily budget breakdown
2. Must-see attractions
3. Money-saving tips
4. Best neighborhoods to stay
5. Local transportation advice

Format as a helpful travel guide in 3-4 paragraphs.`,
        add_context_from_internet: true
      });

      setFormData(prev => ({ ...prev, ai_suggestions: response }));
      toast.success('AI suggestions generated!');
    } catch (error) {
      toast.error('Failed to generate suggestions');
      console.error(error);
    } finally {
      setGeneratingTips(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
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
        className="bg-[#111] border border-purple-500/30 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#111] border-b border-white/10 p-6 flex items-center justify-between z-10">
          <h2 className="text-2xl font-bold text-white">
            {trip ? 'Edit Dream Trip' : 'Add Dream Trip'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Destination *</label>
              <Input
                value={formData.destination}
                onChange={e => setFormData({ ...formData, destination: e.target.value })}
                className="bg-white/5 border-white/10 text-white"
                required
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Country *</label>
              <Input
                value={formData.country}
                onChange={e => setFormData({ ...formData, country: e.target.value })}
                className="bg-white/5 border-white/10 text-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Continent *</label>
              <Select value={formData.continent} onValueChange={value => setFormData({ ...formData, continent: value })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania', 'Antarctica'].map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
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
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Status</label>
              <Select value={formData.status} onValueChange={value => setFormData({ ...formData, status: value })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="saving">Saving</SelectItem>
                  <SelectItem value="booked">Booked</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Budget */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Target Budget *</label>
              <Input
                type="number"
                value={formData.target_budget}
                onChange={e => setFormData({ ...formData, target_budget: parseFloat(e.target.value) })}
                className="bg-white/5 border-white/10 text-white"
                required
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Saved Amount</label>
              <Input
                type="number"
                value={formData.saved_amount}
                onChange={e => setFormData({ ...formData, saved_amount: parseFloat(e.target.value) })}
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Currency</label>
              <Select value={formData.currency} onValueChange={value => setFormData({ ...formData, currency: value })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['USD', 'EUR', 'HUF', 'GBP', 'CNY', 'JPY'].map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Trip Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Target Date</label>
              <Input
                type="date"
                value={formData.target_date}
                onChange={e => setFormData({ ...formData, target_date: e.target.value })}
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Duration (days)</label>
              <Input
                type="number"
                value={formData.duration_days}
                onChange={e => setFormData({ ...formData, duration_days: parseInt(e.target.value) })}
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
          </div>

          {/* Interests */}
          <div>
            <label className="text-sm text-gray-400 mb-2 block">Interests & Activities</label>
            <div className="flex gap-2 mb-2">
              <Input
                value={interestInput}
                onChange={e => setInterestInput(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && (e.preventDefault(), handleInterestAdd())}
                placeholder="Add interest (e.g., hiking, food, culture)"
                className="bg-white/5 border-white/10 text-white flex-1"
              />
              <Button type="button" onClick={handleInterestAdd} variant="outline" className="border-white/10">
                Add
              </Button>
            </div>
            {formData.interests.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.interests.map((interest, i) => (
                  <span
                    key={i}
                    className="bg-purple-500/20 text-purple-300 px-3 py-1 rounded-lg text-sm flex items-center gap-2 cursor-pointer hover:bg-purple-500/30"
                    onClick={() => handleInterestRemove(interest)}
                  >
                    {interest}
                    <X className="w-3 h-3" />
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="text-sm text-gray-400 mb-2 block">Notes</label>
            <Textarea
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Why do you want to visit this place?"
              className="bg-white/5 border-white/10 text-white min-h-[80px]"
            />
          </div>

          {/* AI Suggestions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm text-gray-400">AI Travel Tips</label>
              <Button
                type="button"
                onClick={generateAISuggestions}
                disabled={generatingTips}
                variant="outline"
                size="sm"
                className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10 gap-2"
              >
                {generatingTips ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3" />
                    Get AI Suggestions
                  </>
                )}
              </Button>
            </div>
            {formData.ai_suggestions && (
              <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                <p className="text-sm text-gray-300 whitespace-pre-wrap">{formData.ai_suggestions}</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button type="button" onClick={onClose} variant="outline" className="border-white/10">
              Cancel
            </Button>
            <Button type="submit" className="bg-purple-500 hover:bg-purple-600 text-white">
              {trip ? 'Update Dream Trip' : 'Add Dream Trip'}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}