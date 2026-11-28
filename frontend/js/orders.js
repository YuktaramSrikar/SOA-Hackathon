let selectedOrderType = 'Dine-In';
let selectedPaymentMethod = 'Cash';

function selectOrderType(type) {
  selectedOrderType = type;
  document.querySelectorAll('.ot-card').forEach(el => {
    el.classList.toggle('active', el.dataset.type === type);
  });
  document.querySelectorAll('[data-order-form]').forEach(el => {
    el.style.display = el.dataset.orderForm === type ? 'block' : 'none';
  });
}

function selectPayment(method) {
  selectedPaymentMethod = method;
  document.querySelectorAll('.pay-option').forEach(el => {
    el.classList.toggle('active', el.dataset.pay === method);
    const radio = el.querySelector('input[type="radio"]');
    if (radio) radio.checked = el.dataset.pay === method;
  });
}

function getCartItemsForApi() {
  const cart = typeof Cart !== 'undefined' ? Cart.get() : [];
  return cart.map(item => ({ menuItemId: Number(item.id), quantity: Number(item.qty) }));
}

async function placeOrder(event) {
  event.preventDefault();
  const button = document.querySelector('#placeOrderBtn');
  const items = getCartItemsForApi();

  if (!items.length) {
    showToast('Your cart is empty.', 'error');
    return;
  }

  const payload = {
    customerName: document.querySelector('#custName').value.trim(),
    phone: document.querySelector('#custPhone').value.trim(),
    orderType: selectedOrderType,
    tableNumber: document.querySelector('#tableNumber')?.value.trim() || '',
    pickupTime: document.querySelector('#pickupTime')?.value || '',
    address: document.querySelector('#deliveryAddress')?.value.trim() || '',
    specialInstructions: document.querySelector('#specialInstructions')?.value.trim() || '',
    paymentMethod: selectedPaymentMethod,
    items
  };

  if (selectedOrderType === 'Dine-In' && !payload.tableNumber) {
    showToast('Please enter your table number.', 'error');
    return;
  }
  if (selectedOrderType === 'Delivery' && !payload.address) {
    showToast('Please enter your delivery address.', 'error');
    return;
  }

  button.disabled = true;
  button.textContent = 'Placing Order...';

  try {
    const result = await API.placeOrder(payload);
    localStorage.setItem('dineflow_last_order', result.orderNumber);
    if (typeof Cart !== 'undefined') Cart.clear();
    showToast(`Order ${result.orderNumber} placed successfully`, 'success');
    setTimeout(() => {
      window.location.href = `track-order.html?order=${encodeURIComponent(result.orderNumber)}`;
    }, 700);
  } catch (err) {
    showToast(err.message, 'error');
    button.disabled = false;
    button.textContent = 'Place Order';
  }
}

async function loadTrackedOrder() {
  const params = new URLSearchParams(window.location.search);
  const orderNumber = params.get('order') || localStorage.getItem('dineflow_last_order');
  if (!orderNumber || !document.querySelector('#trackOrderId')) return;

  try {
    const order = await API.getOrder(orderNumber);
    renderTrackedOrder(order);
  } catch (err) {
    document.querySelector('#trackOrderId').textContent = 'Order not found';
    showToast(err.message, 'error');
  }
}

function renderTrackedOrder(order) {
  document.querySelector('#trackOrderId').textContent = order.order_number;
  document.querySelector('#trackOrderType').textContent = order.order_type;
  document.querySelector('#trackOrderAmount').textContent = `₹${Number(order.total_amount).toFixed(2)}`;

  const etaMap = { PLACED: '25–35 min', CONFIRMED: '20–30 min', PREPARING: '15–20 min', READY: '5–10 min', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };
  document.querySelector('#trackOrderEta').textContent = etaMap[order.status] || '—';

  const steps = ['PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'];
  const current = steps.indexOf(order.status);
  const timeline = document.querySelector('#trackTimeline');
  timeline.innerHTML = steps.map((step, i) => {
    const done = current >= i;
    const currentClass = current === i ? ' current' : '';
    const label = step.charAt(0) + step.slice(1).toLowerCase();
    return `<div class="tl-step${done ? ' done' : ''}${currentClass}"><div class="tl-dot">${done ? '✓' : '○'}</div><span>${label}</span></div>`;
  }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('#checkoutForm')) {
    selectOrderType('Dine-In');
    selectPayment('Cash');
  }
  loadTrackedOrder();
});
