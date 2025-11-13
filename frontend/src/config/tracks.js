export const TRACKS = [
  {
    id: 'barber',
    name: 'Barber Motorsports Park',
    map: '/maps/barber.png'
  },
  {
    id: 'cota',
    name: 'Circuit of The Americas',
    map: '/maps/cota.png'
  },
  {
    id: 'road_america',
    name: 'Road America',
    map: '/maps/road-america.png'
  },
  {
    id: 'sebring',
    name: 'Sebring International Raceway',
    map: '/maps/sebring.png'
  },
  {
    id: 'indianapolis',
    name: 'Indianapolis Motor Speedway',
    map: '/maps/indianapolis.png'
  },
  {
    id: 'virginia',
    name: 'Virginia International Raceway',
    map: '/maps/virginia.png'
  },
  {
    id: 'sonoma',
    name: 'Sonoma Raceway',
    map: '/maps/sonoma.png'
  }
];

export function getTrackById(id) {
  return TRACKS.find((track) => track.id === id) ?? TRACKS[0];
}
