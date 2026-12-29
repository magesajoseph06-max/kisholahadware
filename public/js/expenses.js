async function load() {
  const rows = await api('/expenses');
  $('#rows').innerHTML = rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.type)}</td><td class="num">${fmt(r.amount)}</td><td class="wrap">${esc(r.description)}</td><td>${date(r.created_at)}</td></tr>`).join('') || emptyRow(5, 'No expenses yet');
}
(async () => {
  await layout('expenses', ['superadmin', 'admin']);
  await load();
  onSubmit($('#form'), async (data) => {
    await api('/expenses', 'POST', data);
    $('#form').reset();
    toast('Expense saved');
    await load();
  });
})();
