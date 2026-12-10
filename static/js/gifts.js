(() => {
  const grid = document.querySelector('.wedding-gifts-grid');
  const dialog = document.querySelector('.wedding-gift-dialog');
  if (!grid || !(dialog instanceof HTMLDialogElement)) return;

  const formatEuro = (amount) => new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);

  let contributions = {};
  let activeGift = null;

  const getCollected = (gift) => {
    const entry = contributions[gift.id];
    const collected = Number(entry?.amount ?? entry);
    return Number.isFinite(collected) && collected > 0 ? collected : 0;
  };

  const getProgress = (gift) => {
    const collected = getCollected(gift);
    const percentage = gift.cost > 0
      ? Math.min(100, Math.round(collected / gift.cost * 100))
      : 0;
    return {
      percentage,
      label: gift.cost > 0
        ? `${formatEuro(collected)} raccolti su ${formatEuro(gift.cost)}`
        : `${formatEuro(collected)} raccolti`,
    };
  };

  const isComplete = (gift) => gift.cost > 0 && getCollected(gift) >= gift.cost;

  const openGift = (gift) => {
    if (isComplete(gift)) return;
    activeGift = gift;
    dialog.querySelector('.wedding-gift-dialog-image').src = gift.image;
    dialog.querySelector('.wedding-gift-dialog-image').alt = gift.title;
    dialog.querySelector('#gift-dialog-title').textContent = gift.title;
    dialog.querySelector('.wedding-gift-dialog-cost').textContent =
      gift.cost > 0 ? `Costo indicativo: ${formatEuro(gift.cost)}` : 'Costo da indicare';
    const progress = getProgress(gift);
    dialog.querySelector('.wedding-gift-progress-bar').style.width = `${progress.percentage}%`;
    dialog.querySelector('.wedding-gift-progress-label').textContent = progress.label;
    dialog.querySelector('#gift-name').value = '';
    dialog.querySelector('#gift-amount').value = '';
    dialog.querySelector('#gift-wish').value = '';
    const status = dialog.querySelector('.wedding-gift-form-status');
    status.textContent = '';
    status.classList.remove('wedding-gift-form-status-success');
    dialog.showModal();
  };

  const apiUrl = String(window.RSVP_API_URL || '').replace(/\/$/, '');

  const renderGifts = (gifts) => {
    grid.replaceChildren();
    gifts.forEach((gift) => {
      const progress = getProgress(gift);
      const card = document.createElement('article');
      card.className = 'wedding-gift-card';
      if (isComplete(gift)) card.classList.add('wedding-gift-card-complete');
      card.innerHTML = `
        <button class="wedding-gift-card-image" type="button" aria-label="Apri ${gift.title}" ${isComplete(gift) ? 'disabled' : ''}>
          <img src="${gift.image}" alt="${gift.title}" loading="lazy">
        </button>
        <div class="wedding-gift-card-copy">
          <h3>${gift.title}</h3>
          <p class="wedding-gift-card-cost">${gift.cost > 0 ? `Costo ${formatEuro(gift.cost)}` : 'Costo da indicare'}</p>
          <div class="wedding-gift-progress-track"><span class="wedding-gift-progress-bar" style="width:${progress.percentage}%"></span></div>
          <p class="wedding-gift-progress-label">${progress.label}</p>
          <button class="wedding-button gift-open-button" type="button" ${isComplete(gift) ? 'disabled' : ''}>${isComplete(gift) ? 'Raggiunto' : 'Vedi oggetto'} <span aria-hidden="true">${isComplete(gift) ? '✓' : '↗'}</span></button>
        </div>`;
      card.querySelectorAll('.wedding-gift-card-image, .gift-open-button')
        .forEach((button) => button.addEventListener('click', () => openGift(gift)));
      grid.appendChild(card);
    });
  };

  fetch('static/data/gifts.json?v=20261210')
    .then((response) => {
      if (!response.ok) throw new Error('Lista nozze non disponibile');
      return response.json();
    })
    .then(renderGifts)
    .catch(() => {
    grid.innerHTML = '<p>La lista regalo sarà disponibile a breve.</p>';
    });

  if (apiUrl) {
    fetch(`${apiUrl}/gifts`)
      .then((response) => response.ok ? response.json() : {})
      .then((giftData) => {
        contributions = giftData.contributions || {};
        fetch('static/data/gifts.json?v=20261210')
          .then((response) => response.ok ? response.json() : [])
          .then(renderGifts)
          .catch(() => {});
      })
      .catch(() => {});
  }

  dialog.querySelector('.wedding-gift-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  document.querySelector('.wedding-iban-copy')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText(button.dataset.copyIban);
      button.querySelector(':scope > span').textContent = 'Copiato';
    } catch {
      button.querySelector(':scope > span').textContent = button.dataset.copyIban;
    }
  });

  dialog.querySelector('.wedding-gift-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!activeGift) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const amount = Number(formData.get('amount'));
    const name = String(formData.get('name') || '').trim();
    const wish = String(formData.get('wish') || '').trim();
    const status = form.querySelector('.wedding-gift-form-status');
    if (!Number.isFinite(amount) || amount <= 0) {
      status.classList.remove('wedding-gift-form-status-success');
      status.textContent = 'Inserisci un importo valido.';
      return;
    }
    if (!apiUrl) {
      status.classList.remove('wedding-gift-form-status-success');
      status.textContent = 'Il servizio dei contributi non è configurato.';
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    fetch(`${apiUrl}/gifts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ giftId: activeGift.id, amount, name, wish }),
    }).then((response) => response.json().then((data) => ({ ok: response.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) throw new Error(data.error || 'Impossibile registrare il contributo.');
        contributions = data.contributions || contributions;
        const progress = getProgress(activeGift);
        dialog.querySelector('.wedding-gift-progress-bar').style.width = `${progress.percentage}%`;
        dialog.querySelector('.wedding-gift-progress-label').textContent = progress.label;
        status.classList.add('wedding-gift-form-status-success');
        status.innerHTML = '<span>Grazie</span> <span aria-hidden="true">&hearts;</span>';
        const card = [...grid.querySelectorAll('.wedding-gift-card')]
          .find((element) => element.querySelector('h3')?.textContent === activeGift.title);
        if (card) {
          card.querySelector('.wedding-gift-progress-bar').style.width = `${progress.percentage}%`;
          card.querySelector('.wedding-gift-progress-label').textContent = progress.label;
          if (isComplete(activeGift)) {
            card.classList.add('wedding-gift-card-complete');
            card.querySelectorAll('.wedding-gift-card-image, .gift-open-button')
              .forEach((button) => {
                button.disabled = true;
                button.setAttribute('aria-disabled', 'true');
              });
            const openButton = card.querySelector('.gift-open-button');
            openButton.innerHTML = 'Raggiunto <span aria-hidden="true">✓</span>';
          }
        }
      }).catch((error) => {
        status.classList.remove('wedding-gift-form-status-success');
        status.textContent = error.message || 'Impossibile registrare il contributo.';
      }).finally(() => {
        submitButton.disabled = false;
      });
  });
})();
