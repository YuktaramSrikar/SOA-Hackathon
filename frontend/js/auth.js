const Auth = {
  setSession(token, user) {
    localStorage.setItem('dineflow_token', token);
    localStorage.setItem('dineflow_user', JSON.stringify(user));
    this.updateNav();
  },

  getToken() {
    return localStorage.getItem('dineflow_token');
  },

  getUser() {
    try { return JSON.parse(localStorage.getItem('dineflow_user') || 'null'); }
    catch { return null; }
  },

  logout() {
    localStorage.removeItem('dineflow_token');
    localStorage.removeItem('dineflow_user');
    window.location.href = 'index.html';
  },

  redirectByRole(role) {
    if (role === 'ADMIN') window.location.href = 'admin.html';
    else if (role === 'STAFF') window.location.href = 'staff.html';
    else if (role === 'KITCHEN') window.location.href = 'kitchen.html';
    else window.location.href = 'menu.html';
  },

  updateNav() {
    document.querySelectorAll('[data-nav-auth]').forEach(el => {
      const user = this.getUser();
      if (!user) {
        el.innerHTML = '<a href="login.html" class="btn btn-dark btn-sm">Login</a>';
        return;
      }
      el.innerHTML = `<button class="btn btn-dark btn-sm" onclick="Auth.logout()">Logout</button>`;
    });
  }
};

document.addEventListener('DOMContentLoaded', () => Auth.updateNav());
