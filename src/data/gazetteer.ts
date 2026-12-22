/**
 * Geographic reference data — ports, chokepoints and air hubs.
 *
 * Phase 1 rule (Section 9 of the spec): never invent coordinates. Every entry
 * here is a well-known published reference position. Ambiguous place names are
 * NOT guessed at extraction time; they are flagged for human location review.
 *
 * Countries are NOT duplicated here: they are derived at runtime from the
 * world polygons file (public/countries-50m.geojson) which carries ISO codes.
 */

import type { GazetteerEntry } from '../types';

export const GAZETTEER: GazetteerEntry[] = [
  /* -------------------- Mediterranean & Middle East ---------------------- */
  { id: 'EGPSD', name: 'Port Said', aliases: ['portsaid', 'port said port'], kind: 'port', country: 'EG', code: 'EGPSD', latitude: 31.26, longitude: 32.3 },
  { id: 'EGSOK', name: 'Ain Sokhna', aliases: ['sokhna'], kind: 'port', country: 'EG', code: 'EGSOK', latitude: 29.62, longitude: 32.35 },
  { id: 'EGDMA', name: 'Damietta', kind: 'port', country: 'EG', code: 'EGDMA', latitude: 31.42, longitude: 31.82 },
  { id: 'EGALY', name: 'Alexandria', aliases: ['el iskandariyah'], kind: 'port', country: 'EG', code: 'EGALY', latitude: 31.2, longitude: 29.89 },
  { id: 'SDPZU', name: 'Port Sudan', kind: 'port', country: 'SD', code: 'SDPZU', latitude: 19.62, longitude: 37.23 },
  { id: 'JOAQB', name: 'Aqaba', kind: 'port', country: 'JO', code: 'JOAQB', latitude: 29.53, longitude: 34.98 },
  { id: 'SAJED', name: 'Jeddah', kind: 'port', country: 'SA', code: 'SAJED', latitude: 21.49, longitude: 39.18 },
  { id: 'SADAM', name: 'Dammam (King Abdulaziz Port)', aliases: ['king abdulaziz port', 'damman'], kind: 'port', country: 'SA', code: 'SADAM', latitude: 26.42, longitude: 50.1 },
  { id: 'OMSLL', name: 'Salalah', kind: 'port', country: 'OM', code: 'OMSLL', latitude: 16.94, longitude: 54.0 },
  { id: 'YEADN', name: 'Aden', kind: 'port', country: 'YE', code: 'YEADN', latitude: 12.79, longitude: 45.03 },
  { id: 'AEJEA', name: 'Jebel Ali', kind: 'port', country: 'AE', code: 'AEJEA', latitude: 25.01, longitude: 55.06 },
  { id: 'QADOH', name: 'Doha (Hamad Port)', aliases: ['hamad port'], kind: 'port', country: 'QA', code: 'QADOH', latitude: 25.29, longitude: 51.53 },
  { id: 'KWKWI', name: 'Shuwaikh (Kuwait)', aliases: ['kuwait port', 'shuwaikh'], kind: 'port', country: 'KW', code: 'KWKWI', latitude: 29.37, longitude: 47.98 },
  { id: 'IRBND', name: 'Bandar Abbas', aliases: ['shahid rajaee', 'shahid rajai'], kind: 'port', country: 'IR', code: 'IRBND', latitude: 27.19, longitude: 56.28 },
  { id: 'TRMER', name: 'Mersin', kind: 'port', country: 'TR', code: 'TRMER', latitude: 36.8, longitude: 34.63 },
  { id: 'TRAMB', name: 'Ambarli (Istanbul)', aliases: ['istanbul port', 'kumport'], kind: 'port', country: 'TR', code: 'TRAMB', latitude: 40.97, longitude: 28.68 },
  { id: 'TRIZM', name: 'Izmir', kind: 'port', country: 'TR', code: 'TRIZM', latitude: 38.42, longitude: 27.13 },
  { id: 'GRPIR', name: 'Piraeus', kind: 'port', country: 'GR', code: 'GRPIR', latitude: 37.94, longitude: 23.65 },
  { id: 'ITGOA', name: 'Genoa', aliases: ['genova'], kind: 'port', country: 'IT', code: 'ITGOA', latitude: 44.41, longitude: 8.93 },
  { id: 'ITTRI', name: 'Trieste', kind: 'port', country: 'IT', code: 'ITTRI', latitude: 45.65, longitude: 13.77 },
  { id: 'MTMLA', name: 'Marsaxlokk (Malta)', aliases: ['malta freeport', 'valletta'], kind: 'port', country: 'MT', code: 'MTMLA', latitude: 35.84, longitude: 14.55 },
  { id: 'ESALG', name: 'Algeciras', kind: 'port', country: 'ES', code: 'ESALG', latitude: 36.13, longitude: -5.45 },
  { id: 'ESVLC', name: 'Valencia', kind: 'port', country: 'ES', code: 'ESVLC', latitude: 39.47, longitude: -0.38 },
  { id: 'ESBCN', name: 'Barcelona', kind: 'port', country: 'ES', code: 'ESBCN', latitude: 41.36, longitude: 2.17 },
  { id: 'MAPTM', name: 'Tanger Med', aliases: ['tangier med'], kind: 'port', country: 'MA', code: 'MAPTM', latitude: 35.89, longitude: -5.5 },
  { id: 'MACAS', name: 'Casablanca', kind: 'port', country: 'MA', code: 'MACAS', latitude: 33.6, longitude: -7.62 },
  { id: 'DZALG', name: 'Algiers', aliases: ['alger'], kind: 'port', country: 'DZ', code: 'DZALG', latitude: 36.76, longitude: 3.07 },
  { id: 'LBBEY', name: 'Beirut', kind: 'port', country: 'LB', code: 'LBBEY', latitude: 33.91, longitude: 35.52 },
  { id: 'LYTIP', name: 'Tripoli (Libya)', aliases: ['tripoli libya'], kind: 'port', country: 'LY', code: 'LYTIP', latitude: 32.9, longitude: 13.19 },
  { id: 'ROCND', name: 'Constanta', kind: 'port', country: 'RO', code: 'ROCND', latitude: 44.26, longitude: 28.65 },
  { id: 'UAODS', name: 'Odessa', aliases: ['odesa'], kind: 'port', country: 'UA', code: 'UAODS', latitude: 46.48, longitude: 30.73 },
  { id: 'RUNVS', name: 'Novorossiysk', kind: 'port', country: 'RU', code: 'RUNVS', latitude: 44.72, longitude: 37.78 },
  { id: 'RULED', name: 'St Petersburg', aliases: ['saint petersburg', 'leningrad'], kind: 'port', country: 'RU', code: 'RULED', latitude: 59.93, longitude: 30.36 },

  /* ------------------------------ Asia ----------------------------------- */
  { id: 'CNSHA', name: 'Shanghai', kind: 'port', country: 'CN', code: 'CNSHA', latitude: 31.23, longitude: 121.47 },
  { id: 'CNNGB', name: 'Ningbo', aliases: ['ningbo-zhoushan'], kind: 'port', country: 'CN', code: 'CNNGB', latitude: 29.87, longitude: 121.55 },
  { id: 'CNTAO', name: 'Qingdao', aliases: ['qingdao port', 'qianwan'], kind: 'port', country: 'CN', code: 'CNTAO', latitude: 36.07, longitude: 120.38 },
  { id: 'CNTJN', name: 'Tianjin', aliases: ['tianjin xingang', 'xingang'], kind: 'port', country: 'CN', code: 'CNTJN', latitude: 38.98, longitude: 117.78 },
  { id: 'CNDLC', name: 'Dalian', kind: 'port', country: 'CN', code: 'CNDLC', latitude: 38.92, longitude: 121.6 },
  { id: 'CNYTN', name: 'Yantian (Shenzhen)', aliases: ['yantian', 'shenzhen', 'shekou'], kind: 'port', country: 'CN', code: 'CNYTN', latitude: 22.59, longitude: 114.28 },
  { id: 'CNNSA', name: 'Nansha (Guangzhou)', aliases: ['guangzhou', 'nansha'], kind: 'port', country: 'CN', code: 'CNNSA', latitude: 22.77, longitude: 113.53 },
  { id: 'HKHKG', name: 'Hong Kong', kind: 'port', country: 'HK', code: 'HKHKG', latitude: 22.3, longitude: 114.17 },
  { id: 'TWKHH', name: 'Kaohsiung', kind: 'port', country: 'TW', code: 'TWKHH', latitude: 22.61, longitude: 120.28 },
  { id: 'KRPUS', name: 'Busan', aliases: ['pusan', 'busan port'], kind: 'port', country: 'KR', code: 'KRPUS', latitude: 35.1, longitude: 129.04 },
  { id: 'KRINC', name: 'Incheon', kind: 'port', country: 'KR', code: 'KRINC', latitude: 37.46, longitude: 126.6 },
  { id: 'JPTYO', name: 'Tokyo', kind: 'port', country: 'JP', code: 'JPTYO', latitude: 35.62, longitude: 139.78 },
  { id: 'JPYOK', name: 'Yokohama', kind: 'port', country: 'JP', code: 'JPYOK', latitude: 35.44, longitude: 139.64 },
  { id: 'JPNGO', name: 'Nagoya', kind: 'port', country: 'JP', code: 'JPNGO', latitude: 35.18, longitude: 136.94 },
  { id: 'JPKOB', name: 'Kobe / Osaka', aliases: ['kobe', 'osaka', 'sakai'], kind: 'port', country: 'JP', code: 'JPKOB', latitude: 34.66, longitude: 135.2 },
  { id: 'JP-YOSHIKAWA', name: 'Yoshikawa (Saitama)', aliases: ['yoshikawa', 'yoshikawa-shi'], kind: 'city', country: 'JP', latitude: 35.895, longitude: 139.856 },
  { id: 'VNSGN', name: 'Ho Chi Minh City', aliases: ['saigon', 'cat lai'], kind: 'port', country: 'VN', code: 'VNSGN', latitude: 10.76, longitude: 106.66 },
  { id: 'VNHPH', name: 'Haiphong', aliases: ['hai phong'], kind: 'port', country: 'VN', code: 'VNHPH', latitude: 20.85, longitude: 106.68 },
  { id: 'THLCH', name: 'Laem Chabang (Bangkok)', aliases: ['bangkok', 'laem chabang', 'bangkok port'], kind: 'port', country: 'TH', code: 'THLCH', latitude: 13.08, longitude: 100.89 },
  { id: 'PHMNL', name: 'Manila', kind: 'port', country: 'PH', code: 'PHMNL', latitude: 14.6, longitude: 120.97 },
  { id: 'IDJKT', name: 'Tanjung Priok (Jakarta)', aliases: ['jakarta', 'tanjung priok'], kind: 'port', country: 'ID', code: 'IDJKT', latitude: -6.1, longitude: 106.88 },
  { id: 'IDTPP', name: 'Tanjung Perak (Surabaya)', aliases: ['surabaya'], kind: 'port', country: 'ID', code: 'IDTPP', latitude: -7.24, longitude: 112.74 },
  { id: 'LKCMB', name: 'Colombo', kind: 'port', country: 'LK', code: 'LKCMB', latitude: 6.94, longitude: 79.85 },
  { id: 'INMAA', name: 'Chennai', aliases: ['madras'], kind: 'port', country: 'IN', code: 'INMAA', latitude: 13.08, longitude: 80.29 },
  { id: 'INNSA', name: 'Nhava Sheva (JNPT)', aliases: ['nhava sheva', 'jnpt', 'mumbai', 'bombay'], kind: 'port', country: 'IN', code: 'INNSA', latitude: 18.95, longitude: 72.95 },
  { id: 'INMUN', name: 'Mundra', kind: 'port', country: 'IN', code: 'INMUN', latitude: 22.84, longitude: 69.72 },
  { id: 'INHAC', name: 'Haldia (Kolkata)', aliases: ['kolkata', 'calcutta', 'haldia'], kind: 'port', country: 'IN', code: 'INHAC', latitude: 22.03, longitude: 88.11 },
  { id: 'PKKHI', name: 'Karachi', aliases: ['karachi port', 'kpt'], kind: 'port', country: 'PK', code: 'PKKHI', latitude: 24.84, longitude: 67.01 },
  { id: 'MYPKG', name: 'Port Klang', aliases: ['klang', 'westport'], kind: 'port', country: 'MY', code: 'MYPKG', latitude: 3.0, longitude: 101.39 },
  { id: 'MYTPP', name: 'Tanjung Pelepas', kind: 'port', country: 'MY', code: 'MYTPP', latitude: 1.36, longitude: 103.55 },
  { id: 'SGSIN', name: 'Singapore', aliases: ['sgp'], kind: 'port', country: 'SG', code: 'SGSIN', latitude: 1.29, longitude: 103.85 },
  { id: 'BDCGP', name: 'Chattogram', aliases: ['chittagong', 'chattogram port'], kind: 'port', country: 'BD', code: 'BDCGP', latitude: 22.33, longitude: 91.82 },
  { id: 'BDDAC', name: 'Dhaka', kind: 'city', country: 'BD', latitude: 23.81, longitude: 90.41 },
  { id: 'MMRGN', name: 'Yangon', aliases: ['rangoon'], kind: 'port', country: 'MM', code: 'MMRGN', latitude: 16.77, longitude: 96.16 },

  /* ---------------------------- Europe ----------------------------------- */
  { id: 'NLRTM', name: 'Rotterdam', kind: 'port', country: 'NL', code: 'NLRTM', latitude: 51.92, longitude: 4.48 },
  { id: 'BEANR', name: 'Antwerp', aliases: ['antwerpen'], kind: 'port', country: 'BE', code: 'BEANR', latitude: 51.26, longitude: 4.4 },
  { id: 'BEZEE', name: 'Zeebrugge', kind: 'port', country: 'BE', code: 'BEZEE', latitude: 51.34, longitude: 3.2 },
  { id: 'DEHAM', name: 'Hamburg', kind: 'port', country: 'DE', code: 'DEHAM', latitude: 53.55, longitude: 9.99 },
  { id: 'DEBRV', name: 'Bremerhaven', kind: 'port', country: 'DE', code: 'DEBRV', latitude: 53.55, longitude: 8.58 },
  { id: 'FRLHV', name: 'Le Havre', kind: 'port', country: 'FR', code: 'FRLHV', latitude: 49.49, longitude: 0.13 },
  { id: 'FRMRS', name: 'Marseille (Fos)', aliases: ['marseille', 'fos-sur-mer', 'fos'], kind: 'port', country: 'FR', code: 'FRMRS', latitude: 43.3, longitude: 5.37 },
  { id: 'GBFXT', name: 'Felixstowe', kind: 'port', country: 'GB', code: 'GBFXT', latitude: 51.96, longitude: 1.35 },
  { id: 'GBSOU', name: 'Southampton', kind: 'port', country: 'GB', code: 'GBSOU', latitude: 50.9, longitude: -1.41 },
  { id: 'GBLIV', name: 'Liverpool', kind: 'port', country: 'GB', code: 'GBLIV', latitude: 53.41, longitude: -3.0 },
  { id: 'GBLON', name: 'London Gateway', aliases: ['london', 'tilbury'], kind: 'port', country: 'GB', code: 'GBLON', latitude: 51.45, longitude: 0.43 },
  { id: 'IEDUB', name: 'Dublin', kind: 'port', country: 'IE', code: 'IEDUB', latitude: 53.34, longitude: -6.19 },
  { id: 'SEGOT', name: 'Gothenburg', aliases: ['goteborg'], kind: 'port', country: 'SE', code: 'SEGOT', latitude: 57.71, longitude: 11.97 },
  { id: 'NOOSL', name: 'Oslo', kind: 'port', country: 'NO', code: 'NOOSL', latitude: 59.91, longitude: 10.75 },
  { id: 'DKCPH', name: 'Copenhagen', aliases: ['kobenhavn'], kind: 'port', country: 'DK', code: 'DKCPH', latitude: 55.68, longitude: 12.58 },
  { id: 'FIHEL', name: 'Helsinki', kind: 'port', country: 'FI', code: 'FIHEL', latitude: 60.15, longitude: 24.96 },
  { id: 'PLGDY', name: 'Gdansk', aliases: ['gdynia', 'dansk'], kind: 'port', country: 'PL', code: 'PLGDY', latitude: 54.4, longitude: 18.65 },
  { id: 'LTKLJ', name: 'Klaipeda', kind: 'port', country: 'LT', code: 'LTKLJ', latitude: 55.71, longitude: 21.13 },
  { id: 'LVRIX', name: 'Riga', kind: 'port', country: 'LV', code: 'LVRIX', latitude: 56.95, longitude: 24.09 },
  { id: 'SIKOP', name: 'Koper', kind: 'port', country: 'SI', code: 'SIKOP', latitude: 45.57, longitude: 13.73 },
  { id: 'HRRIJ', name: 'Rijeka', kind: 'port', country: 'HR', code: 'HRRIJ', latitude: 45.32, longitude: 14.45 },

  /* -------------------------- Americas ----------------------------------- */
  { id: 'CAHAL', name: 'Halifax', kind: 'port', country: 'CA', code: 'CAHAL', latitude: 44.65, longitude: -63.57 },
  { id: 'CAMTR', name: 'Montreal', aliases: ['montreal port'], kind: 'port', country: 'CA', code: 'CAMTR', latitude: 45.5, longitude: -73.55 },
  { id: 'CAVAN', name: 'Vancouver', kind: 'port', country: 'CA', code: 'CAVAN', latitude: 49.28, longitude: -123.11 },
  { id: 'USNYC', name: 'New York', aliases: ['new york port', 'ny nj', 'nynj'], kind: 'port', country: 'US', code: 'USNYC', latitude: 40.71, longitude: -74.01 },
  { id: 'USORF', name: 'Norfolk', kind: 'port', country: 'US', code: 'USORF', latitude: 36.85, longitude: -76.29 },
  { id: 'USSAV', name: 'Savannah', kind: 'port', country: 'US', code: 'USSAV', latitude: 32.08, longitude: -81.09 },
  { id: 'USCHS', name: 'Charleston', kind: 'port', country: 'US', code: 'USCHS', latitude: 32.78, longitude: -79.93 },
  { id: 'USMIA', name: 'Miami', kind: 'port', country: 'US', code: 'USMIA', latitude: 25.77, longitude: -80.19 },
  { id: 'USHOU', name: 'Houston', aliases: ['galveston', 'houston port'], kind: 'port', country: 'US', code: 'USHOU', latitude: 29.74, longitude: -95.29 },
  { id: 'USMSY', name: 'New Orleans', kind: 'port', country: 'US', code: 'USMSY', latitude: 29.94, longitude: -90.06 },
  { id: 'USLAX', name: 'Los Angeles', aliases: ['la port'], kind: 'port', country: 'US', code: 'USLAX', latitude: 33.74, longitude: -118.27 },
  { id: 'USLGB', name: 'Long Beach', kind: 'port', country: 'US', code: 'USLGB', latitude: 33.77, longitude: -118.19 },
  { id: 'USOAK', name: 'Oakland', kind: 'port', country: 'US', code: 'USOAK', latitude: 37.8, longitude: -122.28 },
  { id: 'US-LOGAN', name: 'Logan, Utah', aliases: ['logan', 'logan utah'], kind: 'city', country: 'US', latitude: 41.737, longitude: -111.834 },
  { id: 'USSEA', name: 'Seattle', aliases: ['tacoma', 'seattle-tacoma'], kind: 'port', country: 'US', code: 'USSEA', latitude: 47.26, longitude: -122.36 },
  { id: 'MXZLO', name: 'Manzanillo (MX)', aliases: ['manzanillo mexico'], kind: 'port', country: 'MX', code: 'MXZLO', latitude: 19.05, longitude: -104.32 },
  { id: 'MXLZC', name: 'Lazaro Cardenas', kind: 'port', country: 'MX', code: 'MXLZC', latitude: 17.94, longitude: -102.16 },
  { id: 'MXVER', name: 'Veracruz', kind: 'port', country: 'MX', code: 'MXVER', latitude: 19.17, longitude: -96.13 },
  { id: 'COCTG', name: 'Cartagena (CO)', aliases: ['cartagena colombia'], kind: 'port', country: 'CO', code: 'COCTG', latitude: 10.42, longitude: -75.53 },
  { id: 'COBUN', name: 'Buenaventura', kind: 'port', country: 'CO', code: 'COBUN', latitude: 3.9, longitude: -77.08 },
  { id: 'PECLL', name: 'Callao', kind: 'port', country: 'PE', code: 'PECLL', latitude: -12.05, longitude: -77.13 },
  { id: 'ECGYE', name: 'Guayaquil', kind: 'port', country: 'EC', code: 'ECGYE', latitude: -2.23, longitude: -79.87 },
  { id: 'CLVAP', name: 'Valparaiso', aliases: ['valparaiso port', 'san antonio'], kind: 'port', country: 'CL', code: 'CLVAP', latitude: -33.03, longitude: -71.62 },
  { id: 'BRSSZ', name: 'Santos', kind: 'port', country: 'BR', code: 'BRSSZ', latitude: -23.96, longitude: -46.33 },
  { id: 'BRPNG', name: 'Paranagua', kind: 'port', country: 'BR', code: 'BRPNG', latitude: -25.52, longitude: -48.31 },
  { id: 'ARBUE', name: 'Buenos Aires', kind: 'port', country: 'AR', code: 'ARBUE', latitude: -34.6, longitude: -58.38 },
  { id: 'UYMVD', name: 'Montevideo', kind: 'port', country: 'UY', code: 'UYMVD', latitude: -34.88, longitude: -56.21 },
  { id: 'PAPTY', name: 'Panama City (Balboa)', aliases: ['balboa', 'colon', 'cristobal'], kind: 'port', country: 'PA', code: 'PAPTY', latitude: 8.93, longitude: -79.56 },

  /* ------------------------- Africa (west/south) --------------------------- */
  { id: 'SNDKR', name: 'Dakar', kind: 'port', country: 'SN', code: 'SNDKR', latitude: 14.67, longitude: -17.43 },
  { id: 'CIABJ', name: 'Abidjan', aliases: ['port bouet', 'vre'], kind: 'port', country: 'CI', code: 'CIABJ', latitude: 5.25, longitude: -4.0 },
  { id: 'GHTEM', name: 'Tema', kind: 'port', country: 'GH', code: 'GHTEM', latitude: 5.63, longitude: 0.01 },
  { id: 'NGLAG', name: 'Lagos (Apapa)', aliases: ['apapa', 'tin can island', 'lagos'], kind: 'port', country: 'NG', code: 'NGLAG', latitude: 6.42, longitude: 3.38 },
  { id: 'CGPNR', name: 'Pointe Noire', kind: 'port', country: 'CG', code: 'CGPNR', latitude: -4.78, longitude: 11.84 },
  { id: 'NAWVB', name: 'Walvis Bay', kind: 'port', country: 'NA', code: 'NAWVB', latitude: -22.95, longitude: 14.42 },
  { id: 'ZACPT', name: 'Cape Town', kind: 'port', country: 'ZA', code: 'ZACPT', latitude: -33.91, longitude: 18.44 },
  { id: 'ZADUR', name: 'Durban', kind: 'port', country: 'ZA', code: 'ZADUR', latitude: -29.87, longitude: 31.02 },
  { id: 'ZANGQ', name: 'Ngqura (Coega)', aliases: ['ngqura', 'coega'], kind: 'port', country: 'ZA', code: 'ZANGQ', latitude: -33.8, longitude: 25.68 },
  { id: 'MZBEB', name: 'Beira', kind: 'port', country: 'MZ', code: 'MZBEB', latitude: -19.83, longitude: 34.85 },
  { id: 'KEMBA', name: 'Mombasa', kind: 'port', country: 'KE', code: 'KEMBA', latitude: -4.04, longitude: 39.66 },
  { id: 'TZDAR', name: 'Dar es Salaam', kind: 'port', country: 'TZ', code: 'TZDAR', latitude: -6.82, longitude: 39.29 },

  /* --------------------------- Oceania ------------------------------------ */
  { id: 'AUSYD', name: 'Sydney (Port Botany)', aliases: ['port botany', 'sydney'], kind: 'port', country: 'AU', code: 'AUSYD', latitude: -33.96, longitude: 151.22 },
  { id: 'AUMEL', name: 'Melbourne', kind: 'port', country: 'AU', code: 'AUMEL', latitude: -37.83, longitude: 144.94 },
  { id: 'AUBRB', name: 'Brisbane', kind: 'port', country: 'AU', code: 'AUBRB', latitude: -27.47, longitude: 153.02 },
  { id: 'AUFRE', name: 'Fremantle', aliases: ['perth'], kind: 'port', country: 'AU', code: 'AUFRE', latitude: -32.06, longitude: 115.74 },
  { id: 'NZAKL', name: 'Auckland', kind: 'port', country: 'NZ', code: 'NZAKL', latitude: -36.85, longitude: 174.76 },

  /* ------------------ Maritime chokepoints / alert anchors ------------------ */
  { id: 'CHOKE-HORMUZ', name: 'Strait of Hormuz', aliases: ['hormuz'], kind: 'chokepoint', latitude: 26.57, longitude: 56.25 },
  { id: 'CHOKE-BAB', name: 'Bab el-Mandeb Strait', aliases: ['bab el-mandeb', 'bab al-mandab', 'bab el mandeb'], kind: 'chokepoint', latitude: 12.58, longitude: 43.33 },
  { id: 'CHOKE-SUEZ', name: 'Suez Canal', aliases: ['suez'], kind: 'chokepoint', latitude: 30.53, longitude: 32.35 },
  { id: 'CHOKE-PANAMA', name: 'Panama Canal', aliases: ['panama canal'], kind: 'chokepoint', latitude: 9.08, longitude: -79.68 },
  { id: 'CHOKE-MALACCA', name: 'Strait of Malacca', aliases: ['malacca'], kind: 'chokepoint', latitude: 2.5, longitude: 101.3 },
  { id: 'CHOKE-BOSPHORUS', name: 'Bosphorus Strait', aliases: ['bosporus', 'istanbul strait', 'bosphorus'], kind: 'chokepoint', latitude: 41.12, longitude: 29.05 },
  { id: 'CHOKE-DARDANELLES', name: 'Dardanelles Strait', aliases: ['dardanelles', 'canakkale'], kind: 'chokepoint', latitude: 40.15, longitude: 26.4 },
  { id: 'CHOKE-GIBRALTAR', name: 'Strait of Gibraltar', aliases: ['gibraltar'], kind: 'chokepoint', latitude: 36.03, longitude: -5.35 },
  { id: 'CHOKE-GREATBELT', name: 'Danish Straits (Great Belt)', aliases: ['great belt', 'danish straits'], kind: 'chokepoint', latitude: 55.75, longitude: 11.0 },
  { id: 'CHOKE-CAPETOWN', name: 'Cape of Good Hope', aliases: ['cape of good hope', 'good hope'], kind: 'chokepoint', latitude: -34.36, longitude: 18.47 },
  { id: 'CHOKE-TAIWAN', name: 'Taiwan Strait', aliases: ['taiwan strait'], kind: 'chokepoint', latitude: 24.5, longitude: 119.5 },
  { id: 'CHOKE-SUNDA', name: 'Sunda Strait', aliases: ['sunda strait', 'sunda'], kind: 'chokepoint', latitude: -5.9, longitude: 105.9 },

  /* --------------------------- Air hubs ------------------------------------ */
  { id: 'AIR-CAI', name: 'Cairo International Airport', aliases: ['cairo airport', 'cairo intl'], kind: 'hub', country: 'EG', latitude: 30.11, longitude: 31.41 },
  { id: 'AIR-FRA', name: 'Frankfurt Airport', aliases: ['frankfurt airport', 'frankfurt intl'], kind: 'hub', country: 'DE', latitude: 50.03, longitude: 8.56 },
  { id: 'AIR-LGG', name: 'Liege Airport', aliases: ['liege airport'], kind: 'hub', country: 'BE', latitude: 50.63, longitude: 5.44 },
  { id: 'AIR-AMS', name: 'Amsterdam Schiphol', aliases: ['schiphol', 'amsterdam airport'], kind: 'hub', country: 'NL', latitude: 52.31, longitude: 4.76 },
  { id: 'AIR-DXB', name: 'Dubai International Airport', aliases: ['dubai airport', 'dubai intl'], kind: 'hub', country: 'AE', latitude: 25.25, longitude: 55.36 },
  { id: 'AIR-DWC', name: 'Al Maktoum (Dubai World Central)', aliases: ['al maktoum', 'dwc'], kind: 'hub', country: 'AE', latitude: 24.9, longitude: 55.16 },
  { id: 'AIR-DOH', name: 'Doha Hamad International', aliases: ['hamad international', 'doha airport'], kind: 'hub', country: 'QA', latitude: 25.27, longitude: 51.61 },
  { id: 'AIR-IST', name: 'Istanbul Airport', aliases: ['istanbul airport', 'ist'], kind: 'hub', country: 'TR', latitude: 41.26, longitude: 28.74 },
  { id: 'AIR-HKG', name: 'Hong Kong International Airport', aliases: ['hong kong airport', 'hkg'], kind: 'hub', country: 'HK', latitude: 22.31, longitude: 113.91 },
  { id: 'AIR-ICN', name: 'Incheon International Airport', aliases: ['incheon', 'icn'], kind: 'hub', country: 'KR', latitude: 37.46, longitude: 126.44 },
  { id: 'AIR-SIN', name: 'Singapore Changi', aliases: ['changi', 'changi airport'], kind: 'hub', country: 'SG', latitude: 1.36, longitude: 103.99 },
  { id: 'AIR-YUL', name: 'Montreal Trudeau', aliases: ['trudeau', 'yul', 'montreal airport'], kind: 'hub', country: 'CA', latitude: 45.47, longitude: -73.74 },
  { id: 'AIR-JFK', name: 'New York JFK', aliases: ['jfk', 'new york airport'], kind: 'hub', country: 'US', latitude: 40.64, longitude: -73.78 },
  { id: 'AIR-ORD', name: 'Chicago OHare', aliases: ["o'hare", 'chicago airport', 'ord'], kind: 'hub', country: 'US', latitude: 41.97, longitude: -87.9 },
  { id: 'AIR-LUX', name: 'Luxembourg Airport', aliases: ['lux airport'], kind: 'hub', country: 'LU', latitude: 49.63, longitude: 6.21 },
  { id: 'AIR-DSS', name: 'Dakar Blaise Diagne International Airport', aliases: ['dakar airport', 'blaise diagne', 'dss'], kind: 'hub', country: 'SN', latitude: 14.67, longitude: -17.07 },
];

/* Country alias shortcuts used when resolving country mentions in text. */
export const COUNTRY_ALIASES: Record<string, string> = {
  usa: 'US', 'united states': 'US', 'united states of america': 'US', america: 'US',
  uk: 'GB', 'united kingdom': 'GB', britain: 'GB', 'great britain': 'GB', england: 'GB',
  uae: 'AE', 'united arab emirates': 'AE',
  holland: 'NL', netherlands: 'NL', 'the netherlands': 'NL',
  'pr china': 'CN', 'people\'s republic of china': 'CN', china: 'CN',
  egypt: 'EG', 'arab republic of egypt': 'EG',
  korea: 'KR', 'south korea': 'KR', 'republic of korea': 'KR',
  'saudi arabia': 'SA', ksa: 'SA', kingdom: 'SA',
  russia: 'RU', 'russian federation': 'RU',
  turkey: 'TR', turkiye: 'TR',
  vietnam: 'VN', 'viet nam': 'VN',
  bangladesh: 'BD', bd: 'BD',
  india: 'IN',
  japan: 'JP',
  germany: 'DE', deutschland: 'DE',
  france: 'FR',
  spain: 'ES',
  italy: 'IT',
  canada: 'CA',
  mexico: 'MX',
  brazil: 'BR', brasil: 'BR',
  argentina: 'AR',
  australia: 'AU',
  'new zealand': 'NZ',
  senegal: 'SN',
  singapore: 'SG',
  malaysia: 'MY',
  indonesia: 'ID',
  thailand: 'TH',
  philippines: 'PH',
  pakistan: 'PK',
  'sri lanka': 'LK',
  'south africa': 'ZA',
  nigeria: 'NG',
  kenya: 'KE',
  morocco: 'MA',
  tunisia: 'TN',
  algeria: 'DZ',
  libya: 'LY',
  jordan: 'JO',
  israel: 'IL',
  lebanon: 'LB',
  syria: 'SY',
  iran: 'IR',
  iraq: 'IQ',
  kuwait: 'KW',
  qatar: 'QA',
  oman: 'OM',
  bahrain: 'BH',
  yemen: 'YE',
  sudan: 'SD',
  ethiopia: 'ET',
  djibouti: 'DJ',
  belgium: 'BE',
  sweden: 'SE',
  norway: 'NO',
  denmark: 'DK',
  finland: 'FI',
  poland: 'PL',
  greece: 'GR',
  portugal: 'PT',
  ireland: 'IE',
  switzerland: 'CH',
  austria: 'AT',
  chile: 'CL',
  peru: 'PE',
  colombia: 'CO',
  ecuador: 'EC',
  uruguay: 'UY',
  panama: 'PA',
  'saudi': 'SA',
};

/** Known carrier names used by the extractor (Section 8 field detection). */
export const SEA_CARRIERS = [
  'Maersk', 'MSC (Mediterranean Shipping Company)', 'CMA CGM', 'COSCO', 'Hapag-Lloyd',
  'Evergreen', 'ONE (Ocean Network Express)', 'HMM', 'Yang Ming', 'ZIM', 'PIL (Pacific International Lines)',
  'Wan Hai', 'KMTC', 'Sinokor', 'IRISL', 'OOCL', 'APL', 'Sealand', 'Hamburg Sud', 'Eimskip',
  'Arkas', 'Tarros', 'MSC', 'CMACGM', 'Hapag Lloyd',
];

export const AIR_CARRIERS = [
  'Emirates SkyCargo', 'Qatar Airways Cargo', 'Turkish Cargo', 'Lufthansa Cargo', 'EVA Air Cargo',
  'Cathay Cargo', 'China Airlines Cargo', 'Korean Air Cargo', 'Cargolux', 'AirBridgeCargo',
  'Ethiopian Cargo', 'EgyptAir Cargo', 'Kenya Airways Cargo', 'Saudia Cargo', 'Royal Jordanian Cargo',
  'IAG Cargo', 'AF-KLM Cargo', 'ANA Cargo', 'Singapore Airlines Cargo', 'Asiana Cargo',
];

/** Normalise a place mention for gazetteer lookup. */
export function normalizePlaceName(s: string): string {
  return s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
}

/** Look up gazetteer entries by name / alias / code. */
export function findGazetteer(query: string): GazetteerEntry[] {
  const q = normalizePlaceName(query);
  if (!q) return [];
  const hits = GAZETTEER.filter(
    (g) =>
      normalizePlaceName(g.name) === q ||
      g.code?.toLowerCase() === q ||
      g.id.toLowerCase() === q ||
      (g.aliases || []).some((a) => normalizePlaceName(a) === q)
  );
  if (hits.length) return hits;
  // Partial containment as a secondary, weaker signal
  return GAZETTEER.filter(
    (g) =>
      normalizePlaceName(g.name).includes(q) ||
      (g.aliases || []).some((a) => normalizePlaceName(a).includes(q))
  );
}

export const GAZETTEER_BY_ID: Record<string, GazetteerEntry> = Object.fromEntries(
  GAZETTEER.map((g) => [g.id, g])
);
