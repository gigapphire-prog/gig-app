import { base44 } from '@base44/sdk/backend';

/**
 * Scheduled function that runs every hour to check for upcoming calendar events
 * and send notification emails based on user preferences
 */
export default async function checkUpcomingEvents() {
  try {
    // Get all users
    const users = await base44.asServiceRole.entities.User.list();
    
    for (const user of users) {
      // Get user's notification preferences
      const preferences = await base44.asServiceRole.entities.NotificationPreference.filter({
        created_by: user.email
      });
      
      if (preferences.length === 0 || !preferences[0].calendar_reminder_enabled) {
        continue; // Skip if user hasn't set preferences or disabled reminders
      }
      
      const userPref = preferences[0];
      const hoursBeforeEvent = userPref.calendar_reminder_hours || 2;
      
      // Calculate the time window for checking events
      const now = new Date();
      const checkTime = new Date(now.getTime() + hoursBeforeEvent * 60 * 60 * 1000);
      const checkTimeEnd = new Date(now.getTime() + (hoursBeforeEvent + 1) * 60 * 60 * 1000);
      
      // Get user's calendar events
      const events = await base44.asServiceRole.entities.CalendarEvent.filter({
        created_by: user.email,
        completed: false
      });
      
      // Filter events that fall within our notification window
      const upcomingEvents = events.filter(event => {
        const eventDate = new Date(event.start_date);
        return eventDate >= checkTime && eventDate < checkTimeEnd;
      });
      
      // Send notifications for each upcoming event
      for (const event of upcomingEvents) {
        // Check if we've already sent a notification for this event
        const existingNotifications = await base44.asServiceRole.entities.Notification.filter({
          created_by: user.email,
          related_entity_id: event.id,
          type: 'calendar'
        });
        
        // If notification already exists and email was sent, skip
        if (existingNotifications.some(n => n.email_sent)) {
          continue;
        }
        
        const eventDate = new Date(event.start_date);
        const formattedDate = eventDate.toLocaleString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        
        // Send email notification
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: user.email,
          subject: `Upcoming Event: ${event.title}`,
          body: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #f97316;">📅 Upcoming Event Reminder</h2>
              <p>You have an event coming up in ${hoursBeforeEvent} hour${hoursBeforeEvent !== 1 ? 's' : ''}:</p>
              
              <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #111;">${event.title}</h3>
                ${event.description ? `<p style="color: #666; margin: 5px 0;">${event.description}</p>` : ''}
                <p style="color: #f97316; font-weight: bold; margin: 10px 0 0 0;">📍 ${formattedDate}</p>
              </div>
              
              <p style="color: #666; font-size: 14px;">
                To manage your notification preferences, visit the Notifications page in your app.
              </p>
            </div>
          `
        });
        
        // Create in-app notification record
        await base44.asServiceRole.entities.Notification.create({
          created_by: user.email,
          title: `Upcoming: ${event.title}`,
          message: `Your event "${event.title}" starts in ${hoursBeforeEvent} hour${hoursBeforeEvent !== 1 ? 's' : ''}`,
          type: 'calendar',
          priority: 'high',
          related_entity_id: event.id,
          email_sent: true,
          action_url: '/Calendar'
        });
      }
    }
    
    return { success: true, message: 'Calendar notifications checked and sent' };
  } catch (error) {
    console.error('Error checking upcoming events:', error);
    return { success: false, error: error.message };
  }
}

// Configure this function to run every hour
export const config = {
  schedule: '0 * * * *' // Cron expression: every hour at minute 0
};