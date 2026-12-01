import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { X, Calendar, Tag, Image as ImageIcon, Palette, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { compressImage } from '@/components/utils/imageCompression';
import { showErrorToast, showSuccessToast } from '@/components/utils/toast';

const categories = [
  { value: 'career', label: 'Career' },
  { value: 'personal', label: 'Personal' },
  { value: 'family', label: 'Family' },
  { value: 'travel', label: 'Travel' },
  { value: 'achievement', label: 'Achievement' },
  { value: 'relationship', label: 'Relationship' },
  { value: 'education', label: 'Education' },
  { value: 'health', label: 'Health' },
  { value: 'financial', label: 'Financial' },
  { value: 'creative', label: 'Creative' },
  { value: 'other', label: 'Other' }
];

const colors = [
  { value: 'orange', label: '🟠 Orange' },
  { value: 'red', label: '🔴 Red' },
  { value: 'yellow', label: '🟡 Yellow' },
  { value: 'green', label: '🟢 Green' },
  { value: 'blue', label: '🔵 Blue' },
  { value: 'purple', label: '🟣 Purple' },
  { value: 'pink', label: '🩷 Pink' },
  { value: 'gray', label: '⚪ Gray' }
];

export default function MilestoneForm({ milestone, onClose }) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: milestone?.title || '',
    description: milestone?.description || '',
    date: milestone?.date || new Date().toISOString().split('T')[0],
    category: milestone?.category || 'personal',
    color: milestone?.color || 'orange',
    photo_url: milestone?.photo_url || ''
  });
  
  // Focus trap and accessibility
  const modalRef = useRef(null);
  const firstFocusableRef = useRef(null);

  useEffect(() => {
    // Focus first input on mount
    if (firstFocusableRef.current) {
      firstFocusableRef.current.focus();
    }

    // Handle escape key
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const saveMutation = useMutation({
    mutationFn: (data) => {
      if (milestone) {
        return base44.entities.Milestone.update(milestone.id, data);
      }
      return base44.entities.Milestone.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones'] });
      showSuccessToast(milestone ? 'Milestone updated successfully' : 'Milestone created successfully');
      onClose();
    },
    onError: (error) => {
      showErrorToast(milestone ? 'Failed to update milestone' : 'Failed to create milestone');
      console.error('Save error:', error);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const compressedFile = await compressImage(file);
      const { file_url } = await base44.integrations.Core.UploadFile({ file: compressedFile });
      setFormData({ ...formData, photo_url: file_url });
      showSuccessToast('Image uploaded successfully');
    } catch (error) {
      showErrorToast('Failed to upload image. Please try again.');
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="milestone-form-title"
    >
      <motion.div
        ref={modalRef}
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-[#111]/95 backdrop-blur-sm border-b border-white/10 p-6 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500/20 rounded-xl">
              <Sparkles className="w-5 h-5 text-orange-500" />
            </div>
            <h2 id="milestone-form-title" className="text-2xl font-bold text-white">
              {milestone ? 'Edit Milestone' : 'Add Milestone'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label className="text-white">Title *</Label>
            <Input
              ref={firstFocusableRef}
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="What happened?"
              className="bg-white/5 border-white/10 text-white"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label className="text-white">Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Tell the story..."
              className="bg-white/5 border-white/10 text-white h-32"
            />
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label className="text-white flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Date *
            </Label>
            <Input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="bg-white/5 border-white/10 text-white"
              required
            />
          </div>

          {/* Category and Color */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-white flex items-center gap-2">
                <Tag className="w-4 h-4" />
                Category *
              </Label>
              <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-white flex items-center gap-2">
                <Palette className="w-4 h-4" />
                Color Theme
              </Label>
              <Select value={formData.color} onValueChange={(value) => setFormData({ ...formData, color: value })}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {colors.map((color) => (
                    <SelectItem key={color.value} value={color.value}>
                      {color.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Photo Upload */}
          <div className="space-y-2">
            <Label className="text-white flex items-center gap-2">
              <ImageIcon className="w-4 h-4" />
              Photo (optional)
            </Label>
            
            {formData.photo_url ? (
              <div className="relative w-full h-48 rounded-xl overflow-hidden group">
                <img src={formData.photo_url} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, photo_url: '' })}
                  className="absolute top-2 right-2 p-2 bg-red-500/80 hover:bg-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="photo-upload"
                  disabled={uploading}
                />
                <label
                  htmlFor="photo-upload"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-white/20 rounded-xl hover:border-orange-500/50 hover:bg-orange-500/5 transition-all cursor-pointer"
                >
                  {uploading ? (
                    <div className="text-gray-400">Uploading...</div>
                  ) : (
                    <>
                      <ImageIcon className="w-8 h-8 text-gray-500 mb-2" />
                      <span className="text-sm text-gray-400">Click to upload a photo</span>
                    </>
                  )}
                </label>
              </div>
            )}
          </div>

          {/* Actions */}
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
              disabled={saveMutation.isPending}
              className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white"
            >
              {saveMutation.isPending ? 'Saving...' : milestone ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}