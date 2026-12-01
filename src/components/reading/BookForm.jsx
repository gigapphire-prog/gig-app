import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function BookForm({ book, onSave, onClose }) {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    status: 'wishlist',
    progress: 0,
    total_pages: '',
    current_page: 0,
    start_date: '',
    finish_date: '',
    notes: '',
    cover_url: ''
  });

  useEffect(() => {
    if (book) {
      setFormData({
        title: book.title || '',
        author: book.author || '',
        status: book.status || 'wishlist',
        progress: book.progress || 0,
        total_pages: book.total_pages || '',
        current_page: book.current_page || 0,
        start_date: book.start_date || '',
        finish_date: book.finish_date || '',
        notes: book.notes || '',
        cover_url: book.cover_url || ''
      });
    }
  }, [book]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const progress = formData.total_pages && formData.current_page 
      ? Math.round((formData.current_page / formData.total_pages) * 100)
      : formData.progress;
    
    onSave({
      ...formData,
      progress,
      total_pages: formData.total_pages ? parseInt(formData.total_pages) : null,
      current_page: parseInt(formData.current_page) || 0
    });
  };

  const searchGoogle = () => {
    const query = encodeURIComponent(`${formData.title} könyv vásárlás`);
    window.open(`https://www.google.com/search?q=${query}`, '_blank');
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
              {book ? 'Edit Book' : 'Add Book'}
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
              <Label className="text-gray-300">Title</Label>
              <div className="flex gap-2 mt-1.5">
                <Input
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Book title"
                  className="bg-white/5 border-white/10 text-white flex-1"
                  required
                />
                {formData.title && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={searchGoogle}
                    className="border-white/10 text-gray-300 hover:bg-white/5"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>

            <div>
              <Label className="text-gray-300">Author</Label>
              <Input
                value={formData.author}
                onChange={e => setFormData({ ...formData, author: e.target.value })}
                placeholder="Author name"
                className="bg-white/5 border-white/10 text-white mt-1.5"
                required
              />
            </div>

            <div>
              <Label className="text-gray-300">Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={v => setFormData({ ...formData, status: v })}
              >
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1a1a] border-white/10">
                  <SelectItem value="wishlist">Want to Read</SelectItem>
                  <SelectItem value="reading">Currently Reading</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(formData.status === 'reading' || formData.status === 'completed') && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-300">Total Pages</Label>
                    <Input
                      type="number"
                      value={formData.total_pages}
                      onChange={e => setFormData({ ...formData, total_pages: e.target.value })}
                      placeholder="e.g. 350"
                      className="bg-white/5 border-white/10 text-white mt-1.5"
                    />
                  </div>
                  <div>
                    <Label className="text-gray-300">Current Page</Label>
                    <Input
                      type="number"
                      value={formData.current_page}
                      onChange={e => setFormData({ ...formData, current_page: e.target.value })}
                      placeholder="e.g. 120"
                      className="bg-white/5 border-white/10 text-white mt-1.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-300">Start Date</Label>
                    <Input
                      type="date"
                      value={formData.start_date}
                      onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                      className="bg-white/5 border-white/10 text-white mt-1.5"
                    />
                  </div>
                  {formData.status === 'completed' && (
                    <div>
                      <Label className="text-gray-300">Finish Date</Label>
                      <Input
                        type="date"
                        value={formData.finish_date}
                        onChange={e => setFormData({ ...formData, finish_date: e.target.value })}
                        className="bg-white/5 border-white/10 text-white mt-1.5"
                      />
                    </div>
                  )}
                </div>
              </>
            )}

            <div>
              <Label className="text-gray-300">Cover URL (optional)</Label>
              <Input
                value={formData.cover_url}
                onChange={e => setFormData({ ...formData, cover_url: e.target.value })}
                placeholder="https://..."
                className="bg-white/5 border-white/10 text-white mt-1.5"
              />
            </div>

            <div>
              <Label className="text-gray-300">Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Your thoughts on this book..."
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
                {book ? 'Update Book' : 'Add Book'}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}