import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { motion } from 'framer-motion';
import { DivIcon } from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import 'leaflet/dist/leaflet.css';

// Custom marker component - refined and elegant
const createCustomMarker = (trip) => {
  const iconMarkup = renderToStaticMarkup(
    <div className="relative">
      <div className="w-3 h-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full shadow-md border border-orange-400/50">
        <div className="absolute inset-0 bg-orange-400/30 rounded-full animate-ping" style={{ animationDuration: '2s' }}></div>
      </div>
    </div>
  );
  
  return new DivIcon({
    html: iconMarkup,
    className: 'custom-marker',
    iconSize: [12, 12],
    iconAnchor: [6, 6],
    popupAnchor: [0, -8],
  });
};

// Auto-fit bounds to show all markers
function MapBounds({ trips }) {
  const map = useMap();
  
  useEffect(() => {
    if (trips && trips.length > 0) {
      const validTrips = trips.filter(t => t.latitude && t.longitude);
      if (validTrips.length > 0) {
        const bounds = validTrips.map(trip => [trip.latitude, trip.longitude]);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 5 });
      }
    }
  }, [trips, map]);
  
  return null;
}

// Handle map clicks and scroll zoom behavior
function MapClickHandler({ onMapClick }) {
  const map = useMap();
  
  useEffect(() => {
    if (!onMapClick) return;
    
    const handleClick = (e) => {
      onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    };
    
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [map, onMapClick]);
  
  useEffect(() => {
    // Disable scroll wheel zoom by default
    map.scrollWheelZoom.disable();
    
    // Enable scroll wheel zoom when map is clicked
    const enableScrollZoom = () => {
      map.scrollWheelZoom.enable();
    };
    
    // Disable scroll wheel zoom when mouse leaves map
    const disableScrollZoom = () => {
      map.scrollWheelZoom.disable();
    };
    
    const mapContainer = map.getContainer();
    mapContainer.addEventListener('click', enableScrollZoom);
    mapContainer.addEventListener('mouseleave', disableScrollZoom);
    
    return () => {
      mapContainer.removeEventListener('click', enableScrollZoom);
      mapContainer.removeEventListener('mouseleave', disableScrollZoom);
    };
  }, [map]);
  
  return null;
}

export default function TravelMap2D({ trips = [], onMarkerClick, onMapClick }) {
  const validTrips = trips.filter(t => t.latitude && t.longitude);
  const center = validTrips.length > 0 
    ? [validTrips[0].latitude, validTrips[0].longitude]
    : [20, 0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="w-full h-[600px] rounded-2xl overflow-hidden border border-white/10 relative"
      style={{ zIndex: 1 }}
    >
      <MapContainer
        center={center}
        zoom={2}
        className="w-full h-full"
        style={{ 
          background: '#0a0a0a',
          zIndex: 1
        }}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        
        <MapBounds trips={validTrips} />
        <MapClickHandler onMapClick={onMapClick} />
        
        {validTrips.map((trip) => (
          <Marker
            key={`${trip.id}-${trip.updated_date || trip.created_date}`}
            position={[trip.latitude, trip.longitude]}
            icon={createCustomMarker(trip)}
            eventHandlers={{
              click: () => onMarkerClick && onMarkerClick(trip),
            }}
          >
            <Popup className="custom-popup" maxWidth={300}>
              <div className="bg-[#111] rounded-lg p-3 min-w-[250px]">
                <div className="flex items-start gap-3">
                  {trip.photo_urls && trip.photo_urls.length > 0 ? (
                    <img
                      src={trip.photo_urls[0]}
                      alt={trip.destination}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-orange-500/20 rounded-lg flex items-center justify-center">
                      <span className="text-3xl">📍</span>
                    </div>
                  )}
                  <div className="flex-1">
                    <h4 className="text-white font-semibold text-base mb-1">
                      {trip.destination}
                    </h4>
                    <p className="text-gray-400 text-sm mb-2">{trip.country}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-orange-400 font-medium">
                        {trip.days_spent} days
                      </span>
                      {trip.mood_rating && (
                        <span className="text-yellow-400">
                          {'★'.repeat(trip.mood_rating)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {trip.highlights && trip.highlights.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {trip.highlights.slice(0, 3).map((highlight, idx) => (
                      <span
                        key={idx}
                        className="text-xs bg-orange-500/20 text-orange-300 px-2 py-1 rounded-full"
                      >
                        {highlight}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Instructions overlay */}
      <div 
        className="absolute bottom-4 left-4 bg-black/80 backdrop-blur-sm border border-white/10 rounded-xl px-4 py-2"
        style={{ zIndex: 1000 }}
      >
        <p className="text-xs text-gray-400">
          <span className="text-orange-400">🗺️</span> Click marker for details • Click map to zoom • Drag to pan
        </p>
      </div>

      {/* Trip count badge */}
      <div 
        className="absolute top-4 right-4 bg-orange-500/20 backdrop-blur-sm border border-orange-500/30 rounded-xl px-4 py-2"
        style={{ zIndex: 1000 }}
      >
        <p className="text-sm font-semibold text-orange-400">
          {validTrips.length} {validTrips.length === 1 ? 'Destination' : 'Destinations'}
        </p>
      </div>

      <style>{`
        .custom-marker {
          background: transparent !important;
          border: none !important;
          transition: transform 0.2s ease;
        }
        
        .custom-marker:hover {
          transform: scale(1.3);
          z-index: 1000 !important;
        }
        
        .custom-popup .leaflet-popup-content-wrapper {
          background: transparent;
          box-shadow: none;
          padding: 0;
        }
        
        .custom-popup .leaflet-popup-content {
          margin: 0;
        }
        
        .custom-popup .leaflet-popup-tip {
          background: #111;
        }
        
        .leaflet-container {
          font-family: inherit;
        }
        
        .leaflet-popup-close-button {
          color: #fff !important;
          font-size: 20px !important;
          padding: 4px 8px !important;
        }
        
        .leaflet-popup-close-button:hover {
          color: #f97316 !important;
        }
      `}</style>
    </motion.div>
  );
}