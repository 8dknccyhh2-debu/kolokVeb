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