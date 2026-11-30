const destinationGuides = {
  mumbai: {
    hotels: [
      { name: 'The Taj Mahal Palace', area: 'Colaba', url: 'https://www.tajhotels.com/en-in/hotels/taj-mahal-palace-mumbai' },
      { name: 'The Oberoi, Mumbai', area: 'Nariman Point', url: 'https://www.oberoihotels.com/hotels-in-mumbai/' },
    ],
    foods: [
      { name: 'Vada pav', note: 'Spiced potato fritter tucked into a soft pav.' },
      { name: 'Pav bhaji', note: 'Buttery bread with a richly spiced vegetable mash.' },
      { name: 'Bhel puri', note: 'A tangy, crunchy street snack.' },
    ],
  },
  'new delhi': {
    hotels: [
      { name: 'The Oberoi, New Delhi', area: 'Dr. Zakir Hussain Marg', url: 'https://www.oberoihotels.com/hotels-in-delhi/' },
      { name: 'ITC Maurya', area: 'Diplomatic Enclave', url: 'https://www.marriott.com/en-us/hotels/dellc-itc-maurya-a-luxury-collection-hotel-new-delhi/overview/' },
    ],
    foods: [
      { name: 'Chole bhature', note: 'Spiced chickpeas served with fried bread.' },
      { name: 'Stuffed parathas', note: 'Try the old-city versions with chutney and pickle.' },
      { name: 'Chaat', note: 'Tangy, savoury snacks found across the city.' },
    ],
  },
  jaipur: {
    hotels: [
      { name: 'Rambagh Palace', area: 'Bhawani Singh Road', url: 'https://www.tajhotels.com/en-in/hotels/rambagh-palace-jaipur' },
      { name: 'The Oberoi Rajvilas', area: 'Goner Road', url: 'https://www.oberoihotels.com/hotels-in-jaipur-rajvilas-resort/' },
    ],
    foods: [
      { name: 'Dal baati churma', note: 'A classic Rajasthani lentil, baked wheat and sweet dish.' },
      { name: 'Ghewar', note: 'A Jaipur-favourite festive sweet.' },
      { name: 'Laal maas', note: 'A richly spiced Rajasthani meat curry.' },
    ],
  },
  bengaluru: {
    hotels: [
      { name: 'JW Marriott Hotel Bengaluru', area: 'Vittal Mallya Road', url: 'https://www.marriott.com/en-us/hotels/blrjw-jw-marriott-hotel-bengaluru/overview/' },
      { name: 'The Ritz-Carlton, Bangalore', area: 'Residency Road', url: 'https://www.ritzcarlton.com/en/hotels/blrzr-the-ritz-carlton-bangalore/overview/' },
    ],
    foods: [
      { name: 'Bisi bele bath', note: 'A warm rice, lentil and vegetable dish.' },
      { name: 'Masala dosa', note: 'Crisp dosa with spiced potato filling.' },
      { name: 'Filter coffee', note: 'A local favourite to finish breakfast.' },
    ],
  },
  kochi: {
    hotels: [
      { name: 'Taj Malabar Resort & Spa', area: 'Willingdon Island', url: 'https://www.tajhotels.com/en-in/hotels/taj-malabar-cochin' },
      { name: 'Grand Hyatt Kochi Bolgatty', area: 'Bolgatty Island', url: 'https://www.hyatt.com/grand-hyatt/en-US/cokgh-grand-hyatt-kochi-bolgatty' },
    ],
    foods: [
      { name: 'Appam with stew', note: 'Soft rice pancakes served with a gently spiced stew.' },
      { name: 'Karimeen pollichathu', note: 'Pearl spot fish roasted with Kerala spices.' },
      { name: 'Kerala sadya', note: 'A traditional vegetarian feast served on a banana leaf.' },
    ],
  },
  manali: {
    hotels: [
      { name: 'ManuAllaya Resort', area: 'Aleo, Manali', url: 'https://www.manuallaya.com/' },
      { name: 'Span Resort & Spa', area: 'Kullu–Manali', url: 'https://spanresorts.com/' },
    ],
    foods: [
      { name: 'Siddu', note: 'A steamed Himachali bread, often served with ghee.' },
      { name: 'Dham', note: 'A celebratory Himachali meal with rice, lentils and local sides.' },
      { name: 'Trout', note: 'A local river fish, commonly served grilled or pan-fried.' },
    ],
  },
  varanasi: {
    hotels: [
      { name: 'Taj Ganges, Varanasi', area: 'Nadesar Grounds', url: 'https://www.tajhotels.com/en-in/hotels/taj-ganges-varanasi' },
      { name: 'Taj Nadesar Palace', area: 'Nadesar Grounds', url: 'https://www.tajhotels.com/en-in/hotels/taj-nadesar-palace-varanasi' },
    ],
    foods: [
      { name: 'Kachori sabzi', note: 'A popular breakfast of crisp kachori with spiced potato curry.' },
      { name: 'Tamatar chaat', note: 'A tangy, warming Banarasi street snack.' },
      { name: 'Malaiyyo', note: 'A light saffron-flavoured winter dessert.' },
    ],
  },
  shillong: {
    hotels: [
      { name: 'Vivanta Meghalaya, Shillong', area: 'Police Bazar', url: 'https://www.vivantahotels.com/en-in/destination/hotels-in-meghalaya' },
      { name: 'Courtyard by Marriott Shillong', area: 'Police Bazar', url: 'https://www.marriott.com/en-us/hotels/shlcy-courtyard-shillong/overview/' },
    ],
    foods: [
      { name: 'Jadoh', note: 'Khasi rice cooked with meat and local spices.' },
      { name: 'Dohneiiong', note: 'Pork cooked with black sesame.' },
      { name: 'Dohkhleh', note: 'A Khasi pork salad with ginger and onion.' },
    ],
  },
}

const regionalFoods = {
  Maharashtra: [
    { name: 'Vada pav', note: 'Spiced potato fritter tucked into a soft pav.' },
    { name: 'Misal pav', note: 'A spicy sprout curry topped with crunchy farsan.' },
    { name: 'Puran poli', note: 'A sweet flatbread filled with lentils and jaggery.' },
  ],
  Delhi: destinationGuides['new delhi'].foods,
  Rajasthan: destinationGuides.jaipur.foods,
  Karnataka: destinationGuides.bengaluru.foods,
  Kerala: destinationGuides.kochi.foods,
  'Himachal Pradesh': destinationGuides.manali.foods,
  'Uttar Pradesh': destinationGuides.varanasi.foods,
  Meghalaya: destinationGuides.shillong.foods,
}

export function getDestinationGuide(place) {
  const key = String(place?.name || '').trim().toLocaleLowerCase('en-IN')
  const curated = destinationGuides[key]
  return {
    hotels: curated?.hotels || [],
    foods: curated?.foods || regionalFoods[place?.admin1] || [],
    isCurated: Boolean(curated),
  }
}

export function hotelSearchUrl(place) {
  const query = place?.name === 'Your location'
    ? `5 star hotels near ${place.latitude},${place.longitude}`
    : `5 star hotels in ${place?.name || ''} ${place?.admin1 || ''}`
  return `https://www.google.com/maps/search/${encodeURIComponent(query)}`
}
