# Frontend changes for the existing DineFlow project

Your existing HTML structure can stay the same.

Replace these files in your existing frontend:

js/api.js
js/auth.js
js/orders.js

No change is required to index.html, menu.html, cart.html, or track-order.html for the basic customer flow because those pages already load api.js/auth.js/orders.js and already call API.getMenu(), API.login(), and placeOrder().

One small text-only change is recommended in login.html: replace the old Demo mode paragraph with:

<p style="text-align:center;font-size:.75rem;color:var(--text-mute);">Secure login is connected to the DineFlow backend using JWT authentication.</p>

Do not delete your existing data/, css/, or other JavaScript files.
