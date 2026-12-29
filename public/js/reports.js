const card = (ic, color, value, label) => `<div class="stat">${icon(ic, color)}<div><span>${label}</span><b>${value}</b></div></div>`;

async function generate() {
  const from = $('#from').value, to = $('#to').value;
  const r = await api(`/reports?from=${from}&to=${to}`);
  $('#period').textContent = `Report from ${date(from)} to ${date(to)}`;
  $('#stats').innerHTML = card('cart', 'green', tsh(r.sales), 'Sales') + card('wallet', 'orange', tsh(r.expenses), 'Expenses') +
    card('bag', 'blue', tsh(r.cost), 'Cost of goods sold') + card('chart', r.profit < 0 ? 'red' : 'green', tsh(r.profit), 'Profit') +
    card('box', 'orange', fmt(r.stock), 'Total Stock (now)');
}

(async () => {
  await layout('reports', ['superadmin', 'admin']);
  const { today } = await api('/reports/dashboard');
  const preset = (days) => {
    $('#to').value = today;
    $('#from').value = days === 'month' ? today.slice(0, 8) + '01'
      : new Date(Date.parse(today) - (days - 1) * 86400000).toISOString().slice(0, 10);
    return generate();
  };
  onSubmit($('#form'), generate);
  document.querySelectorAll('[data-days]').forEach((b) => {
    b.onclick = () => preset(b.dataset.days === 'month' ? 'month' : Number(b.dataset.days));
  });
  $('#print').onclick = () => window.print();
  preset('month');
})();
