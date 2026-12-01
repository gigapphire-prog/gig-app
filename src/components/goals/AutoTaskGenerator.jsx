import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, RefreshCw, CheckCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AutomationEngine } from '@/components/automation/AutomationEngine';
import { useQueryClient } from '@tanstack/react-query';

export default function AutoTaskGenerator() {
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState(null);
  const queryClient = useQueryClient();

  const handleGenerateTasks = async () => {
    setProcessing(true);
    setStatus(null);

    try {
      const tasks = await AutomationEngine.autoCreateTasksFromGoals();
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      
      if (tasks.length > 0) {
        setStatus({
          type: 'success',
          message: `${tasks.length} task${tasks.length > 1 ? 's' : ''} created from goal deadlines and steps`
        });
      } else {
        setStatus({
          type: 'info',
          message: 'No tasks to create at this time'
        });
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: 'Failed to generate tasks'
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/20 rounded-2xl p-5 mb-6"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-500/20 rounded-lg">
            <Zap className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Auto Task Generator</h3>
            <p className="text-xs text-gray-400">Create tasks from goal deadlines</p>
          </div>
        </div>
        <Button
          onClick={handleGenerateTasks}
          disabled={processing}
          size="sm"
          className="bg-orange-500 hover:bg-orange-600"
        >
          {processing ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              Generate Tasks
            </>
          )}
        </Button>
      </div>

      <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg mb-2">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-400 mt-0.5" />
          <p className="text-xs text-blue-300">
            Tasks are automatically created for goal deadlines (7 days before) and step due dates.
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