let products = [], editing = null, canManage = false;

function render() {
  const q = $('#search').value.trim().toLowerCase();
  const list = products.filter((p) => `${p.name} ${p.category}`.toLowerCase().includes(q));
  $('#rows').innerHTML = list.map((p, i) => `<tr>
    <td>${i + 1}</td><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td class="num">${fmt(p.price)}</td>
    <td class="num ${p.stock <= p.reorder_level ? 'red' : ''}">${fmt(p.stock)} ${esc(p.unit)}</td>
    ${canManage ? `<td><button class="icon-btn edit" data-edit="${p.id}" aria-label="Edit ${esc(p.name)}">${icon('edit')}</button>
      <button class="icon-btn del" data-del="${p.id}" aria-label="Delete ${esc(p.name)}">${icon('trash')}</button></td>` : ''}
  </tr>`).join('') || emptyRow(6, 'No products found');
}

async function load() {
  products = await api('/products');
  $('#categories').innerHTML = [...new Set(products.map((p) => p.category))].map((c) => `<option value="${esc(c)}">`).join('');
  render();
}

function open_(product) {
  editing = product;
  const form = $('#form');
  form.reset();
  $('#dialogTitle').textContent = product ? 'Edit Product' : 'Add Product';
  for (const [key, value] of Object.entries(product || { unit: 'pcs', stock: 0, reorder_level: 10 })) {
    if (form.elements[key]) form.elements[key].value = value;
  }
  $('#dialog').showModal();
}

(async () => {
  const { user } = await layout('products');
  canManage = user.role !== 'cashier';
  if (!canManage) document.querySelectorAll('.manage').forEach((el) => el.remove());
  else $('#add').onclick = () => open_(null);
  $('#search').oninput = render;
  $('#cancel').onclick = () => $('#dialog').close();
  $('#rows').onclick = async (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const product = products.find((p) => p.id === Number(button.dataset.edit || button.dataset.del));
    if (button.dataset.edit) return open_(product);
    if (!confirm(`Delete ${product.name}?`)) return;
    await api(`/products/${product.id}`, 'DELETE');
    toast('Product deleted');
    load();
  };
  onSubmit($('#form'), async (data) => {
    await api(editing ? `/products/${editing.id}` : '/products', editing ? 'PUT' : 'POST', data);
    $('#dialog').close();
    toast('Product saved');
    await load();
  });
  load();
})();
