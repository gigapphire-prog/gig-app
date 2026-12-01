import { base44 } from '@/api/base44Client';

/**
 * Goal Progress Automation Service
 * Automatically updates goal progress based on tasks, workouts, and transactions
 */
export class GoalProgressAutomation {
  
  /**
   * Update all relevant goals when a task is completed/uncompleted
   */
  static async updateGoalsFromTask(task, allGoals) {
    if (!task.title) return;
    
    const relatedGoals = allGoals.filter(goal => 
      !goal.completed &&
      (task.title.toLowerCase().includes(goal.title.toLowerCase()) ||
       task.description?.toLowerCase().includes(goal.title.toLowerCase()))
    );

    for (const goal of relatedGoals) {
      await this.recalculateGoalProgress(goal);
    }
  }

  /**
   * Update health goals when a workout is logged
   */
  static async updateHealthGoalsFromWorkout(workout, allGoals) {
    const healthGoals = allGoals.filter(g => 
      g.category === 'health' && !g.completed && g.progress < 100
    );

    for (const goal of healthGoals) {
      // Increment progress by 5% per workout (or use target if set)
      const increment = goal.target_amount ? (100 / goal.target_amount) : 5;
      const newProgress = Math.min(goal.progress + increment, 100);
      
      await base44.entities.Goal.update(goal.id, {
        ...goal,
        progress: Math.round(newProgress),
        current_amount: (goal.current_amount || 0) + 1
      });
    }
  }

  /**
   * Update financial goals based on savings transactions
   */
  static async updateFinancialGoal(goal, transactions) {
    if (goal.category !== 'financial' || !goal.target_amount) return;

    // Calculate current amount from savings transactions
    const savingsAmount = transactions
      .filter(t => 
        t.category === 'savings' && 
        t.type === 'income' &&
        (t.description?.toLowerCase().includes(goal.title.toLowerCase()) ||
         t.description?.toLowerCase().includes('goal'))
      )
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const newProgress = Math.min(Math.round((savingsAmount / goal.target_amount) * 100), 100);

    if (savingsAmount !== goal.current_amount || newProgress !== goal.progress) {
      await base44.entities.Goal.update(goal.id, {
        ...goal,
        current_amount: savingsAmount,
        progress: newProgress,
        completed: newProgress >= 100
      });
    }
  }

  /**
   * Recalculate goal progress based on completed tasks and steps
   */
  static async recalculateGoalProgress(goal) {
    const steps = goal.steps || [];
    const completedSteps = steps.filter(s => s.completed).length;
    
    if (steps.length > 0) {
      const newProgress = Math.round((completedSteps / steps.length) * 100);
      
      if (newProgress !== goal.progress) {
        await base44.entities.Goal.update(goal.id, {
          ...goal,
          progress: newProgress,
          completed: newProgress >= 100
        });
      }
    }
  }

  /**
   * Update all financial goals based on current transactions
   */
  static async syncAllFinancialGoals(goals, transactions) {
    const financialGoals = goals.filter(g => g.category === 'financial' && g.target_amount);
    
    for (const goal of financialGoals) {
      await this.updateFinancialGoal(goal, transactions);
    }
  }
}