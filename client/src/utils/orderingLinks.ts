import type { RestaurantDetails } from '@five-star-city/shared';

/**
 * GoF FACTORY — builds the list of ordering/reservation actions for a
 * restaurant from whatever the provider actually supplied. It never invents a
 * link, and callers render an honest "not available" message when the list is
 * empty. Third-party destinations are labeled as such.
 */
export interface OrderingAction {
  key: string;
  label: string;
  href: string;
  /** External web link (opens in a new tab) vs. a tel: link. */
  external: boolean;
  /** True when the destination is a third-party service, shown in the UI. */
  thirdParty: boolean;
}

export function buildOrderingActions(details: RestaurantDetails): OrderingAction[] {
  const actions: OrderingAction[] = [];
  const o = details.ordering ?? {};

  if (o.pickup) {
    actions.push({ key: 'pickup', label: 'Order Pickup', href: o.pickup, external: true, thirdParty: true });
  }
  if (o.delivery) {
    actions.push({ key: 'delivery', label: 'Order Delivery', href: o.delivery, external: true, thirdParty: true });
  }
  if (o.reservation) {
    actions.push({ key: 'reservation', label: 'Reserve a Table', href: o.reservation, external: true, thirdParty: true });
  }
  if (details.menuUrl) {
    actions.push({ key: 'menu', label: 'View Official Menu', href: details.menuUrl, external: true, thirdParty: false });
  }
  if (details.website) {
    actions.push({ key: 'website', label: 'Official Website', href: details.website, external: true, thirdParty: false });
  }
  if (details.phone) {
    actions.push({ key: 'call', label: 'Call Restaurant', href: `tel:${details.phone}`, external: false, thirdParty: false });
  }
  return actions;
}
