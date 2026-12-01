import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Target, TrendingUp, Award, Calendar, Zap, Globe, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
const translations = {
  en: {
    intro_title: 'MOMENTUM',
    intro_subtitle: 'Your personal command center for continuous growth and achievement',
    intro_feature1_title: 'Track Your Progress',
    intro_feature1_desc: 'Goals, habits, and milestones in one place',
    intro_feature2_title: 'Build Momentum',
    intro_feature2_desc: 'Visualize growth across all life areas',
    intro_feature3_title: 'Achieve More',
    intro_feature3_desc: 'Data-driven insights for better decisions',
    intro_quote: 'The secret of getting ahead is getting started. The secret of getting started is breaking your complex overwhelming tasks into small manageable tasks, and then starting on the first one.',
    intro_quote_author: '— Mark Twain',
    intro_countdown_label: 'Time remaining in',
    intro_countdown_days: 'days',
    intro_countdown_cta: 'to make this year count',
    intro_enter_button: 'ENTER',
  },
  de: {
    intro_title: 'MOMENTUM',
    intro_subtitle: 'Ihre persönliche Kommandozentrale für kontinuierliches Wachstum und Erfolg',
    intro_feature1_title: 'Verfolgen Sie Ihren Fortschritt',
    intro_feature1_desc: 'Ziele, Gewohnheiten und Meilensteine an einem Ort',
    intro_feature2_title: 'Momentum aufbauen',
    intro_feature2_desc: 'Visualisieren Sie Wachstum in allen Lebensbereichen',
    intro_feature3_title: 'Mehr erreichen',
    intro_feature3_desc: 'Datengesteuerte Erkenntnisse für bessere Entscheidungen',
    intro_quote: 'Das Geheimnis des Vorankommens ist der Anfang. Das Geheimnis des Anfangens besteht darin, komplexe überwältigende Aufgaben in kleine überschaubare Aufgaben zu zerlegen und dann mit der ersten zu beginnen.',
    intro_quote_author: '— Mark Twain',
    intro_countdown_label: 'Verbleibende Zeit in',
    intro_countdown_days: 'Tage',
    intro_countdown_cta: 'um dieses Jahr zu nutzen',
    intro_enter_button: 'EINTRETEN',
  },
  es: {
    intro_title: 'MOMENTUM',
    intro_subtitle: 'Tu centro de comando personal para el crecimiento y logros continuos',
    intro_feature1_title: 'Rastrea tu progreso',
    intro_feature1_desc: 'Objetivos, hábitos e hitos en un solo lugar',
    intro_feature2_title: 'Construye Momentum',
    intro_feature2_desc: 'Visualiza el crecimiento en todas las áreas de la vida',
    intro_feature3_title: 'Logra más',
    intro_feature3_desc: 'Perspectivas basadas en datos para mejores decisiones',
    intro_quote: 'El secreto para avanzar es empezar. El secreto para empezar es dividir tus tareas complejas y abrumadoras en pequeñas tareas manejables, y luego comenzar con la primera.',
    intro_quote_author: '— Mark Twain',
    intro_countdown_label: 'Tiempo restante en',
    intro_countdown_days: 'días',
    intro_countdown_cta: 'para aprovechar este año',
    intro_enter_button: 'ENTRAR',
  },
  hu: {
    intro_title: 'MOMENTUM',
    intro_subtitle: 'Személyes parancsnoki központod a folyamatos növekedéshez és teljesítményhez',
    intro_feature1_title: 'Kövesd a haladásodat',
    intro_feature1_desc: 'Célok, szokások és mérföldkövek egy helyen',
    intro_feature2_title: 'Építs Momentumot',
    intro_feature2_desc: 'Vizualizáld a növekedést az élet minden területén',
    intro_feature3_title: 'Érj el többet',
    intro_feature3_desc: 'Adatvezérelt betekintések jobb döntésekhez',
    intro_quote: 'Az előrejutás titka az, hogy elkezdjük. Az elkezdés titka, hogy a komplex, elsöprő feladatokat kis, kezelhető feladatokra bontjuk, majd az elsővel kezdjük.',
    intro_quote_author: '— Mark Twain',
    intro_countdown_label: 'Hátralévő idő',
    intro_countdown_days: 'nap',
    intro_countdown_cta: 'hogy ez az év számítson',
    intro_enter_button: 'BELÉPÉS',
  },
  zh: {
    intro_title: 'MOMENTUM',
    intro_subtitle: '您的个人指挥中心，助力持续成长与成就',
    intro_feature1_title: '追踪进度',
    intro_feature1_desc: '目标、习惯和里程碑集于一处',
    intro_feature2_title: '建立动力',
    intro_feature2_desc: '可视化生活各领域的成长',
    intro_feature3_title: '成就更多',
    intro_feature3_desc: '数据驱动的洞察助您做出更好决策',
    intro_quote: '前进的秘诀在于开始。开始的秘诀在于将复杂压倒性的任务分解为小而可管理的任务，然后从第一个开始。',
    intro_quote_author: '— 马克·吐温',
    intro_countdown_label: '今年剩余时间',
    intro_countdown_days: '天',
    intro_countdown_cta: '让今年更有意义',
    intro_enter_button: '进入',
  },
};

const languages = [
  { code: 'en', label: 'English', currency: 'USD' },
  { code: 'de', label: 'Deutsch', currency: 'EUR' },
  { code: 'es', label: 'Español', currency: 'EUR' },
  { code: 'hu', label: 'Magyar', currency: 'HUF' },
  { code: 'zh', label: '中文', currency: 'CNY' }
];

export default function Intro({ onEnter }) {
  const navigate = useNavigate();
  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    return localStorage.getItem('app_language') || 'en';
  });
  const [daysRemaining, setDaysRemaining] = useState(0);
  
  const t = (key) => {
    return translations[selectedLanguage]?.[key] || translations.en[key] || key;
  };

  useEffect(() => {
    const today = new Date();
    const endOfYear = new Date(today.getFullYear(), 11, 31);
    const diffTime = endOfYear - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    setDaysRemaining(diffDays);
  }, []);

  const handleLanguageChange = (langCode) => {
    setSelectedLanguage(langCode);
    const selectedLang = languages.find(l => l.code === langCode);
    if (selectedLang) {
      localStorage.setItem('app_language', langCode);
      localStorage.setItem('app_currency', selectedLang.currency);
    }
  };



  const handleEnter = () => {
    sessionStorage.setItem('hasEnteredApp', 'true');
    sessionStorage.removeItem('shouldRedirectHome');
    if (onEnter) {
      onEnter();
    } else {
      navigate(createPageUrl('Home'));
    }
  };

  // Check if should redirect to home on load (after refresh)
  useEffect(() => {
    const shouldRedirect = sessionStorage.getItem('shouldRedirectHome');
    const hasEntered = sessionStorage.getItem('hasEnteredApp');
    
    if (shouldRedirect === 'true' && hasEntered === 'true') {
      sessionStorage.removeItem('shouldRedirectHome');
      navigate(createPageUrl('Home'));
    }
  }, [navigate]);

  return (
    <div className="min-h-screen transition-colors duration-300 flex items-center justify-center px-4 py-6 md:py-12 overflow-hidden relative" style={{ backgroundColor: 'var(--background)', color: 'var(--foreground)' }}>
      {/* Background Gradient Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute top-0 right-0 w-[300px] md:w-[600px] h-[300px] md:h-[600px] bg-orange-500/20 rounded-full blur-[80px] md:blur-[120px]"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute bottom-0 left-0 w-[250px] md:w-[500px] h-[250px] md:h-[500px] bg-orange-600/15 rounded-full blur-[80px] md:blur-[100px]"
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-4xl mx-auto">
        <div className="flex flex-col items-center text-center space-y-6 md:space-y-8">
          
          {/* Logo/Brand */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col items-center gap-3"
          >
            <motion.div
              animate={{ 
                rotate: [0, 5, -5, 0],
                scale: [1, 1.05, 1]
              }}
              transition={{ 
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl blur-xl opacity-50"></div>
              <div className="relative bg-gradient-to-br from-orange-500 to-orange-600 p-4 md:p-5 rounded-2xl shadow-xl">
                <Zap className="w-10 h-10 md:w-12 md:h-12 text-white" fill="currentColor" />
              </div>
            </motion.div>
            
            <div>
              <motion.h1
                key={`title-${selectedLanguage}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-4xl md:text-6xl font-bold tracking-tight"
              >
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600">
                  {t('intro_title')}
                </span>
              </motion.h1>
              
              <motion.p
                key={`subtitle-${selectedLanguage}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-sm md:text-base text-gray-400 mt-2 px-4"
              >
                {t('intro_subtitle')}
              </motion.p>
            </div>
          </motion.div>

          {/* Features Grid */}
          <motion.div
            key={`features-${selectedLanguage}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 w-full px-2"
          >
            {[
              { icon: Target, titleKey: 'intro_feature1_title', descKey: 'intro_feature1_desc' },
              { icon: TrendingUp, titleKey: 'intro_feature2_title', descKey: 'intro_feature2_desc' },
              { icon: Award, titleKey: 'intro_feature3_title', descKey: 'intro_feature3_desc' }
            ].map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + idx * 0.1 }}
                className="bg-white/[0.03] border border-white/10 rounded-xl p-4 md:p-5"
              >
                <feature.icon className="w-6 h-6 md:w-7 md:h-7 text-orange-500 mx-auto mb-2" />
                <h3 className="text-sm md:text-base font-semibold text-white mb-1">{t(feature.titleKey)}</h3>
                <p className="text-xs md:text-sm text-gray-400 leading-tight">{t(feature.descKey)}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* Days Remaining Counter */}
          <motion.div
            key={`countdown-${selectedLanguage}`}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7 }}
            className="bg-gradient-to-r from-orange-500/20 to-orange-600/10 border border-orange-500/30 rounded-xl p-4 md:p-5 w-full max-w-sm"
          >
            <Calendar className="w-5 h-5 md:w-6 md:h-6 text-orange-500 mx-auto mb-1.5" />
            <p className="text-xs md:text-sm text-gray-400 mb-1">{t('intro_countdown_label')} {new Date().getFullYear()}</p>
            <div className="flex items-baseline justify-center gap-1.5">
              <motion.span
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="text-3xl md:text-4xl font-bold text-orange-500"
              >
                {daysRemaining}
              </motion.span>
              <span className="text-base md:text-lg text-gray-400">{t('intro_countdown_days')}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">{t('intro_countdown_cta')}</p>
          </motion.div>

          {/* Enter Button */}
          <motion.div
            key={`button-${selectedLanguage}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
          >
            <Button
              onClick={handleEnter}
              className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-10 md:px-12 py-5 md:py-6 text-base md:text-lg font-semibold rounded-xl shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 transition-all"
            >
              <span>{t('intro_enter_button')}</span>
              <motion.span
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="ml-2 inline-block"
              >
                →
              </motion.span>
            </Button>
          </motion.div>

          {/* Language Switcher */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1 }}
            className="pt-2"
          >
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs md:text-sm">
              <Globe className="w-4 h-4 text-gray-500" />
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`px-2.5 md:px-3 py-1 md:py-1.5 rounded-lg transition-all text-xs md:text-sm ${
                    selectedLanguage === lang.code
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Log Out Button */}
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.3 }}
            onClick={() => base44.auth.logout()}
            className="flex items-center gap-1.5 text-gray-500 hover:text-red-400 transition-colors mt-4 text-xs md:text-sm"
          >
            <LogOut className="w-3.5 h-3.5 md:w-4 md:h-4" />
            <span>Log Out</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}