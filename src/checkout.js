import { paidOffers, checkoutPath, checkoutState } from './offers.js';
import { WHATSAPP_URL } from './contact.js';

const el = id => document.getElementById(id);
const radios = [...document.querySelectorAll('input[name="offre"]')];

function display(offer) {
  for (const radio of radios) radio.checked = radio.value === offer?.id;
  el('plan').textContent = offer?.name || 'Sélectionne une formule';
  el('price').textContent = offer ? offer.price + ' €' : '—';
  el('pay').hidden = !offer;
  if (offer) {
    el('pay').href = offer.whop;
    el('pay').querySelector('span').textContent = 'Continuer sur Whop · ' + offer.price + ' €';
    el('signup').href = '/?offre=' + offer.id + '#inscription';
  } else {
    el('pay').removeAttribute('href');
    el('signup').href = '/#inscription';
  }
}

function render() {
  const { offer, returning } = checkoutState(location.search);
  el('order').hidden = returning;
  el('after').hidden = !returning;
  display(returning ? undefined : offer);
  if (returning) {
    el('chosen').textContent = offer ? 'Formule choisie · ' + offer.name : '';
    const message = 'Bonjour, je souhaite faire vérifier mon paiement Whop pour Soutenance Pro' +
      (offer ? ' (' + offer.name + ')' : '') + '.';
    el('activate').href = WHATSAPP_URL + '?text=' + encodeURIComponent(message);
  }
}

for (const radio of radios) radio.addEventListener('change', () => {
  const offer = paidOffers.find(p => p.id === radio.value);
  if (!offer || checkoutState(location.search).returning) return;
  history.replaceState(null, '', checkoutPath(offer.id));
  display(offer);
});
render();
window.addEventListener('pageshow', render);
window.addEventListener('popstate', render);
