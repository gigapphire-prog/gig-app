import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { X, Star, Upload, Trash2, Sparkles, Plus, Tag } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { compressImage } from '@/components/utils/imageCompression';
import { showErrorToast, showSuccessToast } from '@/components/utils/toast';

const continents = ['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania', 'Antarctica'];

export default function TripForm({ trip, initialLocation, onSave, onClose }) {
  const [formData, setFormData] = useState({
    destination: initialLocation?.destination || '',
    country: initialLocation?.country || '',
    continent: initialLocation?.continent || 'Europe',
    latitude: initialLocation?.latitude || 0,
    longitude: initialLocation?.longitude || 0,
    arrival_date: '',
    departure_date: '',
    days_spent: 0,
    notes: '',
    mood_rating: 5,
    photo_urls: [],
    highlights: []
  });
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [suggestingTags, setSuggestingTags] = useState(false);
  const [newHighlight, setNewHighlight] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState('');
  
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

  useEffect(() => {
    if (trip) {
      setFormData({
        destination: trip.destination || '',
        country: trip.country || '',
        continent: trip.continent || 'Europe',
        latitude: trip.latitude || 0,
        longitude: trip.longitude || 0,
        arrival_date: trip.arrival_date || '',
        departure_date: trip.departure_date || '',
        days_spent: trip.days_spent || 0,
        notes: trip.notes || '',
        mood_rating: trip.mood_rating || 5,
        photo_urls: trip.photo_urls || [],
        highlights: trip.highlights || []
      });
    }
  }, [trip]);

  // Calculate days spent
  useEffect(() => {
    if (formData.arrival_date && formData.departure_date) {
      const arrival = new Date(formData.arrival_date);
      const departure = new Date(formData.departure_date);
      const diffTime = Math.abs(departure - arrival);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      setFormData(prev => ({ ...prev, days_spent: diffDays }));
    }
  }, [formData.arrival_date, formData.departure_date]);

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    setUploadingPhotos(true);
    try {
      const compressedFiles = await Promise.all(files.map(file => compressImage(file)));
      const uploadPromises = compressedFiles.map(file => base44.integrations.Core.UploadFile({ file }));
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);
      setFormData(prev => ({ ...prev, photo_urls: [...prev.photo_urls, ...urls] }));
      showSuccessToast(`${files.length} photo${files.length > 1 ? 's' : ''} uploaded successfully`);
    } catch (error) {
      showErrorToast('Failed to upload photos. Please try again.');
      console.error('Upload failed:', error);
    } finally {
      setUploadingPhotos(false);
    }
  };

  const removePhoto = (index) => {
    setFormData(prev => ({
      ...prev,
      photo_urls: prev.photo_urls.filter((_, i) => i !== index)
    }));
  };

  const suggestHighlights = async () => {
    if (!formData.notes || formData.notes.trim().length < 10) return;
    
    setSuggestingTags(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Based on these travel notes, suggest 3-5 short highlight tags (1-3 words each) that capture key experiences. Notes: "${formData.notes}". Return ONLY a JSON array of strings, like ["Amazing food", "Beautiful views", "Cultural immersion"]. Keep tags short and specific.`,
        response_json_schema: {
          type: "object",
          properties: {
            tags: { type: "array", items: { type: "string" } }
          }
        }
      });
      
      const suggestedTags = response.tags || [];
      const newTags = suggestedTags.filter(tag => !formData.highlights.includes(tag));
      
      if (newTags.length > 0) {
        setFormData(prev => ({
          ...prev,
          highlights: [...prev.highlights, ...newTags]
        }));
        showSuccessToast(`Added ${newTags.length} AI-suggested tag${newTags.length > 1 ? 's' : ''}`);
      } else {
        showErrorToast('No new tags to suggest');
      }
    } catch (error) {
      showErrorToast('Failed to generate tag suggestions');
      console.error('Failed to suggest tags:', error);
    } finally {
      setSuggestingTags(false);
    }
  };

  const addHighlight = () => {
    const trimmed = newHighlight.trim();
    if (trimmed && !formData.highlights.includes(trimmed)) {
      setFormData(prev => ({
        ...prev,
        highlights: [...prev.highlights, trimmed]
      }));
      setNewHighlight('');
    }
  };

  const removeHighlight = (index) => {
    setFormData(prev => ({
      ...prev,
      highlights: prev.highlights.filter((_, i) => i !== index)
    }));
  };

  // Auto-geocode when destination or country changes
  useEffect(() => {
    const geocodeLocation = async () => {
      if (!formData.destination || !formData.country) return;
      
      // Skip if editing existing trip with coordinates
      if (trip && trip.latitude && trip.longitude) return;
      
      const locationQuery = `${formData.destination}, ${formData.country}`;
      
      setGeocoding(true);
      setGeocodeError('');
      
      try {
        const result = await base44.integrations.Core.InvokeLLM({
          prompt: `Find the exact latitude and longitude coordinates for: "${locationQuery}". Return ONLY a JSON object with numeric latitude and longitude values.`,
          add_context_from_internet: true,
          response_json_schema: {
            type: "object",
            properties: {
              latitude: { type: "number" },
              longitude: { type: "number" }
            }
          }
        });
        
        if (result.latitude && result.longitude) {
          setFormData(prev => ({
            ...prev,
            latitude: result.latitude,
            longitude: result.longitude
          }));
          setGeocodeError('');
        } else {
          setGeocodeError('Location not found');
        }
      } catch (error) {
        console.error('Geocoding failed:', error);
        setGeocodeError('Location not found, please check the name');
      } finally {
        setGeocoding(false);
      }
    };
    
    // Debounce geocoding
    const timeoutId = setTimeout(geocodeLocation, 1000);
    return () => clearTimeout(timeoutId);
  }, [formData.destination, formData.country, trip]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        style={{ zIndex: 9999 }}
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-form-title"
      >
        <motion.div
          ref={modalRef}
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <h2 id="trip-form-title" className="text-xl font-semibold text-white">
              {trip ? 'Edit Trip' : 'Add New Trip'}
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
              <Label className="text-gray-300">Destination</Label>
              <Input
                ref={firstFocusableRef}
                value={formData.destination}
                onChange={e => setFormData({ ...formData, destination: e.target.value })}
                placeholder="City or place name"
                className="bg-white/5 border-white/10 text-white mt-1.5"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Country</Label>
                <Input
                  value={formData.country}
                  onChange={e => setFormData({ ...formData, country: e.target.value })}
                  placeholder="Country"
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-300">Continent</Label>
                <Select 
                  value={formData.continent} 
                  onValueChange={v => setFormData({ ...formData, continent: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    {continents.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Location status indicator */}
            {(geocoding || geocodeError || (formData.latitude && formData.longitude)) && (
              <div className={`rounded-xl p-4 border ${
                geocoding ? 'bg-blue-500/10 border-blue-500/30' :
                geocodeError ? 'bg-red-500/10 border-red-500/30' :
                'bg-green-500/10 border-green-500/30'
              }`}>
                <div className="flex items-center gap-2">
                  {geocoding && (
                    <>
                      <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm text-blue-400">Finding location on map...</span>
                    </>
                  )}
                  {geocodeError && (
                    <>
                      <span className="text-red-400">⚠️</span>
                      <span className="text-sm text-red-400">{geocodeError}</span>
                    </>
                  )}
                  {!geocoding && !geocodeError && formData.latitude && formData.longitude && (
                    <>
                      <span className="text-green-400">✓</span>
                      <span className="text-sm text-green-400">
                        Location found: {formData.latitude.toFixed(2)}°, {formData.longitude.toFixed(2)}°
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-300">Arrival Date</Label>
                <Input
                  type="date"
                  value={formData.arrival_date}
                  onChange={e => setFormData({ ...formData, arrival_date: e.target.value })}
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-300">Departure Date</Label>
                <Input
                  type="date"
                  value={formData.departure_date}
                  onChange={e => setFormData({ ...formData, departure_date: e.target.value })}
                  className="bg-white/5 border-white/10 text-white mt-1.5"
                  required
                />
              </div>
            </div>

            {formData.days_spent > 0 && (
              <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
                <Label className="text-gray-300">Total Days Spent</Label>
                <p className="text-2xl font-bold text-orange-500 mt-1">
                  {formData.days_spent} {formData.days_spent === 1 ? 'day' : 'days'}
                </p>
              </div>
            )}

            <div>
              <Label className="text-gray-300">Experience Rating</Label>
              <div className="flex items-center gap-2 mt-2">
                {[1, 2, 3, 4, 5].map(rating => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setFormData({ ...formData, mood_rating: rating })}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star 
                      className={`w-6 h-6 ${rating <= formData.mood_rating ? 'text-orange-500 fill-orange-500' : 'text-gray-600'}`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-gray-300">Notes & Memories</Label>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Write about your experience..."
                className="bg-white/5 border-white/10 text-white mt-1.5 min-h-[100px]"
              />
            </div>

            <div>
              <Label className="text-gray-300 flex items-center gap-2">
                <Tag className="w-4 h-4 text-orange-500" />
                Trip Highlights
              </Label>
              <p className="text-xs text-gray-500 mt-1 mb-3">Add tags to capture key experiences</p>
              
              <div className="flex gap-2 mb-3">
                <Input
                  value={newHighlight}
                  onChange={e => setNewHighlight(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && (e.preventDefault(), addHighlight())}
                  placeholder="e.g., Amazing food, Beautiful views"
                  className="bg-white/5 border-white/10 text-white flex-1"
                />
                <Button
                  type="button"
                  onClick={addHighlight}
                  size="sm"
                  className="bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border-orange-500/30"
                  variant="outline"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>

              {formData.notes && formData.notes.length > 10 && (
                <Button
                  type="button"
                  onClick={suggestHighlights}
                  disabled={suggestingTags}
                  size="sm"
                  variant="outline"
                  className="w-full mb-3 border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  {suggestingTags ? 'Suggesting...' : 'AI Suggest Tags from Notes'}
                </Button>
              )}

              {formData.highlights.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {formData.highlights.map((highlight, index) => (
                    <Badge
                      key={index}
                      className="bg-orange-500/20 text-orange-300 border-orange-500/30 pr-1 flex items-center gap-1 hover:bg-orange-500/30 transition-colors"
                    >
                      {highlight}
                      <button
                        type="button"
                        onClick={() => removeHighlight(index)}
                        className="ml-1 hover:bg-orange-500/40 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <Label className="text-gray-300">Photos</Label>
              <div className="mt-2">
                <label className="flex items-center gap-2 px-4 py-3 bg-white/5 border border-white/10 rounded-xl cursor-pointer hover:bg-white/10 transition-colors">
                  <Upload className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-400">
                    {uploadingPhotos ? 'Uploading...' : 'Upload photos'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={uploadingPhotos}
                  />
                </label>
              </div>
              {formData.photo_urls.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {formData.photo_urls.map((url, index) => (
                    <div key={index} className="relative group">
                      <img 
                        src={url} 
                        alt={`Trip photo ${index + 1}`}
                        loading="lazy"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute top-1 right-1 p-1 bg-red-500/80 hover:bg-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
                {trip ? 'Update Trip' : 'Add Trip'}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}