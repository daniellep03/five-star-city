import type {
  Coordinates,
  MenuCategory,
  OpeningHours,
  PriceLevel,
  Review,
} from '@five-star-city/shared';

/**
 * Clearly-labeled SAMPLE restaurant data for development and for running with no
 * API key. None of this represents a real business; menus, prices, and reviews
 * are fictional and are surfaced in the UI with a "Sample data (demo)" label.
 */

export interface MockRecord {
  id: string;
  name: string;
  cuisines: string[];
  priceLevel: PriceLevel | null;
  rating: number;
  reviewCount: number;
  isOpenNow: boolean;
  /** Small lat/lng offset applied to the search center so pins spread out. */
  offset: [number, number];
  street: string;
  phone: string;
  website: string;
  menuUrl: string | null;
  photos: string[];
  hours: OpeningHours[];
  menu: MenuCategory[];
  reviews: Review[];
  /** Restaurant-provided featured item names (fallback for Popular Picks). */
  featured: string[];
}

const img = (seed: string): string => `https://picsum.photos/seed/${seed}/800/600`;

/** Mon–Fri 11:00–22:00, Sat–Sun 10:00–23:00. */
function standardHours(): OpeningHours[] {
  return [0, 1, 2, 3, 4, 5, 6].map((day) => {
    const weekend = day === 0 || day === 6;
    return { day, opens: weekend ? '10:00' : '11:00', closes: weekend ? '23:00' : '22:00' };
  });
}

const review = (
  id: string,
  author: string,
  rating: number,
  text: string,
  date: string,
): Review => ({
  id,
  author,
  rating,
  text,
  date,
  source: 'Sample data (demo)',
  sourceUrl: null,
});

/** City name (lowercased) → center coordinates. Unknown cities fall back to SF. */
export const CITY_COORDS: Record<string, Coordinates> = {
  'san francisco': { latitude: 37.7749, longitude: -122.4194 },
  'new york': { latitude: 40.7128, longitude: -74.006 },
  'los angeles': { latitude: 34.0522, longitude: -118.2437 },
  chicago: { latitude: 41.8781, longitude: -87.6298 },
  austin: { latitude: 30.2672, longitude: -97.7431 },
  seattle: { latitude: 47.6062, longitude: -122.3321 },
  portland: { latitude: 45.5152, longitude: -122.6784 },
  miami: { latitude: 25.7617, longitude: -80.1918 },
};

export const DEFAULT_CENTER: Coordinates = CITY_COORDS['san francisco'];

export const MOCK_RESTAURANTS: MockRecord[] = [
  {
    id: 'aurelia',
    name: 'Aurelia',
    cuisines: ['Italian', 'Wine Bar'],
    priceLevel: 3,
    rating: 4.9,
    reviewCount: 1284,
    isOpenNow: true,
    offset: [0.004, 0.006],
    street: '18 Hayes Street',
    phone: '+1 415-555-0110',
    website: 'https://example.com/aurelia',
    menuUrl: 'https://example.com/aurelia/menu',
    photos: [img('aurelia1'), img('aurelia2'), img('aurelia3')],
    hours: standardHours(),
    menu: [
      {
        name: 'Primi',
        items: [
          {
            id: 'a1',
            name: 'Tagliatelle al Ragù',
            description: 'Slow-braised beef, hand-cut pasta',
            price: 26,
            dietaryTags: [],
          },
          {
            id: 'a2',
            name: 'Cacio e Pepe',
            description: 'Pecorino, black pepper, bucatini',
            price: 22,
            dietaryTags: ['vegetarian'],
          },
          {
            id: 'a3',
            name: 'Wild Mushroom Risotto',
            description: 'Porcini, taleggio, thyme',
            price: 24,
            dietaryTags: ['vegetarian', 'gluten-free'],
          },
        ],
      },
      {
        name: 'Dolci',
        items: [
          {
            id: 'a4',
            name: 'Tiramisù',
            description: 'Espresso-soaked, mascarpone',
            price: 12,
            dietaryTags: ['vegetarian'],
          },
          {
            id: 'a5',
            name: 'Olive Oil Cake',
            description: 'Citrus, crème fraîche',
            price: 11,
            dietaryTags: ['vegetarian'],
          },
        ],
      },
    ],
    reviews: [
      review(
        'ar1',
        'Mara L.',
        5,
        'The Tagliatelle al Ragù was unforgettable and the Tiramisù was the best I have had.',
        '2026-07-20',
      ),
      review(
        'ar2',
        'Devin P.',
        5,
        'Cacio e Pepe done right. The Tagliatelle al Ragù is a must order.',
        '2026-07-11',
      ),
      review('ar3', 'Anonymous', 4, 'Lovely wine list. The Tiramisù stole the show.', '2026-06-28'),
    ],
    featured: ['Tagliatelle al Ragù', 'Wild Mushroom Risotto'],
  },
  {
    id: 'kaiseki-yuu',
    name: 'Kaiseki Yuu',
    cuisines: ['Japanese', 'Omakase'],
    priceLevel: 4,
    rating: 5.0,
    reviewCount: 612,
    isOpenNow: false,
    offset: [-0.005, 0.003],
    street: '540 Sutter Street',
    phone: '+1 415-555-0134',
    website: 'https://example.com/kaiseki-yuu',
    menuUrl: null,
    photos: [img('kaiseki1'), img('kaiseki2')],
    hours: standardHours(),
    menu: [
      {
        name: 'Omakase',
        items: [
          {
            id: 'k1',
            name: 'Chef’s Nigiri Course',
            description: '12 seasonal pieces',
            price: 145,
            dietaryTags: [],
          },
          {
            id: 'k2',
            name: 'Toro Tartare',
            description: 'Bluefin, wasabi, nori',
            price: 38,
            dietaryTags: [],
          },
          {
            id: 'k3',
            name: 'Chawanmushi',
            description: 'Silken egg custard, dashi',
            price: 18,
            dietaryTags: ['gluten-free'],
          },
        ],
      },
    ],
    reviews: [
      review(
        'kr1',
        'Sophie R.',
        5,
        'The Toro Tartare melts. Chef’s Nigiri Course is worth every penny.',
        '2026-07-25',
      ),
      review(
        'kr2',
        'James K.',
        5,
        'Impeccable. The Toro Tartare and Chawanmushi were highlights.',
        '2026-07-05',
      ),
    ],
    featured: ['Chef’s Nigiri Course'],
  },
  {
    id: 'saffron-sage',
    name: 'Saffron & Sage',
    cuisines: ['Indian', 'Vegetarian-Friendly'],
    priceLevel: 2,
    rating: 4.7,
    reviewCount: 940,
    isOpenNow: true,
    offset: [0.006, -0.004],
    street: '221 Valencia Street',
    phone: '+1 415-555-0177',
    website: 'https://example.com/saffron-sage',
    menuUrl: 'https://example.com/saffron-sage/menu',
    photos: [img('saffron1'), img('saffron2')],
    hours: standardHours(),
    menu: [
      {
        name: 'Mains',
        items: [
          {
            id: 's1',
            name: 'Butter Chicken',
            description: 'Tomato, fenugreek, cream',
            price: 19,
            dietaryTags: ['gluten-free'],
          },
          {
            id: 's2',
            name: 'Paneer Tikka Masala',
            description: 'Grilled paneer, spiced gravy',
            price: 17,
            dietaryTags: ['vegetarian', 'spicy'],
          },
          {
            id: 's3',
            name: 'Chana Masala',
            description: 'Chickpeas, ginger, cumin',
            price: 15,
            dietaryTags: ['vegan', 'spicy'],
          },
        ],
      },
      {
        name: 'Breads',
        items: [
          {
            id: 's4',
            name: 'Garlic Naan',
            description: 'Clay-oven baked',
            price: 5,
            dietaryTags: ['vegetarian'],
          },
        ],
      },
    ],
    reviews: [
      review(
        'sr1',
        'Priya N.',
        5,
        'Butter Chicken is legendary and the Garlic Naan is pillowy.',
        '2026-07-18',
      ),
      review(
        'sr2',
        'Tom H.',
        4,
        'Great Paneer Tikka Masala. Butter Chicken is the standout.',
        '2026-07-02',
      ),
      review('sr3', 'Anonymous', 5, 'Chana Masala for the vegans — excellent.', '2026-06-30'),
    ],
    featured: ['Butter Chicken', 'Paneer Tikka Masala'],
  },
  {
    id: 'harbor-vine',
    name: 'Harbor & Vine',
    cuisines: ['Seafood', 'New American'],
    priceLevel: 3,
    rating: 4.9,
    reviewCount: 1730,
    isOpenNow: true,
    offset: [-0.003, -0.006],
    street: 'Pier 3, The Embarcadero',
    phone: '+1 415-555-0198',
    website: 'https://example.com/harbor-vine',
    menuUrl: 'https://example.com/harbor-vine/menu',
    photos: [img('harbor1'), img('harbor2'), img('harbor3')],
    hours: standardHours(),
    menu: [
      {
        name: 'Raw Bar',
        items: [
          {
            id: 'h1',
            name: 'Oysters (Half Dozen)',
            description: 'Daily selection, mignonette',
            price: 21,
            dietaryTags: ['gluten-free'],
          },
          {
            id: 'h2',
            name: 'Tuna Crudo',
            description: 'Citrus, chili oil',
            price: 19,
            dietaryTags: ['gluten-free', 'spicy'],
          },
        ],
      },
      {
        name: 'Plates',
        items: [
          {
            id: 'h3',
            name: 'Cioppino',
            description: 'Dungeness crab, clams, sourdough',
            price: 34,
            dietaryTags: [],
          },
          {
            id: 'h4',
            name: 'Grilled Branzino',
            description: 'Whole fish, salsa verde',
            price: 32,
            dietaryTags: ['gluten-free'],
          },
        ],
      },
    ],
    reviews: [
      review(
        'hr1',
        'Elena V.',
        5,
        'The Cioppino is the best in the city. Oysters were pristine.',
        '2026-07-22',
      ),
      review('hr2', 'Marcus D.', 5, 'Tuna Crudo and Cioppino — order both.', '2026-07-09'),
      review('hr3', 'Anonymous', 4, 'Grilled Branzino cooked perfectly.', '2026-06-25'),
    ],
    featured: ['Cioppino'],
  },
  {
    id: 'panaderia-luz',
    name: 'Panadería Luz',
    cuisines: ['Bakery', 'Café'],
    priceLevel: 1,
    rating: 4.6,
    reviewCount: 388,
    isOpenNow: true,
    offset: [0.002, 0.002],
    street: '77 24th Street',
    phone: '+1 415-555-0142',
    website: 'https://example.com/panaderia-luz',
    menuUrl: null,
    photos: [img('panaderia1'), img('panaderia2')],
    hours: standardHours(),
    menu: [
      {
        name: 'Bakery',
        items: [
          {
            id: 'p1',
            name: 'Concha',
            description: 'Sweet bread, vanilla crust',
            price: 4,
            dietaryTags: ['vegetarian'],
          },
          {
            id: 'p2',
            name: 'Guava Empanada',
            description: 'Flaky, house guava jam',
            price: 5,
            dietaryTags: ['vegetarian'],
          },
          {
            id: 'p3',
            name: 'Cortado',
            description: 'Double espresso, steamed milk',
            price: 4,
            dietaryTags: ['vegetarian', 'gluten-free'],
          },
        ],
      },
    ],
    reviews: [
      review(
        'pr1',
        'Rosa M.',
        5,
        'The Concha and a Cortado every morning. Perfection.',
        '2026-07-15',
      ),
      review('pr2', 'Anonymous', 4, 'Guava Empanada is flaky and not too sweet.', '2026-07-01'),
    ],
    featured: ['Concha', 'Guava Empanada'],
  },
  {
    id: 'little-ember',
    name: 'Little Ember',
    cuisines: ['Korean', 'BBQ'],
    priceLevel: 2,
    rating: 5.0,
    reviewCount: 12, // Intentionally < 20: filtered out by the default minimumReviews.
    isOpenNow: true,
    offset: [0.001, -0.002],
    street: '9 Clement Street',
    phone: '+1 415-555-0155',
    website: 'https://example.com/little-ember',
    menuUrl: null,
    photos: [img('ember1')],
    hours: standardHours(),
    menu: [
      {
        name: 'Grill',
        items: [
          {
            id: 'e1',
            name: 'Galbi Short Rib',
            description: 'Marinated, tableside grill',
            price: 28,
            dietaryTags: [],
          },
          {
            id: 'e2',
            name: 'Kimchi Stew',
            description: 'Pork, tofu, scallion',
            price: 16,
            dietaryTags: ['spicy'],
          },
        ],
      },
    ],
    reviews: [
      review('er1', 'Anonymous', 5, 'Galbi Short Rib was incredible. New favorite.', '2026-07-27'),
    ],
    featured: ['Galbi Short Rib'],
  },
  {
    id: 'cafe-mistral',
    name: 'Café Mistral',
    cuisines: ['French', 'Café'],
    priceLevel: 2,
    rating: 4.3, // Intentionally < 4.5: filtered out by the default minimumRating.
    reviewCount: 560,
    isOpenNow: false,
    offset: [-0.006, 0.005],
    street: '312 Belden Place',
    phone: '+1 415-555-0166',
    website: 'https://example.com/cafe-mistral',
    menuUrl: 'https://example.com/cafe-mistral/menu',
    photos: [img('mistral1'), img('mistral2')],
    hours: standardHours(),
    menu: [
      {
        name: 'Brunch',
        items: [
          {
            id: 'm1',
            name: 'Croque Madame',
            description: 'Ham, gruyère, fried egg',
            price: 18,
            dietaryTags: [],
          },
          {
            id: 'm2',
            name: 'Ratatouille',
            description: 'Provençal vegetables',
            price: 16,
            dietaryTags: ['vegan', 'gluten-free'],
          },
        ],
      },
    ],
    reviews: [
      review(
        'mr1',
        'Anonymous',
        4,
        'The Croque Madame is solid but service can lag.',
        '2026-07-10',
      ),
      review('mr2', 'Ben C.', 4, 'Nice Ratatouille, a bit pricey.', '2026-06-20'),
    ],
    featured: ['Croque Madame'],
  },
];

export function findMockRecord(id: string): MockRecord | undefined {
  return MOCK_RESTAURANTS.find((r) => r.id === id);
}
