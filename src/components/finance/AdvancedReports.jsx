import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Download, TrendingUp, Calendar, DollarSign, PieChart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function AdvancedReports({ transactions }) {
  const [expanded, setExpanded] = useState(false);
  const [period, setPeriod] = useState('month');
  const [reportType, setReportType] = useState('summary');

  const getPeriodData = () => {
    const now = new Date();
    let startDate;
    
    switch(period) {
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'quarter':
        startDate = new Date(now.setMonth(now.getMonth() - 3));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    return transactions.filter(t => new Date(t.date) >= startDate);
  };

  const generateReport = () => {
    const data = getPeriodData();
    const income = data.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expenses = data.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    
    const categoryBreakdown = data
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {});

    const topCategories = Object.entries(categoryBreakdown)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);

    return { data, income, expenses, categoryBreakdown, topCategories };
  };

  const report = generateReport();
  const savingsRate = report.income > 0 ? ((report.income - report.expenses) / report.income * 100).toFixed(1) : 0;

  const downloadReport = () => {
    const reportData = {
      period,
      generated: new Date().toISOString(),
      summary: {
        income: report.income,
        expenses: report.expenses,
        balance: report.income - report.expenses,
        savingsRate: `${savingsRate}%`,
        transactionCount: report.data.length
      },
      categoryBreakdown: report.categoryBreakdown,
      transactions: report.data
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial-report-${period}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-green-500/10 to-emerald-600/5 border border-green-500/30 rounded-2xl p-6 mb-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-500/20 rounded-xl">
            <FileText className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Advanced Reports</h3>
            <p className="text-sm text-gray-400">Detailed financial analytics</p>
          </div>
        </div>
        <Button
          onClick={() => setExpanded(!expanded)}
          variant="outline"
          size="sm"
          className="border-green-500/30 text-green-400 hover:bg-green-500/10"
        >
          {expanded ? 'Collapse' : 'View Reports'}
        </Button>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 mt-4"
          >
            {/* Controls */}
            <div className="flex gap-3">
              <Select value={period} onValueChange={setPeriod}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">Last Week</SelectItem>
                  <SelectItem value="month">Last Month</SelectItem>
                  <SelectItem value="quarter">Last Quarter</SelectItem>
                  <SelectItem value="year">Last Year</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={downloadReport}
                variant="outline"
                size="sm"
                className="border-green-500/30 text-green-400 hover:bg-green-500/10 gap-2"
              >
                <Download className="w-4 h-4" />
                Export
              </Button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-green-400" />
                  <span className="text-xs text-gray-400">Income</span>
                </div>
                <p className="text-xl font-bold text-green-400">+{(report.income/1000).toFixed(1)}k</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="w-4 h-4 text-red-400" />
                  <span className="text-xs text-gray-400">Expenses</span>
                </div>
                <p className="text-xl font-bold text-red-400">-{(report.expenses/1000).toFixed(1)}k</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <PieChart className="w-4 h-4 text-purple-400" />
                  <span className="text-xs text-gray-400">Savings Rate</span>
                </div>
                <p className="text-xl font-bold text-purple-400">{savingsRate}%</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-blue-400" />
                  <span className="text-xs text-gray-400">Transactions</span>
                </div>
                <p className="text-xl font-bold text-blue-400">{report.data.length}</p>
              </div>
            </div>

            {/* Top Categories */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <h4 className="font-semibold text-white text-sm mb-3">Top Spending Categories</h4>
              <div className="space-y-2">
                {report.topCategories.map(([category, amount]) => {
                  const percentage = report.expenses > 0 ? (amount / report.expenses * 100).toFixed(0) : 0;
                  return (
                    <div key={category}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-400 capitalize">{category}</span>
                        <span className="text-white font-medium">{amount.toLocaleString()} ({percentage}%)</span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-orange-500 to-orange-600"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}