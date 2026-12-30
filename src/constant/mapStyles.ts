/** Quiet Google Maps styles that keep the route, not the map, in focus. */

interface MapPalette {
  land: string;
  park: string;
  water: string;
  road: string;
  highway: string;
  highwayEdge: string;
  border: string;
  label: string;
  cityLabel: string;
  waterLabel: string;
  labelHalo: string;
}

const buildMapStyle = (c: MapPalette) => [
  { elementType: 'geometry', stylers: [{ color: c.land }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: c.label }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: c.labelHalo }, { weight: 3 }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: c.border }] },
  { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: c.cityLabel }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ visibility: 'on' }, { color: c.park }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: c.road }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: c.highway }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: c.highwayEdge }] },
  { featureType: 'road.highway', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: c.water }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: c.waterLabel }] },
];

export const rideMapLight = buildMapStyle({
  land: '#F3F5F8',
  park: '#DDEFE3',
  water: '#C5DDF5',
  road: '#FFFFFF',
  highway: '#DCE3EC',
  highwayEdge: '#CBD5E1',
  border: '#B6C2D1',
  label: '#64748B',
  cityLabel: '#1E293B',
  waterLabel: '#5B83AD',
  labelHalo: '#FFFFFF',
});

export const rideMapDark = buildMapStyle({
  land: '#111F38',
  park: '#14302F',
  water: '#081327',
  road: '#22344F',
  highway: '#30466A',
  highwayEdge: '#1A2B47',
  border: '#3B5173',
  label: '#8FA3BF',
  cityLabel: '#E2E8F0',
  waterLabel: '#5B7BA6',
  labelHalo: '#0A1931',
});
