let products = [];
async function load() {
  const [data, list] = await Promise.all([api('/purchases'), api('/products')]);
  products = list;
  $('#suppliers').innerHTML = data.suppliers.map((s) => `<option value="${esc(s.name)}">`).join('');
  $('#product').innerHTML = '<option value="">Choose product</option>' + products.map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.unit)})</option>`).join('');
  $('#rows').innerHTML = data.recent.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.supplier)}</td><td>${esc(r.product)}</td><td class="num">${fmt(r.quantity)}</td><td class="num">${fmt(r.buying_price)}</td><td>${date(r.created_at)}</td></tr>`).join('') || emptyRow(6, 'No purchases yet');
}
(async () => {
  await layout('purchases', ['superadmin', 'admin']);
  await load();
  $('#product').onchange = () => {
    const p = products.find((x) => x.id === Number($('#product').value));
    $('#buying_price').value = p ? p.cost_price || '' : '';
  };
  onSubmit($('#form'), async (data) => {
    await api('/purchases', 'POST', data);
    $('#form').reset();
    toast('Purchase saved and stock updated');
    await load();
  });
})();
