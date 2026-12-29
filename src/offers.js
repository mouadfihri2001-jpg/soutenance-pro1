// Public checkout destinations only. No payment state is accepted from a URL.
export const paidOffers = [
  { id: 'offre', name: 'Essentiel', price: 19, projects: 5, generations: 60,
    whop: 'https://whop.com/checkout/ch_G1csQFdYPLaxvq7/' },
  { id: 'max', name: 'Signature', price: 29, projects: 20, generations: 150,
    whop: 'https://whop.com/checkout/ch_FWmdEGThWwlFmEl/' }
];

export const checkoutPath = id => '/checkout?offre=' + encodeURIComponent(id);
export function checkoutState(search) {
  const params = new URLSearchParams(search);
  const ids = params.getAll('offre');
  return {
    offer: ids.length === 1 ? paidOffers.find(p => p.id === ids[0]) : undefined,
    returning: params.has('retour')
  };
}
