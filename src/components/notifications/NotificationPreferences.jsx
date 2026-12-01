import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Save, Bell, Mail, Calendar, Target, DollarSign, TrendingUp, Trophy, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export default function NotificationPreferences({ onClose }) {
  const queryClient = useQueryClient();
  
  // Load notification preferences from NotificationPreference entity
  const { data: notifPref, isLoading } = useQuery({
    queryKey: ['notificationPreference'],
    queryFn: async () => {
      const prefs = await base44.entities.NotificationPreference.list();
      return prefs[0] || null;
    }
  });

  // Local state for form
  const [calendarReminderHours, setCalendarReminderHours] = useState(2);
  const [calendarEnabled, setCalendarEnabled] = useState(true);
  const [goalReminderEnabled, setGoalReminderEnabled] = useState(true);
  const [budgetAlertEnabled, setBudgetAlertEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);

  // Update local state when data loads
  useEffect(() => {
    if (notifPref) {
      setCalendarReminderHours(notifPref.calendar_reminder_hours || 2);
      setCalendarEnabled(notifPref.calendar_reminder_enabled ?? true);
      setGoalReminderEnabled(notifPref.goal_reminder_enabled ?? true);
      setBudgetAlertEnabled(notifPref.budget_alert_enabled ?? true);
      setEmailNotifications(notifPref.email_notifications ?? true);
    }
  }, [notifPref]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (notifPref) {
        return await base44.entities.NotificationPreference.update(notifPref.id, data);
      } else {
        return await base44.entities.NotificationPreference.create(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notificationPreference'] });
      toast.success('Notification preferences saved');
      onClose();
    },
    onError: () => {
      toast.error('Failed to save preferences');
    }
  });

  const handleSave = () => {
    saveMutation.mutate({
      calendar_reminder_enabled: calendarEnabled,
      calendar_reminder_hours: parseFloat(calendarReminderHours),
      goal_reminder_enabled: goalReminderEnabled,
      budget_alert_enabled: budgetAlertEnabled,
      email_notifications: emailNotifications
    });
  };



  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-3xl shadow-2xl p-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Notification Preferences</h2>
            <p className="text-sm text-gray-400 mt-1">Customize what notifications you receive</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Global Email Settings */}
        <div className="mb-6 p-4 bg-white/[0.03] rounded-xl border border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-orange-400" />
              <div>
                <h3 className="font-semibold text-white">Email Notifications</h3>
                <p className="text-xs text-gray-400">Receive notifications via email</p>
              </div>
            </div>
            <Switch
              checked={emailNotifications}
              onCheckedChange={setEmailNotifications}
              className="data-[state=checked]:bg-orange-500"
            />
          </div>
        </div>

        {/* Calendar Event Reminders */}
        <div className="space-y-4 mb-6">
          <div className="p-5 bg-white/[0.03] rounded-xl border border-white/10">
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 rounded-lg bg-orange-500/20">
                <Calendar className="w-5 h-5 text-orange-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-semibold text-white">Calendar Event Reminders</h3>
                  <Switch
                    checked={calendarEnabled}
                    onCheckedChange={setCalendarEnabled}
                    className="data-[state=checked]:bg-orange-500"
                  />
                </div>
                <p className="text-xs text-gray-400">Get notified before your events start</p>
              </div>
            </div>

            {calendarEnabled && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 pt-4 border-t border-white/10"
              >
                <Label className="text-white text-sm flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-orange-400" />
                  Remind me before event starts
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    value={calendarReminderHours}
                    onChange={(e) => setCalendarReminderHours(e.target.value)}
                    min="0.25"
                    max="72"
                    step="0.25"
                    className="bg-white/5 border-white/10 text-white w-24"
                  />
                  <span className="text-sm text-gray-400">hours before</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Minimum: 15 minutes (0.25 hours), Maximum: 72 hours (3 days)
                </p>
              </motion.div>
            )}
          </div>

          {/* Goal Reminders */}
          <div className="p-5 bg-white/[0.03] rounded-xl border border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/20">
                  <Target className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Goal Deadline Reminders</h3>
                  <p className="text-xs text-gray-400">Get notified about upcoming goal deadlines</p>
                </div>
              </div>
              <Switch
                checked={goalReminderEnabled}
                onCheckedChange={setGoalReminderEnabled}
                className="data-[state=checked]:bg-orange-500"
              />
            </div>
          </div>

          {/* Budget Alerts */}
          <div className="p-5 bg-white/[0.03] rounded-xl border border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/20">
                  <DollarSign className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Budget Alerts</h3>
                  <p className="text-xs text-gray-400">Get notified when approaching budget limits</p>
                </div>
              </div>
              <Switch
                checked={budgetAlertEnabled}
                onCheckedChange={setBudgetAlertEnabled}
                className="data-[state=checked]:bg-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 mt-6 pt-6 border-t border-white/10">
          <Button onClick={onClose} variant="outline" className="border-white/10 text-gray-400" disabled={saveMutation.isPending}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saveMutation.isPending} className="bg-orange-500 hover:bg-orange-600 text-white gap-2">
            <Save className="w-4 h-4" />
            {saveMutation.isPending ? 'Saving...' : 'Save Preferences'}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}