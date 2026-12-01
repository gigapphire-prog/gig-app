import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Pencil, Trash2, ExternalLink } from 'lucide-react';

const statusColors = {
  wishlist: 'bg-purple-500/20 text-purple-400',
  reading: 'bg-blue-500/20 text-blue-400',
  completed: 'bg-green-500/20 text-green-400'
};

const statusLabels = {
  wishlist: 'Want to Read',
  reading: 'Reading',
  completed: 'Completed'
};

export default function BookCard({ book, onEdit, onDelete, delay = 0 }) {
  const progress = book.total_pages && book.current_page 
    ? Math.round((book.current_page / book.total_pages) * 100)
    : book.progress || 0;

  const searchGoogle = () => {
    const query = encodeURIComponent(`${book.title} könyv vásárlás`);
    window.open(`https://www.google.com/search?q=${query}`, '_blank');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden hover:border-orange-500/30 transition-all duration-300 group"
    >
      <div className="flex">
        {/* Cover */}
        <div className="w-24 sm:w-32 flex-shrink-0">
          {book.cover_url ? (
            <img 
              src={book.cover_url} 
              alt={book.title}
              className="w-full h-full object-cover min-h-[140px]"
            />
          ) : (
            <div className="w-full h-full min-h-[140px] bg-gradient-to-br from-orange-500/20 to-orange-600/5 flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-orange-500/50" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between mb-2">
            <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${statusColors[book.status]}`}>
              {statusLabels[book.status]}
            </span>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={searchGoogle}
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                title="Search on Google"
              >
                <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
              </button>
              <button
                onClick={() => onEdit(book)}
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 text-gray-400" />
              </button>
              <button
                onClick={() => onDelete(book.id)}
                className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
              </button>
            </div>
          </div>

          <h3 className="text-base font-semibold text-white mb-1 line-clamp-1">{book.title}</h3>
          <p className="text-sm text-gray-400 mb-3">{book.author}</p>

          {book.status !== 'wishlist' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-500">
                  {book.current_page || 0} / {book.total_pages || '?'} pages
                </span>
                <span className="text-xs font-medium text-orange-500">{progress}%</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.8, delay: delay + 0.2 }}
                  className={`h-full rounded-full ${book.status === 'completed' ? 'bg-green-500' : 'bg-orange-500'}`}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}