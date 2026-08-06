import type { RestaurantProvider } from './RestaurantProvider.js';
import { MockProvider } from './mock/MockProvider.js';
import { YelpProvider } from './yelp/YelpProvider.js';
import { config } from '../config.js';
import { logger } from '../logging/logger.js';

/**
 * ============================================================================
 * GoF PATTERN: FACTORY
 * ============================================================================
 * Creates the correct RestaurantProvider from configuration. Callers ask for
 * "the provider" without knowing or caring which concrete class they get. To
 * add a data source (Google Places, Foursquare), add a case here — no other
 * file changes. The instance is memoized so we build it once (singleton-ish).
 * ============================================================================
 */
let instance: RestaurantProvider | null = null;

function createProvider(): RestaurantProvider {
  switch (config.restaurantProvider) {
    case 'yelp':
      return new YelpProvider(config.restaurantApiKey);
    case 'mock':
    default:
      if (config.restaurantProvider !== 'mock') {
        logger.warn(
          { event: 'provider_fallback', requested: config.restaurantProvider },
          'Unknown RESTAURANT_PROVIDER; falling back to mock.',
        );
      }
      return new MockProvider();
  }
}

export function getProvider(): RestaurantProvider {
  if (!instance) {
    instance = createProvider();
    logger.info({ event: 'provider_selected', provider: instance.name }, 'provider_selected');
  }
  return instance;
}

/** Test helper: reset the memoized provider between test cases. */
export function resetProvider(): void {
  instance = null;
}
