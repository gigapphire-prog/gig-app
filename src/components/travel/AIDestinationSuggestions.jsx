import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, MapPin, TrendingUp, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function AIDestinationSuggestions({ trips, onSelectDestination }) {
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const generateSuggestions = async () => {
    setIsLoading(true);
    try {
      const tripContext = trips.map(t => ({
        destination: t.destination,
        country: t.country,
        continent: t.continent,
        highlights: t.highlights,
        rating: t.mood_rating
      }));

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Based on these past trips: ${JSON.stringify(tripContext)}
        
Suggest 5 unique travel destinations the user might enjoy. For each destination provide:
- destination: Name of the place
- country: Country name
- continent: Continent
- reason: Why they'd enjoy it (2 sentences)
- highlights: 3 activity suggestions
- best_time: Best time to visit

Consider variety in continents and match their travel style based on their past ratings and highlights.`,
        response_json_schema: {
          type: "object",
          properties: {
            suggestions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  destination: { type: "string" },
                  country: { type: "string" },
                  continent: { type: "string" },
                  reason: { type: "string" },
                  highlights: { type: "array", items: { type: "string" } },
                  best_time: { type: "string" }
                }
              }
            }
          }
        }
      });

      setSuggestions(response.suggestions);
      setExpanded(true);
    } catch (error) {
      toast.error('Failed to generate suggestions');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/30 rounded-2xl p-6 mb-8"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-500/20 rounded-xl">
            <Sparkles className="w-5 h-5 text-orange-500" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">AI Destination Suggestions</h2>
            <p className="text-sm text-gray-400">Discover your next adventure based on your travel history</p>
          </div>
        </div>
        {!expanded && (
          <Button
            onClick={generateSuggestions}
            disabled={isLoading || trips.length === 0}
            className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Get Suggestions
              </>
            )}
          </Button>
        )}
      </div>

      {trips.length === 0 && (
        <p className="text-sm text-gray-500">Add some trips first to get personalized suggestions!</p>
      )}

      <AnimatePresence>
        {expanded && suggestions && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 mt-4"
          >
            <div className="flex justify-between items-center mb-4">
              <p className="text-sm text-gray-400">Here are {suggestions.length} destinations you might love:</p>
              <button
                onClick={() => setExpanded(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {suggestions.map((suggestion, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white/5 border border-white/10 rounded-xl p-4 hover:border-orange-500/30 hover:bg-white/10 transition-all cursor-pointer group"
                onClick={() => onSelectDestination && onSelectDestination(suggestion)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-orange-500" />
                    <h3 className="font-semibold text-white">{suggestion.destination}, {suggestion.country}</h3>
                  </div>
                  <span className="text-xs text-gray-500 bg-white/5 px-2 py-1 rounded">{suggestion.continent}</span>
                </div>
                <p className="text-sm text-gray-400 mb-3">{suggestion.reason}</p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {suggestion.highlights.map((highlight, i) => (
                    <span key={i} className="text-xs bg-orange-500/20 text-orange-300 px-2 py-1 rounded-lg">
                      {highlight}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <TrendingUp className="w-3 h-3" />
                  <span>Best time: {suggestion.best_time}</span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}