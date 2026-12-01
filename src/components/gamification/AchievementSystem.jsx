import { base44 } from '@/api/base44Client';

export class AchievementSystem {
  static achievements = [
    // Financial achievements
    { id: 'first_transaction', name: 'First Step', description: 'Log your first transaction', icon: '💰', category: 'finance' },
    { id: 'save_10k', name: 'Savings Starter', description: 'Save 10,000 Ft', icon: '🏦', category: 'finance' },
    { id: 'save_100k', name: 'Savings Master', description: 'Save 100,000 Ft', icon: '💎', category: 'finance' },
    { id: 'budget_streak_7', name: 'Budget Keeper', description: 'Stay within budget for 7 days', icon: '📊', category: 'finance' },
    
    // Goal achievements
    { id: 'first_goal', name: 'Goal Setter', description: 'Create your first goal', icon: '🎯', category: 'goals' },
    { id: 'complete_goal', name: 'Goal Achiever', description: 'Complete your first goal', icon: '🏆', category: 'goals' },
    { id: 'complete_5_goals', name: 'Goal Master', description: 'Complete 5 goals', icon: '⭐', category: 'goals' },
    { id: 'high_priority_complete', name: 'Priority Pro', description: 'Complete a high priority goal', icon: '🔥', category: 'goals' },
    
    // Fitness achievements
    { id: 'first_workout', name: 'Fitness Journey', description: 'Log your first workout', icon: '💪', category: 'fitness' },
    { id: 'workout_streak_7', name: 'Weekly Warrior', description: '7 day workout streak', icon: '🔥', category: 'fitness' },
    { id: 'workout_streak_30', name: 'Fitness Legend', description: '30 day workout streak', icon: '👑', category: 'fitness' },
    
    // Travel achievements
    { id: 'first_trip', name: 'Explorer', description: 'Log your first trip', icon: '✈️', category: 'travel' },
    { id: 'visit_5_countries', name: 'Globetrotter', description: 'Visit 5 countries', icon: '🌍', category: 'travel' },
    { id: 'visit_3_continents', name: 'World Traveler', description: 'Visit 3 continents', icon: '🗺️', category: 'travel' },
    
    // Consistency achievements
    { id: 'login_streak_7', name: 'Committed', description: '7 day login streak', icon: '📅', category: 'consistency' },
    { id: 'login_streak_30', name: 'Dedicated', description: '30 day login streak', icon: '🌟', category: 'consistency' },
    { id: 'login_streak_100', name: 'Unstoppable', description: '100 day login streak', icon: '💫', category: 'consistency' },
  ];

  static async checkAchievements(user) {
    try {
      const userData = await base44.auth.me();
      const unlockedAchievements = userData.achievements || [];
      
      // Fetch data
      const [transactions, goals, workouts, trips] = await Promise.all([
        base44.entities.Transaction.list(),
        base44.entities.Goal.list(),
        base44.entities.Workout.list(),
        base44.entities.Trip.list()
      ]);

      const newAchievements = [];

      // Financial achievements
      if (transactions.length > 0 && !unlockedAchievements.includes('first_transaction')) {
        newAchievements.push('first_transaction');
      }

      const totalSavings = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0) - 
        transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      if (totalSavings >= 10000 && !unlockedAchievements.includes('save_10k')) {
        newAchievements.push('save_10k');
      }
      if (totalSavings >= 100000 && !unlockedAchievements.includes('save_100k')) {
        newAchievements.push('save_100k');
      }

      // Goal achievements
      if (goals.length > 0 && !unlockedAchievements.includes('first_goal')) {
        newAchievements.push('first_goal');
      }

      const completedGoals = goals.filter(g => g.completed);
      if (completedGoals.length > 0 && !unlockedAchievements.includes('complete_goal')) {
        newAchievements.push('complete_goal');
      }
      if (completedGoals.length >= 5 && !unlockedAchievements.includes('complete_5_goals')) {
        newAchievements.push('complete_5_goals');
      }

      const completedHighPriority = completedGoals.some(g => g.priority === 'high');
      if (completedHighPriority && !unlockedAchievements.includes('high_priority_complete')) {
        newAchievements.push('high_priority_complete');
      }

      // Fitness achievements
      if (workouts.length > 0 && !unlockedAchievements.includes('first_workout')) {
        newAchievements.push('first_workout');
      }

      // Travel achievements
      if (trips.length > 0 && !unlockedAchievements.includes('first_trip')) {
        newAchievements.push('first_trip');
      }

      const uniqueCountries = new Set(trips.map(t => t.country)).size;
      if (uniqueCountries >= 5 && !unlockedAchievements.includes('visit_5_countries')) {
        newAchievements.push('visit_5_countries');
      }

      const uniqueContinents = new Set(trips.map(t => t.continent)).size;
      if (uniqueContinents >= 3 && !unlockedAchievements.includes('visit_3_continents')) {
        newAchievements.push('visit_3_continents');
      }

      // Save new achievements
      if (newAchievements.length > 0) {
        const updatedAchievements = [...unlockedAchievements, ...newAchievements];
        await base44.auth.updateMe({ achievements: updatedAchievements });
        return newAchievements;
      }

      return [];
    } catch (error) {
      console.error('Achievement check error:', error);
      return [];
    }
  }

  static getAchievementDetails(achievementId) {
    return this.achievements.find(a => a.id === achievementId);
  }
}