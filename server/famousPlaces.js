const destinations = {
  mumbai: [
    ['Gateway of India', 'Historic monument', 18.922, 72.8347],
    ['Marine Drive', 'Waterfront promenade', 18.943, 72.8238],
    ['Elephanta Caves', 'Cave temple', 18.9633, 72.9315],
    ['Haji Ali Dargah', 'Religious landmark', 18.9827, 72.8089],
    ['Siddhivinayak Temple', 'Temple', 19.0169, 72.8303],
    ['Chhatrapati Shivaji Maharaj Vastu Sangrahalaya', 'Museum', 18.9269, 72.8324],
  ],
  'new delhi': [
    ['India Gate', 'War memorial', 28.6129, 77.2295],
    ['Red Fort', 'Historic fort', 28.6562, 77.241],
    ['Humayun’s Tomb', 'Historic tomb', 28.5933, 77.2507],
    ['Qutub Minar', 'Historic monument', 28.5245, 77.1855],
    ['Lotus Temple', 'Temple', 28.5535, 77.2588],
    ['Swaminarayan Akshardham', 'Temple', 28.6127, 77.2773],
  ],
  jaipur: [
    ['Hawa Mahal', 'Palace', 26.9239, 75.8267],
    ['Amer Fort', 'Historic fort', 26.9859, 75.8507],
    ['City Palace', 'Palace', 26.9258, 75.8237],
    ['Jantar Mantar', 'Historic observatory', 26.9248, 75.8246],
    ['Jal Mahal', 'Water palace', 26.9535, 75.8462],
    ['Nahargarh Fort', 'Historic fort', 26.9379, 75.8155],
  ],
  bengaluru: [
    ['Bengaluru Palace', 'Palace', 12.9987, 77.592],
    ['Lalbagh Botanical Garden', 'Botanical garden', 12.9507, 77.5848],
    ['Cubbon Park', 'Urban park', 12.9763, 77.5929],
    ['Vidhana Soudha', 'Landmark building', 12.9797, 77.5907],
    ['Tipu Sultan’s Summer Palace', 'Palace', 12.9592, 77.5732],
    ['ISKCON Temple Bengaluru', 'Temple', 13.0098, 77.5511],
  ],
  kochi: [
    ['Fort Kochi Beach & Chinese Fishing Nets', 'Beach and landmark', 9.9667, 76.2439],
    ['Mattancherry Palace', 'Palace museum', 9.9582, 76.2591],
    ['Paradesi Synagogue', 'Historic synagogue', 9.9574, 76.259],
    ['Santa Cruz Basilica', 'Basilica', 9.9623, 76.2427],
    ['St. Francis Church', 'Historic church', 9.9654, 76.2421],
    ['Hill Palace Museum', 'Palace museum', 10.0025, 76.3549],
  ],
  manali: [
    ['Hadimba Devi Temple', 'Temple', 32.25, 77.1765],
    ['Manu Temple', 'Temple', 32.2574, 77.1799],
    ['Vashisht Temple & Hot Springs', 'Temple and hot springs', 32.2672, 77.184],
    ['Jogini Waterfall', 'Waterfall', 32.2675, 77.1945],
    ['Solang Valley', 'Mountain valley', 32.3196, 77.1632],
    ['Rohtang Pass', 'Mountain pass', 32.3725, 77.2473],
  ],
  varanasi: [
    ['Kashi Vishwanath Temple', 'Temple', 25.3109, 83.0107],
    ['Dashashwamedh Ghat', 'Riverfront ghat', 25.3067, 83.0102],
    ['Assi Ghat', 'Riverfront ghat', 25.2876, 83.0067],
    ['Sarnath', 'Historic Buddhist site', 25.3811, 83.0229],
    ['Manikarnika Ghat', 'Riverfront ghat', 25.3109, 83.0127],
    ['Bharat Mata Mandir', 'Temple and landmark', 25.3187, 83.01],
  ],
  shillong: [
    ['Ward’s Lake', 'Garden and lake', 25.5726, 91.8851],
    ['Don Bosco Museum', 'Museum', 25.5725, 91.8843],
    ['Shillong Peak', 'Viewpoint', 25.5375, 91.844],
    ['Elephant Falls', 'Waterfall', 25.528, 91.8225],
    ['Umiam Lake', 'Lake and viewpoint', 25.6582, 91.9024],
    ['Laitlum Canyons', 'Scenic viewpoint', 25.4375, 91.9614],
  ],
  goa: [
    ['Fort Aguada', 'Historic fort', 15.492, 73.773],
    ['Calangute Beach', 'Beach', 15.544, 73.755],
    ['Baga Beach', 'Beach', 15.556, 73.751],
    ['Basilica of Bom Jesus', 'Historic basilica', 15.5009, 73.9115],
    ['Se Cathedral', 'Historic cathedral', 15.5038, 73.912],
    ['Chapora Fort', 'Historic fort', 15.6058, 73.7397],
    ['Dudhsagar Falls', 'Waterfall', 15.3144, 74.3145],
  ],
}

const aliases = {
  bangalore: 'bengaluru',
  panaji: 'goa',
  panjim: 'goa',
  cochin: 'kochi',
  ernakulam: 'kochi',
  delhi: 'new delhi',
}

const radians = (degrees) => degrees * Math.PI / 180

function distanceKm(fromLat, fromLon, toLat, toLon) {
  const dLat = radians(toLat - fromLat)
  const dLon = radians(toLon - fromLon)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(fromLat)) * Math.cos(radians(toLat)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function getFamousPlaces(name, admin1, latitude, longitude) {
  const cleanName = String(name || '').trim().toLocaleLowerCase('en-IN')
  const cleanRegion = String(admin1 || '').trim().toLocaleLowerCase('en-IN')
  const key = cleanRegion === 'goa' ? 'goa' : aliases[cleanName] || cleanName
  return (destinations[key] || []).map(([placeName, category, lat, lon], index) => ({
    id: `featured/${key}/${index}`,
    name: placeName,
    kind: 'attraction',
    category,
    distanceKm: Math.round(distanceKm(latitude, longitude, lat, lon) * 10) / 10,
    featured: true,
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${placeName}, India`)}`,
    directions: {
      transit: `https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=${encodeURIComponent(`${placeName}, India`)}&travelmode=transit`,
      driving: `https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=${encodeURIComponent(`${placeName}, India`)}&travelmode=driving`,
      walking: `https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=${encodeURIComponent(`${placeName}, India`)}&travelmode=walking`,
    },
  }))
}
