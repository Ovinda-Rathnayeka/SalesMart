export interface DistrictItem {
  name: string;
  cities: string[];
}

export interface ProvinceItem {
  name: string;
  districts: DistrictItem[];
}

export const SL_PROVINCES: ProvinceItem[] = [
  {
    name: 'Western',
    districts: [
      { name: 'Colombo', cities: ['Colombo', 'Dehiwala', 'Mount Lavinia', 'Maharagama', 'Nugegoda', 'Kotte', 'Moratuwa', 'Homagama', 'Piliyandala', 'Kaduwela'] },
      { name: 'Gampaha', cities: ['Gampaha', 'Negombo', 'Kelaniya', 'Wattala', 'Ja-Ela', 'Kadawatha', 'Kiribathgoda', 'Minuwangoda', 'Nittambuwa'] },
      { name: 'Kalutara', cities: ['Kalutara', 'Panadura', 'Horana', 'Beruwala', 'Matugama', 'Aluthgama', 'Bandaragama'] },
    ],
  },
  {
    name: 'Central',
    districts: [
      { name: 'Kandy', cities: ['Kandy', 'Peradeniya', 'Katugastota', 'Gampola', 'Nawalapitiya', 'Kundasale', 'Pilimathalawa'] },
      { name: 'Matale', cities: ['Matale', 'Dambulla', 'Sigiriya', 'Ukuwela', 'Galewela'] },
      { name: 'Nuwara Eliya', cities: ['Nuwara Eliya', 'Hatton', 'Talawakelle', 'Nanu Oya', 'Ginigathena'] },
    ],
  },
  {
    name: 'Southern',
    districts: [
      { name: 'Galle', cities: ['Galle', 'Ambalangoda', 'Hikkaduwa', 'Elpitiya', 'Karapitiya', 'Baddegama'] },
      { name: 'Matara', cities: ['Matara', 'Weligama', 'Akuressa', 'Dikwella', 'Hakmana'] },
      { name: 'Hambantota', cities: ['Hambantota', 'Tangalle', 'Tissamaharama', 'Ambalantota', 'Beliatta'] },
    ],
  },
  {
    name: 'North Western',
    districts: [
      { name: 'Kurunegala', cities: ['Kurunegala', 'Kuliyapitiya', 'Narammala', 'Pannala', 'Wariyapola', 'Mawathagama'] },
      { name: 'Puttalam', cities: ['Puttalam', 'Chilaw', 'Wennappuwa', 'Marawila', 'Nattandiya', 'Dankotuwa'] },
    ],
  },
  {
    name: 'Sabaragamuwa',
    districts: [
      { name: 'Ratnapura', cities: ['Ratnapura', 'Embilipitiya', 'Balangoda', 'Pelmadulla', 'Eheliyagoda'] },
      { name: 'Kegalle', cities: ['Kegalle', 'Mawanella', 'Warakapola', 'Rambukkana', 'Ruwanwella'] },
    ],
  },
  {
    name: 'Uva',
    districts: [
      { name: 'Badulla', cities: ['Badulla', 'Bandarawela', 'Haputale', 'Welimada', 'Mahiyanganaya'] },
      { name: 'Monaragala', cities: ['Monaragala', 'Wellawaya', 'Bibile', 'Kataragama', 'Buttala'] },
    ],
  },
  {
    name: 'North Central',
    districts: [
      { name: 'Anuradhapura', cities: ['Anuradhapura', 'Kekirawa', 'Tambuttegama', 'Medawachchiya', 'Nochchiyagama'] },
      { name: 'Polonnaruwa', cities: ['Polonnaruwa', 'Kaduruwela', 'Hingurakgoda', 'Medirigiriya'] },
    ],
  },
  {
    name: 'Eastern',
    districts: [
      { name: 'Batticaloa', cities: ['Batticaloa', 'Kattankudy', 'Eravur', 'Valachchenai'] },
      { name: 'Ampara', cities: ['Ampara', 'Kalmunai', 'Akkaraipattu', 'Sainthamaruthu', 'Dehiattakandiya'] },
      { name: 'Trincomalee', cities: ['Trincomalee', 'Kinniya', 'Kantale', 'Mutur'] },
    ],
  },
  {
    name: 'Northern',
    districts: [
      { name: 'Jaffna', cities: ['Jaffna', 'Chavakachcheri', 'Point Pedro', 'Nallur', 'Chunnakam'] },
      { name: 'Kilinochchi', cities: ['Kilinochchi', 'Pallai', 'Poonakary'] },
      { name: 'Mannar', cities: ['Mannar', 'Murunkan', 'Nanattan'] },
      { name: 'Vavuniya', cities: ['Vavuniya', 'Cheddikulam', 'Nedunkeni'] },
      { name: 'Mullaitivu', cities: ['Mullaitivu', 'Puthukkudiyiruppu', 'Oddusuddan'] },
    ],
  },
];

