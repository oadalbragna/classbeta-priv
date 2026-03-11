import React, { useEffect, useRef, useState } from 'react';
import { X, Search, Loader2, MapPin, Check, Layers, Satellite, Mountain, Map as MapTypeIcon } from 'lucide-react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface LocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (lat: number, lng: number) => void;
  initialCoords?: { lat: number; lng: number };
}

type MapStyle = 'streets-v2' | 'satellite' | 'topo';

const LocationPickerModal: React.FC<LocationPickerModalProps> = ({ isOpen, onClose, onSelect, initialCoords }) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<{lat: number, lng: number} | null>(initialCoords || null);
  const [style, setStyle] = useState<MapStyle>('streets-v2');

  const API_KEY = 'Ja4TBd4m6fQ3CP0iYJLZ';
  const SUDAN_CENTER: [number, number] = [30.2176, 15.8592];

  useEffect(() => {
    if (!isOpen) return;

    const initTimer = setTimeout(() => {
        if (!mapContainer.current) return;

        const startCoords = initialCoords ? [initialCoords.lng, initialCoords.lat] : SUDAN_CENTER;
        const startZoom = initialCoords ? 14 : 5.5;

        const m = new maplibregl.Map({
          container: mapContainer.current,
          style: `https://api.maptiler.com/maps/${style}/style.json?key=${API_KEY}`,
          center: startCoords as [number, number],
          zoom: startZoom,
          attributionControl: false
        });

        map.current = m;

        m.on('load', () => {
          setLoading(false);
          m.addControl(new maplibregl.NavigationControl(), 'top-right');
          
          // Force Arabic Language if available in style
          // Note: MapTiler streets-v2 automatically uses local language (Arabic in Sudan)
          
          marker.current = new maplibregl.Marker({ color: '#0F7143', draggable: true })
            .setLngLat(startCoords as [number, number])
            .addTo(m);

          marker.current.on('dragend', () => {
            const lngLat = marker.current?.getLngLat();
            if (lngLat) setCurrentCoords({ lat: lngLat.lat, lng: lngLat.lng });
          });

          if (initialCoords) setCurrentCoords(initialCoords);
        });

        m.on('click', (e) => {
            const { lng, lat } = e.lngLat;
            marker.current?.setLngLat([lng, lat]);
            setCurrentCoords({ lat, lng });
        });
    }, 100);

    return () => {
      clearTimeout(initTimer);
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [isOpen, style]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !map.current) return;
    
    setIsSearching(true);
    try {
      const res = await fetch(`https://api.maptiler.com/geocoding/${encodeURIComponent(searchQuery)}.json?key=${API_KEY}&proximity=${SUDAN_CENTER.join(',')}`);
      const data = await res.json();
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        map.current.flyTo({ center: [lng, lat], zoom: 15 });
        marker.current?.setLngLat([lng, lat]);
        setCurrentCoords({ lat, lng });
      }
    } catch (err) {
      console.error("Geocoding Error", err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleConfirm = () => {
      if (currentCoords) {
          onSelect(currentCoords.lat, currentCoords.lng);
          onClose();
      }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in font-sans">
      <div className="w-full max-w-3xl h-[80vh] bg-white dark:bg-gray-950 rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden animate-scale-in border border-gray-100 dark:border-gray-800 relative">
        
        {/* Header & Search */}
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 z-10 relative shadow-sm">
            <div className="flex items-center justify-between mb-4">
                <button onClick={onClose} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full hover:bg-gray-100 transition-colors">
                    <X className="w-5 h-5 text-gray-500" />
                </button>
                
                <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                    <button onClick={() => setStyle('streets-v2')} className={`p-2 rounded-lg transition-all ${style === 'streets-v2' ? 'bg-white dark:bg-gray-700 shadow-sm text-primary' : 'text-gray-400'}`}><MapTypeIcon className="w-4 h-4" /></button>
                    <button onClick={() => setStyle('satellite')} className={`p-2 rounded-lg transition-all ${style === 'satellite' ? 'bg-white dark:bg-gray-700 shadow-sm text-primary' : 'text-gray-400'}`}><Satellite className="w-4 h-4" /></button>
                    <button onClick={() => setStyle('topo')} className={`p-2 rounded-lg transition-all ${style === 'topo' ? 'bg-white dark:bg-gray-700 shadow-sm text-primary' : 'text-gray-400'}`}><Mountain className="w-4 h-4" /></button>
                </div>

                <div className="text-right">
                    <h2 className="text-lg font-black text-gray-800 dark:text-white">تحديد موقع المؤسسة</h2>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">MapTiler Geolocation</p>
                </div>
            </div>

            <form onSubmit={handleSearch} className="flex gap-2">
                <button type="submit" className="px-5 bg-primary text-white rounded-xl font-black text-xs shadow-lg active:scale-95 transition-all flex items-center gap-2">
                   {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                   بحث
                </button>
                <div className="flex-1 relative">
                    <input 
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث عن مدينة، حي، أو معلم قريب..."
                      className="w-full bg-gray-50 dark:bg-gray-800 px-4 py-3.5 rounded-xl border border-transparent focus:border-primary/50 text-xs font-black outline-none text-right dark:text-white"
                    />
                </div>
            </form>
        </div>

        {/* Map Container */}
        <div className="flex-1 relative bg-gray-50 dark:bg-gray-900">
            {loading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center">
                    <Loader2 className="w-10 h-10 text-primary animate-spin mb-2" />
                    <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Initializing Map...</span>
                </div>
            )}
            <div ref={mapContainer} className="w-full h-full" />
            
            {/* Instruction Overlay */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-gray-100 dark:border-gray-800 text-[10px] font-black text-gray-600 dark:text-gray-300 pointer-events-none text-center">
                ابحث عن الموقع أو اسحب العلامة الخضراء <MapPin className="w-3 h-3 inline text-primary mx-1" /> لتحديد المكان بدقة
            </div>
        </div>

        {/* Footer Action */}
        <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between z-10 relative">
            <div className="text-left font-mono">
                {currentCoords ? (
                    <>
                        <span className="block text-[8px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Selected Coordinates</span>
                        <span className="text-xs text-primary font-black">{currentCoords.lat.toFixed(6)}, {currentCoords.lng.toFixed(6)}</span>
                    </>
                ) : (
                    <span className="text-xs text-gray-400 font-bold">لم يتم التحديد</span>
                )}
            </div>
            
            <button 
                onClick={handleConfirm}
                disabled={!currentCoords}
                className="px-8 py-3.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black text-sm shadow-xl active:scale-95 transition-transform disabled:opacity-50 flex items-center gap-2"
            >
                تأكيد الموقع <Check className="w-5 h-5" />
            </button>
        </div>

      </div>
    </div>
  );
};

export default LocationPickerModal;