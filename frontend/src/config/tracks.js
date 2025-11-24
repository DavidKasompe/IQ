export const TRACKS = [
  {
    id: 'barber',
    name: 'Barber Motorsports Park',
    map: '/maps/barber.png',
    length: '3.83 km',
    turns: 17,
    bestLap: '1:06.455'
  },
  {
    id: 'cota',
    name: 'Circuit of The Americas',
    map: '/maps/cota.png',
    length: '5.51 km',
    turns: 20,
    bestLap: '1:36.169'
  },
  {
    id: 'road_america',
    name: 'Road America',
    map: '/maps/road-america.png',
    length: '6.51 km',
    turns: 14,
    bestLap: '1:41.608'
  },
  {
    id: 'sebring',
    name: 'Sebring International Raceway',
    map: '/maps/sebring.png',
    length: '6.02 km',
    turns: 17,
    bestLap: '1:43.274'
  },
  {
    id: 'indianapolis',
    name: 'Indianapolis Motor Speedway',
    map: '/maps/indianapolis.png',
    length: '3.93 km',
    turns: 14,
    bestLap: '1:10.021'
  },
  {
    id: 'virginia',
    name: 'Virginia International Raceway',
    map: '/maps/virginia.png',
    length: '5.26 km',
    turns: 17,
    bestLap: '1:45.302'
  },
  {
    id: 'sonoma',
    name: 'Sonoma Raceway',
    map: '/maps/sonoma.png',
    length: '3.20 km',
    turns: 12,
    bestLap: '1:12.990'
  }
];

export function getTrackById(id) {
  return TRACKS.find((track) => track.id === id) ?? TRACKS[0];
}
