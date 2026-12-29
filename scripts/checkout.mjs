import { INSTAGRAM_URL, WHATSAPP_URL, CONTACT_EMAIL_URL } from '../src/contact.js';
import { paidOffers } from '../src/offers.js';

const tick = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="m6 10 3 3 5-6"/></svg>';
const lock = '<svg width="17" height="18" viewBox="0 0 22 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="10" width="16" height="12" rx="3"/><path d="M6 10V7a5 5 0 0 1 10 0v3M11 14v4"/></svg>';

export function renderCheckout() {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#004d35">
<meta name="robots" content="noindex,follow">
<meta name="referrer" content="no-referrer">
<title>Mon abonnement | Soutenance Pro Academy</title>
<link rel="icon" href="/assets/brand-logo.jpg">
<link rel="stylesheet" href="/assets/checkout.css">
<script type="module" src="/assets/checkout.js"></script>
</head>
<body>
<header><div class="wrap bar">
  <a class="brand" href="/"><img src="/assets/brand-logo.jpg" width="62" height="62" alt="">Soutenance Pro</a>
  <a class="back" href="/tarifs">← Tous les tarifs</a>
</div></header>
<main class="wrap">
<noscript>Active JavaScript pour afficher ton offre ou <a href="${CONTACT_EMAIL_URL}">contacte notre équipe</a>.</noscript>
<div id="order" hidden>
  <p class="eyebrow">Soutenance Pro Academy</p>
  <h1>Ton abonnement</h1>
  <div class="columns">
    <section>
      <fieldset><legend>Choisis ta formule</legend>
      ${paidOffers.map(p => `<label class="option">
        <input type="radio" name="offre" value="${p.id}">
        <span><strong>${p.name}</strong><small>${p.projects} projets · ${p.generations} générations par mois</small></span>
        <span class="rate">${p.price} €<small>/ mois</small></span>
      </label>`).join('')}
      </fieldset>
      <ul>${['9 modules, du plan à la soutenance','Documents enregistrés et modifiables','Exports Word et PowerPoint'].map(line=>`<li>${tick}${line}</li>`).join('')}</ul>
    </section>
    <section class="summary" aria-label="Récapitulatif">
      <div aria-live="polite" aria-atomic="true">
        <p class="eyebrow">Récapitulatif</p>
        <h2 id="plan">Sélectionne une formule</h2>
        <div class="total"><span>Prix mensuel</span><strong id="price">—</strong></div>
      </div>
      <p>Whop prélève le premier paiement aujourd’hui, puis renouvelle l’abonnement tous les 30 jours jusqu’à résiliation. Tu peux le résilier dans Whop.</p>
      <p>Utilise l’adresse e-mail de ton compte Soutenance Pro. <a id="signup" href="/#inscription">Créer un compte</a></p>
      <p class="note"><strong>Activation manuelle</strong><br>Après paiement, demande l’activation sur WhatsApp. Notre équipe vérifiera ton règlement avant d’ouvrir ton accès.</p>
      <a class="cta" id="pay" rel="noreferrer" hidden>${lock}<span>Continuer sur Whop</span> →</a>
      <p class="fine">Le montant final et les éventuelles taxes s’affichent sur Whop avant confirmation.</p>
      <a class="support" href="${WHATSAPP_URL}" rel="noopener noreferrer" target="_blank">Déjà abonné ? Contacter l’équipe</a>
    </section>
  </div>
</div>
<section id="after" class="summary" hidden>
  <p class="eyebrow">Retour de Whop</p><h1>Activer ton accès</h1>
  <p id="chosen"></p>
  <p>Si Whop a confirmé ton paiement, envoie-nous la référence du reçu et l’adresse e-mail de ton compte Soutenance Pro. Notre équipe vérifiera ton paiement avant d’activer la formule.</p>
  <p>Ne communique aucune information bancaire. Si tu n’as pas reçu de confirmation, contacte-nous avant de payer à nouveau.</p>
  <a id="activate" class="cta" rel="noopener noreferrer" target="_blank" href="${WHATSAPP_URL}">Demander l’activation sur WhatsApp ↗</a>
  <p><a href="/#connexion">Ouvrir mon espace</a> · <a href="/#inscription">Créer mon compte</a></p>
</section>
</main>
<footer class="wrap"><a href="/confidentialite">Confidentialité</a><a href="${CONTACT_EMAIL_URL}">Nous écrire</a><a href="${INSTAGRAM_URL}" rel="noopener noreferrer" target="_blank">Instagram ↗</a></footer>
</body></html>`;
}
