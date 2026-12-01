import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Home, Target, Globe, Wallet, BookOpen, ShoppingBag, Dumbbell, BarChart3, Trophy, Sparkles, CheckSquare, LogOut, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';

export default function MainMenu({ onClose }) {
  const navigate = useNavigate();
  const modalRef = useRef(null);
  const [assistantEnabled, setAssistantEnabled] = useState(() => {
    const saved = localStorage.getItem('personalAssistantEnabled');
    return saved === null ? true : saved === 'true';
  });

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const menuItems = [
    { label: 'Dashboard', icon: Home, page: 'Home' },
    { label: 'Daily Tasks', icon: CheckSquare, page: 'Tasks' },
    { label: 'Goals', icon: Target, page: 'Goals' },
    { label: 'Calendar', icon: Sparkles, page: 'Calendar' },
    { label: 'Travel Journal', icon: Globe, page: 'Travel' },
    { label: 'Finance', icon: Wallet, page: 'Finance' },
    { label: 'Reading', icon: BookOpen, page: 'Reading' },
    { label: 'Wishlist', icon: ShoppingBag, page: 'Wishlist' },
    { label: 'Fitness', icon: Dumbbell, page: 'Fitness' },
    { label: 'Trading', icon: BarChart3, page: 'Trading' },
    { label: 'Betting', icon: Trophy, page: 'Betting' },
  ];

  const handleNavigation = (page) => {
    navigate(createPageUrl(page));
    if (onClose) onClose();
  };

  const handleBackToIntro = () => {
    sessionStorage.removeItem('hasEnteredApp');
    navigate(createPageUrl('Intro'));
    if (onClose) onClose();
  };

  const handleLogout = () => {
    base44.auth.logout();
  };

  const toggleAssistant = () => {
    const newValue = !assistantEnabled;
    setAssistantEnabled(newValue);
    localStorage.setItem('personalAssistantEnabled', newValue.toString());
    window.dispatchEvent(new Event('personalAssistantToggle'));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="main-menu-title"
    >
      <motion.div
        ref={modalRef}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md max-h-[80vh] overflow-y-auto p-6"
        onClick={e => e.stopPropagation()}
      >
        <h2 id="main-menu-title" className="text-2xl font-bold text-white mb-6 text-center">Navigation</h2>
        
        <div className="space-y-2">
          {menuItems.map((item, index) => (
            <motion.button
              key={item.page}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.02, x: 5 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleNavigation(item.page)}
              className="w-full flex items-center gap-3 px-4 py-3 bg-white/5 hover:bg-orange-500/20 border border-white/10 hover:border-orange-500/30 rounded-xl transition-all group text-left"
            >
              <motion.div whileHover={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 0.3 }}>
                <item.icon className="w-5 h-5 text-orange-500 group-hover:scale-110 transition-transform" />
              </motion.div>
              <span className="text-white group-hover:text-orange-400 transition-colors">{item.label}</span>
            </motion.button>
          ))}

          <div className="my-4 border-t border-white/10"></div>

          {/* Personal Assistant Toggle */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: menuItems.length * 0.05 + 0.05 }}
            className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl mb-3"
          >
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-orange-500" />
              <div>
                <p className="text-white font-medium text-sm">Personal Assistant</p>
                <p className="text-gray-400 text-xs">AI-powered insights panel</p>
              </div>
            </div>
            <Switch
              checked={assistantEnabled}
              onCheckedChange={toggleAssistant}
              className="data-[state=checked]:bg-orange-500"
            />
          </motion.div>

          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: menuItems.length * 0.05 + 0.1 }}
            onClick={handleBackToIntro}
            className="w-full relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-orange-600 opacity-90 group-hover:opacity-100 transition-opacity"></div>
            <div className="absolute inset-0 bg-gradient-to-r from-orange-400/0 via-white/20 to-orange-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
            <div className="relative flex items-center justify-center gap-3 px-6 py-4 rounded-xl">
              <Sparkles className="w-5 h-5 text-white group-hover:rotate-12 transition-transform duration-300" />
              <span className="text-white font-semibold text-base tracking-wide">Return to Intro</span>
              <motion.span
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                className="text-white"
              >
                →
              </motion.span>
            </div>
            <div className="absolute inset-0 rounded-xl shadow-lg shadow-orange-500/50 group-hover:shadow-orange-500/70 transition-shadow"></div>
          </motion.button>

          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: menuItems.length * 0.05 + 0.2 }}
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 rounded-xl transition-all group mt-2"
          >
            <LogOut className="w-4 h-4 text-red-400 group-hover:scale-110 transition-transform" />
            <span className="text-red-400 group-hover:text-red-300 transition-colors text-sm">Log Out</span>
          </motion.button>
        </div>

        <Button
          onClick={onClose}
          variant="outline"
          className="w-full mt-6 border-white/10 text-gray-300 hover:bg-white/5"
        >
          Close
        </Button>
      </motion.div>
    </motion.div>
  );
}