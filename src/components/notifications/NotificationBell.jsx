import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Settings } from 'lucide-react';
import NotificationCenter from './NotificationCenter';
import NotificationPreferences from './NotificationPreferences';

export default function NotificationBell() {
  const [showCenter, setShowCenter] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => base44.entities.Notification.filter({ read: false }, '-created_date'),
    refetchInterval: 30000 // Refetch every 30 seconds
  });

  const unreadCount = notifications.length;

  return (
    <>
      <div className="flex items-center gap-2">
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowCenter(true)}
          className="relative p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-orange-500/30 transition-all group"
        >
          <Bell className="w-5 h-5 text-gray-400 group-hover:text-orange-400 transition-colors" />
          
          {unreadCount > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center border-2 border-[#0a0a0a]"
            >
              <span className="text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            </motion.div>
          )}
        </motion.button>

        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowPreferences(true)}
          className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-orange-500/30 transition-all group"
        >
          <Settings className="w-4 h-4 text-gray-400 group-hover:text-orange-400 transition-colors" />
        </motion.button>
      </div>

      <AnimatePresence>
        {showCenter && (
          <NotificationCenter onClose={() => setShowCenter(false)} />
        )}
        {showPreferences && (
          <NotificationPreferences onClose={() => setShowPreferences(false)} />
        )}
      </AnimatePresence>
    </>
  );
}