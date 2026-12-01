import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Moon, RefreshCw, CheckCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AutomationEngine } from '@/components/automation/AutomationEngine';
import { useQueryClient } from '@tanstack/react-query';

export default function RestDayTracker() {
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState(null);
  const queryClient = useQueryClient();

  const handleAutoLogRestDays = async () => {
    setProcessing(true);
    setStatus(null);

    try {
      const restDays = await AutomationEngine.autoLogRestDays(2);
      
      if (restDays.length > 0) {
        queryClient.invalidateQueries({ queryKey: ['workouts'] });
        setStatus({
          type: 'success',
          message: `${restDays.length} rest day${restDays.length > 1 ? 's' : ''} logged automatically`
        });
      } else {
        setStatus({
          type: 'info',
          message: 'No rest days to log - keep up the momentum!'
        });
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: 'Failed to log rest days'
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-500/20 rounded-lg">
            <Moon className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Rest Day Tracker</h3>
            <p className="text-xs text-gray-400">Auto-log rest days</p>
          </div>
        </div>
        <Button
          onClick={handleAutoLogRestDays}
          disabled={processing}
          size="sm"
          className="bg-purple-500 hover:bg-purple-600"
        >
          {processing ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Log Rest Days
            </>
          )}
        </Button>
      </div>

      <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg mb-3">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-400 mt-0.5" />
          <p className="text-xs text-blue-300">
            Rest days are automatically logged if you haven't worked out for 2+ days. 
            Rest is important for recovery and contributes to your health goals!
          </p>
        </div>
      </div>

      {status && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2 p-3 rounded-lg ${
            status.type === 'error' 
              ? 'bg-red-500/10 border border-red-500/20' 
              : status.type === 'success'
              ? 'bg-green-500/10 border border-green-500/20'
              : 'bg-blue-500/10 border border-blue-500/20'
          }`}
        >
          <CheckCircle className={`w-4 h-4 ${
            status.type === 'error' ? 'text-red-400' : status.type === 'success' ? 'text-green-400' : 'text-blue-400'
          }`} />
          <p className={`text-xs ${
            status.type === 'error' ? 'text-red-400' : status.type === 'success' ? 'text-green-400' : 'text-blue-400'
          }`}>
            {status.message}
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}