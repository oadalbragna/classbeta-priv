import React, { useEffect, useRef, useState, useMemo } from 'react';
import { 
  Map as MapIcon, Navigation, Layers, MapPin, 
  Maximize2, Minimize2, Search, ArrowRight, Loader2,
  Info, ShieldCheck, Globe, Target, Bookmark, Trash2, 
  Map as MapTypeIcon, Satellite, Mountain, X, Save,
  Navigation2, Check, Ruler, Building2, GraduationCap, Copy
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { db } from '../../firebase';
import { ref, onValue } from 'firebase/database';
import * as turf from '@turf/turf'; // We need this for distance calculation

interface MapsPageProps {
  onBack: () => void;
  userData?: any;
}

type MapStyle = 'streets-v2' | 'satellite' | 'topo' | 'dataviz-dark';
type FilterType = 'all' | 'university' | 'private_school';

const MapsPage: React.FC<MapsPageProps> = ({ onBack, userData }) => {
  const { dir } = useTheme();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Record<string, maplibregl.Marker>>({});
  
  // States
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(5.5);
  const [style, setStyle] = useState<MapStyle>('streets-v2');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  
  // Data States
  const [institutions, setInstitutions] = useState<any[]>([]);
  
  // Interaction States
  const [selectedCoords, setSelectedCoords] = useState<[number, number] | null>(null);
  const [copied, setCopied] = useState(false);
  
  // Measurement Tool
  const [isMeasuring, setIsMeasuring] = useState(false);
  const measurePoints = useRef<[number, number][]>([]);
  const [distanceInfo, setDistanceInfo] = useState<string | null>(null);

  const API_KEY = 'Ja4TBd4m6fQ3CP0iYJLZ';
  const SUDAN_CENTER: [number, number] = [30.2176, 15.8592];

  // 1. Fetch Real Institutions from DB
  useEffect(() => {
    // Fetch Private Schools
    const schoolsRef = ref(db, 'edu/priv_sch/list');
    const unisRef = ref(db, 'edu/univ/universities_list');
    
    let loadedInst: any[] = [];

    const handleData = (snap: any, type: string) => {
        if (snap.exists()) {
            const data = Object.values(snap.val()).map((item: any) => ({
                id: item.id || item.university_id,
                name: item.name || item.university_name,
                type: type,
                logo: item.logo || item.branding?.logo,
                location: item.location || { lat: 15.5007 + (Math.random() - 0.5), lng: 32.5599 + (Math.random() - 0.5) } // Mock location if none
            }));
            loadedInst = [...loadedInst, ...data];
            setInstitutions([...loadedInst]); // Trigger re-render
        }
    };

    onValue(schoolsRef, (snap) => handleData(snap, 'private_school'));
    onValue(unisRef, (snap) => handleData(snap, 'university'));

  }, []);

  // 2. Initialize Map
  useEffect(() => {
    if (!mapContainer.current) return;

    const m = new maplibregl.Map({
      container: mapContainer.current,
      style: `https://api.maptiler.com/maps/${style}/style.json?key=${API_KEY}`,
      center: SUDAN_CENTER,
      zoom: zoom,
      attributionControl: false
    });

    map.current = m;

    m.on('load', () => {
      setLoading(false);
      
      // Add standard controls
      m.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
      m.addControl(new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true
      }), 'top-right');
      m.addControl(new maplibregl.FullscreenControl(), 'top-right');

      // Initialize Measure Source/Layer
      m.addSource('geojson', {
        'type': 'geojson',
        'data': { 'type': 'FeatureCollection', 'features': [] }
      });
      m.addLayer({
        id: 'measure-points',
        type: 'circle',
        source: 'geojson',
        paint: { 'circle-radius': 5, 'circle-color': '#0F7143' }
      });
      m.addLayer({
        id: 'measure-lines',
        type: 'line',
        source: 'geojson',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#0F7143', 'line-width': 2.5 }
      });

      renderMarkers();
    });

    m.on('click', (e) => {
        const { lng, lat } = e.lngLat;
        
        if (isMeasuring) {
            handleMeasurementClick(lng, lat, m);
        } else {
            setSelectedCoords([lng, lat]);
        }
    });

    m.on('move', () => setZoom(Number(m.getZoom().toFixed(2))));

    return () => { m.remove(); map.current = null; };
  }, [style]);

  // 3. Render Markers based on filters
  const renderMarkers = () => {
      if (!map.current) return;

      // Clear existing markers
      Object.values(markersRef.current).forEach(m => m.remove());
      markersRef.current = {};

      institutions.forEach(inst => {
          if (activeFilter !== 'all' && inst.type !== activeFilter) return;

          const el = document.createElement('div');
          el.className = 'w-10 h-10 rounded-full border-2 border-white shadow-xl flex items-center justify-center bg-white overflow-hidden cursor-pointer hover:scale-110 transition-transform';
          if (inst.logo) {
              el.innerHTML = `<img src="${inst.logo}" style="width:100%; height:100%; object-fit:cover;" />`;
          } else {
              el.innerHTML = inst.type === 'university' 
                ? `<div class="w-full h-full bg-blue-50 text-blue-500 flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg></div>`
                : `<div class="w-full h-full bg-emerald-50 text-emerald-500 flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg></div>`;
          }

          const marker = new maplibregl.Marker({ element: el })
              .setLngLat([inst.location.lng, inst.location.lat])
              .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(`
                  <div style="padding: 10px; text-align: right; font-family: sans-serif; min-width: 150px;">
                      <h4 style="font-weight: 900; margin: 0 0 5px 0; font-size: 14px; color: #1f2937;">${inst.name}</h4>
                      <span style="font-size: 10px; background: #f3f4f6; padding: 2px 6px; border-radius: 4px; color: #4b5563;">
                          ${inst.type === 'university' ? 'جامعة / كلية' : 'مدرسة خاصة'}
                      </span>
                  </div>
              `))
              .addTo(map.current!);

          markersRef.current[inst.id] = marker;
      });
  };

  // Re-render markers when filters or data change
  useEffect(() => {
      renderMarkers();
  }, [institutions, activeFilter]);

  // --- ACTIONS ---

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await fetch(`https://api.maptiler.com/geocoding/${encodeURIComponent(searchQuery)}.json?key=${API_KEY}&proximity=${SUDAN_CENTER.join(',')}`);
      const data = await res.json();
      if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].center;
        map.current?.flyTo({ center: [lng, lat], zoom: 14 });
        setSelectedCoords([lng, lat]);
      }
    } catch (err) { console.error(err); } finally { setIsSearching(false); }
  };

  const handleMeasurementClick = (lng: number, lat: number, m: maplibregl.Map) => {
      measurePoints.current.push([lng, lat]);
      updateMeasurementSource(m);
  };

  const updateMeasurementSource = (m: maplibregl.Map) => {
      const source = m.getSource('geojson') as maplibregl.GeoJSONSource;
      if (!source) return;

      const pts = measurePoints.current;
      const features: any[] = pts.map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p } }));

      if (pts.length > 1) {
          features.push({
              type: 'Feature',
              geometry: { type: 'LineString', coordinates: pts }
          });
          
          // Calculate distance using Turf (simple implementation for now)
          let dist = 0;
          for(let i=0; i < pts.length - 1; i++) {
              dist += turf.distance(turf.point(pts[i]), turf.point(pts[i+1]));
          }
          setDistanceInfo(dist < 1 ? `${(dist * 1000).toFixed(0)} متر` : `${dist.toFixed(2)} كم`);
      } else {
          setDistanceInfo(null);
      }

      source.setData({ type: 'FeatureCollection', features });
  };

  const toggleMeasurement = () => {
      setIsMeasuring(!isMeasuring);
      if (isMeasuring && map.current) {
          measurePoints.current = [];
          updateMeasurementSource(map.current);
          setDistanceInfo(null);
      }
      setSelectedCoords(null);
  };

  const copyCoords = () => {
      if (selectedCoords) {
          navigator.clipboard.writeText(`${selectedCoords[1].toFixed(6)}, ${selectedCoords[0].toFixed(6)}`);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
      }
  };

  return (
    <div className="fixed inset-0 z-50 bg-gray-50 dark:bg-gray-950 flex flex-col font-sans" dir={dir}>
      
      {/* Smart Header Bar */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-col gap-3 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
              <button onClick={onBack} className="p-3 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 active:scale-95 transition-all">
                 <ArrowRight className="w-5 h-5 text-gray-700 dark:text-white rotate-180" />
              </button>
              
              <form onSubmit={handleSearch} className="flex-1 flex gap-2">
                  <div className="flex-1 relative">
                      <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ابحث عن مدرسة، جامعة، مدينة..."
                        className="w-full h-full bg-white dark:bg-gray-900 px-10 py-3.5 rounded-2xl border border-gray-100 dark:border-gray-800 text-xs font-black outline-none focus:border-primary shadow-xl dark:text-white text-right"
                      />
                      <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      {isSearching && <Loader2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary animate-spin" />}
                  </div>
                  <button type="submit" className="px-5 bg-primary text-white rounded-2xl font-black text-xs shadow-lg active:scale-95 transition-all">بحث</button>
              </form>
          </div>

          <div className="flex justify-between items-center pointer-events-auto">
              {/* Quick Filters */}
              <div className="flex bg-white dark:bg-gray-900 p-1 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800">
                  <button onClick={() => setActiveFilter('all')} className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all ${activeFilter === 'all' ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white' : 'text-gray-400'}`}>الكل</button>
                  <button onClick={() => setActiveFilter('private_school')} className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all flex items-center gap-1 ${activeFilter === 'private_school' ? 'bg-emerald-50 text-emerald-600' : 'text-gray-400'}`}><Building2 className="w-3 h-3" /> المدارس</button>
                  <button onClick={() => setActiveFilter('university')} className={`px-4 py-1.5 rounded-lg text-[10px] font-black transition-all flex items-center gap-1 ${activeFilter === 'university' ? 'bg-blue-50 text-blue-600' : 'text-gray-400'}`}><GraduationCap className="w-3 h-3" /> الجامعات</button>
              </div>

              {/* Map Styles */}
              <div className="flex bg-white dark:bg-gray-900 p-1 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800">
                  <button onClick={() => setStyle('streets-v2')} title="شوارع" className={`p-1.5 rounded-lg transition-all ${style === 'streets-v2' ? 'bg-primary text-white' : 'text-gray-400'}`}><MapTypeIcon className="w-4 h-4" /></button>
                  <button onClick={() => setStyle('satellite')} title="قمر صناعي" className={`p-1.5 rounded-lg transition-all ${style === 'satellite' ? 'bg-primary text-white' : 'text-gray-400'}`}><Satellite className="w-4 h-4" /></button>
                  <button onClick={() => setStyle('topo')} title="تضاريس" className={`p-1.5 rounded-lg transition-all ${style === 'topo' ? 'bg-primary text-white' : 'text-gray-400'}`}><Mountain className="w-4 h-4" /></button>
              </div>
          </div>
      </div>

      {/* Map Surface */}
      <div className="flex-1 relative">
          {loading && (
              <div className="absolute inset-0 z-40 bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center gap-4">
                  <div className="relative">
                      <Loader2 className="w-12 h-12 text-primary animate-spin" />
                      <Globe className="w-6 h-6 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Loading Geospatial Data...</p>
              </div>
          )}
          <div ref={mapContainer} className="w-full h-full" />
      </div>

      {/* Bottom Floating Overlays */}
      <div className="absolute bottom-6 left-4 right-4 z-20 pointer-events-none flex flex-col gap-3 items-start">
          
          {/* Measurement Info */}
          {isMeasuring && (
              <div className="bg-amber-400 text-amber-900 px-4 py-2 rounded-xl shadow-lg font-black text-xs flex items-center gap-2 pointer-events-auto animate-fade-in border border-amber-500">
                 <Ruler className="w-4 h-4" /> 
                 {distanceInfo ? `المسافة: ${distanceInfo}` : 'اضغط على الخريطة لتحديد النقاط'}
              </div>
          )}

          {/* Coordinate Box */}
          {selectedCoords && !isMeasuring && (
              <div className="bg-gray-900 text-white p-3 rounded-2xl shadow-2xl flex items-center justify-between w-full max-w-xs pointer-events-auto animate-slide-up border border-gray-700">
                 <div className="text-right">
                    <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest block mb-0.5">Selected Coordinates</span>
                    <p className="font-mono text-xs text-green-400 font-black">Lat: {selectedCoords[1].toFixed(6)}</p>
                    <p className="font-mono text-xs text-green-400 font-black">Lng: {selectedCoords[0].toFixed(6)}</p>
                 </div>
                 <button onClick={copyCoords} className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center transition-colors">
                    {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5 text-gray-300" />}
                 </button>
              </div>
          )}
          
          {/* Tool Toggles */}
          <div className="mt-auto pointer-events-auto">
             <button 
                onClick={toggleMeasurement}
                className={`w-12 h-12 rounded-2xl shadow-xl flex items-center justify-center border transition-all ${isMeasuring ? 'bg-amber-400 border-amber-500 text-amber-900' : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50'}`}
                title="أداة قياس المسافات"
             >
                {isMeasuring ? <X className="w-6 h-6" /> : <Ruler className="w-6 h-6" />}
             </button>
          </div>
      </div>

    </div>
  );
};

export default MapsPage;
