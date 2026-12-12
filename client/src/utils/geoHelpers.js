const LOCATION_ANCHORS = [
  { keywords: ['quận 1', 'q1', 'q.1'], lat: 10.7769, lng: 106.7009, cityLabel: 'Quận 1, TP.HCM' },
  { keywords: ['quận 3', 'q3', 'q.3'], lat: 10.7844, lng: 106.6844, cityLabel: 'Quận 3, TP.HCM' },
  { keywords: ['quận 7', 'q7', 'q.7'], lat: 10.734, lng: 106.7218, cityLabel: 'Quận 7, TP.HCM' },
  { keywords: ['bình thạnh'], lat: 10.8106, lng: 106.7091, cityLabel: 'Bình Thạnh, TP.HCM' },
  { keywords: ['thủ đức'], lat: 10.8494, lng: 106.7537, cityLabel: 'TP. Thủ Đức, TP.HCM' },
  { keywords: ['tân bình'], lat: 10.8014, lng: 106.6528, cityLabel: 'Tân Bình, TP.HCM' },
  { keywords: ['cầu giấy'], lat: 21.0362, lng: 105.7906, cityLabel: 'Cầu Giấy, Hà Nội' },
  { keywords: ['hoàn kiếm'], lat: 21.0285, lng: 105.8542, cityLabel: 'Hoàn Kiếm, Hà Nội' },
  { keywords: ['đống đa'], lat: 21.0147, lng: 105.8266, cityLabel: 'Đống Đa, Hà Nội' },
  { keywords: ['thanh xuân'], lat: 20.9963, lng: 105.8091, cityLabel: 'Thanh Xuân, Hà Nội' },
  { keywords: ['hải châu'], lat: 16.0471, lng: 108.2199, cityLabel: 'Hải Châu, Đà Nẵng' },
  { keywords: ['sơn trà'], lat: 16.0912, lng: 108.2484, cityLabel: 'Sơn Trà, Đà Nẵng' },
  { keywords: ['đà lạt'], lat: 11.9404, lng: 108.4583, cityLabel: 'Đà Lạt, Lâm Đồng' },
  { keywords: ['nha trang'], lat: 12.2388, lng: 109.1967, cityLabel: 'Nha Trang, Khánh Hòa' },
  { keywords: ['cần thơ'], lat: 10.0452, lng: 105.7469, cityLabel: 'Cần Thơ' },
  { keywords: ['hà nội', 'hanoi'], lat: 21.0278, lng: 105.8342, cityLabel: 'Hà Nội' },
  { keywords: ['đà nẵng', 'da nang'], lat: 16.0544, lng: 108.2022, cityLabel: 'Đà Nẵng' },
  { keywords: ['hcm', 'hồ chí minh', 'sài gòn'], lat: 10.7769, lng: 106.7009, cityLabel: 'TP.HCM' },
];

const hashSeed = (input = '') => {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return hash;
};

/**
 * Quy đổi chuỗi địa điểm Việt Nam thành tọa độ (lat, lng) với độ lệch nhỏ xác định theo ID món đồ.
 */
export const resolveLocationCoordinates = (locationStr = '', seedKey = '') => {
  const normalized = String(locationStr || '').trim().toLowerCase();
  const matched =
    LOCATION_ANCHORS.find((anchor) =>
      anchor.keywords.some((kw) => normalized.includes(kw))
    ) || LOCATION_ANCHORS[LOCATION_ANCHORS.length - 1];

  if (!seedKey) {
    return {
      lat: matched.lat,
      lng: matched.lng,
      cityLabel: matched.cityLabel,
    };
  }

  const h = hashSeed(String(seedKey));
  const latOffset = (((h & 0xff) / 255) - 0.5) * 0.016;
  const lngOffset = ((((h >> 8) & 0xff) / 255) - 0.5) * 0.016;

  return {
    lat: Number((matched.lat + latOffset).toFixed(6)),
    lng: Number((matched.lng + lngOffset).toFixed(6)),
    cityLabel: matched.cityLabel,
  };
};
