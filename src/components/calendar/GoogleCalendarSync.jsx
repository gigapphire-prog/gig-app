import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';

export default function GoogleCalendarSync() {
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const queryClient = useQueryClient();

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus(null);

    try {
      // Note: This requires backend functions to be enabled
      // For now, we'll show a message about enabling backend functions
      
      // When backend functions are enabled, the code would be:
      // const events = await base44.integrations.GoogleCalendar.listEvents(...);
      // Then import them into CalendarEvent entity
      
      setSyncStatus({
        type: 'info',
        message: 'To enable Google Calendar sync, go to Settings and enable Backend Functions, then authorize Google Calendar access.'
      });
    } catch (error) {
      setSyncStatus({
        type: 'error',
        message: error.message || 'Failed to sync with Google Calendar'
      });
    } finally {
      setSyncing(false);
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
          <div className="p-2 bg-blue-500/20 rounded-lg">
            <CalendarIcon className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Google Calendar Sync</h3>
            <p className="text-xs text-gray-400">Import events from Google Calendar</p>
          </div>
        </div>
        <Button
          onClick={handleSync}
          disabled={syncing}
          size="sm"
          className="bg-blue-500 hover:bg-blue-600"
        >
          {syncing ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Syncing...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Sync Now
            </>
          )}
        </Button>
      </div>

      {syncStatus && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-start gap-2 p-3 rounded-lg ${
            syncStatus.type === 'error' 
              ? 'bg-red-500/10 border border-red-500/20' 
              : syncStatus.type === 'success'
              ? 'bg-green-500/10 border border-green-500/20'
              : 'bg-blue-500/10 border border-blue-500/20'
          }`}
        >
          {syncStatus.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-400 mt-0.5" />
          ) : syncStatus.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-green-400 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5" />
          )}
          <p className={`text-xs ${
            syncStatus.type === 'error' 
              ? 'text-red-400' 
              : syncStatus.type === 'success'
              ? 'text-green-400'
              : 'text-blue-400'
          }`}>
            {syncStatus.message}
          </p>
        </motion.div>
      )}

      <div className="mt-4 p-3 bg-white/5 rounded-lg">
        <p className="text-xs text-gray-400">
          <strong>Note:</strong> Google Calendar integration requires backend functions to be enabled. 
          Once enabled, you can authorize access and sync events automatically.
        </p>
      </div>
    </motion.div>
  );
}