import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, ArrowLeft, Check, Target, DollarSign, Calendar, TrendingUp, Dumbbell, Plane, BookOpen, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import { useNavigate } from 'react-router-dom';

const onboardingSteps = [
  {
    title: "Welcome to MOMENTUM! 🎉",
    description: "I'm your personal assistant, and I'm here to help you achieve your goals and build lasting momentum in your life.",
    icon: Target,
    action: null
  },
  {
    title: "Track Your Goals",
    description: "Set and monitor goals across different areas: financial, health, career, travel, and personal growth. Break them into actionable steps and watch your progress.",
    icon: Trophy,
    action: { label: "View Goals", page: "Goals" }
  },
  {
    title: "Manage Your Finances",
    description: "Track income and expenses, set budgets, create recurring transactions, and gain insights into your spending habits with AI-powered analysis.",
    icon: DollarSign,
    action: { label: "View Finance", page: "Finance" }
  },
  {
    title: "Daily Tasks & Planning",
    description: "Organize your daily tasks, set priorities, and move incomplete tasks to the next day. Stay on top of what matters most.",
    icon: Calendar,
    action: { label: "View Tasks", page: "Tasks" }
  },
  {
    title: "Fitness & Wellness",
    description: "Log workouts, track weekly fitness goals, and maintain consistency with automatic rest day logging.",
    icon: Dumbbell,
    action: { label: "View Fitness", page: "Fitness" }
  },
  {
    title: "Travel & Memories",
    description: "Document your travels, plan dream trips with AI suggestions, and visualize your journey on an interactive map.",
    icon: Plane,
    action: { label: "View Travel", page: "Travel" }
  },
  {
    title: "You're All Set! 🚀",
    description: "Your dashboard brings everything together. Start by creating your first goal, logging a transaction, or adding a task. I'll be here to help whenever you need guidance!",
    icon: Check,
    action: { label: "Get Started", page: "Home" }
  }
];

export default function OnboardingGuide({ onComplete }) {
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();

  const handleNext = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem('momentum_onboarding_completed', 'true');
    onComplete();
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleActionClick = () => {
    const action = onboardingSteps[currentStep].action;
    if (action && action.page) {
      handleComplete();
      navigate(createPageUrl(action.page));
    }
  };

  const step = onboardingSteps[currentStep];
  const Icon = step.icon;
  const progress = ((currentStep + 1) / onboardingSteps.length) * 100;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center p-4"
    >
      {/* Animated Robot Character */}
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, type: "spring" }}
        className="absolute bottom-8 left-8 hidden lg:block"
      >
        <div className="relative">
          <motion.div
            animate={{ 
              y: [0, -10, 0],
              rotate: [0, 5, -5, 0]
            }}
            transition={{ 
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="w-32 h-32 bg-gradient-to-br from-orange-500 to-orange-600 rounded-3xl p-4 shadow-2xl shadow-orange-500/50"
          >
            <div className="flex flex-col items-center justify-center h-full">
              <div className="flex gap-2 mb-2">
                <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                <div className="w-3 h-3 bg-white rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <div className="w-12 h-2 bg-white/80 rounded-full"></div>
            </div>
          </motion.div>
          
          {/* Speech bubble pointer */}
          <div className="absolute -top-2 right-0 w-0 h-0 border-l-[20px] border-l-transparent border-b-[20px] border-b-orange-500/20 border-r-[20px] border-r-transparent transform rotate-45"></div>
        </div>
      </motion.div>

      {/* Main Content Card */}
      <motion.div
        key={currentStep}
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -20 }}
        transition={{ duration: 0.3 }}
        className="bg-gradient-to-br from-[#1a1a1a] to-[#111] border border-orange-500/30 rounded-3xl p-8 max-w-2xl w-full shadow-2xl shadow-orange-500/20"
      >
        {/* Close button */}
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>

        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-400 mb-2">
            <span>Step {currentStep + 1} of {onboardingSteps.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
              className="h-full bg-gradient-to-r from-orange-500 to-orange-600 rounded-full"
            />
          </div>
        </div>

        {/* Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring" }}
          className="flex justify-center mb-6"
        >
          <div className="p-6 bg-orange-500/20 rounded-3xl border border-orange-500/30">
            <Icon className="w-16 h-16 text-orange-500" />
          </div>
        </motion.div>

        {/* Content */}
        <div className="text-center mb-8">
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold text-white mb-4"
          >
            {step.title}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-lg text-gray-300 leading-relaxed"
          >
            {step.description}
          </motion.p>
        </div>

        {/* Action button for specific features */}
        {step.action && currentStep < onboardingSteps.length - 1 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-6"
          >
            <Button
              onClick={handleActionClick}
              variant="outline"
              className="w-full border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
            >
              {step.action.label}
            </Button>
          </motion.div>
        )}

        {/* Navigation buttons */}
        <div className="flex gap-4">
          {currentStep > 0 && (
            <Button
              onClick={handlePrev}
              variant="outline"
              className="flex-1 border-white/10 text-white hover:bg-white/5"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
          )}
          
          {currentStep === 0 && (
            <Button
              onClick={handleSkip}
              variant="outline"
              className="flex-1 border-white/10 text-gray-400 hover:bg-white/5"
            >
              Skip Tutorial
            </Button>
          )}

          <Button
            onClick={handleNext}
            className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-lg shadow-orange-500/30"
          >
            {currentStep === onboardingSteps.length - 1 ? (
              <>
                Get Started
                <Check className="w-4 h-4 ml-2" />
              </>
            ) : (
              <>
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </div>

        {/* Skip link */}
        {currentStep > 0 && currentStep < onboardingSteps.length - 1 && (
          <div className="text-center mt-4">
            <button
              onClick={handleSkip}
              className="text-sm text-gray-500 hover:text-gray-400 transition-colors"
            >
              Skip tutorial
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}