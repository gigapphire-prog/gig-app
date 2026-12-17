import { base44 } from '@/api/base44Client';
import { differenceInDays, parseISO, addDays } from 'date-fns';
import { createPageUrl } from '@/utils';

export class NotificationService {
  
  // Create a notification
  static async createNotification({ title, message, type, priority = 'medium', action_url, related_entity_id, sendEmail = false }) {
    const notification = await base44.entities.Notification.create({
      title,
      message,
      type,
      priority,
      action_url,
      related_entity_id,
      email_sent: false
    });

    // Send email if requested and high priority
    if (sendEmail && priority === 'high') {
      try {
        await base44.functions.invoke('aiOps', {
          action: 'notification_email',
          notification_id: notification.id,
        });
        await base44.entities.Notification.update(notification.id, { read: false });
      } catch (error) {
        console.error('Failed to send email notification:', error);
      }
    }

    return notification;
  }

  // Check for goal deadlines
  static async checkGoalDeadlines() {
    const goals = await base44.entities.Goal.filter({ completed: false });
    const today = new Date();
    
    for (const goal of goals) {
      if (!goal.deadline) continue;
      
      const deadline = parseISO(goal.deadline);
      const daysUntil = differenceInDays(deadline, today);
      
      // Notify 7 days before, 3 days before, and 1 day before
      if ([7, 3, 1].includes(daysUntil) && goal.priority === 'high') {
        const existingNotifications = await base44.entities.Notification.filter({
          related_entity_id: goal.id,
          type: 'goal'
        });
        
        // Check if we already sent notification for this deadline
        const alreadyNotified = existingNotifications.some(n => {
          const notifDate = new Date(n.created_date);
          return differenceInDays(today, notifDate) < 1;
        });
        
        if (!alreadyNotified) {
          await this.createNotification({
            title: `Goal Deadline Approaching`,
            message: `"${goal.title}" is due in ${daysUntil} day${daysUntil > 1 ? 's' : ''}. Current progress: ${goal.progress}%`,
            type: 'goal',
            priority: 'high',
            action_url: createPageUrl('Goals'),
            related_entity_id: goal.id,
            sendEmail: true
          });
        }
      }
    }
  }

  // Check for upcoming calendar events
  static async checkUpcomingEvents() {
    const events = await base44.entities.CalendarEvent.filter({ completed: false });
    const today = new Date();
    const tomorrow = addDays(today, 1);
    
    for (const event of events) {
      const eventDate = parseISO(event.start_date);
      const daysUntil = differenceInDays(eventDate, today);
      
      // Notify 1 day before high priority events
      if (daysUntil === 1 && event.priority === 'high') {
        const existingNotifications = await base44.entities.Notification.filter({
          related_entity_id: event.id,
          type: 'calendar'
        });
        
        const alreadyNotified = existingNotifications.some(n => {
          const notifDate = new Date(n.created_date);
          return differenceInDays(today, notifDate) < 1;
        });
        
        if (!alreadyNotified) {
          await this.createNotification({
            title: `Event Tomorrow`,
            message: `"${event.title}" is scheduled for tomorrow`,
            type: 'calendar',
            priority: 'high',
            action_url: createPageUrl('Calendar'),
            related_entity_id: event.id,
            sendEmail: true
          });
        }
      }
    }
  }

  // Check for significant financial changes
  static async checkFinancialAlerts() {
    const transactions = await base44.entities.Transaction.list('-date', 30);
    const budgets = await base44.entities.Budget.filter({ active: true });
    
    const currentMonth = new Date().getMonth();
    const monthTransactions = transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate.getMonth() === currentMonth;
    });
    
    // Check budget alerts
    for (const budget of budgets) {
      const categorySpending = monthTransactions
        .filter(t => t.type === 'expense' && t.category === budget.category)
        .reduce((sum, t) => sum + t.amount, 0);
      
      const percentage = (categorySpending / budget.monthly_limit) * 100;
      
      if (percentage >= budget.alert_threshold) {
        const existingAlerts = await base44.entities.Notification.filter({
          related_entity_id: budget.id,
          type: 'finance'
        });
        
        const recentAlert = existingAlerts.some(n => {
          const notifDate = new Date(n.created_date);
          return differenceInDays(new Date(), notifDate) < 7;
        });
        
        if (!recentAlert) {
          await this.createNotification({
            title: `Budget Alert: ${budget.category}`,
            message: `You've used ${percentage.toFixed(0)}% of your ${budget.category} budget this month`,
            type: 'finance',
            priority: percentage >= 100 ? 'high' : 'medium',
            action_url: createPageUrl('Finance'),
            related_entity_id: budget.id,
            sendEmail: percentage >= 100
          });
        }
      }
    }
  }

  // Check trading performance
  static async checkTradingAlerts() {
    const trades = await base44.entities.Trade.list('-date', 10);
    
    if (trades.length >= 5) {
      const recentPL = trades.slice(0, 5).reduce((sum, t) => sum + (t.profit_loss || 0), 0);
      
      if (Math.abs(recentPL) > 1000) {
        const existingAlerts = await base44.entities.Notification.filter({
          type: 'trading'
        });
        
        const recentAlert = existingAlerts.some(n => {
          const notifDate = new Date(n.created_date);
          return differenceInDays(new Date(), notifDate) < 1;
        });
        
        if (!recentAlert) {
          await this.createNotification({
            title: recentPL > 0 ? 'Strong Trading Performance' : 'Trading Losses Alert',
            message: `Your last 5 trades resulted in ${recentPL > 0 ? 'a profit' : 'a loss'} of ${Math.abs(recentPL).toFixed(0)} ${trades[0]?.currency || 'USD'}`,
            type: 'trading',
            priority: recentPL < -1000 ? 'high' : 'medium',
            action_url: createPageUrl('Trading'),
            sendEmail: recentPL < -1000
          });
        }
      }
    }
  }

  // Run all checks
  static async runAllChecks() {
    try {
      await Promise.all([
        this.checkGoalDeadlines(),
        this.checkUpcomingEvents(),
        this.checkFinancialAlerts(),
        this.checkTradingAlerts()
      ]);
    } catch (error) {
      console.error('Error running notification checks:', error);
    }
  }
}