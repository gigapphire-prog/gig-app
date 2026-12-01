import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Loader2, MapPin, Clock, Coffee, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function ItineraryGenerator() {
  const [formData, setFormData] = useState({
    destination: '',
    duration: 3,
    interests: '',
    budget: 'medium'
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [itinerary, setItinerary] = useState(null);

  const generateItinerary = async () => {
    if (!formData.destination) {
      toast.error('Please enter a destination');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate a detailed ${formData.duration}-day travel itinerary for ${formData.destination}.
Budget level: ${formData.budget}
Interests: ${formData.interests || 'general tourism'}

For each day, provide:
- Morning activity (9am-12pm)
- Afternoon activity (1pm-5pm)  
- Evening activity (6pm-9pm)
- Restaurant suggestion
- Practical tip

Return as JSON with this structure:
{
  "days": [
    {
      "day": 1,
      "morning": { "activity": "...", "location": "...", "time": "9:00-12:00" },
      "afternoon": { "activity": "...", "location": "...", "time": "13:00-17:00" },
      "evening": { "activity": "...", "location": "...", "time": "18:00-21:00" },
      "dining": "...",
      "tip": "..."
    }
  ]
}`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            days: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  day: { type: "number" },
                  morning: {
                    type: "object",
                    properties: {
                      activity: { type: "string" },
                      location: { type: "string" },
                      time: { type: "string" }
                    }
                  },
                  afternoon: {
                    type: "object",
                    properties: {
                      activity: { type: "string" },
                      location: { type: "string" },
                      time: { type: "string" }
                    }
                  },
                  evening: {
                    type: "object",
                    properties: {
                      activity: { type: "string" },
                      location: { type: "string" },
                      time: { type: "string" }
                    }
                  },
                  dining: { type: "string" },
                  tip: { type: "string" }
                }
              }
            }
          }
        }
      });

      setItinerary({ destination: formData.destination, ...response });
      toast.success('Itinerary generated!');
    } catch (error) {
      toast.error('Failed to generate itinerary');
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const timeIcons = {
    morning: Sun,
    afternoon: Coffee,
    evening: Moon
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-blue-500/10 to-cyan-600/5 border border-blue-500/30 rounded-2xl p-6 mb-8"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-blue-500/20 rounded-xl">
          <Calendar className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">AI Itinerary Generator</h2>
          <p className="text-sm text-gray-400">Get a personalized day-by-day travel plan</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="text-sm text-gray-400 mb-2 block">Destination</label>
          <Input
            value={formData.destination}
            onChange={e => setFormData({ ...formData, destination: e.target.value })}
            placeholder="e.g., Paris, France"
            className="bg-white/5 border-white/10 text-white"
          />
        </div>
        <div>
          <label className="text-sm text-gray-400 mb-2 block">Duration (days)</label>
          <Input
            type="number"
            value={formData.duration}
            onChange={e => setFormData({ ...formData, duration: parseInt(e.target.value) })}
            min="1"
            max="14"
            className="bg-white/5 border-white/10 text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="text-sm text-gray-400 mb-2 block">Interests</label>
          <Input
            value={formData.interests}
            onChange={e => setFormData({ ...formData, interests: e.target.value })}
            placeholder="e.g., art, food, history"
            className="bg-white/5 border-white/10 text-white"
          />
        </div>
        <div>
          <label className="text-sm text-gray-400 mb-2 block">Budget Level</label>
          <select
            value={formData.budget}
            onChange={e => setFormData({ ...formData, budget: e.target.value })}
            className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2"
          >
            <option value="budget">Budget</option>
            <option value="medium">Medium</option>
            <option value="luxury">Luxury</option>
          </select>
        </div>
      </div>

      <Button
        onClick={generateItinerary}
        disabled={isGenerating}
        className="w-full bg-blue-500 hover:bg-blue-600 text-white gap-2 mb-6"
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating Your Itinerary...
          </>
        ) : (
          <>
            <Calendar className="w-4 h-4" />
            Generate Itinerary
          </>
        )}
      </Button>

      <AnimatePresence>
        {itinerary && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4"
          >
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 mb-4">
              <h3 className="font-semibold text-white text-xl mb-1">{itinerary.destination}</h3>
              <p className="text-sm text-gray-400">{itinerary.days.length}-Day Itinerary</p>
            </div>

            {itinerary.days.map((day, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white/5 border border-white/10 rounded-xl p-5"
              >
                <h4 className="font-semibold text-white text-lg mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-blue-400" />
                  Day {day.day}
                </h4>

                <div className="space-y-4">
                  {['morning', 'afternoon', 'evening'].map(period => {
                    const Icon = timeIcons[period];
                    const data = day[period];
                    return (
                      <div key={period} className="flex gap-3">
                        <div className="flex-shrink-0 p-2 bg-blue-500/10 rounded-lg h-fit">
                          <Icon className="w-5 h-5 text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-blue-400 capitalize">{period}</span>
                            <span className="text-xs text-gray-500">• {data.time}</span>
                          </div>
                          <h5 className="font-medium text-white mb-1">{data.activity}</h5>
                          <p className="text-sm text-gray-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {data.location}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {day.dining && (
                    <div className="mt-4 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                      <p className="text-sm text-orange-300">
                        <strong>Dining:</strong> {day.dining}
                      </p>
                    </div>
                  )}

                  {day.tip && (
                    <div className="mt-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                      <p className="text-sm text-green-300">
                        <strong>💡 Tip:</strong> {day.tip}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}