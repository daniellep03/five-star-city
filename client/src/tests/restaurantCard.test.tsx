import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Restaurant } from '@five-star-city/shared';
import { RestaurantCard } from '../components/restaurant/RestaurantCard';

const restaurant: Restaurant = {
  id: 'aurelia',
  name: 'Aurelia',
  address: '18 Hayes Street, San Francisco',
  coordinates: { latitude: 37.78, longitude: -122.41 },
  rating: 4.9,
  reviewCount: 1284,
  cuisines: ['Italian'],
  priceLevel: 3,
  photoUrl: null,
  isOpenNow: true,
  distanceMeters: 640,
  provider: 'mock',
};

describe('RestaurantCard (map ⇄ card selection sync)', () => {
  it('links to the details page', () => {
    const { getByRole } = render(
      <MemoryRouter>
        <RestaurantCard restaurant={restaurant} />
      </MemoryRouter>,
    );
    expect(getByRole('link')).toHaveAttribute('href', '/restaurant/aurelia');
  });

  it('fires onSelect (which drives the shared selection store) on focus', () => {
    const onSelect = vi.fn();
    const { getByRole } = render(
      <MemoryRouter>
        <RestaurantCard restaurant={restaurant} onSelect={onSelect} />
      </MemoryRouter>,
    );
    fireEvent.focus(getByRole('link'));
    expect(onSelect).toHaveBeenCalledWith('aurelia');
  });
});
