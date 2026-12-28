import React, { useEffect, useRef, useState } from 'react';
import { CULIACAN_CENTER, STORAGE_KEYS } from '../../utils/constants.js';
import { formatMoney, haversineKm } from '../../utils/formatters.js';

export default function MapRouteModal({
  open,
  mode = 'registrar', // 'registrar' | 'pedido' | 'cliente'
  gasPrecioLitro = 24,
  gasRendimiento = 12,
  idaVuelta = true,
  onClose,
  onFinish,
  onToast,
}) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const originMarkerRef = useRef(null);
  const destMarkerRef = useRef(null);
  const routeLineRef = useRef(null);
  const pinModeRef = useRef(mode === 'cliente' || mode === 'pedido' ? 'dest' : 'origin');
  const originRef = useRef(null);
  const destRef = useRef(null);
  const distInfoRef = useRef(null);

  const [pinMode, setPinMode] = useState(mode === 'cliente' || mode === 'pedido' ? 'dest' : 'origin');
  const [originLabel, setOriginLabel] = useState('Toca el mapa o usa GPS');
  const [searchQuery, setSearchQuery] = useState('');
  const [distInfo, setDistInfo] = useState(null);
  const [showFormula, setShowFormula] = useState(false);

  const calcInfoFromKm = (km, isStreet) => {
    const totalKm = km * (idaVuelta ? 2 : 1);
    const ratePerKm = (Number(gasPrecioLitro) || 24) / Math.max(0.1, Number(gasRendimiento) || 12);
    const costo = Number((totalKm * ratePerKm).toFixed(2));
    return { km, totalKm, ratePerKm, costo, isStreet };
  };

  const updateDistanceAndCost = async (o, d) => {
    if (!o || !d || !mapRef.current || !window.L) return;
    // Cálculo instantáneo estimado para que el costo exista de inmediato incluso si pulsa Terminar rápido
    const estKm = haversineKm(o, d) * 1.3;
    const estInfo = calcInfoFromKm(estKm, false);
    distInfoRef.current = estInfo;
    setDistInfo(estInfo);

    let km = estKm;
    let isStreet = false;
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${o.lng},${o.lat};${d.lng},${d.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.code === 'Ok' && data.routes?.[0] && mapRef.current) {
        km = data.routes[0].distance / 1000;
        isStreet = true;
        if (routeLineRef.current) mapRef.current.removeLayer(routeLineRef.current);
        const coords = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        routeLineRef.current = window.L.polyline(coords, { color: '#4D1D20', weight: 4 }).addTo(
          mapRef.current
        );
        mapRef.current.fitBounds(routeLineRef.current.getBounds(), { padding: [36, 36] });
      }
    } catch {
      if (mapRef.current) {
        if (routeLineRef.current) mapRef.current.removeLayer(routeLineRef.current);
        routeLineRef.current = window.L.polyline(
          [
            [o.lat, o.lng],
            [d.lat, d.lng],
          ],
          { color: '#4D1D20', weight: 3, dashArray: '6,6' }
        ).addTo(mapRef.current);
      }
    }

    const finalInfo = calcInfoFromKm(km, isStreet);
    distInfoRef.current = finalInfo;
    setDistInfo(finalInfo);
  };

  const setOrigin = (lat, lng, labelText) => {
    if (!mapRef.current || !window.L) return;
    originRef.current = { lat, lng };
    if (originMarkerRef.current) mapRef.current.removeLayer(originMarkerRef.current);
    originMarkerRef.current = window.L.circleMarker([lat, lng], {
      radius: 9,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#266941',
      fillOpacity: 1,
    })
      .addTo(mapRef.current)
      .bindPopup('Origen');
    setOriginLabel(labelText || `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    if (destRef.current) updateDistanceAndCost(originRef.current, destRef.current);
  };

  const setDest = (lat, lng, labelText) => {
    if (!mapRef.current || !window.L) return;
    const lbl = labelText || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    destRef.current = { lat, lng, label: lbl };
    if (destMarkerRef.current) mapRef.current.removeLayer(destMarkerRef.current);
    destMarkerRef.current = window.L.circleMarker([lat, lng], {
      radius: 9,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#4D1D20',
      fillOpacity: 1,
    })
      .addTo(mapRef.current)
      .bindPopup(lbl);
    if (originRef.current) updateDistanceAndCost(originRef.current, destRef.current);
  };

  useEffect(() => {
    pinModeRef.current = pinMode;
  }, [pinMode]);

  useEffect(() => {
    if (!open || !window.L || !mapElRef.current) return;
    const initialMode = mode === 'cliente' || mode === 'pedido' ? 'dest' : 'origin';
    setPinMode(initialMode);
    pinModeRef.current = initialMode;
    setShowFormula(false);
    destRef.current = null;
    distInfoRef.current = null;
    setDistInfo(null);

    let start = CULIACAN_CENTER;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORIGIN_BASE) || 'null');
      if (saved?.lat && saved?.lng) start = saved;
    } catch {}

    const map = window.L.map(mapElRef.current).setView([start.lat, start.lng], 13);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      if (pinModeRef.current === 'origin') {
        setOrigin(lat, lng, `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      } else {
        setDest(lat, lng, `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      }
    });

    mapRef.current = map;
    setOrigin(start.lat, start.lng, 'Origen base');

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!mapRef.current) return;
          setOrigin(pos.coords.latitude, pos.coords.longitude, 'Tu ubicación GPS');
          mapRef.current.setView([pos.coords.latitude, pos.coords.longitude], 14);
        },
        () => {}
      );
    }

    const t = setTimeout(() => mapRef.current?.invalidateSize(), 180);
    return () => {
      clearTimeout(t);
      map.remove();
      mapRef.current = null;
      originMarkerRef.current = null;
      destMarkerRef.current = null;
      routeLineRef.current = null;
    };
  }, [open, mode]);

  if (!open) return null;

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      onToast?.('Tu navegador no soporta GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin(pos.coords.latitude, pos.coords.longitude, 'Tu ubicación GPS');
        mapRef.current?.setView([pos.coords.latitude, pos.coords.longitude], 14);
        onToast?.('Ubicación actual fijada como origen.');
      },
      () => onToast?.('No se pudo obtener tu ubicación actual.')
    );
  };

  const handleSaveOriginBase = () => {
    if (!originRef.current) {
      onToast?.('Primero marca el origen en el mapa.');
      return;
    }
    localStorage.setItem(STORAGE_KEYS.ORIGIN_BASE, JSON.stringify(originRef.current));
    onToast?.('Origen base guardado en este dispositivo.');
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (!data?.length) {
        onToast?.('No se encontró esa dirección.');
        return;
      }
      const lat = parseFloat(data[0].lat);
      const lng = parseFloat(data[0].lon);
      setDest(lat, lng, q);
      mapRef.current?.setView([lat, lng], 15);
    } catch {
      onToast?.('No se pudo buscar la dirección.');
    }
  };

  const handleFinish = () => {
    let finalDist = distInfoRef.current || distInfo;
    if (!finalDist && originRef.current && destRef.current) {
      finalDist = calcInfoFromKm(haversineKm(originRef.current, destRef.current) * 1.3, false);
    }
    onFinish({
      origin: originRef.current,
      dest: destRef.current,
      distInfo: finalDist,
    });
  };

  return (
    <div className="map-fullscreen" role="dialog" aria-modal="true" aria-label="Determinar ruta de entrega">
      <div ref={mapElRef} className="map-fullscreen-canvas" />

      <div className="map-top-bar">
        <button type="button" className="map-close-btn" onClick={onClose} aria-label="Cerrar mapa">
          ✕
        </button>

        {distInfo && (
          <div className="map-distance-pill">
            <div className="map-distance-text">
              <strong>
                {distInfo.totalKm.toFixed(1)} km{idaVuelta ? ' (i/v)' : ''}
              </strong>
              <span>{formatMoney(distInfo.costo)}</span>
            </div>
            <button
              type="button"
              className="map-info-btn"
              onClick={() => setShowFormula((v) => !v)}
              aria-label="Ver fórmula de cálculo"
            >
              ⓘ
            </button>
          </div>
        )}
      </div>

      {showFormula && distInfo && (
        <div className="map-formula-popover">
          <strong>Cálculo de envío:</strong>
          <br />• Base ({distInfo.isStreet ? 'por calle' : 'estimada'}): {distInfo.km.toFixed(2)} km
          <br />• Factor: {idaVuelta ? '× 2 (ida y vuelta)' : '× 1 (solo ida)'} ={' '}
          <strong>{distInfo.totalKm.toFixed(2)} km</strong>
          <br />• Gasolina: ${Number(gasPrecioLitro).toFixed(2)}/L ÷ {gasRendimiento} km/L ={' '}
          <strong>${distInfo.ratePerKm.toFixed(2)}/km</strong>
          <br />• Total: <strong>{formatMoney(distInfo.costo)}</strong>
        </div>
      )}

      <div className="map-bottom-sheet">
        <div className="map-sheet-row">
          <button
            type="button"
            className={`map-mode-chip ${pinMode === 'origin' ? 'active-view' : ''}`}
            onClick={() => setPinMode('origin')}
          >
            🏠 Origen
          </button>
          <span className="map-addr-preview">{originLabel}</span>
          <button type="button" className="btn-outline btn-sm" onClick={handleUseMyLocation}>
            📍 GPS
          </button>
          <button type="button" className="btn-outline btn-sm" onClick={handleSaveOriginBase}>
            💾
          </button>
        </div>

        <div className="map-sheet-row">
          <button
            type="button"
            className={`map-mode-chip ${pinMode === 'dest' ? 'active-view' : ''}`}
            onClick={() => setPinMode('dest')}
          >
            📍 Destino
          </button>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
              }
            }}
            placeholder="¿A dónde vas? Buscar dirección..."
          />
          <button type="button" className="btn-secondary btn-sm" onClick={handleSearch}>
            Ir
          </button>
        </div>

        <button type="button" className="btn-primary btn-lg" onClick={handleFinish}>
          ✓ Terminar
        </button>
      </div>
    </div>
  );
}
