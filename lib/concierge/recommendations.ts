export interface Recommendation {
  id: string;
  name: string;
  type: "restaurant" | "bakery" | "supermarket" | "gym" | "pharmacy" | "attraction";
  cuisine?: string;
  address: string;
  phone?: string;
  location?: {
    lat: number;
    lng: number;
  };
  zenchef?: string;
  thefork?: {
    slug: string;
    id: string;
  };
  specialties?: string[];
  hours?: string;
}

export const recommendations: Recommendation[] = [
  // RESTAURANTS
  {
    id: "1",
    name: "Le Mesturet",
    type: "restaurant",
    cuisine: "français",
    address: "77 rue de Richelieu, 75002 Paris",
    phone: "+33142974068",
    location: {
      lat: 48.8689,
      lng: 2.3371,
    },
    thefork: {
      slug: "le-mesturet",
      id: "r215",
    },
    hours: "Tous les jours 12h-23h (service continu)",
  },
  {
    id: "2",
    name: "Café de la Paix",
    type: "restaurant",
    cuisine: "français",
    address: "5 Place de l'Opéra, 75009 Paris",
    phone: "+33140073636",
    location: {
      lat: 48.8702,
      lng: 2.3312,
    },
    zenchef: "le-cafe-de-la-paix",
    hours: "Tous les jours 8h30-23h30",
  },
  {
    id: "3",
    name: "Restaurant Drouant",
    type: "restaurant",
    cuisine: "français",
    address: "16-18 Place Gaillon, 75002 Paris",
    phone: "+33142651516",
    location: {
      lat: 48.8674,
      lng: 2.3317,
    },
    hours: "Lundi-Vendredi 8h-00h, Samedi-Dimanche 12h-00h",
  },
  {
    id: "4",
    name: "Villa Dondelli",
    type: "restaurant",
    cuisine: "italien",
    address: "1 rue Monsigny, 75002 Paris",
    phone: "+33142961661",
    location: {
      lat: 48.8684,
      lng: 2.3343,
    },
    thefork: {
      slug: "villa-dondelli",
      id: "r39946",
    },
    hours: "Tous les jours 12h-15h et 18h30-23h",
  },
  // BOULANGERIES
  {
    id: "5",
    name: "Eric Kayser Vendôme",
    type: "bakery",
    address: "33 rue Danielle Casanova, 75001 Paris",
    phone: "+33142975929",
    location: {
      lat: 48.8688,
      lng: 2.3310,
    },
  },
  {
    id: "6",
    name: "Le Petit Fournil",
    type: "bakery",
    address: "6 rue Rameau, 75002 Paris",
    location: {
      lat: 48.8695,
      lng: 2.3360,
    },
  },
  {
    id: "7",
    name: "Pains et Gourmandises",
    type: "bakery",
    address: "65 Avenue du Général Leclerc, 75014 Paris",
    location: {
      lat: 48.8299,
      lng: 2.3289,
    },
  },
  // SUPERMARCHÉS
  {
    id: "8",
    name: "MONOPRIX Enghien-les-Bains",
    type: "supermarket",
    address: "46 Rue du Général de Gaulle, 95880 Enghien-les-Bains",
    phone: "+33134127430",
    location: {
      lat: 48.9709,
      lng: 2.3094,
    },
    hours: "Lundi-Samedi 8h30-20h00, Dimanche 9h-19h45",
  },
  {
    id: "9",
    name: "My Auchan Paris Marché Saint-Honoré",
    type: "supermarket",
    address: "20 Place du Marché Saint-Honoré, 75001 Paris",
    location: {
      lat: 48.8680,
      lng: 2.3314,
    },
    hours: "Lundi-Samedi 8h-21h, Dimanche 9h-12h45",
  },
  {
    id: "10",
    name: "Carrefour City Paris Rue du 4 Septembre",
    type: "supermarket",
    address: "15 Rue du 4 Septembre, 75002 Paris",
    phone: "+33142368785",
    location: {
      lat: 48.8699,
      lng: 2.3357,
    },
    hours: "Lundi-Samedi 7h-22h, Dimanche 9h-13h",
  },
  // SALLES DE SPORT
  {
    id: "11",
    name: "R2 Vendôme",
    type: "gym",
    address: "6 Rue Daunou, 75002 Paris",
    location: {
      lat: 48.8695,
      lng: 2.3310,
    },
    specialties: ["CrossFit", "Yoga", "Running", "Hyrox"],
  },
  {
    id: "12",
    name: "L'Usine Saint-Lazare",
    type: "gym",
    address: "1 Cour du Havre, 75008 Paris",
    location: {
      lat: 48.8754,
      lng: 2.3262,
    },
    hours: "Lundi-Vendredi 7h-23h, Samedi-Dimanche 9h-20h",
    specialties: ["Musculation", "Cardio", "Yoga", "Cours collectifs", "Hammam", "Sauna"],
  },
  {
    id: "13",
    name: "Neoness Madeleine",
    type: "gym",
    address: "7 rue de Caumartin, 75009 Paris",
    phone: "+33179353366",
    location: {
      lat: 48.8717,
      lng: 2.3262,
    },
    hours: "Lundi-Vendredi 7h-22h, Samedi 9h-19h, Dimanche 9h-17h",
    specialties: ["Musculation", "Cardio", "Cross-training", "Group Training"],
  },
];

export async function getLocalRecommendations(): Promise<Recommendation[]> {
  return recommendations;
}
