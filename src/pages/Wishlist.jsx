import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { ShoppingBag, Plus, Search, Filter, Heart, Printer } from 'lucide-react';
import { formatCurrency } from '@/components/common/CurrencySelector';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import WishlistForm from '@/components/wishlist/WishlistForm';
import WishlistCard from '@/components/wishlist/WishlistCard';
import jsPDF from 'jspdf';

export default function Wishlist() {
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [activeTab, setActiveTab] = useState('active');

  const queryClient = useQueryClient();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => base44.entities.WishlistItem.list('-created_date')
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.WishlistItem.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.WishlistItem.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      setEditingItem(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.WishlistItem.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] })
  });

  const handleSave = (data) => {
    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleTogglePurchased = (item) => {
    updateMutation.mutate({
      id: item.id,
      data: { ...item, purchased: !item.purchased }
    });
  };

  const handlePrintShoppingList = () => {
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(20);
    doc.text('Shopping List', 20, 20);
    
    // Date
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 30);
    
    // Headers
    doc.setFontSize(12);
    doc.text('Item', 20, 45);
    doc.text('Priority', 120, 45);
    doc.text('Price', 170, 45);
    doc.line(20, 47, 190, 47);
    
    let yPos = 55;
    let totalValue = 0;
    
    // Items
    doc.setFontSize(10);
    activeItems.forEach((item, index) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      
      const itemName = item.name.length > 45 ? item.name.substring(0, 42) + '...' : item.name;
      doc.text(itemName, 20, yPos);
      doc.text(item.priority.toUpperCase(), 120, yPos);
      
      const priceText = `${formatCurrency(item.price_huf || item.price, item.price_huf ? 'HUF' : item.currency)}`;
      doc.text(priceText, 170, yPos);
      
      totalValue += item.price_huf || item.price;
      yPos += 8;
    });
    
    // Total
    yPos += 5;
    doc.line(20, yPos, 190, yPos);
    yPos += 8;
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('TOTAL:', 120, yPos);
    doc.text(formatCurrency(totalValue, 'HUF'), 170, yPos);
    
    // Try to print, fallback to save
    try {
      doc.autoPrint();
      window.open(doc.output('bloburl'), '_blank');
    } catch (e) {
      doc.save('shopping-list.pdf');
    }
  };

  const activeItems = items.filter(i => !i.purchased);
  const purchasedItems = items.filter(i => i.purchased);

  // Calculate total value in HUF
  const [totalValueHUF, setTotalValueHUF] = React.useState(0);
  const [isConverting, setIsConverting] = React.useState(false);

  React.useEffect(() => {
    const convertToHUF = async () => {
      setIsConverting(true);
      let total = 0;
      
      for (const item of activeItems) {
        if (!item.price) continue;
        
        // Use stored price_huf if available
        if (item.price_huf) {
          total += item.price_huf;
        } else if (item.currency === 'HUF') {
          total += item.price;
        } else {
          // Convert on the fly for existing items without price_huf
          try {
            const exchangeRates = await base44.integrations.Core.InvokeLLM({
              prompt: `Get current exchange rate from ${item.currency} to HUF (Hungarian Forint). Return only the numeric rate.`,
              add_context_from_internet: true,
              response_json_schema: {
                type: "object",
                properties: {
                  rate: { type: "number" }
                }
              }
            });
            
            const convertedPrice = item.price * (exchangeRates.rate || 1);
            total += convertedPrice;
            
            // Update the item with converted price for future
            updateMutation.mutate({
              id: item.id,
              data: { ...item, price_huf: convertedPrice }
            });
          } catch (error) {
            console.error('Conversion error:', error);
            total += item.price; // fallback
          }
        }
      }
      
      setTotalValueHUF(total);
      setIsConverting(false);
    };
    
    if (activeItems.length > 0) {
      convertToHUF();
    } else {
      setTotalValueHUF(0);
    }
  }, [activeItems]);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
    const matchesTab = activeTab === 'all' || 
      (activeTab === 'active' && !item.purchased) || 
      (activeTab === 'purchased' && item.purchased);
    return matchesSearch && matchesCategory && matchesTab;
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Wishlist"
          subtitle="Track your wants and savings goals"
          icon={ShoppingBag}
        />

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8"
        >
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-orange-500/20 rounded-lg">
                <Heart className="w-5 h-5 text-orange-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Active Items</p>
            <p className="text-2xl font-bold text-white">{activeItems.length}</p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-orange-500/20 rounded-lg">
                <ShoppingBag className="w-5 h-5 text-orange-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Total Value (HUF)</p>
            <p className="text-2xl font-bold text-orange-500">
              {isConverting ? (
                <span className="text-lg">Converting...</span>
              ) : (
                formatCurrency(totalValueHUF, 'HUF')
              )}
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <ShoppingBag className="w-5 h-5 text-purple-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Purchased</p>
            <p className="text-2xl font-bold text-purple-400">{purchasedItems.length}</p>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 mb-6"
        >
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search items..."
                className="pl-10 bg-white/5 border-white/10 text-white"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handlePrintShoppingList}
                disabled={activeItems.length === 0}
                variant="outline"
                className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10 gap-2"
              >
                <Printer className="w-4 h-4" />
                Print List
              </Button>
              <Button
                onClick={() => setShowForm(true)}
                className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Item
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="purchased">Purchased</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-[140px] bg-white/5 border-white/10 text-gray-300 h-8 text-sm">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1a1a] border-white/10">
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="material">Material</SelectItem>
                  <SelectItem value="subscription">Subscription</SelectItem>
                  <SelectItem value="experience">Experience</SelectItem>
                  <SelectItem value="future_purchase">Future</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </motion.div>

        {/* Items Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/10 rounded-2xl h-48 animate-pulse" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No items found"
            description={searchQuery ? "Try a different search" : "Start building your wishlist"}
            actionLabel="Add First Item"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item, index) => (
              <WishlistCard
                key={item.id}
                item={item}
                onEdit={setEditingItem}
                onDelete={(id) => deleteMutation.mutate(id)}
                onTogglePurchased={handleTogglePurchased}
                delay={index * 0.03}
              />
            ))}
          </div>
        )}

        {/* Form Modal */}
        {(showForm || editingItem) && (
          <WishlistForm
            item={editingItem}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingItem(null);
            }}
          />
        )}
      </div>
    </div>
  );
}