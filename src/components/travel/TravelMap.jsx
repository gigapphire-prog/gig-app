import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { motion } from 'framer-motion';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Custom marker with day counter
const createCustomIcon = (daysSpent) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="position: relative; width: 40px; height: 40px;">
        <div style="
          position: absolute;
          top: 0;
          left: 0;
          width: 30px;
          height: 30px;
          background: #f97316;
          border: 3px solid #0a0a0a;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          box-shadow: 0 4px 12px rgba(249, 115, 22, 0.4);
        "></div>
        <div style="
          position: absolute;
          top: 4px;
          left: 4px;
          width: 22px;
          height: 22px;
          background: #0a0a0a;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: bold;
          color: #f97316;
          transform: rotate(-45deg);
        ">${daysSpent || ''}</div>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
  });
};

function MapUpdater({ trips }) {
  const map = useMap();
  
  React.useEffect(() => {
    if (trips.length > 0) {
      const bounds = trips
        .filter(t => t.latitude && t.longitude)
        .map(t => [t.latitude, t.longitude]);
      
      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 5 });
      }
    }
  }, [trips.length, map]);
  
  return null;
}

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    },
  });
  return null;
}

export default function TravelMap({ trips = [], onMarkerClick, onMapClick }) {
  const validTrips = React.useMemo(
    () => trips.filter(t => t.latitude && t.longitude),
    [trips]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="w-full h-[500px] rounded-2xl overflow-hidden border border-white/10 relative"
      style={{ background: '#0a0a0a', zIndex: 1 }}
    >
      <MapContainer
        center={[20, 0]}
        zoom={2}
        style={{ height: '100%', width: '100%', background: '#0a0a0a', position: 'relative', zIndex: 1 }}
        zoomControl={true}
        scrollWheelZoom={true}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        
        <MapUpdater trips={validTrips} />
        {onMapClick && <MapClickHandler onMapClick={onMapClick} />}
        
        {validTrips.map((trip) => (
          <Marker
            key={`${trip.id}-${trip.updated_date || trip.created_date}`}
            position={[trip.latitude, trip.longitude]}
            icon={createCustomIcon(trip.days_spent)}
            eventHandlers={{
              click: () => onMarkerClick && onMarkerClick(trip),
            }}
          >
            <Popup className="custom-popup">
              <div style={{ minWidth: '200px', cursor: 'pointer' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold', color: '#f97316' }}>
                  {trip.destination}
                </h3>
                <p style={{ margin: '4px 0', fontSize: '13px', color: '#999' }}>
                  {trip.country}
                </p>
                {trip.days_spent && (
                  <p style={{ margin: '8px 0 4px', fontSize: '14px', color: '#fff', fontWeight: '600' }}>
                    📅 {trip.days_spent} {trip.days_spent === 1 ? 'day' : 'days'}
                  </p>
                )}
                {trip.photo_urls && trip.photo_urls.length > 0 && (
                  <img 
                    src={trip.photo_urls[0]} 
                    alt={trip.destination}
                    style={{ 
                      width: '100%', 
                      height: '120px', 
                      objectFit: 'cover', 
                      borderRadius: '8px',
                      marginTop: '8px'
                    }}
                  />
                )}
                <p style={{ margin: '8px 0 0', fontSize: '11px', color: '#666', textAlign: 'center' }}>
                  Click marker for details
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <style>{`
        .leaflet-container {
          font-family: 'Inter', sans-serif;
        }
        .leaflet-popup-content-wrapper {
          background: #111 !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 12px !important;
          padding: 4px !important;
        }
        .leaflet-popup-content {
          margin: 12px !important;
          color: white !important;
        }
        .leaflet-popup-tip {
          background: #111 !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
        }
        .leaflet-control-zoom {
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 8px !important;
          overflow: hidden !important;
        }
        .leaflet-control-zoom a {
          background: #111 !important;
          color: #f97316 !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
        }
        .leaflet-control-zoom a:hover {
          background: #1a1a1a !important;
        }
        .custom-marker {
          background: transparent !important;
          border: none !important;
        }
      `}</style>
    </motion.div>
  );
}