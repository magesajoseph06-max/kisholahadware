(async () => {
  const { shop } = await layout('sales');
  const id = Number(new URLSearchParams(location.search).get('id'));
  const s = await api(`/sales/${id}`);
  const when = `${date(s.created_at)} ${s.created_at.slice(11, 16)}`;

  $('#receipt').innerHTML = `<h2>${esc(shop.shop_name.toUpperCase())}</h2><i>${esc(shop.tagline)}</i>
    <div>${esc(shop.phone)}</div><div>${esc(shop.address)}</div>
    <div class="title">CUSTOMER RECEIPT</div>
    <table><tbody>
      <tr><td>Receipt No.</td><td>: ${esc(s.receipt_no)}</td></tr>
      <tr><td>Date</td><td>: ${when}</td></tr>
      <tr><td>Cashier</td><td>: ${esc(s.cashier)}</td></tr>
    </tbody></table>
    <table><thead><tr><th>Product</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Total</th></tr></thead><tbody>
      ${s.items.map((i) => `<tr><td>${esc(i.product_name)}</td><td class="num">${fmt(i.quantity)} ${esc(i.unit)}</td><td class="num">${fmt(i.price)}</td><td class="num">${fmt(i.total)}</td></tr>`).join('')}
    </tbody></table>
    <div class="paid"><span>TOTAL PAID:</span><span>${tsh(s.total)}</span></div>
    <p>Thank you for shopping with us!<br>Keep this receipt.</p>`;

  const message = [shop.shop_name, `Receipt: ${s.receipt_no}`, `Date: ${when}`, '',
    ...s.items.map((i) => `${i.product_name} ${fmt(i.quantity)} ${i.unit} x ${fmt(i.price)} = ${fmt(i.total)}`),
    '', `TOTAL PAID: ${tsh(s.total)}`, 'Thank you for shopping with us!'].join('\n');

  // Opens WhatsApp or the phone's SMS app with the receipt already typed
  function links() {
    let phone = $('#phone').value.replace(/\D/g, '');
    if (phone.startsWith('0')) phone = '255' + phone.slice(1);
    $('#whatsapp').href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    $('#sms').href = `sms:${phone ? '+' + phone : ''}?body=${encodeURIComponent(message)}`;
  }
  $('#phone').oninput = links;
  links();
  $('#print').onclick = () => window.print();
})();
