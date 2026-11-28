const API_BASE_URL = 'http://localhost:8080/api';

const API = {
  async request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = localStorage.getItem('dineflow_token');
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || `Request failed (${response.status})`);
    }
    return data;
  },

  health() { return this.request('/health'); },

  getMenu() { return this.request('/menu'); },

  login(email, password, role) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role })
    });
  },

  me() { return this.request('/auth/me'); },

  placeOrder(payload) {
    return this.request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getOrder(orderNumber) {
    return this.request(`/orders/${encodeURIComponent(orderNumber)}`);
  },

  getOrders(status = '') {
    return this.request(status ? `/orders?status=${encodeURIComponent(status)}` : '/orders');
  },

  updateOrderStatus(orderNumber, status) {
    return this.request(`/orders/${encodeURIComponent(orderNumber)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  },

  updateMenuAvailability(id, available) {
    return this.request(`/menu/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ available })
    });
  }
};
