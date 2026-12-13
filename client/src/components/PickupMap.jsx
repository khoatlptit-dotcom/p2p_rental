import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { resolveLocationCoordinates } from '../utils/geoHelpers';
import { formatCompactVND, formatCurrencyVND } from '../utils/formatCurrency';
import { resolveAssetUrl } from '../utils/dateHelpers';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const PickupMap = ({ items = [], heightClass = 'h-[420px]', zoom = 12, onSelectItem = null }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const onSelectRef = useRef(onSelectItem);
  onSelectRef.current = onSelectItem;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current, {
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([10.7769, 106.7009], zoom);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [zoom]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    if (!items || items.length === 0) return;

    const bounds = [];

    items.forEach((item) => {
      const coords = resolveLocationCoordinates(item.location, item._id || item.title);
      bounds.push([coords.lat, coords.lng]);

      const priceLabel = formatCompactVND(item.pricePerDay || 0);
      const icon = L.divIcon({
        className: 'p2p-map-marker-wrapper',
        html: `<div style="display:flex;justify-content:center;align-items:center;width:100%;height:100%;"><span style="display:inline-block;background:var(--esp);color:var(--gold);padding:3px 10px;border-radius:999px;font-weight:800;font-size:12px;line-height:1.2;white-space:nowrap;border:2px solid #ffffff;box-shadow:0 4px 12px color-mix(in srgb,var(--sh) 36%,transparent);font-family:'Schibsted Grotesk',system-ui,sans-serif;">${escapeHtml(priceLabel)}</span></div>`,
        iconSize: [86, 30],
        iconAnchor: [43, 15],
      });

      const marker = L.marker([coords.lat, coords.lng], { icon }).addTo(group);
      const imgUrl = item.images?.[0] ? resolveAssetUrl(item.images[0]) : '';
      const popupHtml = `
        <div style="min-width:205px;font-family:'Schibsted Grotesk',system-ui,sans-serif;color:var(--keyInk);">
          ${
            imgUrl
              ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(item.title)}" style="width:100%;height:104px;object-fit:cover;border-radius:10px;margin-bottom:8px;border:2px solid #fff;" />`
              : ''
          }
          <div style="font-weight:800;font-size:14px;color:var(--keyInk);margin-bottom:4px;">${escapeHtml(item.title)}</div>
          <div style="font-size:12px;opacity:.72;margin-bottom:4px;">${escapeHtml(item.location)}</div>
          <div style="font-weight:800;font-size:13px;color:var(--burnt);margin-bottom:8px;">${escapeHtml(formatCurrencyVND(item.pricePerDay || 0))}/ngày</div>
          <a href="/items/${escapeHtml(item._id)}" data-item-link="${escapeHtml(item._id)}" style="display:inline-block;background:var(--esp);color:var(--gold);padding:6px 12px;border-radius:999px;text-decoration:none;font-size:12px;font-weight:800;">Xem chi tiết &amp; Đặt lịch</a>
        </div>
      `;
      marker.bindPopup(popupHtml);

      marker.on('popupopen', (e) => {
        const el = e.popup.getElement();
        const link = el?.querySelector('a[data-item-link]');
        if (link && onSelectRef.current) {
          link.addEventListener('click', (evt) => {
            evt.preventDefault();
            onSelectRef.current(item);
          });
        }
      });
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], Math.max(zoom, 13));
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }
  }, [items, zoom]);

  return (
    <div className="console-card overflow-hidden rounded-[24px]">
      <div
        ref={containerRef}
        data-testid="pickup-map"
        className={`w-full ${heightClass}`}
        aria-label="Bản đồ khu vực giao nhận đồ cho thuê"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 bg-[var(--disc)]/85 px-4 py-2.5 text-xs font-semibold console-muted">
        <span>Bản đồ cộng đồng OpenStreetMap (miễn phí, hiển thị vị trí khu vực nhận đồ)</span>
        <span className="console-pill px-2.5 py-0.5 text-[11px] tabular-nums">{items.length} điểm giao nhận</span>
      </div>
    </div>
  );
};

export default PickupMap;
