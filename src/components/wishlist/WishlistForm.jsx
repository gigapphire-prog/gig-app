import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { X, Sparkles, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CurrencySelector } from '@/components/common/CurrencySelector';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function WishlistForm({ item, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: '',
    category: 'material',
    price: '',
    currency: localStorage.getItem('app_currency') || 'USD',
    subscription_period: 'monthly',
    priority: 'medium',
    notes: '',
    link: '',
    purchased: false
  });
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name || '',
        category: item.category || 'material',
        price: item.price || '',
        currency: item.currency || localStorage.getItem('app_currency') || 'USD',
        subscription_period: item.subscription_period || 'monthly',
        priority: item.priority || 'medium',
        notes: item.notes || '',
        link: item.link || '',
        purchased: item.purchased || false
      });
    }
  }, [item]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const price = parseFloat(formData.price) || 0;
    let priceInHUF = price;
    
    // Convert to HUF if different currency
    if (formData.currency !== 'HUF' && price > 0) {
      try {
        const exchangeRates = await base44.integrations.Core.InvokeLLM({
          prompt: `Get current exchange rate from ${formData.currency} to HUF (Hungarian Forint). Return only the numeric rate.`,
          add_context_from_internet: true,
          response_json_schema: {
            type: "object",
            properties: {
              rate: { type: "number" }
            }
          }
        });
        
        priceInHUF = price * (exchangeRates.rate || 1);
      } catch (error) {
        console.error('Exchange rate fetch failed:', error);
        toast.error('Could not fetch exchange rate, using original price');
      }
    }
    
    onSave({
      ...formData,
      price,
      price_huf: priceInHUF
    });
  };

  const handleGenerateDescription = async () => {
    if (!formData.name) {
      toast.error('Please enter an item name first');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate a creative, enthusiastic 2-3 sentence description for someone's wishlist item: "${formData.name}" (category: ${formData.category}). Focus on why they might want it and what makes it special. Keep it personal and motivational.`,
        add_context_from_internet: false
      });

      setFormData({ ...formData, notes: response });
      toast.success('Description generated!');
    } catch (error) {
      toast.error('Failed to generate description');
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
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
              {item ? 'Edit Item' : 'Add to Wishlist'}
            </h2>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <Label className="text-gray-300">Item Name</Label>
              <Input
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="What do you want?"
                className="bg-white/5 border-white/10 text-white mt-1.5"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Category</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={v => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="material">Material Item</SelectItem>
                    <SelectItem value="subscription">Subscription</SelectItem>
                    <SelectItem value="experience">Experience</SelectItem>
                    <SelectItem value="future_purchase">Future Purchase</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-gray-300">Priority</Label>
                <Select 
                  value={formData.priority} 
                  onValueChange={v => setFormData({ ...formData, priority: v })}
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

            <div>
              <Label className="text-gray-300">Price</Label>
              <div className="flex gap-2 mt-1.5">
                <Input
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={e => setFormData({ ...formData, price: e.target.value })}
                  placeholder="0"
                  className="flex-1 bg-white/5 border-white/10 text-white"
                  required
                />
                <CurrencySelector
                  value={formData.currency}
                  onChange={(v) => setFormData({ ...formData, currency: v })}
                  className="w-[120px] bg-white/5 border-white/10 text-white"
                />
              </div>
            </div>

            {formData.category === 'subscription' && (
              <div>
                <Label className="text-gray-300">Billing Period</Label>
                <Select 
                  value={formData.subscription_period} 
                  onValueChange={v => setFormData({ ...formData, subscription_period: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="three_monthly">Every 3 Months</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div>
              <Label className="text-gray-300">Link (optional)</Label>
              <Input
                value={formData.link}
                onChange={e => setFormData({ ...formData, link: e.target.value })}
                placeholder="https://..."
                className="bg-white/5 border-white/10 text-white mt-1.5"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-gray-300">Notes</Label>
                <Button
                  type="button"
                  onClick={handleGenerateDescription}
                  disabled={isGenerating || !formData.name}
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-orange-400 hover:text-orange-300 hover:bg-orange-500/10 gap-1.5"
                >
                  {isGenerating ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  AI Generate
                </Button>
              </div>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Why do you want this?"
                className="bg-white/5 border-white/10 text-white min-h-[80px]"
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
                {item ? 'Update Item' : 'Add to Wishlist'}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}