import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { Globe, Plus, MapPin, Flag, Map, Tag, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import TravelMap2D from '@/components/travel/TravelMap2D';
import TripForm from '@/components/travel/TripForm';
import TripCard from '@/components/travel/TripCard';
import TripPreviewCard from '@/components/travel/TripPreviewCard';
import AIDestinationSuggestions from '@/components/travel/AIDestinationSuggestions';
import ItineraryGenerator from '@/components/travel/ItineraryGenerator';
import DreamTripPlanner from '@/components/travel/DreamTripPlanner';
import PersonalAssistant from '@/components/home/PersonalAssistant';
import { showErrorToast, showSuccessToast } from '@/components/utils/toast';

export default function Travel() {
  const [showForm, setShowForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [selectedHighlight, setSelectedHighlight] = useState(null);
  const [previewTrip, setPreviewTrip] = useState(null);
  const [newTripLocation, setNewTripLocation] = useState(null);
  const [showAIDestinations, setShowAIDestinations] = useState(false);
  const [showItinerary, setShowItinerary] = useState(false);
  const [showDreamTrip, setShowDreamTrip] = useState(false);

  const queryClient = useQueryClient();

  const { data: trips = [], isLoading, error } = useQuery({
    queryKey: ['trips'],
    queryFn: () => base44.entities.Trip.list('-arrival_date')
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Trip.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      setShowForm(false);
      showSuccessToast('Trip added successfully');
    },
    onError: (error) => {
      showErrorToast('Failed to add trip. Please try again.');
      console.error('Create error:', error);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Trip.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      setEditingTrip(null);
      showSuccessToast('Trip updated successfully');
    },
    onError: (error) => {
      showErrorToast('Failed to update trip. Please try again.');
      console.error('Update error:', error);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Trip.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      showSuccessToast('Trip deleted successfully');
    },
    onError: (error) => {
      showErrorToast('Failed to delete trip. Please try again.');
      console.error('Delete error:', error);
    }
  });

  // Show error toast if query fails
  React.useEffect(() => {
    if (error) {
      showErrorToast('Failed to load trips. Please refresh the page.');
    }
  }, [error]);

  const handleSave = (data) => {
    if (editingTrip) {
      updateMutation.mutate({ id: editingTrip.id, data });
    } else {
      createMutation.mutate(data);
    }
    setNewTripLocation(null);
  };

  const handleMapClick = (latlng) => {
    setNewTripLocation({
      latitude: latlng.lat,
      longitude: latlng.lng
    });
    setShowForm(true);
  };

  const handleMarkerClick = (trip) => {
    setPreviewTrip(trip);
  };

  const handleEditFromPreview = (trip) => {
    setPreviewTrip(null);
    setEditingTrip(trip);
  };

  const handleSelectSuggestion = (suggestion) => {
    setNewTripLocation({
      destination: suggestion.destination,
      country: suggestion.country,
      continent: suggestion.continent
    });
    setShowForm(true);
  };

  const uniqueCountries = [...new Set(trips.map(t => t.country))];
  const uniqueContinents = [...new Set(trips.map(t => t.continent))];
  const continentBreakdown = trips.reduce((acc, t) => {
    acc[t.continent] = (acc[t.continent] || 0) + 1;
    return acc;
  }, {});

  // Get all unique highlights
  const allHighlights = [...new Set(trips.flatMap(t => t.highlights || []))];

  // Filter trips by selected highlight
  const filteredTrips = selectedHighlight
    ? trips.filter(t => t.highlights?.includes(selectedHighlight))
    : trips;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Travel Journal"
          subtitle="Document your journeys and build your travel footprint"
          icon={Globe}
        />

        {/* Personal Assistant with AI Features */}
        <PersonalAssistant 
          mode="travel"
          aiFeatures={[
            {
              name: 'AI Destination Suggestions',
              description: 'Get personalized destination recommendations',
              onClick: () => setShowAIDestinations(!showAIDestinations)
            },
            {
              name: 'Itinerary Generator',
              description: 'Generate detailed trip itineraries',
              onClick: () => setShowItinerary(!showItinerary)
            },
            {
              name: 'Dream Trip Planner',
              description: 'Plan and save your dream destinations',
              onClick: () => setShowDreamTrip(!showDreamTrip)
            }
          ]}
        />

        {/* AI Features - shown conditionally */}
        {showAIDestinations && <AIDestinationSuggestions trips={trips} onSelectDestination={handleSelectSuggestion} />}
        {showItinerary && <ItineraryGenerator />}
        {showDreamTrip && <DreamTripPlanner />}

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8"
        >
          <motion.div 
            whileHover={{ scale: 1.05, y: -2 }}
            className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-center hover:border-orange-500/40 hover:shadow-lg hover:shadow-orange-500/10 transition-all cursor-pointer"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            >
              <MapPin className="w-5 h-5 text-orange-500 mx-auto mb-2" />
            </motion.div>
            <p className="text-2xl font-bold text-white">{trips.length}</p>
            <p className="text-xs text-gray-500">Destinations</p>
          </motion.div>
          <motion.div 
            whileHover={{ scale: 1.05, y: -2 }}
            className="bg-white/[0.03] border border-white/10 rounded-2xl p-3 text-center hover:border-orange-500/40 hover:shadow-lg hover:shadow-orange-500/10 transition-all cursor-pointer"
          >
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
            >
              <Flag className="w-5 h-5 text-orange-500 mx-auto mb-2" />
            </motion.div>
            <p className="text-2xl font-bold text-white">{uniqueCountries.length}</p>
            <p className="text-xs text-gray-500">Countries</p>
          </motion.div>
          <motion.div 
            whileHover={{ scale: 1.05, y: -2 }}
            className="bg-white/[0.03] border border-white/10 rounded-2xl p-3 text-center hover:border-orange-500/40 hover:shadow-lg hover:shadow-orange-500/10 transition-all cursor-pointer"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
            >
              <Globe className="w-5 h-5 text-orange-500 mx-auto mb-2" />
            </motion.div>
            <p className="text-2xl font-bold text-white">{uniqueContinents.length}</p>
            <p className="text-xs text-gray-500">Continents</p>
          </motion.div>
          <motion.div 
            whileHover={{ scale: 1.05, y: -2 }}
            className="bg-white/[0.03] border border-white/10 rounded-2xl p-3 text-center hover:border-orange-500/40 hover:shadow-lg hover:shadow-orange-500/10 transition-all cursor-pointer"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
            >
              <Map className="w-5 h-5 text-orange-500 mx-auto mb-2" />
            </motion.div>
            <p className="text-2xl font-bold text-white">
              {Math.round((uniqueCountries.length / 195) * 100)}%
            </p>
            <p className="text-xs text-gray-500">World Explored</p>
          </motion.div>
          <motion.div 
            whileHover={{ scale: 1.05, y: -2 }}
            className="bg-white/[0.03] border border-white/10 rounded-2xl p-3 text-center hover:border-orange-500/40 hover:shadow-lg hover:shadow-orange-500/10 transition-all cursor-pointer"
          >
            <motion.div
              animate={{ y: [0, -3, 0] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            >
              <MapPin className="w-5 h-5 text-orange-500 mx-auto mb-2" />
            </motion.div>
            <p className="text-2xl font-bold text-white">
              {trips.reduce((sum, t) => sum + (t.days_spent || 0), 0)}
            </p>
            <p className="text-xs text-gray-500">Total Days</p>
          </motion.div>
        </motion.div>

        {/* Globe Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/[0.03] border border-white/10 rounded-3xl p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-orange-500" />
              Your Travel Footprint
            </h2>
            <Button
              onClick={() => setShowForm(true)}
              className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Trip
            </Button>
          </div>
          <TravelMap2D
            trips={trips} 
            onMarkerClick={handleMarkerClick}
            onMapClick={handleMapClick}
          />
          
          {/* Continent Breakdown */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania', 'Antarctica'].map(continent => (
              <div 
                key={continent}
                className={`text-center py-2 px-3 rounded-lg transition-colors ${
                  continentBreakdown[continent] ? 'bg-orange-500/20 border border-orange-500/30' : 'bg-white/5 border border-white/5'
                }`}
              >
                <p className="text-lg font-semibold text-white">{continentBreakdown[continent] || 0}</p>
                <p className="text-xs text-gray-400">{continent}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Highlight Filter */}
        {allHighlights.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 mb-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <Tag className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-semibold text-white">Filter by Highlights</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {allHighlights.map(highlight => (
                <Badge
                  key={highlight}
                  onClick={() => setSelectedHighlight(selectedHighlight === highlight ? null : highlight)}
                  className={`cursor-pointer transition-all ${
                    selectedHighlight === highlight
                      ? 'bg-orange-500 text-white border-orange-500 hover:bg-orange-600'
                      : 'bg-orange-500/20 text-orange-300 border-orange-500/30 hover:bg-orange-500/30'
                  }`}
                >
                  {highlight}
                  {selectedHighlight === highlight && (
                    <X className="w-3 h-3 ml-1" />
                  )}
                </Badge>
              ))}
            </div>
            {selectedHighlight && (
              <p className="text-sm text-gray-400 mt-3">
                Showing {filteredTrips.length} {filteredTrips.length === 1 ? 'trip' : 'trips'} with "{selectedHighlight}"
              </p>
            )}
          </motion.div>
        )}

        {/* Trips List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="text-lg font-semibold text-white mb-4">Travel Log</h2>
          
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-white/[0.03] border border-white/10 rounded-2xl h-64 animate-pulse" />
              ))}
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="text-center py-12">
              <Tag className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">No trips match this filter</h3>
              <p className="text-gray-400 mb-4">Try selecting a different highlight</p>
              <Button
                onClick={() => setSelectedHighlight(null)}
                variant="outline"
                className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
              >
                Clear Filter
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTrips.map((trip, index) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  onEdit={setEditingTrip}
                  onDelete={(id) => deleteMutation.mutate(id)}
                  delay={index * 0.05}
                />
              ))}
            </div>
          )}
        </motion.div>

        {/* Trip Preview Card */}
        {previewTrip && (
          <TripPreviewCard
            trip={previewTrip}
            onClose={() => setPreviewTrip(null)}
            onEdit={handleEditFromPreview}
          />
        )}

        {/* Form Modal */}
        {(showForm || editingTrip) && (
          <TripForm
            trip={editingTrip}
            initialLocation={newTripLocation}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingTrip(null);
              setNewTripLocation(null);
            }}
          />
        )}
      </div>
    </div>
  );
}