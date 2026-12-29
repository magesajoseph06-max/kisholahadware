let products = [];
const cart = new Map(); // product id -> quantity

const lineTotal = (p, qty) => Math.round(p.price * (qty || 0) * 100) / 100;

function updateTotals() {
  let total = 0;
  for (const [id, qty] of cart) {
    const p = products.find((x) => x.id === id);
    total += lineTotal(p, qty);
    $(`#line-${id}`).textContent = fmt(lineTotal(p, qty));
  }
  $('#total').textContent = tsh(total);
  $('#pay').disabled = !cart.size;
}

function render() {
  $('#rows').innerHTML = [...cart].map(([id, qty]) => {
    const p = products.find((x) => x.id === id);
    return `<tr><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td class="num">${fmt(p.price)}</td>
      <td><input class="qty" type="number" min="0.01" max="${p.stock}" step="0.01" value="${qty}" data-id="${id}" aria-label="Quantity of ${esc(p.name)}"> ${esc(p.unit)}</td>
      <td class="num" id="line-${id}"></td>
      <td><button class="icon-btn del" data-id="${id}" aria-label="Remove ${esc(p.name)}">${icon('trash')}</button></td></tr>`;
  }).join('') || emptyRow(6, 'Search a product above to start a sale');
  updateTotals();
}

function add(name) {
  const q = name.trim().toLowerCase();
  if (!q) return false;
  const matches = products.filter((p) => p.name.toLowerCase().includes(q));
  const p = matches.find((x) => x.name.toLowerCase() === q) || (matches.length === 1 ? matches[0] : null);
  if (!p) return false;
  if (p.stock <= 0) { toast(`${p.name} is out of stock`, true); return true; }
  cart.set(p.id, Math.min((cart.get(p.id) || 0) + 1, p.stock));
  $('#search').value = '';
  render();
  return true;
}

async function load() {
  products = await api('/products');
  $('#options').innerHTML = products.map((p) => `<option value="${esc(p.name)}">${fmt(p.price)} - ${fmt(p.stock)} ${esc(p.unit)}</option>`).join('');
}

(async () => {
  await layout('sales');
  await load();
  render();
  $('#search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); if (!add(e.target.value)) toast('Product not found - type more of the name', true); }
  });
  // Choosing from the suggestion list adds the product at once
  $('#search').addEventListener('input', (e) => {
    if (!e.inputType || e.inputType === 'insertReplacementText') add(e.target.value);
  });
  $('#search').addEventListener('change', (e) => add(e.target.value));
  $('#rows').addEventListener('input', (e) => {
    if (e.target.matches('.qty')) { cart.set(Number(e.target.dataset.id), Number(e.target.value)); updateTotals(); }
  });
  $('#rows').addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button) { cart.delete(Number(button.dataset.id)); render(); }
  });
  $('#pay').onclick = async () => {
    if (!confirm(`Confirm payment of ${$('#total').textContent}?`)) return;
    $('#pay').disabled = true;
    try {
      const sale = await api('/sales', 'POST', { items: [...cart].map(([product_id, quantity]) => ({ product_id, quantity })) });
      location.href = `/receipt.html?id=${sale.id}`;
    } catch (err) {
      toast(err.message, true);
      await load();
      render();
    }
  };
})();
