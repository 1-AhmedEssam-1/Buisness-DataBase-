/* Connected customer interactions. A success state appears only after SQL accepts the action. */
document.addEventListener('submit', async event => {
  const form = event.target;
  if (!form.matches('[data-shop-add], [data-shop-favorite]')) return;
  event.preventDefault();
  if (form.dataset.busy === 'true') return;
  form.dataset.busy = 'true';
  const button = form.querySelector('button[type="submit"],button:not([type])');
  const original = button.textContent;
  const adding = form.hasAttribute('data-shop-add');
  const feedback = form.querySelector('.shop-add-feedback');
  button.disabled = true; button.textContent = adding ? 'Adding…' : 'Saving…';
  try {
    const response = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(new FormData(form)) });
    if (response.redirected && new URL(response.url).pathname==='/login') { window.location.href=response.url; return; }
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Please try again.');
    if (adding) {
      document.querySelectorAll('[data-live-cart-count]').forEach(count => {
        count.textContent = result.count; count.classList.remove('cart-bump'); void count.offsetWidth; count.classList.add('cart-bump');
      });
      button.textContent = 'Added ✓';
      if (feedback) { feedback.textContent = 'Added to your bag'; feedback.classList.remove('is-error'); }
      form.closest('.product-card')?.classList.add('shop-added');
      if (typeof toast === 'function') toast(`${form.dataset.productName || 'Item'} added to your bag.`);
    } else {
      button.setAttribute('aria-pressed', String(result.saved));
      button.textContent = result.saved ? '♥ Saved' : '♡ Favorite';
      if (typeof toast === 'function') toast(result.saved ? 'Saved to your favorites.' : 'Removed from your favorites.');
    }
  } catch (error) {
    button.textContent = original;
    if (feedback) { feedback.textContent = error.message; feedback.classList.add('is-error'); }
    if (typeof toast === 'function') toast(error.message);
  } finally {
    if (adding) setTimeout(() => { button.textContent = original; button.disabled = false; form.dataset.busy = 'false'; }, 1100);
    else { button.disabled = false; form.dataset.busy = 'false'; }
  }
});

function updatePaymentCard() {
  const selected = document.querySelector('[name="payment_method"]:checked');
  const choice = document.querySelector('[data-card-choice]');
  if (!choice) return;
  choice.hidden = selected?.value !== 'Card';
  choice.querySelector('select').required = !choice.hidden;
  if (choice.hidden) choice.querySelector('select').value = '';
}
document.querySelectorAll('[name="payment_method"]').forEach(input => input.addEventListener('change', updatePaymentCard));
updatePaymentCard();
