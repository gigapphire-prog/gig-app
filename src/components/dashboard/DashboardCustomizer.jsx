import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Save, RotateCcw, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DashboardCustomizer({ 
  availableWidgets, 
  visibleWidgets, 
  onSave, 
  onClose 
}) {
  const [selected, setSelected] = useState(new Set(visibleWidgets));

  const toggleWidget = (widgetId) => {
    const newSelected = new Set(selected);
    if (newSelected.has(widgetId)) {
      newSelected.delete(widgetId);
    } else {
      newSelected.add(widgetId);
    }
    setSelected(newSelected);
  };

  const handleSave = () => {
    onSave(Array.from(selected));
    onClose();
  };

  const handleReset = () => {
    setSelected(new Set(availableWidgets.map(w => w.id)));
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
            <h2 className="text-2xl font-bold text-white">Customize Dashboard</h2>
            <p className="text-sm text-gray-400 mt-1">
              Show or hide widgets on your dashboard
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Widget Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 max-h-96 overflow-y-auto">
          {availableWidgets.map((widget) => {
            const isVisible = selected.has(widget.id);
            const Icon = widget.icon;
            
            return (
              <motion.button
                key={widget.id}
                onClick={() => toggleWidget(widget.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`flex items-start gap-3 p-4 rounded-xl border transition-all text-left ${
                  isVisible
                    ? 'bg-orange-500/10 border-orange-500/30 hover:border-orange-500/50'
                    : 'bg-white/[0.03] border-white/10 hover:border-white/20'
                }`}
              >
                <div className={`p-2 rounded-lg ${isVisible ? 'bg-orange-500/20' : 'bg-white/5'}`}>
                  <Icon className={`w-5 h-5 ${isVisible ? 'text-orange-400' : 'text-gray-400'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className={`font-semibold ${isVisible ? 'text-white' : 'text-gray-400'}`}>
                    {widget.title}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">{widget.description}</p>
                </div>
                {isVisible ? (
                  <Eye className="w-5 h-5 text-orange-400 flex-shrink-0" />
                ) : (
                  <EyeOff className="w-5 h-5 text-gray-600 flex-shrink-0" />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button
            onClick={handleReset}
            variant="outline"
            className="border-white/10 text-gray-400 hover:text-white gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Show All
          </Button>
          <div className="flex-1" />
          <Button
            onClick={onClose}
            variant="outline"
            className="border-white/10 text-gray-400"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
          >
            <Save className="w-4 h-4" />
            Save Layout
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}