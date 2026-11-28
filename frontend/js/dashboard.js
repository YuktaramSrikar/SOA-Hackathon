
const nextStatus = {
  PLACED: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY',
  READY: 'COMPLETED'
};

function requireRole(role) {
  const user = Auth.getUser();

  if (!user || user.role !== role) {
    window.location.href = 'login.html';
    return null;
  }

  document.querySelector('#userName').textContent = user.name;
  return user;
}

function getRoleAction(role, status) {
  const actions = {
    STAFF: {
      PLACED: 'CONFIRMED'
    },
    KITCHEN: {
      CONFIRMED: 'PREPARING',
      PREPARING: 'READY',
      READY: 'COMPLETED'
    },
    ADMIN: {}
  };

  return actions[role]?.[status] || null;
}

async function loadDashboard(role) {
  if (!requireRole(role)) return;

  try {
    const orders = await API.getOrders();

    const stats = {
      total: orders.length,
      placed: orders.filter(o => o.status === 'PLACED').length,
      preparing: orders.filter(o => o.status === 'PREPARING').length,
      ready: orders.filter(o => o.status === 'READY').length
    };

    Object.entries(stats).forEach(([key, value]) => {
      const element = document.querySelector(`#stat-${key}`);
      if (element) element.textContent = value;
    });

    const table = document.querySelector('#orderRows');
    if (!table) return;

    table.innerHTML = orders.slice(0, 30).map(order => {
      const action = getRoleAction(role, order.status);

      return `
        <tr>
          <td>${order.order_number}</td>
          <td>${escapeHtml(order.customer_name)}</td>
          <td>${order.order_type}</td>
          <td>₹${Number(order.total_amount).toFixed(2)}</td>
          <td><span class="status">${order.status}</span></td>
          <td>
            ${action
              ? `<button class="btn btn-sm btn-primary"
                   onclick="advanceOrder('${order.order_number}', '${action}')">
                   ${action}
                 </button>`
              : '—'}
          </td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="6">No orders yet.</td></tr>';

  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function advanceOrder(orderNumber, status) {
  try {
    await API.updateOrderStatus(orderNumber, status);
    showToast(`Order updated to ${status}`, 'success');
    location.reload();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function logout() {
  Auth.logout();
}
