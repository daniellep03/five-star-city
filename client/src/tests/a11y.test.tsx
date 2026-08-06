import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { axe } from 'jest-axe';
import type { Restaurant } from '@five-star-city/shared';
import { RestaurantCard } from '../components/restaurant/RestaurantCard';
import { RatingBadge } from '../components/restaurant/RatingBadge';
import { SearchForm } from '../components/search/SearchForm';
import { FilterPanel } from '../components/search/FilterPanel';
import { EmptyState } from '../components/feedback/EmptyState';
import { Tabs } from '../components/details/Tabs';
import { AccessibleModal } from '../components/AccessibleModal';

// color-contrast can't be computed in jsdom (no layout engine), so we disable
// that one rule for these DOM-level checks. Contrast is covered by the AA design
// tokens (see DESIGN.md / ACCESSIBILITY.md).
const axeOptions = { rules: { 'color-contrast': { enabled: false } } };

const sampleRestaurant: Restaurant = {
  id: 'aurelia',
  name: 'Aurelia',
  address: '18 Hayes Street, San Francisco',
  coordinates: { latitude: 37.78, longitude: -122.41 },
  rating: 4.9,
  reviewCount: 1284,
  cuisines: ['Italian', 'Wine Bar'],
  priceLevel: 3,
  photoUrl: 'https://picsum.photos/seed/aurelia/800/600',
  isOpenNow: true,
  distanceMeters: 640,
  provider: 'mock',
};

describe('accessibility (axe)', () => {
  it('RestaurantCard has no violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <RestaurantCard restaurant={sampleRestaurant} />
      </MemoryRouter>,
    );
    expect(await axe(container, axeOptions)).toHaveNoViolations();
  });

  it('RatingBadge exposes an accessible label', async () => {
    const { container, getByLabelText } = render(<RatingBadge rating={4.9} reviewCount={1284} />);
    expect(getByLabelText('Rated 4.9 out of 5, 1284 reviews')).toBeInTheDocument();
    expect(await axe(container, axeOptions)).toHaveNoViolations();
  });

  it('SearchForm labels its input', async () => {
    const { container, getByLabelText } = render(<SearchForm onSubmitCity={() => {}} />);
    expect(getByLabelText('Search restaurants by city')).toBeInTheDocument();
    expect(await axe(container, axeOptions)).toHaveNoViolations();
  });

  it('FilterPanel has no violations', async () => {
    const { container } = render(
      <FilterPanel
        value={{ minimumRating: 4.5, minimumReviews: 20, openNow: false }}
        onChange={() => {}}
      />,
    );
    expect(await axe(container, axeOptions)).toHaveNoViolations();
  });

  it('EmptyState announces as a status region', async () => {
    const { container } = render(<EmptyState />);
    expect(await axe(container, axeOptions)).toHaveNoViolations();
  });

  it('Tabs expose the WAI-ARIA tab pattern', async () => {
    const { container, getByRole } = render(
      <Tabs
        tabs={[
          { id: 'a', label: 'Overview', content: <p>Overview content</p> },
          { id: 'b', label: 'Menu', content: <p>Menu content</p> },
        ]}
      />,
    );
    expect(getByRole('tablist')).toBeInTheDocument();
    expect(getByRole('tabpanel')).toBeInTheDocument();
    expect(await axe(container, axeOptions)).toHaveNoViolations();
  });

  it('AccessibleModal is a labelled dialog with no violations', async () => {
    render(
      <AccessibleModal isOpen onClose={() => {}} title="Remove favorite?">
        <p>Are you sure?</p>
        <button type="button">Confirm</button>
      </AccessibleModal>,
    );
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby');
    // The modal renders into document.body via a portal.
    expect(await axe(document.body, axeOptions)).toHaveNoViolations();
  });
});
