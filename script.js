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
}

function renderWarehouseSummary() {
  const totalCost = products.reduce((s, p) => s + p.price * p.stock, 0);
  const availableNames = products.filter(p => p.stock > 0).length;
  document.getElementById('summary-content').innerHTML = `
    <p>Всего наименований: <strong>${products.length}</strong></p>
    <p>Доступно для покупки: <strong>${availableNames}</strong></p>
    <p>Общая стоимость товаров на складе: <strong>${totalCost.toFixed(2)} ₽</strong></p>`;
}

document.addEventListener('DOMContentLoaded', loadProducts);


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
    card.innerHTML = `
      <p>
        <strong>${product.title}</strong> — ${product.category} —
        ${product.price.toFixed(2)} ₽ — на складе: ${product.stock} шт. —
        <span class="${status.cls}">${status.label}</span>
      </p>`;
    container.appendChild(card);
  });
}
