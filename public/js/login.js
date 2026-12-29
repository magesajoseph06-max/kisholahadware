$('#logo').innerHTML = LOGO;
$('#eye').innerHTML = icon('eye');
$('#eye').onclick = () => { const p = $('#password'); p.type = p.type === 'password' ? 'text' : 'password'; };
$('#forgot').onclick = () => { $('#msg').textContent = 'Ask your Admin or Super Admin to set a new password for you in Users.'; };
onSubmit($('#form'), async (data) => {
  $('#msg').textContent = '';
  try {
    await api('/auth/login', 'POST', data);
    location.href = '/dashboard.html';
  } catch (err) { $('#msg').textContent = err.message; }
});
