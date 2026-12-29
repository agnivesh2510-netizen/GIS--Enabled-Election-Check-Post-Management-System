import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Copy,
  Crosshair,
  ExternalLink,
  Layers,
  MapPin,
  Minimize2,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ActionButton, StatusLabel } from '../ui/GlassPrimitives';
import { formatDateTime } from '../../utils/rbac';
import {
  SHIVAMOGGA_DISTRICT_BOUNDARY,
  SHIVAMOGGA_TALUKS_BOUNDARY,
} from '../../data/shivamoggaBoundaries';

const SHIVAMOGGA_CENTER: [number, number] = [14.05, 75.25];

const TILE_LAYERS = {
  dark: {
    label: 'Dark Canvas',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
  },
  light: {
    label: 'Light Canvas',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
  },
  osm: {
    label: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  topo: {
    label: 'Topographic',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap &copy; OpenTopoMap',
  },
};

export const GisMapScreen: React.FC = () => {
  const { db, navigate, routeIntent, clearRouteIntent, can, pushToast, t, theme, language } = useApp();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const boundaryLayerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const hasUserSelectedRef = useRef<boolean>(Boolean(routeIntent?.checkPostId));

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [talukFilter, setTalukFilter] = useState<string>('All');
  const [mapStyle, setMapStyle] = useState<'dark' | 'light' | 'osm' | 'topo'>(() =>
    db.settings.mapDefaultStyle === 'dark' && theme === 'light' ? 'light' : db.settings.mapDefaultStyle
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    routeIntent?.checkPostId ?? null
  );
  const [listOpen, setListOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const fitWholeDistrictRef = useRef<(tight?: boolean, animate?: boolean) => void>(() => {});
  const toggleDistrictFullscreenRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (routeIntent?.checkPostId) {
      hasUserSelectedRef.current = true;
      setSelectedId(routeIntent.checkPostId);
      clearRouteIntent();
    }
  }, [routeIntent, clearRouteIntent]);

  const taluks = useMemo(
    () => ['All', ...Array.from(new Set(db.checkPosts.map((c) => c.taluk))).sort()],
    [db.checkPosts]
  );

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.checkPosts.filter((cp) => {
      if (statusFilter !== 'All' && cp.status !== statusFilter) return false;
      if (talukFilter !== 'All' && cp.taluk !== talukFilter) return false;
      if (
        q &&
        !cp.name.toLowerCase().includes(q) &&
        !cp.id.toLowerCase().includes(q) &&
        !cp.taluk.toLowerCase().includes(q) &&
        !cp.corridor.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.checkPosts, search, statusFilter, talukFilter]);

  const selectedPost = useMemo(
    () => db.checkPosts.find((p) => p.id === selectedId) ?? null,
    [db.checkPosts, selectedId]
  );

  const selectedStats = useMemo(() => {
    if (!selectedPost) return null;
    const postInsp = db.inspections.filter((i) => i.checkPostId === selectedPost.id);
    const completed = postInsp.filter((i) => i.status === 'Completed').length;
    const violations = db.violations.filter((v) => v.checkPostId === selectedPost.id);
    const incidents = db.incidents.filter((i) => i.checkPostId === selectedPost.id);
    const officers = db.users.filter((u) => selectedPost.assignedOfficerIds.includes(u.id));
    return { postInsp, completed, violations, incidents, officers };
  }, [db, selectedPost]);

  // Exact-fit helper for the whole Shivamogga district boundary
  const fitWholeDistrict = (tight = false, animate = true) => {
    const map = mapRef.current;
    if (!map) return;
    const districtBounds = L.geoJSON(SHIVAMOGGA_DISTRICT_BOUNDARY).getBounds();
    const pad = tight ? 20 : 34;
    map.fitBounds(districtBounds, {
      padding: [pad, pad],
      maxZoom: 13,
      animate,
      duration: animate ? 0.45 : undefined,
    });
  };
  fitWholeDistrictRef.current = fitWholeDistrict;

  const toggleDistrictFullscreen = () => {
    setIsFullscreen((prev) => {
      const next = !prev;
      if (next) {
        setListOpen(false);
        setSelectedId(null);
      }
      return next;
    });
  };
  toggleDistrictFullscreenRef.current = toggleDistrictFullscreen;

  // Refit Shivamogga district cleanly whenever fullscreen toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t1 = window.setTimeout(() => {
      map.invalidateSize();
      if (isFullscreen) {
        fitWholeDistrictRef.current(true, true);
      } else {
        fitWholeDistrictRef.current(false, true);
      }
    }, 60);
    const t2 = window.setTimeout(() => {
      map.invalidateSize();
      if (isFullscreen) {
        fitWholeDistrictRef.current(true, false);
      }
    }, 260);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isFullscreen]);

  // Allow Escape key to exit fullscreen map view
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;
    const map = L.map(container, {
      center: SHIVAMOGGA_CENTER,
      zoom: 9,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      doubleClickZoom: false,
      zoomControl: false,
    });

    // Dedicated ordered panes: taluks -> district border -> taluk labels -> markers
    map.createPane('talukPane');
    map.getPane('talukPane')!.style.zIndex = '360';
    map.createPane('districtPane');
    map.getPane('districtPane')!.style.zIndex = '370';
    map.createPane('talukLabelPane');
    map.getPane('talukLabelPane')!.style.zIndex = '380';
    map.getPane('talukLabelPane')!.style.pointerEvents = 'none';

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    const layer = TILE_LAYERS[mapStyle];
    tileRef.current = L.tileLayer(layer.url, {
      attribution: layer.attribution,
      maxZoom: 18,
    }).addTo(map);
    boundaryLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Desktop double-click on map expands/exits fullscreen fit to whole Shivamogga district
    map.on('dblclick', (e: L.LeafletMouseEvent) => {
      const target = e.originalEvent?.target as HTMLElement | null;
      if (target?.closest('.custom-cp-marker, .leaflet-control, button, input, select, a')) {
        return;
      }
      toggleDistrictFullscreenRef.current();
    });

    // Touch double-tap detection for phones & tablets
    const handleTouchEnd = (e: TouchEvent) => {
      if (e.changedTouches.length !== 1 || e.touches.length !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('.custom-cp-marker, .leaflet-control, button, input, select, a')) {
        return;
      }
      const touch = e.changedTouches[0];
      const now = Date.now();
      const prev = lastTapRef.current;
      if (
        prev &&
        now - prev.time < 320 &&
        Math.hypot(touch.clientX - prev.x, touch.clientY - prev.y) < 30
      ) {
        lastTapRef.current = null;
        e.preventDefault();
        toggleDistrictFullscreenRef.current();
      } else {
        lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
      }
    };
    container.addEventListener('touchend', handleTouchEnd, { passive: false });

    const districtBounds = L.geoJSON(SHIVAMOGGA_DISTRICT_BOUNDARY).getBounds();
    window.setTimeout(() => {
      map.invalidateSize();
      if (!hasUserSelectedRef.current) {
        map.fitBounds(districtBounds, { padding: [34, 34], maxZoom: 13, animate: false });
      }
    }, 180);

    return () => {
      container.removeEventListener('touchend', handleTouchEnd);
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      boundaryLayerRef.current = null;
      markersRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync default canvas basemap when toggling app dark/light theme
  useEffect(() => {
    setMapStyle((prev) => {
      if (theme === 'light' && prev === 'dark') return 'light';
      if (theme === 'dark' && prev === 'light') return 'dark';
      return prev;
    });
  }, [theme]);

  // Switch tile layer
  useEffect(() => {
    if (!mapRef.current) return;
    if (tileRef.current) {
      mapRef.current.removeLayer(tileRef.current);
    }
    const layer = TILE_LAYERS[mapStyle];
    tileRef.current = L.tileLayer(layer.url, {
      attribution: layer.attribution,
      maxZoom: 18,
    }).addTo(mapRef.current);
  }, [mapStyle]);

  // Render Shivamogga district border (bold black outline) and taluk borders (light black outline)
  useEffect(() => {
    const group = boundaryLayerRef.current;
    if (!group) return;
    group.clearLayers();

    const isDarkTiles = mapStyle === 'dark';

    // 1. Subtle contrasting under-halo only on Dark Canvas so black outlines stay unmistakably crisp
    if (isDarkTiles) {
      L.geoJSON(SHIVAMOGGA_TALUKS_BOUNDARY, {
        pane: 'talukPane',
        interactive: false,
        style: {
          color: 'rgba(255, 255, 255, 0.34)',
          weight: 2.8,
          opacity: 1,
          fill: false,
        },
      }).addTo(group);

      L.geoJSON(SHIVAMOGGA_DISTRICT_BOUNDARY, {
        pane: 'districtPane',
        interactive: false,
        style: {
          color: 'rgba(255, 255, 255, 0.6)',
          weight: 7,
          opacity: 1,
          lineJoin: 'round',
          lineCap: 'round',
          fill: false,
        },
      }).addTo(group);
    }

    // 2. All 7 Taluk boundaries — light black outline
    L.geoJSON(SHIVAMOGGA_TALUKS_BOUNDARY, {
      pane: 'talukPane',
      interactive: false,
      style: (feature) => {
        const name = (feature?.properties?.name ?? '').toLowerCase();
        const isFiltered =
          talukFilter !== 'All' &&
          (name.includes(talukFilter.toLowerCase()) ||
            talukFilter.toLowerCase().includes(name));
        return {
          color: isDarkTiles ? 'rgba(0, 0, 0, 0.72)' : 'rgba(0, 0, 0, 0.5)',
          weight: isFiltered ? 2 : 1.4,
          opacity: 1,
          lineJoin: 'round',
          fillColor: isFiltered ? '#2563eb' : isDarkTiles ? '#94a3b8' : '#0f172a',
          fillOpacity: isFiltered ? 0.12 : isDarkTiles ? 0.06 : 0.025,
        };
      },
    }).addTo(group);

    // 3. Shivamogga District outer boundary — bold black outline
    L.geoJSON(SHIVAMOGGA_DISTRICT_BOUNDARY, {
      pane: 'districtPane',
      interactive: false,
      style: {
        color: '#000000',
        weight: 4.5,
        opacity: 0.96,
        lineJoin: 'round',
        lineCap: 'round',
        fill: false,
      },
    }).addTo(group);

    // 4. Subtle bilingual taluk name labels positioned at polygon centers
    SHIVAMOGGA_TALUKS_BOUNDARY.features.forEach((feature) => {
      const { center, name, nameKn } = feature.properties;
      const labelText = language === 'kn' ? nameKn : name;
      L.marker(center, {
        pane: 'talukLabelPane',
        interactive: false,
        icon: L.divIcon({
          className: '',
          html: `<div class="taluk-map-label ${
            isDarkTiles ? 'taluk-map-label--dark' : 'taluk-map-label--light'
          }">${labelText}</div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      }).addTo(group);
    });
  }, [mapStyle, talukFilter, language]);

  // Sync markers with filtered posts and selectedId
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    filteredPosts.forEach((cp) => {
      const isSelected = cp.id === selectedId;
      const isActive = cp.status === 'Active';
      const dotColor = isActive ? (theme === 'light' ? '#059669' : '#34d399') : (theme === 'light' ? '#e11d48' : '#f87171');
      const borderCol = theme === 'light' ? '#ffffff' : '#0b111d';
      const ringColor = isSelected
        ? theme === 'light'
          ? 'rgba(37,99,235,0.95)'
          : 'rgba(96,165,250,0.95)'
        : theme === 'light'
          ? 'rgba(15,23,42,0.2)'
          : 'rgba(255,255,255,0.22)';

      const icon = L.divIcon({
        className: 'custom-cp-marker',
        html: `
          <div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;">
            ${
              isSelected
                ? `<span class="marker-selected-ring" style="position:absolute;inset:0;border-radius:9999px;border:2px solid ${ringColor};"></span>`
                : ''
            }
            <span style="width:${isSelected ? 18 : 14}px;height:${
              isSelected ? 18 : 14
            }px;border-radius:9999px;background:${dotColor};border:2.5px solid ${borderCol};box-shadow:0 0 0 2px ${ringColor}, 0 6px 16px rgba(0,0,0,0.35);transition:transform 150ms ease;"></span>
          </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([cp.latitude, cp.longitude], { icon }).addTo(map);
      marker.bindTooltip(`${cp.name} · ${cp.status}`, {
        direction: 'top',
        offset: [0, -10],
        opacity: 0.95,
      });
      marker.on('click', () => {
        hasUserSelectedRef.current = true;
        setSelectedId(cp.id);
      });
      markersRef.current[cp.id] = marker;
    });
  }, [filteredPosts, selectedId, theme]);

  // Smooth flyTo when selected check post changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPost || !hasUserSelectedRef.current) return;
    map.flyTo([selectedPost.latitude, selectedPost.longitude], Math.max(map.getZoom(), 11), {
      duration: 0.65,
    });
  }, [selectedPost]);

  const handleResetView = () => {
    fitWholeDistrict(isFullscreen, true);
  };

  const handleCopyCoords = () => {
    if (!selectedPost) return;
    navigator.clipboard?.writeText(`${selectedPost.latitude.toFixed(5)}, ${selectedPost.longitude.toFixed(5)}`);
    pushToast('Coordinates copied', selectedPost.id, 'info');
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[60] w-screen h-screen overflow-hidden bg-canvas'
          : 'relative h-full w-full overflow-hidden'
      }
    >
      {/* Full-bleed interactive Leaflet map */}
      <div ref={mapContainerRef} className="absolute inset-0 z-0 h-full w-full touch-pan-x touch-pan-y" />

      {/* Top center subtle demonstration data notice (hidden in fullscreen for unobstructed northern border) */}
      {!isFullscreen && (
        <div className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 z-[400] hidden md:flex items-center gap-2 glass-panel-elevated rounded-xl px-3.5 py-2 text-[11px] text-slate-300">
          <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>{t.pages.gisNotice}</span>
        </div>
      )}

      {/* Fullscreen exit & quick recenter control */}
      {isFullscreen && (
        <div className="absolute top-3.5 right-3.5 z-[450] flex items-center gap-2">
          <button
            type="button"
            onClick={() => fitWholeDistrict(true, true)}
            className="glass-panel-elevated rounded-xl px-3 py-2 text-xs font-medium text-slate-100 flex items-center gap-1.5 cursor-pointer hover:bg-white/[0.08]"
          >
            <Crosshair className="w-3.5 h-3.5 text-sky-300" />
            {t.common.fitDistrict}
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            aria-label="Exit fullscreen map"
            className="glass-panel-elevated rounded-xl px-3 py-2 text-xs font-medium text-slate-100 flex items-center gap-1.5 cursor-pointer hover:bg-white/[0.08]"
          >
            <Minimize2 className="w-3.5 h-3.5 text-sky-300" />
            Exit
          </button>
        </div>
      )}

      {/* Left floating search & filter sidebar */}
      {!isFullscreen && (
        <div className="absolute top-3.5 left-3.5 z-[400] flex flex-col gap-2 max-h-[calc(100%-28px)]">
        {!listOpen ? (
          <button
            type="button"
            onClick={() => setListOpen(true)}
            className="glass-panel-elevated rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-100 flex items-center gap-2 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-sky-300" />
            {t.routes['check-posts']} ({filteredPosts.length})
          </button>
        ) : (
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-[290px] sm:w-[316px] max-h-[calc(100vh-110px)] glass-panel-elevated rounded-2xl flex flex-col overflow-hidden"
          >
            <div className="p-3.5 border-b border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-100">{t.pages.gisTitle}</h2>
                <button
                  type="button"
                  onClick={() => setListOpen(false)}
                  aria-label="Hide check-post list"
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.pages.gisSearchPlaceholder}
                  className="glass-input w-full rounded-xl pl-8 pr-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  className="glass-input rounded-lg px-2.5 py-1.5 text-xs bg-[#0d121d]"
                  aria-label="Filter by status"
                >
                  <option value="All">{t.common.allStatus}</option>
                  <option value="Active">{t.statuses.Active}</option>
                  <option value="Inactive">{t.statuses.Inactive}</option>
                </select>
                <select
                  value={talukFilter}
                  onChange={(e) => setTalukFilter(e.target.value)}
                  className="glass-input rounded-lg px-2.5 py-1.5 text-xs bg-[#0d121d]"
                  aria-label="Filter by taluk"
                >
                  {taluks.map((tk) => (
                    <option key={tk} value={tk}>
                      {tk === 'All' ? t.common.allTaluks : tk}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
              {filteredPosts.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No check posts match the active filters.
                </div>
              ) : (
                filteredPosts.map((cp) => {
                  const active = cp.id === selectedId;
                  const count = db.inspections.filter((i) => i.checkPostId === cp.id).length;
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => {
                        hasUserSelectedRef.current = true;
                        setSelectedId(cp.id);
                      }}
                      className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                        active ? 'bg-blue-500/15' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-slate-100 leading-snug">
                          {cp.name}
                        </span>
                        <StatusLabel value={cp.status} />
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="font-mono text-slate-500">{cp.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cp.taluk}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{count} insp</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Layer & recenter footer */}
            <div className="p-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2 bg-black/20">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-400 ml-1" />
                <select
                  value={mapStyle}
                  onChange={(e) => setMapStyle(e.target.value as typeof mapStyle)}
                  aria-label="Map layer style"
                  className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
                >
                  {Object.entries(TILE_LAYERS).map(([k, v]) => (
                    <option key={k} value={k} className="bg-[#0d121d]">
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:text-sky-200 px-2 py-1 rounded-lg hover:bg-white/[0.06] cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                {t.common.fitDistrict}
              </button>
            </div>
          </motion.div>
        )}
      </div>
      )}

      {/* Right floating Selected Check-Post Details Panel */}
      <AnimatePresence>
        {selectedPost && selectedStats && (
          <motion.aside
            key={selectedPost.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-3.5 right-3.5 z-[400] w-[calc(100%-28px)] max-w-[356px] max-h-[calc(100%-84px)] glass-panel-elevated rounded-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                  <span>{selectedPost.id}</span>
                  <span aria-hidden="true">·</span>
                  <StatusLabel value={selectedPost.status} />
                </div>
                <h3 className="text-base font-semibold text-slate-50 mt-1 leading-snug">
                  {selectedPost.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{selectedPost.locationLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close check-post details"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 pb-3.5 border-b border-white/[0.07]">
                <div>
                  <span className="text-slate-500 block">Taluk / Type</span>
                  <span className="text-slate-200 font-medium mt-0.5 block">
                    {selectedPost.taluk} · {selectedPost.type}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Shift Schedule</span>
                  <span className="text-slate-200 font-medium mt-0.5 block">
                    {selectedPost.shiftTiming}
                  </span>
                </div>
                <div className="col-span-2 flex items-center justify-between bg-white/[0.03] rounded-xl px-3 py-2 border border-white/[0.06]">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Demo Coordinates (Lat, Lng)</span>
                    <span className="font-mono text-xs text-slate-200 tabular-nums">
                      {selectedPost.latitude.toFixed(5)}, {selectedPost.longitude.toFixed(5)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCoords}
                    aria-label="Copy coordinates"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Inspection stats */}
              <div>
                <span className="text-slate-400 font-medium block mb-2">Inspection Summary</span>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5 text-center">
                    <div className="text-base font-semibold tabular-nums text-slate-100">
                      {selectedStats.postInsp.length}
                    </div>
                    <div className="text-[11px] text-slate-500">Total</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5 text-center">
                    <div className="text-base font-semibold tabular-nums text-emerald-300">
                      {selectedStats.completed}
                    </div>
                    <div className="text-[11px] text-slate-500">Completed</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5 text-center">
                    <div className="text-base font-semibold tabular-nums text-rose-300">
                      {selectedStats.violations.length + selectedStats.incidents.length}
                    </div>
                    <div className="text-[11px] text-slate-500">Flags</div>
                  </div>
                </div>
              </div>

              {/* Assigned Personnel */}
              <div>
                <span className="text-slate-400 font-medium block mb-1.5">Assigned Personnel</span>
                {selectedStats.officers.length === 0 ? (
                  <p className="text-slate-500">No officers currently assigned.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedStats.officers.map((off) => (
                      <div
                        key={off.id}
                        className="flex items-center justify-between text-xs py-1.5 border-b border-white/[0.05] last:border-b-0"
                      >
                        <span className="text-slate-200">{off.name}</span>
                        <span className="text-slate-500 truncate ml-2">{off.rank}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Activity */}
              <div>
                <span className="text-slate-400 font-medium block mb-1.5">Recent Activity</span>
                {selectedStats.postInsp.length === 0 ? (
                  <p className="text-slate-500">No inspections recorded at this check post yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedStats.postInsp.slice(0, 3).map((ins) => (
                      <button
                        key={ins.id}
                        type="button"
                        onClick={() => navigate('inspections', { inspectionId: ins.id })}
                        className="w-full text-left rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] px-3 py-2 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] text-sky-300">{ins.id}</span>
                          <StatusLabel value={ins.status} />
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          {formatDateTime(ins.inspectedAt)}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-3 border-t border-white/[0.08] flex items-center gap-2 bg-black/20">
              {can('inspections.create') && (
                <ActionButton
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  onClick={() =>
                    navigate('inspections', {
                      openCreateModal: true,
                      preselectedCheckPostId: selectedPost.id,
                    })
                  }
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.common.logInspection}
                </ActionButton>
              )}
              <ActionButton
                variant="secondary"
                size="sm"
                className={can('inspections.create') ? '' : 'flex-1'}
                onClick={() => navigate('check-posts', { checkPostId: selectedPost.id })}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t.common.details}
              </ActionButton>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
};
