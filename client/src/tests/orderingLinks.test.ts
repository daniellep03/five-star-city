import { describe, it, expect } from 'vitest';
import type { RestaurantDetails } from '@five-star-city/shared';
import { buildOrderingActions } from '../utils/orderingLinks';

const base: RestaurantDetails = {
  id: 'aurelia',
  name: 'Aurelia',
  address: '18 Hayes',
  coordinates: { latitude: 37.7, longitude: -122.4 },
  rating: 4.9,
  reviewCount: 1284,
  cuisines: ['Italian'],
  priceLevel: 3,
  photoUrl: null,
  isOpenNow: true,
  distanceMeters: null,
  provider: 'mock',
  phone: '+14155550123',
  website: 'https://aurelia.example',
  menuUrl: 'https://aurelia.example/menu',
  photos: [],
  hours: [],
  reviews: [],
  menu: null,
  popularItems: [],
};

describe('buildOrderingActions (ordering-link factory)', () => {
  it('builds website, menu, and a tel: call action from base fields', () => {
    const actions = buildOrderingActions(base);
    const keys = actions.map((a) => a.key);
    expect(keys).toContain('website');
    expect(keys).toContain('menu');
    expect(keys).toContain('call');
    const call = actions.find((a) => a.key === 'call')!;
    expect(call.href).toBe('tel:+14155550123');
    expect(call.external).toBe(false);
  });

  it('labels third-party pickup/delivery/reservation when provided', () => {
    const actions = buildOrderingActions({
      ...base,
      ordering: { pickup: 'https://order.example/pickup', reservation: 'https://resy.example' },
    });
    const pickup = actions.find((a) => a.key === 'pickup')!;
    expect(pickup.thirdParty).toBe(true);
    expect(pickup.external).toBe(true);
    expect(actions.some((a) => a.key === 'reservation')).toBe(true);
  });

  it('returns an empty list when no ordering data exists (honest fallback)', () => {
    const actions = buildOrderingActions({
      ...base,
      phone: null,
      website: null,
      menuUrl: null,
      ordering: null,
    });
    expect(actions).toHaveLength(0);
  });
});
