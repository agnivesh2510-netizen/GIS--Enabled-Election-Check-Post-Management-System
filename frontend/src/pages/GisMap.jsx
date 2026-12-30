import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleMarker, GeoJSON, MapContainer, Pane, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { Crosshair, Filter, MapPin, Maximize2, RefreshCw } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Badge, Card, PageHeader, Spinner, formatDateTime } from '../components/ui'
import boundaries from '../assets/geo/shivamogga-boundaries.json'
import { t } from '../i18n'

const COLORS = {
  ACTIVE: '#12a150',
  MAINTENANCE: '#d97706',
  INACTIVE: '#94a3b8',
  SEASONAL: '#7c3aed',
}

const STATUS_OPTIONS = ['', 'ACTIVE', 'MAINTENANCE', 'INACTIVE', 'SEASONAL']

const DISTRICT_FEATURE = {
  type: 'FeatureCollection',
  features: boundaries.features.filter((f) => f.properties.level === 'district'),
}
const TALUK_FEATURES = {
  type: 'FeatureCollection',
  features: boundaries.features.filter((f) => f.properties.level === 'taluk'),
}

function boundaryStyles(theme) {
  const dark = theme !== 'light'
  return {
    districtHalo: {
      color: dark ? 'rgba(226, 232, 240, 0.45)' : 'rgba(255, 255, 255, 0.95)',
      weight: 6.5,
      opacity: 1,
      fill: false,
    },
    district: { color: '#000000', weight: 3.6, opacity: dark ? 0.95 : 0.92, fill: false },
    talukHalo: {
      color: dark ? 'rgba(226, 232, 240, 0.32)' : 'rgba(255, 255, 255, 0.85)',
      weight: 3.2,
      opacity: 1,
      fill: false,
    },
    taluk: { color: '#000000', weight: 1.7, opacity: dark ? 0.92 : 0.6, fill: false },
  }
}

function BoundaryLayer({ theme, onFitReady }) {
  const map = useMap()
  const districtRef = useRef(null)

  const fitDistrict = useCallback(() => {
    const layer = districtRef.current
    if (!layer) return
    const bounds = layer.getBounds()
    if (bounds && bounds.isValid()) {
      map.closePopup()
      map.fitBounds(bounds, { padding: [22, 22], animate: true, duration: 0.45 })
    }
  }, [map])

  useEffect(() => {
    onFitReady(fitDistrict)
  }, [fitDistrict, onFitReady])

  const fittedOnce = useRef(false)
  useEffect(() => {
    // the GeoJSON ref is attached after the layer mounts, so retry briefly until it exists
    let tries = 0
    const attempt = () => {
      if (fittedOnce.current) return
      if (districtRef.current) {
        fittedOnce.current = true
        fitDistrict()
        window.clearInterval(timer)
      } else if (tries > 40) {
        window.clearInterval(timer)
      }
      tries += 1
    }
    const timer = window.setInterval(attempt, 100)
    attempt()
    return () => window.clearInterval(timer)
  }, [fitDistrict])

  useEffect(() => {
    // double-tap / double-click fits the whole district instead of zooming into the tap point
    if (map.doubleClickZoom) map.doubleClickZoom.disable()
    let lastTap = 0
    const container = map.getContainer()
    const handleTouchEnd = () => {
      const now = Date.now()
      if (now - lastTap < 320) {
        lastTap = 0
        fitDistrict()
      } else {
        lastTap = now
      }
    }
    map.on('dblclick', fitDistrict)
    container.addEventListener('touchend', handleTouchEnd, { passive: true })
    return () => {
      map.off('dblclick', fitDistrict)
      container.removeEventListener('touchend', handleTouchEnd)
      if (map.doubleClickZoom) map.doubleClickZoom.enable()
    }
  }, [map, fitDistrict])

  const styles = boundaryStyles(theme)

  return (
    <Pane name="boundaryPane" style={{ zIndex: 390, pointerEvents: 'none' }}>
      <GeoJSON data={TALUK_FEATURES} style={styles.talukHalo} interactive={false} />
      <GeoJSON data={TALUK_FEATURES} style={styles.taluk} interactive={false} />
      <GeoJSON ref={districtRef} data={DISTRICT_FEATURE} style={styles.districtHalo} interactive={false} />
      <GeoJSON data={DISTRICT_FEATURE} style={styles.district} interactive={false} />
    </Pane>
  )
}

export default function GisMap() {
  const { isAdmin } = useAuth()
  const { theme } = useTheme()
  const fitDistrictRef = useRef(null)
  const [posts, setPosts] = useState([])
  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ status: '', station_id: '', jurisdiction: '' })
  const [nearby, setNearby] = useState({ latitude: '13.9299', longitude: '75.5681', radius_km: '10' })
  const [nearbyResults, setNearbyResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (filters.status) params.set('status', filters.status)
      if (filters.station_id) params.set('station_id', filters.station_id)
      if (filters.jurisdiction) params.set('jurisdiction', filters.jurisdiction)
      const [postsRes, stationsRes] = await Promise.all([
        api.get(`/check-posts?${params.toString()}`),
        api.get('/stations'),
      ])
      setPosts(postsRes.data.items)
      setStations(stationsRes.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function runNearby(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const res = await api.get('/check-posts/nearby', {
        params: {
          latitude: Number(nearby.latitude),
          longitude: Number(nearby.longitude),
          radius_km: Number(nearby.radius_km),
        },
      })
      setNearbyResults(res.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const counts = useMemo(() => {
    return posts.reduce((acc, post) => {
      acc[post.operational_status] = (acc[post.operational_status] || 0) + 1
      return acc
    }, {})
  }, [posts])

  return (
    <div className="space-y-3">
      <PageHeader
        title={t("District GIS map")}
        subtitle={t("Demonstration check posts configured at real junctions in Shivamogga district. They are not official election check posts. Click a marker for details.")}
        actions={
          <>
            <button className="btn-ghost" onClick={load}>
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {t("Refresh")}
            </button>
            {isAdmin ? (
              <Link to="/check-posts" className="btn-primary">
                <MapPin size={14} /> {t("Manage check posts")}
              </Link>
            ) : null}
          </>
        }
      />

      <div className="grid gap-3 xl:grid-cols-4">
        <Card title={t("Filters")} className="xl:col-span-1">
          <div className="space-y-3">
            <div>
              <label className="label">{t("Operational status")}</label>
              <select
                className="input"
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option || 'All statuses'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t("Police station")}</label>
              <select
                className="input"
                value={filters.station_id}
                onChange={(e) => setFilters({ ...filters, station_id: e.target.value })}
              >
                <option value="">{t("All stations")}</option>
                {stations.map((station) => (
                  <option key={station.id} value={station.id}>
                    {station.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t("Jurisdiction contains")}</label>
              <input
                className="input"
                placeholder="e.g. Sagar"
                value={filters.jurisdiction}
                onChange={(e) => setFilters({ ...filters, jurisdiction: e.target.value })}
              />
            </div>
            <button className="btn-primary w-full" onClick={load}>
              <Filter size={14} /> {t("Apply filters")}
            </button>
            {error ? <p className="text-xs text-rose-300">{error}</p> : null}

            <div className="border-t border-white/[0.08] pt-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{t("Legend")}</p>
              {Object.entries(COLORS).map(([status, color]) => (
                <div key={status} className="flex items-center gap-2 py-0.5 text-xs text-slate-300">
                  <span className="map-pin" style={{ background: color }} />
                  {status} ({counts[status] || 0})
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="xl:col-span-3" bodyClassName="p-0">
          <div className="relative h-[520px] w-full overflow-hidden rounded">
            <MapContainer center={[13.9299, 75.5681]} zoom={10} scrollWheelZoom className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">{t("OpenStreetMap")}</a> contributors · district and taluk boundaries from OSM (ODbL)'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <BoundaryLayer theme={theme} onFitReady={(fn) => { fitDistrictRef.current = fn }} />
              {posts.map((post) => (
                <CircleMarker
                  key={post.id}
                  center={[post.latitude, post.longitude]}
                  radius={9}
                  pathOptions={{
                    color: '#ffffff',
                    weight: 2,
                    fillColor: COLORS[post.operational_status] || '#2f6bff',
                    fillOpacity: 0.95,
                  }}
                >
                  <Tooltip direction="top">{post.name}</Tooltip>
                  <Popup>
                    <div className="w-56 space-y-1 text-xs">
                      <p className="text-sm font-semibold text-slate-50">{post.name}</p>
                      <p className="font-mono text-[10px] text-slate-500">{post.code}</p>
                      <p className="text-slate-300">{post.jurisdiction}</p>
                      <p className="text-slate-300">Station: {post.station_name || '--'}</p>
                      <p className="text-slate-300">Officer: {post.officer_name || 'Unassigned'}</p>
                      <p className="text-slate-300">
                        {post.latitude.toFixed(4)}, {post.longitude.toFixed(4)}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <Badge value={post.operational_status} />
                        <span className="text-[11px] text-slate-500">{post.inspection_count} inspections</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {post.violation_count} violations · {post.open_incident_count} open incidents
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Last inspection: {post.last_inspection_at ? formatDateTime(post.last_inspection_at) : 'none'}
                      </p>
                      <Link to={`/inspections?check_post_id=${post.id}`} className="mt-1 inline-block text-sky-400 hover:underline">
                        {t("View inspections at this post")}
                      </Link>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
            <button
              type="button"
              onClick={() => fitDistrictRef.current && fitDistrictRef.current()}
              title={t("Fit the whole Shivamogga district in view (or double-tap the map)")}
              className="map-chip absolute right-3 top-3 z-[1000] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors"
            >
              <Maximize2 size={13} /> {t("Fit district")}
            </button>
            <div className="map-chip pointer-events-none absolute bottom-3 left-3 z-[1000] rounded-lg px-2.5 py-2 text-[10px]">
              <div className="flex items-center gap-2">
                <span className="inline-block h-[4px] w-6 rounded-full bg-black ring-2 ring-white/70" />
                {t("District boundary")}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="inline-block h-[2px] w-6 rounded-full bg-black ring-1 ring-white/40" />
                {t("Taluk boundary")}
              </div>
              <div className="map-chip-muted mt-1 text-[9px]">{t("Double-tap the map to fit the district")}</div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title={t("Nearby check posts")} subtitle={t("PostGIS ST_DWithin radius search")}>
          <form className="grid gap-2 sm:grid-cols-3" onSubmit={runNearby}>
            <div>
              <label className="label">{t("Latitude")}</label>
              <input
                className="input"
                value={nearby.latitude}
                onChange={(e) => setNearby({ ...nearby, latitude: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">{t("Longitude")}</label>
              <input
                className="input"
                value={nearby.longitude}
                onChange={(e) => setNearby({ ...nearby, longitude: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">{t("Radius (km)")}</label>
              <input
                className="input"
                value={nearby.radius_km}
                onChange={(e) => setNearby({ ...nearby, radius_km: e.target.value })}
                required
              />
            </div>
            <button className="btn-primary sm:col-span-3" disabled={busy}>
              <Crosshair size={14} /> {busy ? 'Searching' : 'Find check posts near this point'}
            </button>
          </form>
          {nearbyResults ? (
            nearbyResults.length ? (
              <ul className="mt-3 divide-y divide-white/[0.06] text-sm">
                {nearbyResults.map((post) => (
                  <li key={post.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-slate-100">{post.name}</p>
                      <p className="text-[11px] text-slate-500">{post.jurisdiction}</p>
                    </div>
                    <Badge value={post.operational_status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-slate-500">{t("No check post within that radius.")}</p>
            )
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              {t("Enter a coordinate to search. The query runs in PostGIS against the stored point geometry.")}
            </p>
          )}
        </Card>

        <Card title={t("Check post list")} subtitle={`${posts.length} posts in view`}>
          {loading ? (
            <Spinner />
          ) : (
            <div className="max-h-72 overflow-y-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("Name")}</th>
                    <th>{t("Jurisdiction")}</th>
                    <th>{t("Status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((post) => (
                    <tr key={post.id}>
                      <td className="font-medium">{post.name}</td>
                      <td className="text-slate-500">{post.jurisdiction}</td>
                      <td><Badge value={post.operational_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
