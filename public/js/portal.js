// Keep form submissions on the server, including when JavaScript is disabled.
document.querySelectorAll('form[data-confirm]').forEach(form => {
  form.addEventListener('submit', event => {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
});

// Apply the preference without discarding a partially completed form.
const sizeForm = document.querySelector('footer form');
sizeForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = sizeForm.querySelector('button');
  button.disabled = true;
  try {
    const response = await fetch(sizeForm.action, {
      method: 'POST', headers: { Accept: 'application/json' },
      body: new URLSearchParams({ textSize: button.value })
    });
    if (!response.ok) throw new Error();
    const { size } = await response.json();
    document.documentElement.classList.toggle('large-text', size === 'large');
    const choice = document.querySelector('.settings input[name="textSize"][value="' + size + '"]');
    if (choice) choice.checked = true;
    button.value = size === 'large' ? 'normal' : 'large';
    button.textContent = size === 'large' ? 'Use standard text' : 'Use larger text';
  } catch {
    window.alert('Could not save your preference. Please try again.');
  } finally {
    button.disabled = false;
  }
});

// Preview results as the visitor types. The GET form also works without JavaScript.
const filters = document.querySelector('.filters');
if (filters) {
  let timer, pending;
  filters.addEventListener('input', () => {
    clearTimeout(timer);
    pending?.abort();
    timer = setTimeout(async () => {
      pending = new AbortController();
      const url = filters.action + '?' + new URLSearchParams(new FormData(filters));
      try {
        const response = await fetch(url, { signal: pending.signal });
        if (!response.ok) throw new Error();
        const html = new DOMParser().parseFromString(await response.text(), 'text/html');
        document.querySelector('.tiles').replaceWith(html.querySelector('.tiles'));
        document.querySelector('#resultCount').textContent = html.querySelector('#resultCount').textContent;
        history.replaceState(null, '', url);
      } catch (error) {
        if (error.name !== 'AbortError') {
          document.querySelector('#resultCount').textContent = 'Use Search to refresh the results.';
        }
      }
    }, 250);
  });
}
