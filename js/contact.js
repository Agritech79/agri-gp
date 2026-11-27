/* Agri GP : page Contact.
   La validation, la ligne d'état et l'envoi sont faits par assets/system.js (formulaire du kit).
   Ce script ajoute deux choses :
   1. ?logiciel=troupeau ou ?logiciel=sol (liens des pages logiciel) coche la bonne case ;
   2. tant que [URL D'ENVOI] n'est pas remplacé par une vraie adresse, l'envoi est bloqué et la page le dit
      clairement, sans faux message de confirmation et sans effacer ce qui a été écrit. */
(() => {
  const form = document.querySelector('form.contact__form');
  if (!form) return;

  const params = new URLSearchParams(location.search);
  const wanted = params.get('logiciel');
  const box = { troupeau: '#f-troupeau', sol: '#f-sol' }[wanted];
  if (box) form.querySelector(box).checked = true;
  // arrivée depuis un bouton « Demander un devis » : le message est pré-rempli, modifiable
  const message = form.querySelector('#f-message');
  if (params.get('demande') === 'devis' && message && !message.value) {
    const nom = { troupeau: 'GP Troupeau', sol: 'GP Sol' }[wanted];
    message.value = nom ? `Je souhaite un devis pour ${nom}.` : 'Je souhaite un devis.';
  }

  const endpoint = (form.dataset.endpoint || '').trim();
  const ready = /^https?:\/\//.test(endpoint) || endpoint.startsWith('/');
  if (ready) return;
  form.addEventListener('submit', e => {
    if (!form.checkValidity()) return; // system.js montre les erreurs sous les champs
    e.preventDefault();
    // après system.js, qui vide la ligne d'état avant d'envoyer
    setTimeout(() => {
      const status = form.querySelector('[data-form-status]');
      if (status) status.textContent = 'Envoi impossible pour l’instant : le formulaire n’est pas encore relié à son adresse d’envoi. Votre saisie est conservée.';
      status?.classList.add('is-error');
    }, 0);
  });
})();
