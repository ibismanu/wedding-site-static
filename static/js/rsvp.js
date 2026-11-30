(() => {
  const form = document.querySelector('#rsvp-form');
  const nameInput = document.querySelector('#guest-name');
  const suggestions = document.querySelector('#guest-suggestions');
  const searchMessage = document.querySelector('#guest-search-message');
  const menuField = document.querySelector('#menu-field');
  const menuSelect = document.querySelector('#guest-menu');
  const childrenSection = document.querySelector('#children-section');
  const hasChildren = document.querySelector('#has-children');
  const childrenDetails = document.querySelector('#children-details');
  const childrenList = document.querySelector('#children-list');
  const addChildButton = document.querySelector('#add-child');
  const message = document.querySelector('#rsvp-message');
  const submitButton = document.querySelector('#rsvp-submit');
  const success = document.querySelector('#rsvp-success');

  if (!(form instanceof HTMLFormElement) ||
      !(nameInput instanceof HTMLInputElement) ||
      !(suggestions instanceof HTMLUListElement) ||
      !(searchMessage instanceof HTMLElement) ||
      !(menuField instanceof HTMLElement) ||
      !(menuSelect instanceof HTMLSelectElement) ||
      !(childrenSection instanceof HTMLElement) ||
      !(hasChildren instanceof HTMLInputElement) ||
      !(childrenDetails instanceof HTMLElement) ||
      !(childrenList instanceof HTMLElement) ||
      !(addChildButton instanceof HTMLButtonElement) ||
      !(message instanceof HTMLElement) ||
      !(submitButton instanceof HTMLButtonElement) ||
      !(success instanceof HTMLElement)) {
    return;
  }

  const apiUrl = String(window.RSVP_API_URL || '').replace(/\/+$/, '');
  let selectedName = '';
  let searchTimer = 0;
  let nextChildId = 1;
  const attendingInputs = [...form.querySelectorAll('input[name="attendance"]')];

  const closeSuggestions = () => {
    suggestions.hidden = true;
    nameInput.setAttribute('aria-expanded', 'false');
  };

  const addChild = () => {
    const child = document.createElement('div');
    const childNumber = childrenList.children.length + 1;
    const childId = nextChildId;
    nextChildId += 1;
    child.className = 'wedding-rsvp-child';

    const ageField = document.createElement('div');
    const ageId = `child-age-${childId}`;
    const ageLabel = document.createElement('label');
    ageLabel.htmlFor = ageId;
    ageLabel.textContent = `Età al matrimonio`;
    const ageInput = document.createElement('input');
    ageInput.id = ageId;
    ageInput.type = 'number';
    ageInput.min = '0';
    ageInput.max = '17';
    ageInput.step = '1';
    ageInput.required = true;
    ageInput.dataset.childAge = '';
    ageInput.setAttribute('aria-label', `Età del bambino ${childNumber} al matrimonio`);
    ageField.append(ageLabel, ageInput);

    const menuFieldForChild = document.createElement('div');
    const menuId = `child-menu-${childId}`;
    const menuLabel = document.createElement('label');
    menuLabel.htmlFor = menuId;
    menuLabel.textContent = 'Menù del bambino';
    const childMenu = document.createElement('select');
    childMenu.id = menuId;
    childMenu.required = true;
    childMenu.dataset.childMenu = '';
    childMenu.setAttribute('aria-label', `Menù del bambino ${childNumber}`);
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Scegli il menù';
    placeholder.selected = true;
    childMenu.append(placeholder);
    [
      ['Bambino', 'Menù bambino'],
      ['Classico', 'Classico'],
      ['Vegetariano', 'Vegetariano'],
      ['Senza glutine', 'Senza glutine'],
      ['Senza lattosio', 'Senza lattosio'],
      ['Altro', 'Altro'],
    ].forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      childMenu.append(option);
    });
    menuFieldForChild.append(menuLabel, childMenu);

    const removeButton = document.createElement('button');
    removeButton.className = 'wedding-rsvp-remove-child';
    removeButton.type = 'button';
    removeButton.textContent = 'Rimuovi';
    removeButton.setAttribute('aria-label', `Rimuovi bambino ${childNumber}`);
    removeButton.addEventListener('click', () => child.remove());

    child.append(ageField, menuFieldForChild, removeButton);
    childrenList.append(child);
  };

  const updateAttendanceFields = () => {
    const isAttending = form.querySelector('input[name="attendance"]:checked')?.value === 'yes';
    menuField.hidden = !isAttending;
    childrenSection.hidden = !isAttending;
    menuSelect.required = isAttending;
    if (!isAttending) {
      menuSelect.value = '';
      hasChildren.checked = false;
      childrenList.replaceChildren();
      childrenDetails.hidden = true;
    }
  };

  nameInput.addEventListener('input', () => {
    selectedName = '';
    nameInput.setCustomValidity('Seleziona il tuo nome tra i risultati della ricerca.');
    closeSuggestions();
    window.clearTimeout(searchTimer);

    const query = nameInput.value.trim();
    if (query.length < 2) {
      searchMessage.textContent = 'Scrivi almeno due caratteri per cercare il tuo nome.';
      return;
    }

    searchMessage.textContent = 'Ricerca in corso...';
    searchTimer = window.setTimeout(async () => {
      try {
        const response = await fetch(`${apiUrl}/invitati?q=${encodeURIComponent(query)}`);
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || 'Non è stato possibile cercare i nominativi.');
        }

        suggestions.replaceChildren();
        if (result.names.length === 0) {
          searchMessage.textContent = 'Nessun nominativo trovato. Controlla di essere nella lista degli invitati.';
          return;
        }

        result.names.forEach((name) => {
          const item = document.createElement('li');
          const option = document.createElement('button');
          option.type = 'button';
          option.role = 'option';
          option.textContent = name;
          option.addEventListener('click', () => {
            nameInput.value = name;
            selectedName = name;
            nameInput.setCustomValidity('');
            searchMessage.textContent = 'Nome selezionato.';
            closeSuggestions();
          });
          item.append(option);
          suggestions.append(item);
        });
        searchMessage.textContent = 'Scegli il tuo nome dall’elenco.';
        suggestions.hidden = false;
        nameInput.setAttribute('aria-expanded', 'true');
      } catch (error) {
        searchMessage.textContent = error instanceof Error ? error.message : 'Errore durante la ricerca.';
      }
    }, 200);
  });

  attendingInputs.forEach((input) => input.addEventListener('change', updateAttendanceFields));
  hasChildren.addEventListener('change', () => {
    childrenDetails.hidden = !hasChildren.checked;
    if (hasChildren.checked && childrenList.children.length === 0) {
      addChild();
    } else if (!hasChildren.checked) {
      childrenList.replaceChildren();
    }
  });
  addChildButton.addEventListener('click', addChild);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';
    nameInput.setCustomValidity(selectedName ? '' : 'Seleziona il tuo nome tra i risultati della ricerca.');
    if (!form.reportValidity()) {
      return;
    }

    const confirmed = form.querySelector('input[name="attendance"]:checked')?.value === 'yes';
    const children = confirmed && hasChildren.checked
      ? [...childrenList.querySelectorAll('.wedding-rsvp-child')].map((child) => ({
        age: Number(child.querySelector('[data-child-age]').value),
        menu: child.querySelector('[data-child-menu]').value,
      }))
      : [];
    submitButton.disabled = true;

    try {
      const response = await fetch(`${apiUrl}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: selectedName,
          confirmed,
          has_children: confirmed && hasChildren.checked,
          menu: confirmed ? menuSelect.value : null,
          children,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Non è stato possibile inviare la risposta.');
      }

      form.hidden = true;
      document.querySelector('.wedding-rsvp-intro').hidden = true;
      success.hidden = false;
    } catch (error) {
      message.textContent = error instanceof Error ? error.message : 'Errore durante l’invio della risposta.';
    } finally {
      submitButton.disabled = false;
    }
  });
})();
