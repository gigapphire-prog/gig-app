import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { BookOpen, Plus, Search, BookMarked, Library, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import BookForm from '@/components/reading/BookForm';
import BookCard from '@/components/reading/BookCard';

export default function Reading() {
  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const queryClient = useQueryClient();

  const { data: books = [], isLoading } = useQuery({
    queryKey: ['books'],
    queryFn: () => base44.entities.Book.list('-created_date')
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Book.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Book.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      setEditingBook(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Book.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['books'] })
  });

  const handleSave = (data) => {
    if (editingBook) {
      updateMutation.mutate({ id: editingBook.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const completed = books.filter(b => b.status === 'completed');
  const reading = books.filter(b => b.status === 'reading');
  const wishlist = books.filter(b => b.status === 'wishlist');

  const filteredBooks = books.filter(book => {
    const matchesSearch = book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || book.status === activeTab;
    return matchesSearch && matchesTab;
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Reading Tracker"
          subtitle="Track your reading progress and discover new books"
          icon={BookOpen}
        />

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-4 mb-8"
        >
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 text-center">
            <div className="p-2 bg-green-500/20 rounded-lg w-fit mx-auto mb-2">
              <CheckCircle className="w-5 h-5 text-green-400" />
            </div>
            <p className="text-2xl font-bold text-white">{completed.length}</p>
            <p className="text-xs text-gray-500">Books Read</p>
          </div>
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 text-center">
            <div className="p-2 bg-blue-500/20 rounded-lg w-fit mx-auto mb-2">
              <BookMarked className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-2xl font-bold text-white">{reading.length}</p>
            <p className="text-xs text-gray-500">Currently Reading</p>
          </div>
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 text-center">
            <div className="p-2 bg-purple-500/20 rounded-lg w-fit mx-auto mb-2">
              <Library className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-2xl font-bold text-white">{wishlist.length}</p>
            <p className="text-xs text-gray-500">Want to Read</p>
          </div>
        </motion.div>

        {/* Search & Filters */}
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
                placeholder="Search books..."
                className="pl-10 bg-white/5 border-white/10 text-white"
              />
            </div>
            <Button
              onClick={() => setShowForm(true)}
              className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Book
            </Button>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
            <TabsList className="bg-white/5">
              <TabsTrigger value="all">All ({books.length})</TabsTrigger>
              <TabsTrigger value="reading">Reading ({reading.length})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({completed.length})</TabsTrigger>
              <TabsTrigger value="wishlist">Wishlist ({wishlist.length})</TabsTrigger>
            </TabsList>
          </Tabs>
        </motion.div>

        {/* Currently Reading Section */}
        {activeTab === 'all' && reading.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-blue-400" />
              Currently Reading
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {reading.map((book, index) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onEdit={setEditingBook}
                  onDelete={(id) => deleteMutation.mutate(id)}
                  delay={index * 0.05}
                />
              ))}
            </div>
          </motion.div>
        )}

        {/* Book List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {activeTab === 'all' && reading.length > 0 && (
            <h2 className="text-lg font-semibold text-white mb-4">All Books</h2>
          )}
          
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white/[0.03] border border-white/10 rounded-2xl h-40 animate-pulse" />
              ))}
            </div>
          ) : filteredBooks.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No books found"
              description={searchQuery ? "Try a different search" : "Start building your reading list"}
              actionLabel="Add Your First Book"
              onAction={() => setShowForm(true)}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBooks.filter(b => activeTab !== 'all' || b.status !== 'reading').map((book, index) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onEdit={setEditingBook}
                  onDelete={(id) => deleteMutation.mutate(id)}
                  delay={index * 0.03}
                />
              ))}
            </div>
          )}
        </motion.div>

        {/* Form Modal */}
        {(showForm || editingBook) && (
          <BookForm
            book={editingBook}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingBook(null);
            }}
          />
        )}
      </div>
    </div>
  );
}