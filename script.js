let products = [];

async function loadProducts() {
  try {
    const response = await window.apiFetch('/products');
    if (!response.ok) throw new Error('Ошибка загрузки каталога');
    products = await response.json();
    renderWarehouseSummary();
  } catch (error) {
    document.getElementById('summary-content').textContent =
      'Ошибка загрузки данных: ' + error.message;
  }
    buildCategoryOptions();
    renderCatalog();
    renderCart();
    renderOrderSummary();
}

function renderWarehouseSummary() {
  const totalCost = products.reduce((s, p) => s + p.price * p.stock, 0);
  const availableNames = products.filter(p => p.stock > 0).length;
  document.getElementById('summary-content').innerHTML = `
    <p>Всего наименований: <strong>${products.length}</strong></p>
    <p>Доступно для покупки: <strong>${availableNames}</strong></p>
    <p>Общая стоимость товаров на складе: <strong>${totalCost.toFixed(2)} ₽</strong></p>`;
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('clear-cart-btn').addEventListener('click', clearCart);
  loadProducts();
  document.querySelectorAll('input[name="delivery"]').forEach(r => r.addEventListener('change', renderOrderSummary));
  document.getElementById('submit-order-btn').addEventListener('click', submitOrder);
});


function buildCategoryOptions() {
  const select = document.getElementById('category-filter');
  const categories = [...new Set(products.map(p => p.category))];
  select.innerHTML = '<option value="">Все категории</option>';
  categories.forEach(cat => {
    const o = document.createElement('option');
    o.value = cat; o.textContent = cat;
    select.appendChild(o);
  });
}

function stockStatus(stock) {
  if (stock === 0) return { label: 'Нет в наличии', cls: 'stock-out' };
  if (stock <= 2) return { label: 'Заканчивается', cls: 'stock-low' };
  return { label: 'В наличии', cls: 'stock-ok' };
}

function getFilteredAndSortedCatalog() {
  const search = document.getElementById('search-input').value.trim().toLowerCase();
  const category = document.getElementById('category-filter').value;
  const sort = document.getElementById('sort-select').value;
  let list = products.filter(p =>
    (!search || p.title.toLowerCase().includes(search)) &&
    (!category || p.category === category)
  );
  if (sort === 'asc') list = [...list].sort((a, b) => a.price - b.price);
  if (sort === 'desc') list = [...list].sort((a, b) => b.price - a.price);
  return list;
}

function renderCatalog() {
  const list = getFilteredAndSortedCatalog();
  const container = document.getElementById('catalog-list');
  if (list.length === 0) {
    container.innerHTML = '<p>Товары не найдены.</p>';
    return;
  }
  container.innerHTML = '';
  list.forEach(product => {
    const status = stockStatus(product.stock);
    const card = document.createElement('div');
    const inCart = activeSelection[product.id] || 0;
    const canAdd = product.stock - inCart > 0;
    card.innerHTML = `
      <p>
        <strong>${product.title}</strong> — ${product.category} —
        ${product.price.toFixed(2)} ₽ — на складе: ${product.stock} шт. —
        <span class="${status.cls}">${status.label}</span> —
        в корзине: ${inCart}
        <button ${!canAdd ? 'disabled' : ''}>Добавить</button>
      </p>`;
    card.querySelector('button').onclick = () => addToCart(product.id);
    container.appendChild(card);
  });
}

  container.innerHTML = '';
  list.forEach(product => {
    const status = stockStatus(product.stock);
    const card = document.createElement('div');
    card.innerHTML = `
      <p>
        <strong>${product.title}</strong> — ${product.category} —
        ${product.price.toFixed(2)} ₽ — на складе: ${product.stock} шт. —
        <span class="${status.cls}">${status.label}</span>
      </p>`;
    container.appendChild(card);
  });



let activeSelection = {};

function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product || product.stock <= 0) return;
  const current = activeSelection[id] || 0;
  if (current >= product.stock) return;
  activeSelection[id] = current + 1;
  updateAll();
}

function changeQuantity(id, delta) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const next = (activeSelection[id] || 0) + delta;
  if (next <= 0) delete activeSelection[id];
  else if (next > product.stock) activeSelection[id] = product.stock;
  else activeSelection[id] = next;
  updateAll();
}

function removeFromCart(id) { delete activeSelection[id]; updateAll(); }
function clearCart() { activeSelection = {}; updateAll(); }

function renderCart() {
  const info = document.getElementById('cart-info');
  const container = document.getElementById('cart-list');
  const ids = Object.keys(activeSelection).map(Number);
  const totalItems = ids.reduce((s, id) => s + activeSelection[id], 0);
  info.textContent = `Наименований: ${ids.length} | Всего единиц: ${totalItems}`;
  if (ids.length === 0) { container.innerHTML = '<p>Корзина пуста.</p>'; return; }
  container.innerHTML = '';
  ids.forEach(id => {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const qty = activeSelection[id];
    const item = document.createElement('div');
    item.innerHTML = `
      <span>${p.title} — ${p.price.toFixed(2)} ₽ × ${qty} = ${(p.price * qty).toFixed(2)} ₽</span>
      <button data-act="minus">−</button>
      <span>${qty}</span>
      <button data-act="plus">+</button>
      <button data-act="remove">Удалить</button>`;
    item.querySelector('[data-act="minus"]').onclick = () => changeQuantity(id, -1);
    item.querySelector('[data-act="plus"]').onclick = () => changeQuantity(id, 1);
    item.querySelector('[data-act="remove"]').onclick = () => removeFromCart(id);
    container.appendChild(item);
  });
}

function updateAll() {
  renderWarehouseSummary();
  renderCatalog();
  renderCart();
  renderOrderSummary();
}


function round2(v) { return Math.round(v * 100) / 100; }
function formatMoney(v) { return v.toFixed(2).replace('.', ',') + ' ₽'; }

function calculateSummary(selection, deliveryFlag) {
  const items = Object.keys(selection).map(id => {
    const p = products.find(x => x.id === Number(id));
    const quantity = selection[id];
    return { id: Number(id), title: p.title, price: p.price,
             quantity, lineTotal: round2(p.price * quantity) };
  });
  const goodsTotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
  let discountPercent = 0;
  if (goodsTotal >= 10000) discountPercent = 15;
  else if (goodsTotal >= 5000) discountPercent = 10;
  else if (goodsTotal >= 2000) discountPercent = 5;
  const discountAmount = round2(goodsTotal * discountPercent / 100);
  const afterDiscount = round2(goodsTotal - discountAmount);
  let deliveryCost = 0;
  if (deliveryFlag) deliveryCost = afterDiscount >= 5000 ? 0 : 350;
  const totalPrice = round2(afterDiscount + deliveryCost);
  return { items, goodsTotal, discountPercent, discountAmount,
           afterDiscount, deliveryCost, totalPrice };
}

function renderOrderSummary() {
  const deliveryFlag =
    document.querySelector('input[name="delivery"]:checked').value === 'delivery';
  const s = calculateSummary(activeSelection, deliveryFlag);
  const c = document.getElementById('order-summary');
  if (s.items.length === 0) { c.innerHTML = '<p>Добавьте товары в корзину.</p>'; return; }
  c.innerHTML = `
    ${s.items.map(i => `<div>${i.title} × ${i.quantity} = ${formatMoney(i.lineTotal)}</div>`).join('')}
    <div>Сумма товаров: <strong>${formatMoney(s.goodsTotal)}</strong></div>
    <div>Скидка: ${s.discountPercent}% (−${formatMoney(s.discountAmount)})</div>
    <div>Доставка: ${formatMoney(s.deliveryCost)}</div>
    <div>Итого: <strong>${formatMoney(s.totalPrice)}</strong></div>`;
}


let operationPending = false;

async function submitOrder() {
  if (operationPending) return;
  if (Object.keys(activeSelection).length === 0) {
    showStatus('Нельзя оформить пустой заказ.');
    return;
  }
  const deliveryFlag =
    document.querySelector('input[name="delivery"]:checked').value === 'delivery';
  const s = calculateSummary(activeSelection, deliveryFlag);
  const payload = {
    items: s.items.map(i => ({ id: i.id, quantity: i.quantity })),
    delivery: deliveryFlag,
    totalPrice: s.totalPrice,
    createdAt: new Date().toISOString()
  };
  operationPending = true;
  setUIBlocked(true);
  showStatus('Отправка заказа...');
  try {
    const response = await window.apiFetch('/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Ошибка оформления заказа');
    }
    s.items.forEach(i => {
      const p = products.find(x => x.id === i.id);
      if (p) p.stock -= i.quantity;
    });
    activeSelection = {};
    updateAll();
    showStatus('Заказ успешно оформлен!');
  } catch (error) {
    showStatus('Ошибка: ' + error.message);
  } finally {
    operationPending = false;
    setUIBlocked(false);
    updateAll();
  }
}

function setUIBlocked(blocked) {
  document.querySelectorAll(
    '#catalog-list button, #cart-list button, #clear-cart-btn, #submit-order-btn, input[name="delivery"]'
  ).forEach(el => { el.disabled = blocked; });
}

function showStatus(message) {
  document.getElementById('order-status').textContent = message;
}