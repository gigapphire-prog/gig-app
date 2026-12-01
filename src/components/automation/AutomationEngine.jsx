import { base44 } from '@/api/base44Client';
import { format, addDays, addWeeks, addMonths, addYears, differenceInDays, isBefore, parseISO } from 'date-fns';

/**
 * Central Automation Engine for recurring activities
 */
export class AutomationEngine {
  
  /**
   * Process all recurring transactions and create new ones if needed
   */
  static async processRecurringTransactions() {
    try {
      const recurringTransactions = await base44.entities.RecurringTransaction.list();
      const activeRecurring = recurringTransactions.filter(rt => rt.active);
      
      const today = new Date();
      const createdTransactions = [];

      for (const recurring of activeRecurring) {
        const lastProcessed = recurring.last_processed ? new Date(recurring.last_processed) : null;
        const startDate = new Date(recurring.start_date);
        const endDate = recurring.end_date ? new Date(recurring.end_date) : null;

        // Check if we should process this recurring transaction
        if (isBefore(today, startDate)) continue;
        if (endDate && isBefore(endDate, today)) {
          // Deactivate if past end date
          await base44.entities.RecurringTransaction.update(recurring.id, { active: false });
          continue;
        }

        // Calculate next due date
        let nextDueDate = lastProcessed ? this.getNextRecurrenceDate(lastProcessed, recurring.frequency) : startDate;

        // Create transactions for all missed occurrences up to today
        while (isBefore(nextDueDate, today) || format(nextDueDate, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')) {
          const transaction = {
            type: recurring.type,
            amount: recurring.amount,
            currency: recurring.currency,
            category: recurring.category,
            description: `${recurring.description} (Recurring)`,
            date: format(nextDueDate, 'yyyy-MM-dd')
          };

          await base44.entities.Transaction.create(transaction);
          createdTransactions.push(transaction);

          // Update last_processed
          await base44.entities.RecurringTransaction.update(recurring.id, {
            last_processed: format(nextDueDate, 'yyyy-MM-dd')
          });

          nextDueDate = this.getNextRecurrenceDate(nextDueDate, recurring.frequency);

          // Safety check to prevent infinite loops
          if (differenceInDays(nextDueDate, today) > 365) break;
        }
      }

      return createdTransactions;
    } catch (error) {
      console.error('Error processing recurring transactions:', error);
      return [];
    }
  }

  /**
   * Calculate next recurrence date based on frequency
   */
  static getNextRecurrenceDate(fromDate, frequency) {
    const date = new Date(fromDate);
    
    switch (frequency) {
      case 'daily':
        return addDays(date, 1);
      case 'weekly':
        return addWeeks(date, 1);
      case 'biweekly':
        return addWeeks(date, 2);
      case 'monthly':
        return addMonths(date, 1);
      case 'quarterly':
        return addMonths(date, 3);
      case 'yearly':
        return addYears(date, 1);
      default:
        return addMonths(date, 1);
    }
  }

  /**
   * Auto-create tasks from goal deadlines and step due dates
   */
  static async autoCreateTasksFromGoals() {
    try {
      const goals = await base44.entities.Goal.list();
      const existingTasks = await base44.entities.Task.list();
      const today = format(new Date(), 'yyyy-MM-dd');
      const createdTasks = [];

      for (const goal of goals) {
        if (goal.completed) continue;

        // Check goal deadline
        if (goal.deadline) {
          const daysUntilDeadline = differenceInDays(new Date(goal.deadline), new Date());
          
          // Create reminder task 7 days before deadline
          if (daysUntilDeadline === 7) {
            const taskExists = existingTasks.some(t => 
              t.title.includes(goal.title) && t.title.includes('deadline') && t.date === today
            );

            if (!taskExists) {
              const task = await base44.entities.Task.create({
                title: `${goal.title} - deadline approaching`,
                description: `Your goal "${goal.title}" deadline is in 7 days`,
                date: today,
                completed: false,
                priority: 'high'
              });
              createdTasks.push(task);
            }
          }
        }

        // Check step due dates
        if (goal.steps && goal.steps.length > 0) {
          for (const step of goal.steps) {
            if (step.completed || !step.due_date) continue;

            const stepDueDate = format(new Date(step.due_date), 'yyyy-MM-dd');
            if (stepDueDate === today) {
              const taskExists = existingTasks.some(t => 
                t.description?.includes(step.id) || t.title === step.title
              );

              if (!taskExists) {
                const task = await base44.entities.Task.create({
                  title: step.title,
                  description: `Goal step for "${goal.title}" - ID: ${step.id}`,
                  date: today,
                  completed: false,
                  priority: goal.priority
                });
                createdTasks.push(task);
              }
            }
          }
        }
      }

      return createdTasks;
    } catch (error) {
      console.error('Error auto-creating tasks from goals:', error);
      return [];
    }
  }

  /**
   * Auto-log rest days if no workout for X days
   */
  static async autoLogRestDays(daysThreshold = 2) {
    try {
      const workouts = await base44.entities.Workout.list('-date');
      if (workouts.length === 0) return [];

      const lastWorkout = workouts[0];
      const lastWorkoutDate = new Date(lastWorkout.date);
      const today = new Date();
      const daysSinceLastWorkout = differenceInDays(today, lastWorkoutDate);

      const createdRestDays = [];

      // If it's been more than threshold days, log rest days
      if (daysSinceLastWorkout >= daysThreshold) {
        for (let i = 1; i < daysSinceLastWorkout; i++) {
          const restDate = addDays(lastWorkoutDate, i);
          const restDateStr = format(restDate, 'yyyy-MM-dd');
          
          // Check if rest day already logged
          const existingRestDay = workouts.some(w => 
            w.date === restDateStr && w.type === 'other' && w.notes?.includes('Rest day')
          );

          if (!existingRestDay && isBefore(restDate, today)) {
            const restDay = await base44.entities.Workout.create({
              type: 'other',
              date: restDateStr,
              duration_minutes: 0,
              intensity: 'light',
              notes: 'Rest day (auto-logged)',
              completed: true
            });
            createdRestDays.push(restDay);
          }
        }
      }

      return createdRestDays;
    } catch (error) {
      console.error('Error auto-logging rest days:', error);
      return [];
    }
  }

  /**
   * Run all automation tasks
   */
  static async runAllAutomations() {
    console.log('Running automation engine...');
    
    const results = {
      recurringTransactions: await this.processRecurringTransactions(),
      autoTasks: await this.autoCreateTasksFromGoals(),
      restDays: await this.autoLogRestDays()
    };

    console.log('Automation complete:', results);
    return results;
  }
}