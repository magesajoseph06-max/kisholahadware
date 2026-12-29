let users = [], editing = null, me;
const ROLE = { superadmin: 'Super Admin', admin: 'Admin', cashier: 'Cashier' };

async function load() {
  users = await api('/users');
  $('#rows').innerHTML = users.map((u, i) => {
    const locked = u.role === 'superadmin' && me.role !== 'superadmin';
    return `<tr><td>${i + 1}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${ROLE[u.role]}</td>
      <td><span class="badge ${u.status === 'active' ? '' : 'off'}">${u.status === 'active' ? 'Active' : 'Inactive'}</span></td>
      <td>${locked ? '' : `<button class="icon-btn edit" data-edit="${u.id}" aria-label="Edit ${esc(u.name)}">${icon('edit')}</button>
        ${u.id === me.id ? '' : `<button class="icon-btn del" data-del="${u.id}" aria-label="Delete ${esc(u.name)}">${icon('trash')}</button>`}`}</td></tr>`;
  }).join('');
}

function open_(user) {
  editing = user;
  const form = $('#form');
  form.reset();
  $('#dialogTitle').textContent = user ? 'Edit User' : 'Add User';
  for (const [key, value] of Object.entries(user || {})) if (form.elements[key]) form.elements[key].value = value;
  $('#password').required = !user;
  $('#password').placeholder = user ? 'Leave empty to keep' : '';
  $('#dialog').showModal();
}

(async () => {
  me = (await layout('users', ['superadmin', 'admin'])).user;
  if (me.role !== 'superadmin') $('#role option[value="superadmin"]').remove();
  $('#add').onclick = () => open_(null);
  $('#cancel').onclick = () => $('#dialog').close();
  $('#rows').onclick = async (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const user = users.find((u) => u.id === Number(button.dataset.edit || button.dataset.del));
    if (button.dataset.edit) return open_(user);
    if (!confirm(`Delete ${user.name}? The account will be deactivated.`)) return;
    await api(`/users/${user.id}`, 'DELETE');
    toast('User deactivated');
    load();
  };
  onSubmit($('#form'), async (data) => {
    await api(editing ? `/users/${editing.id}` : '/users', editing ? 'PUT' : 'POST', data);
    $('#dialog').close();
    toast('User saved');
    await load();
  });
  load();
})();
