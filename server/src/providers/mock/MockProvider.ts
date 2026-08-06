import type { Coordinates, Menu, Restaurant, RestaurantDetails } from '@five-star-city/shared';
import type { ProviderSearchInput, RestaurantProvider } from '../RestaurantProvider.js';
import { haversineMeters } from '../../utils/distance.js';
import { derivePopularPicks } from '../../services/popularPicks.js';
import {
  CITY_COORDS,
  DEFAULT_CENTER,
  MOCK_RESTAURANTS,
  findMockRecord,
  type MockRecord,
} from './mockData.js';

/**
 * MockProvider — a fully working provider backed by clearly-labeled sample data.
 * Lets the whole app run and be demoed with no API key. Adapting a real API
 * (see YelpProvider) means implementing this same interface.
 */
export class MockProvider implements RestaurantProvider {
  readonly name = 'mock';

  async geocodeCity(city: string): Promise<Coordinates | null> {
    return CITY_COORDS[city.trim().toLowerCase()] ?? DEFAULT_CENTER;
  }

  async search(input: ProviderSearchInput): Promise<Restaurant[]> {
    const center = input.center ?? DEFAULT_CENTER;
    const cityLabel = input.params.city ?? 'San Francisco';
    return MOCK_RESTAURANTS.map((record) =>
      this.toSummary(record, center, cityLabel, input.center),
    );
  }

  async getDetails(id: string): Promise<RestaurantDetails | null> {
    const record = findMockRecord(id);
    if (!record) return null;

    const summary = this.toSummary(record, DEFAULT_CENTER, 'San Francisco', null);
    const menu: Menu = {
      categories: record.menu,
      menuUrl: record.menuUrl,
      source: 'sample_demo',
    };

    return {
      ...summary,
      phone: record.phone,
      website: record.website,
      menuUrl: record.menuUrl,
      photos: record.photos,
      hours: record.hours,
      reviews: record.reviews,
      menu,
      popularItems: derivePopularPicks({
        menu: record.menu,
        reviews: record.reviews,
        featured: record.featured,
      }),
    };
  }

  /** Maps an internal MockRecord to the shared Restaurant summary shape. */
  private toSummary(
    record: MockRecord,
    center: Coordinates,
    cityLabel: string,
    distanceOrigin: Coordinates | null,
  ): Restaurant {
    const coordinates: Coordinates = {
      latitude: center.latitude + record.offset[0],
      longitude: center.longitude + record.offset[1],
    };
    return {
      id: record.id,
      name: record.name,
      address: `${record.street}, ${cityLabel}`,
      coordinates,
      rating: record.rating,
      reviewCount: record.reviewCount,
      cuisines: record.cuisines,
      priceLevel: record.priceLevel,
      photoUrl: record.photos[0] ?? null,
      isOpenNow: record.isOpenNow,
      distanceMeters: distanceOrigin ? haversineMeters(distanceOrigin, coordinates) : null,
      provider: this.name,
    };
  }
}
