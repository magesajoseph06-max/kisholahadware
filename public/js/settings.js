function show(tab) {
  document.querySelectorAll('.tab').forEach((el) => { el.hidden = el.id !== tab; });
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
}
(async () => {
  const { user, shop } = await layout('settings');
  if (user.role === 'cashier') document.querySelectorAll('.manage, #shop').forEach((el) => el.remove());
  if (user.role !== 'superadmin') document.querySelectorAll('.super, #backup').forEach((el) => el.remove());
  if ($('#shop')) for (const [key, value] of Object.entries(shop)) $('#shop').elements[key].value = value;
  document.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => show(b.dataset.tab); });
  show(user.role === 'cashier' ? 'password' : 'shop');
  if ($('#shop')) onSubmit($('#shop'), async (data) => {
    await api('/settings', 'PUT', data);
    toast('Settings saved');
  });
  onSubmit($('#password'), async (data) => {
    if (data.next !== data.confirm) throw new Error('The new passwords do not match');
    await api('/auth/password', 'POST', data);
    $('#password').reset();
    toast('Password changed');
  });
})();
