import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function BetForm({ bet, onSave, onClose }) {
  const [formData, setFormData] = useState({
    sport: '',
    event: '',
    bet_type: '',
    odds: '',
    stake: '',
    result: 'pending',
    profit_loss: 0,
    date: new Date().toISOString().split('T')[0],
    risk_level: 'medium',
    notes: ''
  });

  useEffect(() => {
    if (bet) {
      setFormData({
        sport: bet.sport || '',
        event: bet.event || '',
        bet_type: bet.bet_type || '',
        odds: bet.odds || '',
        stake: bet.stake || '',
        result: bet.result || 'pending',
        profit_loss: bet.profit_loss || 0,
        date: bet.date || new Date().toISOString().split('T')[0],
        risk_level: bet.risk_level || 'medium',
        notes: bet.notes || ''
      });
    }
  }, [bet]);

  const calculatePL = () => {
    const odds = parseFloat(formData.odds) || 0;
    const stake = parseFloat(formData.stake) || 0;
    
    if (formData.result === 'win' && odds && stake) {
      const pl = (odds - 1) * stake;
      setFormData(prev => ({ ...prev, profit_loss: pl }));
    } else if (formData.result === 'loss' && stake) {
      setFormData(prev => ({ ...prev, profit_loss: -stake }));
    } else {
      setFormData(prev => ({ ...prev, profit_loss: 0 }));
    }
  };

  useEffect(() => {
    calculatePL();
  }, [formData.odds, formData.stake, formData.result]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      odds: parseFloat(formData.odds) || 0,
      stake: parseFloat(formData.stake) || 0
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
          className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <h2 className="text-xl font-semibold text-white">
              {bet ? 'Edit Bet' : 'Log Bet'}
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
                <Label className="text-gray-300">Sport</Label>
                <Input
                  value={formData.sport}
                  onChange={e => setFormData({ ...formData, sport: e.target.value })}
                  placeholder="Football, Tennis..."
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-300">Date</Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-gray-300">Event</Label>
              <Input
                value={formData.event}
                onChange={e => setFormData({ ...formData, event: e.target.value })}
                placeholder="Team A vs Team B"
                className="bg-white/5 border-white/10 text-white mt-1.5"
                required
              />
            </div>

            <div>
              <Label className="text-gray-300">Bet Type</Label>
              <Input
                value={formData.bet_type}
                onChange={e => setFormData({ ...formData, bet_type: e.target.value })}
                placeholder="Moneyline, Spread, Over/Under..."
                className="bg-white/5 border-white/10 text-white mt-1.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Odds</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.odds}
                  onChange={e => setFormData({ ...formData, odds: e.target.value })}
                  placeholder="2.50"
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-300">Stake</Label>
                <Input
                  type="number"
                  step="any"
                  value={formData.stake}
                  onChange={e => setFormData({ ...formData, stake: e.target.value })}
                  placeholder="100"
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Result</Label>
                <Select 
                  value={formData.result} 
                  onValueChange={v => setFormData({ ...formData, result: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="win">Win</SelectItem>
                    <SelectItem value="loss">Loss</SelectItem>
                    <SelectItem value="push">Push</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-gray-300">Risk Level</Label>
                <Select 
                  value={formData.risk_level} 
                  onValueChange={v => setFormData({ ...formData, risk_level: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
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
              <Label className="text-gray-300">Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Bet reasoning, analysis..."
                className="bg-white/5 border-white/10 text-white mt-1.5 min-h-[80px]"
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
                {bet ? 'Update Bet' : 'Log Bet'}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}