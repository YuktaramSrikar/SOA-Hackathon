let MENU_ITEMS = [];
let FILTERS = {
  search: '',
  category: 'All',
  sort: 'default',
  vegOnly: false,
  nonVegOnly: false,
  availableOnly: false,
  maxPrice: 1000
};

function renderMenu() {
  const grid = document.querySelector('#menuGrid');
  if (!grid) return;

  let items = [...MENU_ITEMS];
  const q = FILTERS.search.trim().toLowerCase();

  if (q) items = items.filter(i => `${i.name} ${i.description} ${i.category}`.toLowerCase().includes(q));
  if (FILTERS.category !== 'All') items = items.filter(i => i.category === FILTERS.category);
  if (FILTERS.vegOnly) items = items.filter(i => i.veg);
  if (FILTERS.nonVegOnly) items = items.filter(i => !i.veg);
  if (FILTERS.availableOnly) items = items.filter(i => i.available);
  items = items.filter(i => Number(i.price) <= FILTERS.maxPrice);

  if (FILTERS.sort === 'rating') items.sort((a,b) => b.rating - a.rating);
  if (FILTERS.sort === 'priceLow') items.sort((a,b) => a.price - b.price);
  if (FILTERS.sort === 'priceHigh') items.sort((a,b) => b.price - a.price);

  grid.innerHTML = items.length ? items.map(item => `
    <div class="food-card">
      <div class="fc-media">
        <img src="${item.image || ''}" alt="${item.name}">
        <div class="veg-dot ${item.veg ? '' : 'non-veg'}"></div>
        ${!item.available ? '<div class="sold-out-badge">Sold Out</div>' : ''}
      </div>
      <div class="fc-body">
        <div class="fc-top"><h4>${item.name}</h4><div class="fc-rating">★ ${item.rating}</div></div>
        <p class="fc-desc">${item.description || ''}</p>
        <div class="fc-bottom">
          <span class="fc-price">₹${Number(item.price).toFixed(0)}</span>
          <button class="add-cart-btn" ${!item.available ? 'disabled' : ''}
            onclick='Cart.add(${JSON.stringify({id:item.id,name:item.name,price:Number(item.price),image:item.image,veg:item.veg})})'>
            ${item.available ? '+ Add' : 'Sold Out'}
          </button>
        </div>
      </div>
    </div>`).join('') : '<div class="empty-state"><h3>No dishes found</h3><p>Try another search or filter.</p></div>';
}

function renderCategories() {
  const wrap = document.querySelector('#categoryChips');
  if (!wrap) return;
  const categories = ['All', ...new Set(MENU_ITEMS.map(i => i.category))];
  wrap.innerHTML = categories.map(c => `<button class="chip ${FILTERS.category === c ? 'active' : ''}" onclick="setCategory('${c.replace(/'/g, "\\'")}')">${c}</button>`).join('');
}

function setCategory(category) {
  FILTERS.category = category;
  renderCategories();
  renderMenu();
}

async function loadMenuFromBackend() {
  try {
    MENU_ITEMS = await API.getMenu();
    renderCategories();
    renderMenu();
  } catch (err) {
    const grid = document.querySelector('#menuGrid');
    if (grid) grid.innerHTML = `<div class="empty-state"><h3>Backend not connected</h3><p>${err.message}. Start the DineFlow backend on port 8080.</p></div>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const urlCategory = new URLSearchParams(location.search).get('category');
  if (urlCategory) FILTERS.category = urlCategory;

  document.querySelector('#searchInput')?.addEventListener('input', e => { FILTERS.search = e.target.value; renderMenu(); });
  document.querySelector('#sortSelect')?.addEventListener('change', e => { FILTERS.sort = e.target.value; renderMenu(); });
  document.querySelector('#vegOnlyToggle')?.addEventListener('change', e => { FILTERS.vegOnly = e.target.checked; if (e.target.checked) { FILTERS.nonVegOnly = false; document.querySelector('#nonVegOnlyToggle').checked = false; } renderMenu(); });
  document.querySelector('#nonVegOnlyToggle')?.addEventListener('change', e => { FILTERS.nonVegOnly = e.target.checked; if (e.target.checked) { FILTERS.vegOnly = false; document.querySelector('#vegOnlyToggle').checked = false; } renderMenu(); });
  document.querySelector('#availableOnlyToggle')?.addEventListener('change', e => { FILTERS.availableOnly = e.target.checked; renderMenu(); });
  document.querySelector('#priceRange')?.addEventListener('input', e => { FILTERS.maxPrice = Number(e.target.value); const label=document.querySelector('#priceRangeLabel'); if(label) label.textContent=`Under ₹${e.target.value}`; renderMenu(); });
  loadMenuFromBackend();
});
