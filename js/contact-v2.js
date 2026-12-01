/* Agri GP, refonte : formulaire de demande de démonstration.
   - pré-remplissage depuis les liens des pages produit (?logiciel=sol|troupeau, &demande=devis) ;
   - vérification dans le navigateur, erreurs sous les champs, focus sur la première ;
   - envoi vers Formspree (data-endpoint) en JSON ; confirmation seulement après une réponse positive ;
   - tant que l'adresse Formspree n'est pas fournie, l'envoi est bloqué et la page le dit, sans rien effacer. */
(() => {
  const form = document.querySelector('[data-formulaire]');
  if (!form) return;
  const statut = form.querySelector('[data-statut]');
  const bouton = form.querySelector('[type="submit"]');
  const endpoint = (form.dataset.endpoint || '').trim();
  const actif = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(endpoint);

  /* pré-remplissage */
  const params = new URLSearchParams(location.search);
  const logiciel = { troupeau: 'GP Troupeau', sol: 'GP Sol' }[params.get('logiciel')];
  if (logiciel) { const c = form.querySelector(`input[name="logiciels"][value="${logiciel}"]`); if (c) c.checked = true; }
  const message = form.querySelector('#f-message');
  if (params.get('demande') === 'devis' && message && !message.value) message.value = logiciel ? `Je souhaite un devis pour ${logiciel}.` : 'Je souhaite un devis.';

  /* vérification */
  const champs = [...form.querySelectorAll('input:not([type="hidden"]):not([name="_gotcha"]), select, textarea')].filter(c => c.type !== 'checkbox');
  const erreurDe = c => document.getElementById(c.getAttribute('aria-describedby')?.split(' ').find(id => id.endsWith('-err')) || '');
  const verifier = c => {
    const err = erreurDe(c);
    const ok = c.checkValidity();
    if (ok) c.removeAttribute('aria-invalid'); else c.setAttribute('aria-invalid', 'true');
    if (err) err.hidden = ok;
    return ok;
  };
  champs.forEach(c => c.addEventListener(c.tagName === 'SELECT' ? 'change' : 'input', () => { if (c.getAttribute('aria-invalid') === 'true') verifier(c); }));
  const dire = (texte, type = '') => { statut.textContent = texte; statut.dataset.type = type; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fautes = champs.filter(c => !verifier(c));
    if (fautes.length) {
      dire(fautes.length === 1 ? '1 champ à corriger.' : `${fautes.length} champs à corriger.`, 'erreur');
      fautes[0].focus();
      return;
    }
    if (!actif) {
      dire('L’envoi en ligne n’est pas encore activé. Votre saisie est conservée : vous pourrez l’envoyer dès son ouverture.', 'erreur');
      return;
    }
    bouton.disabled = true; bouton.setAttribute('aria-busy', 'true');
    const attente = setTimeout(() => dire('Envoi en cours…'), 300);
    try {
      const reponse = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      clearTimeout(attente);
      if (!reponse.ok) {
        const detail = await reponse.json().catch(() => null);
        throw new Error(detail?.errors?.map(x => x.message).join(' ') || String(reponse.status));
      }
      form.reset();
      dire('Votre demande est envoyée. Nous vous recontactons pour fixer la démonstration.', 'ok');
    } catch {
      clearTimeout(attente);
      dire('La demande n’est pas partie : la connexion a échoué. Ce que vous avez écrit est conservé ; réessayez.', 'erreur');
    } finally {
      bouton.disabled = false; bouton.removeAttribute('aria-busy');
    }
  });
})();
