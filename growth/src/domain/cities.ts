// Approximate coordinates for the cities GA4 names most often for Dos Búhos visitors, for the Reservaciones map.
// Keyed by GA4's English city name. A city not listed here is counted in "otras ciudades" instead of placed on the map.
export const CITY_COORDS: Record<string, [number, number]> = {
  'San Miguel de Allende': [20.914, -100.744], 'Santiago de Queretaro': [20.588, -100.389], 'Queretaro': [20.588, -100.389],
  'Mexico City': [19.433, -99.133], 'Leon': [21.125, -101.686], 'Guanajuato': [21.019, -101.257], 'Celaya': [20.523, -100.815],
  'Irapuato': [20.674, -101.348], 'Dolores Hidalgo': [21.157, -100.932], 'San Luis Potosi': [22.157, -100.976],
  'Aguascalientes': [21.882, -102.291], 'Guadalajara': [20.676, -103.347], 'Zapopan': [20.721, -103.392], 'Monterrey': [25.686, -100.316],
  'San Pedro Garza Garcia': [25.657, -100.402], 'Puebla': [19.041, -98.206], 'Toluca': [19.282, -99.655], 'Morelia': [19.706, -101.195],
  'Pachuca': [20.101, -98.759], 'Tijuana': [32.514, -117.038], 'Cancun': [21.161, -86.851], 'Merida': [20.967, -89.592],
  'Oaxaca': [17.073, -96.726], 'Naucalpan de Juarez': [19.479, -99.238], 'Tlalnepantla': [19.540, -99.195], 'Ecatepec': [19.601, -99.050],
  'Cuernavaca': [18.924, -99.221], 'Chihuahua': [28.632, -106.069], 'Hermosillo': [29.073, -110.956], 'Saltillo': [25.438, -100.976],
  'Torreon': [25.544, -103.406], 'Veracruz': [19.173, -96.134], 'Villahermosa': [17.989, -92.928], 'Tampico': [22.233, -97.861],
  'Culiacan': [24.808, -107.394], 'Mazatlan': [23.249, -106.411], 'Puerto Vallarta': [20.653, -105.225], 'Zacatecas': [22.771, -102.583],
  'Austin': [30.267, -97.743], 'San Antonio': [29.424, -98.494], 'Houston': [29.760, -95.370], 'Dallas': [32.777, -96.797],
  'Fort Worth': [32.755, -97.331], 'Los Angeles': [34.052, -118.244], 'San Diego': [32.716, -117.161], 'San Francisco': [37.775, -122.419],
  'Phoenix': [33.448, -112.074], 'Denver': [39.739, -104.990], 'Chicago': [41.878, -87.630], 'New York': [40.713, -74.006],
  'Miami': [25.762, -80.192], 'Atlanta': [33.749, -84.388], 'Seattle': [47.606, -122.332], 'Portland': [45.515, -122.679],
  'Toronto': [43.653, -79.383], 'Vancouver': [49.283, -123.121], 'Montreal': [45.502, -73.567], 'Calgary': [51.045, -114.072],
  'Madrid': [40.417, -3.704], 'London': [51.507, -0.128], 'Singapore': [1.352, 103.820], 'Ashburn': [39.044, -77.487], 'Council Bluffs': [41.262, -95.861],
};
/** Places that are data-centre addresses, not where a person is (bots and cloud browsers). They stay off the map. */
export const DATACENTER_CITIES = new Set(['Ashburn', 'Council Bluffs', 'Singapore', 'Boardman', 'The Dalles', 'Moses Lake']);
