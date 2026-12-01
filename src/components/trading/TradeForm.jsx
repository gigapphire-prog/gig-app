import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TradeForm({ trade, onSave, onClose }) {
  const [formData, setFormData] = useState({
    instrument: '',
    date: new Date().toISOString().slice(0, 16),
    direction: 'long',
    entry_price: '',
    exit_price: '',
    position_size: '',
    profit_loss: 0,
    status: 'win',
    strategy: '',
    notes: '',
    tags: []
  });

  useEffect(() => {
    if (trade) {
      setFormData({
        instrument: trade.instrument || '',
        date: trade.date || new Date().toISOString().slice(0, 16),
        direction: trade.direction || 'long',
        entry_price: trade.entry_price || '',
        exit_price: trade.exit_price || '',
        position_size: trade.position_size || '',
        profit_loss: trade.profit_loss || 0,
        status: trade.status || 'win',
        strategy: trade.strategy || '',
        notes: trade.notes || '',
        tags: trade.tags || []
      });
    }
  }, [trade]);

  const calculatePL = () => {
    const entry = parseFloat(formData.entry_price) || 0;
    const exit = parseFloat(formData.exit_price) || 0;
    const size = parseFloat(formData.position_size) || 0;
    
    if (entry && exit && size) {
      const pl = formData.direction === 'long' 
        ? (exit - entry) * size 
        : (entry - exit) * size;
      setFormData(prev => ({
        ...prev,
        profit_loss: pl,
        status: pl > 0 ? 'win' : pl < 0 ? 'loss' : 'breakeven'
      }));
    }
  };

  useEffect(() => {
    calculatePL();
  }, [formData.entry_price, formData.exit_price, formData.position_size, formData.direction]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      entry_price: parseFloat(formData.entry_price) || 0,
      exit_price: parseFloat(formData.exit_price) || 0,
      position_size: parseFloat(formData.position_size) || 0
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <h2 className="text-xl font-semibold text-white">
              {trade ? 'Edit Trade' : 'Log Trade'}
            </h2>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Instrument</Label>
                <Input
                  value={formData.instrument}
                  onChange={e => setFormData({ ...formData, instrument: e.target.value })}
                  placeholder="AAPL, EURUSD, BTC/USD"
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-300">Direction</Label>
                <Select 
                  value={formData.direction} 
                  onValueChange={v => setFormData({ ...formData, direction: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="long">Long</SelectItem>
                    <SelectItem value="short">Short</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-gray-300">Date & Time</Label>
              <Input
                type="datetime-local"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="bg-white/5 border-white/10 text-white mt-1.5"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="text-gray-300">Entry Price</Label>
                <Input
                  type="number"
                  step="any"
                  value={formData.entry_price}
                  onChange={e => setFormData({ ...formData, entry_price: e.target.value })}
                  placeholder="0.00"
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-300">Exit Price</Label>
                <Input
                  type="number"
                  step="any"
                  value={formData.exit_price}
                  onChange={e => setFormData({ ...formData, exit_price: e.target.value })}
                  placeholder="0.00"
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                />
              </div>
              <div>
                <Label className="text-gray-300">Position Size</Label>
                <Input
                  type="number"
                  step="any"
                  value={formData.position_size}
                  onChange={e => setFormData({ ...formData, position_size: e.target.value })}
                  placeholder="0"
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <Label className="text-gray-300">Calculated P/L</Label>
              <p className={`text-2xl font-bold mt-1 ${
                formData.profit_loss > 0 ? 'text-green-400' : 
                formData.profit_loss < 0 ? 'text-red-400' : 'text-gray-400'
              }`}>
                {formData.profit_loss > 0 ? '+' : ''}{formData.profit_loss.toFixed(2)}
              </p>
            </div>

            <div>
              <Label className="text-gray-300">Strategy (optional)</Label>
              <Input
                value={formData.strategy}
                onChange={e => setFormData({ ...formData, strategy: e.target.value })}
                placeholder="Breakout, Scalp, Swing..."
                className="bg-white/5 border-white/10 text-white mt-1.5"
              />
            </div>

            <div>
              <Label className="text-gray-300">Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Trade rationale, emotions, lessons..."
                className="bg-white/5 border-white/10 text-white mt-1.5 min-h-[100px]"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                className="flex-1 border-white/10 text-gray-300 hover:bg-white/5"
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
              >
                {trade ? 'Update Trade' : 'Log Trade'}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}