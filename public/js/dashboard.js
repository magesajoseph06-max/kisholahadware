const card = (ic, color, value, label) => `<div class="stat">${icon(ic, color)}<div><b>${value}</b><span>${label}</span></div></div>`;
(async () => {
  const me = await layout('dashboard');
  const d = await api('/reports/dashboard');
  const cashier = me.user.role === 'cashier';
  $('#stats').innerHTML = cashier
    ? card('cart', 'blue', tsh(d.mySales), 'My sales today') + card('bag', 'green', fmt(d.myCount), 'My receipts today') + card('box', 'orange', fmt(d.stock), 'Total Stock')
    : card('cart', 'blue', tsh(d.sales), 'Sales today') + card('wallet', 'orange', tsh(d.expenses), 'Expenses today') +
      card('chart', d.profit < 0 ? 'red' : 'green', tsh(d.profit), 'Profit today') + card('box', 'orange', fmt(d.stock), 'Total Stock');
  $('#low').innerHTML = d.low.map((p) => `<div class="alert-item">${icon('warn', 'red')}<div><b>${esc(p.name)}</b><br>${fmt(p.stock)} ${esc(p.unit)} left</div></div>`).join('') || '<p class="empty">All products have enough stock</p>';
})();
