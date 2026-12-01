import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Repeat, Plus, Edit2, Trash2, X, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { AutomationEngine } from '@/components/automation/AutomationEngine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

export default function RecurringTransactions() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    type: 'expense',
    amount: 0,
    currency: localStorage.getItem('app_currency') || 'USD',
    category: 'bills',
    description: '',
    frequency: 'monthly',
    start_date: '',
    active: true
  });

  const queryClient = useQueryClient();

  const { data: recurring = [] } = useQuery({
    queryKey: ['recurringtransactions'],
    queryFn: () => base44.entities.RecurringTransaction.list('-start_date')
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.RecurringTransaction.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurringtransactions'] });
      setShowForm(false);
      resetForm();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.RecurringTransaction.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurringtransactions'] });
      setEditing(null);
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.RecurringTransaction.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recurringtransactions'] })
  });

  const resetForm = () => {
    setFormData({
      type: 'expense',
      amount: 0,
      currency: localStorage.getItem('app_currency') || 'USD',
      category: 'bills',
      description: '',
      frequency: 'monthly',
      start_date: '',
      active: true
    });
  };

  const handleSave = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (item) => {
    setEditing(item);
    setFormData(item);
    setShowForm(true);
  };

  const frequencyLabels = {
    daily: 'Daily',
    weekly: 'Weekly',
    biweekly: 'Bi-weekly',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    yearly: 'Yearly'
  };

  const handleProcessNow = async () => {
    setProcessing(true);
    await AutomationEngine.processRecurringTransactions();
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['recurringtransactions'] });
    setProcessing(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-cyan-500/10 to-blue-600/5 border border-cyan-500/30 rounded-2xl p-6 mb-6"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-500/20 rounded-xl">
            <Repeat className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Recurring Transactions</h3>
            <p className="text-sm text-gray-400">Automate regular income and expenses</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleProcessNow}
            disabled={processing}
            variant="outline"
            size="sm"
            className="border-green-500/30 text-green-400 hover:bg-green-500/10"
          >
            {processing ? (
              <>
                <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-1" />
                Process Now
              </>
            )}
          </Button>
          <Button
            onClick={() => setExpanded(!expanded)}
            variant="outline"
            size="sm"
            className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
          >
            {expanded ? 'Collapse' : `View ${recurring.length}`}
          </Button>
          <Button
            onClick={() => setShowForm(true)}
            className="bg-cyan-500 hover:bg-cyan-600 text-white gap-2"
            size="sm"
          >
            <Plus className="w-4 h-4" />
            Add
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 mt-4"
          >
            {recurring.length === 0 ? (
              <div className="text-center py-8">
                <Repeat className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400">No recurring transactions yet</p>
              </div>
            ) : (
              recurring.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white/5 border border-white/10 rounded-xl p-4 hover:border-cyan-500/30 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <div className={`p-2 rounded-lg ${item.type === 'income' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                        {item.type === 'income' ? (
                          <TrendingUp className="w-4 h-4 text-green-400" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-red-400" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-white">{item.description || item.category}</h4>
                          <Badge variant="outline" className="text-xs">
                            {frequencyLabels[item.frequency]}
                          </Badge>
                          {!item.active && (
                            <Badge variant="outline" className="text-xs bg-gray-500/20">Inactive</Badge>
                          )}
                        </div>
                        <p className={`text-lg font-bold ${item.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                          {item.type === 'income' ? '+' : '-'}{item.amount.toLocaleString()} {item.currency}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Started: {new Date(item.start_date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(item)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4 text-gray-400" />
                      </button>
                      <button
                        onClick={() => deleteMutation.mutate(item.id)}
                        className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form Modal */}
      {showForm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => { setShowForm(false); setEditing(null); resetForm(); }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#111] border border-cyan-500/30 rounded-2xl w-full max-w-md p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">
                {editing ? 'Edit Recurring Transaction' : 'Add Recurring Transaction'}
              </h3>
              <button onClick={() => { setShowForm(false); setEditing(null); resetForm(); }}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Type</label>
                <Select value={formData.type} onValueChange={value => setFormData({ ...formData, type: value })}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Amount</label>
                  <Input
                    type="number"
                    value={formData.amount}
                    onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Currency</label>
                  <Select value={formData.currency} onValueChange={value => setFormData({ ...formData, currency: value })}>
                    <SelectTrigger className="bg-white/5 border-white/10 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['USD', 'EUR', 'HUF', 'GBP', 'CNY', 'JPY'].map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Category</label>
                <Select value={formData.category} onValueChange={value => setFormData({ ...formData, category: value })}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['salary', 'freelance', 'investment', 'gift', 'food', 'transport', 'entertainment', 'shopping', 'bills', 'health', 'travel', 'education', 'savings', 'other'].map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Description</label>
                <Input
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g., Netflix subscription"
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Frequency</label>
                  <Select value={formData.frequency} onValueChange={value => setFormData({ ...formData, frequency: value })}>
                    <SelectTrigger className="bg-white/5 border-white/10 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(frequencyLabels).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Start Date</label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                    className="bg-white/5 border-white/10 text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={e => setFormData({ ...formData, active: e.target.checked })}
                  className="rounded"
                />
                <label className="text-sm text-gray-400">Active</label>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={() => { setShowForm(false); setEditing(null); resetForm(); }}
                  variant="outline"
                  className="flex-1 border-white/10"
                >
                  Cancel
                </Button>
                <Button onClick={handleSave} className="flex-1 bg-cyan-500 hover:bg-cyan-600">
                  {editing ? 'Update' : 'Add'}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}