// Timevo Store - Customer Portal Logic
const BASE_URL =  'http://localhost:8080'; // Relative paths to prevent CORS issues when hosted together

// Global Application State
let products = [];
let cart = [];
let token = localStorage.getItem('timevo_token') || null;
let user = null;

// Auth headers helper
function getAuthHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
}

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    // Check session
    if (token) {
        await verifySession();
    } else {
        updateAuthUI();
    }

    // Load initial data
    loadCategories();
    loadBrands();
    fetchProducts();
    
    // Register UI Listeners
    registerEventListeners();
    lucide.createIcons();
}

// Verify Session using /api/auth/me
async function verifySession() {
    try {
        const response = await fetch(`${BASE_URL}/api/auth/me`, {
            method: 'GET',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            user = await response.json();
            localStorage.setItem('timevo_user', JSON.stringify(user));
            fetchCart(); // Load cart if authenticated
        } else {
            // Invalid token
            logout();
        }
    } catch (err) {
        console.error('Session verification failed:', err);
        logout();
    }
    updateAuthUI();
}

// Log Out Session
function logout() {
    token = null;
    user = null;
    cart = [];
    localStorage.removeItem('timevo_token');
    localStorage.removeItem('timevo_user');
    updateAuthUI();
    renderCart();
    showToast('Logged out successfully', 'success');
    showView('catalog-view');
}

// Update login state elements in navigation
function updateAuthUI() {
    const authBtnText = document.getElementById('auth-btn-text');
    const navOrders = document.getElementById('nav-orders');
    const navAdmin = document.getElementById('nav-admin');

    if (token && user) {
        authBtnText.textContent = `Logout (${user.username})`;
        navOrders.style.display = 'block';
        if (user.role === 'ROLE_ADMIN') {
            navAdmin.style.display = 'block';
        } else {
            navAdmin.style.display = 'none';
        }
    } else {
        authBtnText.textContent = 'Sign In';
        navOrders.style.display = 'none';
        navAdmin.style.display = 'none';
    }
}

// Event Listeners Registration
function registerEventListeners() {
    // Nav Click handlers
    document.getElementById('nav-catalog').addEventListener('click', (e) => {
        e.preventDefault();
        setActiveNavLink('nav-catalog');
        showView('catalog-view');
    });

    document.getElementById('logo-link').addEventListener('click', (e) => {
        e.preventDefault();
        setActiveNavLink('nav-catalog');
        showView('catalog-view');
    });

    document.getElementById('nav-orders').addEventListener('click', (e) => {
        e.preventDefault();
        setActiveNavLink('nav-orders');
        showView('orders-view');
        fetchOrderHistory();
    });

    // Cart Panel Toggles
    const cartSidebar = document.getElementById('cart-sidebar');
    document.getElementById('cart-toggle-btn').addEventListener('click', () => {
        if (!token) {
            openAuthModal('login');
            return;
        }
        cartSidebar.classList.add('active');
    });
    
    document.getElementById('cart-close-btn').addEventListener('click', () => {
        cartSidebar.classList.remove('active');
    });

    // Search and filters
    document.getElementById('search-btn').addEventListener('click', fetchProducts);
    document.getElementById('search-keyword').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') fetchProducts();
    });
    document.getElementById('filter-category').addEventListener('change', fetchProducts);
    document.getElementById('filter-brand').addEventListener('change', fetchProducts);
    document.getElementById('filter-reset-btn').addEventListener('click', () => {
        document.getElementById('search-keyword').value = '';
        document.getElementById('filter-category').value = '';
        document.getElementById('filter-brand').value = '';
        document.getElementById('filter-price-min').value = '';
        document.getElementById('filter-price-max').value = '';
        fetchProducts();
    });

    // Auth Button handler
    document.getElementById('auth-btn').addEventListener('click', () => {
        if (token) {
            logout();
        } else {
            openAuthModal('login');
        }
    });

    // Modal Close
    document.getElementById('auth-modal-close-btn').addEventListener('click', () => {
        closeModal('auth-modal');
    });
    document.getElementById('detail-modal-close-btn').addEventListener('click', () => {
        closeModal('product-detail-modal');
    });

    // Auth panel toggles
    document.getElementById('go-to-register-link').addEventListener('click', (e) => {
        e.preventDefault();
        toggleAuthPane('register');
    });
    document.getElementById('go-to-login-link').addEventListener('click', (e) => {
        e.preventDefault();
        toggleAuthPane('login');
    });

    // Forms Submits
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('checkout-form').addEventListener('submit', handleCheckout);

    // Cart management
    document.getElementById('cart-clear-btn').addEventListener('click', clearCart);
    document.getElementById('cart-checkout-btn').addEventListener('click', () => {
        if (cart.length === 0) {
            showToast('Your cart is empty', 'error');
            return;
        }
        cartSidebar.classList.remove('active');
        showView('checkout-view');
        prepareCheckoutPage();
    });
    document.getElementById('checkout-back-btn').addEventListener('click', () => {
        showView('catalog-view');
    });
}

function setActiveNavLink(id) {
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    const link = document.getElementById(id);
    if (link) link.classList.add('active');
}

// Page Views Manager
function showView(viewId) {
    document.querySelectorAll('.store-view').forEach(view => {
        view.classList.remove('active');
    });
    document.getElementById(viewId).classList.add('active');
}

// Modals Manager
function openAuthModal(pane = 'login') {
    const modal = document.getElementById('auth-modal');
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
    toggleAuthPane(pane);
}

function toggleAuthPane(pane) {
    if (pane === 'login') {
        document.getElementById('login-pane').style.display = 'block';
        document.getElementById('register-pane').style.display = 'none';
    } else {
        document.getElementById('login-pane').style.display = 'none';
        document.getElementById('register-pane').style.display = 'block';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
    setTimeout(() => modal.style.display = 'none', 300);
}

// Toast System
function showToast(message, type = 'success') {
    const banner = document.getElementById('toast-banner');
    const msgSpan = document.getElementById('toast-message');
    const icon = document.getElementById('toast-icon');

    msgSpan.textContent = message;
    banner.className = `toast toast-${type} active`;
    
    if (type === 'success') {
        icon.setAttribute('data-lucide', 'check-circle');
    } else {
        icon.setAttribute('data-lucide', 'alert-circle');
    }
    lucide.createIcons();

    setTimeout(() => {
        banner.classList.remove('active');
    }, 3000);
}

// Load Filters
async function loadCategories() {
    try {
        const res = await fetch(`${BASE_URL}/api/products/categories`);
        if (res.ok) {
            const categories = await res.json();
            const select = document.getElementById('filter-category');
            select.innerHTML = '<option value="">All Categories</option>';
            categories.forEach(cat => {
                select.innerHTML += `<option value="${cat}">${cat}</option>`;
            });
        }
    } catch (err) {
        console.error('Error fetching categories:', err);
    }
}

async function loadBrands() {
    try {
        const res = await fetch(`${BASE_URL}/api/products/brands`);
        if (res.ok) {
            const brands = await res.json();
            const select = document.getElementById('filter-brand');
            select.innerHTML = '<option value="">All Brands</option>';
            brands.forEach(br => {
                select.innerHTML += `<option value="${br}">${br}</option>`;
            });
        }
    } catch (err) {
        console.error('Error fetching brands:', err);
    }
}

// Fetch Catalog Products
async function fetchProducts() {
    const keyword = document.getElementById('search-keyword').value;
    const category = document.getElementById('filter-category').value;
    const brand = document.getElementById('filter-brand').value;
    const minPrice = document.getElementById('filter-price-min').value;
    const maxPrice = document.getElementById('filter-price-max').value;

    let queryParams = new URLSearchParams();
    if (keyword) queryParams.append('keyword', keyword);
    if (category) queryParams.append('category', category);
    if (brand) queryParams.append('brand', brand);
    if (minPrice) queryParams.append('minPrice', minPrice);
    if (maxPrice) queryParams.append('maxPrice', maxPrice);

    try {
        const res = await fetch(`${BASE_URL}/api/products?${queryParams.toString()}`);
        if (res.ok) {
            products = await res.json();
            renderProducts();
        } else {
            showToast('Failed to fetch watches', 'error');
        }
    } catch (err) {
        console.error('Error fetching products:', err);
        showToast('Error connecting to backend API', 'error');
    }
}

function renderProducts() {
    const grid = document.getElementById('products-grid');
    grid.innerHTML = '';

    if (products.length === 0) {
        grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); padding: 40px;">No timepieces match your active search criteria.</div>`;
        return;
    }

    products.forEach(p => {
        const imageUrl = p.imageUrl ? (p.imageUrl.startsWith('http') ? p.imageUrl : `${BASE_URL}${p.imageUrl}`) : `${BASE_URL}/uploads/default_watch.jpg`;
        const actionButton = p.stock > 0
            ? `<button class="btn btn-primary" onclick="quickAddToCart(${p.id})"><i data-lucide="shopping-cart"></i> Add</button>`
            : `<span class="out-of-stock-text">Out of stock</span>`;

        const card = document.createElement('div');
        card.className = 'product-card glass';
        card.innerHTML = `
            <div class="product-img-wrapper" onclick="openProductDetail(${p.id})">
                <img src="${imageUrl}" class="product-img" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500'">
                ${p.stock < 3 && p.stock > 0 ? `<span class="product-badge">Only ${p.stock} Left</span>` : ''}
            </div>
            <div class="product-info">
                <div class="product-brand">${p.brand}</div>
                <div class="product-name" onclick="openProductDetail(${p.id})">${p.name}</div>
                <div class="product-desc">${p.description || 'No description available.'}</div>
                <div class="product-meta">
                    <span class="product-price">$${p.price.toLocaleString()}</span>
                    ${actionButton}
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
    lucide.createIcons();
}

// Open Product Detail Modal
let currentProduct = null;
let currentDetailQty = 1;

async function openProductDetail(id) {
    try {
        const res = await fetch(`${BASE_URL}/api/products/${id}`);
        if (res.ok) {
            currentProduct = await res.json();
            currentDetailQty = 1;
            
            const modal = document.getElementById('product-detail-modal');
            const imageUrl = currentProduct.imageUrl ? (currentProduct.imageUrl.startsWith('http') ? currentProduct.imageUrl : `${BASE_URL}${currentProduct.imageUrl}`) : `${BASE_URL}/uploads/default_watch.jpg`;

            document.getElementById('detail-product-image').src = imageUrl;
            document.getElementById('detail-product-brand').textContent = currentProduct.brand;
            document.getElementById('detail-product-name').textContent = currentProduct.name;
            document.getElementById('detail-product-price').textContent = `$${currentProduct.price.toLocaleString()}`;
            document.getElementById('detail-product-description').textContent = currentProduct.description || 'No description available.';
            document.getElementById('detail-product-category').textContent = currentProduct.category;
            document.getElementById('detail-product-stock').textContent = currentProduct.stock > 0 ? `${currentProduct.stock} available` : 'Out of stock';

            // Show actions if in stock
            const actionsDiv = document.getElementById('detail-product-actions');
            if (currentProduct.stock > 0) {
                actionsDiv.style.display = 'flex';
                document.getElementById('detail-qty-val').textContent = currentDetailQty;
            } else {
                actionsDiv.style.display = 'none';
            }

            // Register Detail Qty Controls
            document.getElementById('detail-qty-minus').onclick = () => {
                if (currentDetailQty > 1) {
                    currentDetailQty--;
                    document.getElementById('detail-qty-val').textContent = currentDetailQty;
                }
            };
            document.getElementById('detail-qty-plus').onclick = () => {
                if (currentDetailQty < currentProduct.stock) {
                    currentDetailQty++;
                    document.getElementById('detail-qty-val').textContent = currentDetailQty;
                }
            };
            document.getElementById('detail-add-to-cart-btn').onclick = () => {
                addToCart(currentProduct.id, currentDetailQty);
                closeModal('product-detail-modal');
            };

            modal.style.display = 'flex';
            setTimeout(() => modal.classList.add('active'), 10);
        }
    } catch (err) {
        console.error('Error fetching product details:', err);
    }
}

// Authentication Logic
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch(`${BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();
        if (res.ok) {
            token = data.token;
            user = { username: data.username, email: data.email, role: data.role };
            
            localStorage.setItem('timevo_token', token);
            localStorage.setItem('timevo_user', JSON.stringify(user));
            
            closeModal('auth-modal');
            showToast(`Welcome back, ${data.username}`, 'success');
            initApp();
        } else {
            showToast(data.error || 'Login failed', 'error');
        }
    } catch (err) {
        console.error('Error logging in:', err);
        showToast('Connection error', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    try {
        const res = await fetch(`${BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        const data = await res.json();
        if (res.ok) {
            showToast('Registration successful! Please sign in.', 'success');
            toggleAuthPane('login');
        } else {
            showToast(data.error || 'Registration failed', 'error');
        }
    } catch (err) {
        console.error('Error registering:', err);
        showToast('Connection error', 'error');
    }
}

// Cart Business Logic
async function fetchCart() {
    if (!token) return;
    try {
        const res = await fetch(`${BASE_URL}/api/cart`, {
            method: 'GET',
            headers: getAuthHeaders()
        });

        if (res.ok) {
            cart = await res.json();
            renderCart();
        }
    } catch (err) {
        console.error('Error fetching cart:', err);
    }
}

async function quickAddToCart(productId) {
    if (!token) {
        openAuthModal('login');
        return;
    }
    addToCart(productId, 1);
}

async function addToCart(productId, quantity) {
    if (!token) {
        openAuthModal('login');
        return;
    }

    try {
        const res = await fetch(`${BASE_URL}/api/cart?productId=${productId}&quantity=${quantity}`, {
            method: 'POST',
            headers: getAuthHeaders()
        });

        const data = await res.json();
        if (res.ok) {
            showToast('Timepiece added to cart', 'success');
            fetchCart();
        } else {
            showToast(data.error || 'Failed to add item', 'error');
        }
    } catch (err) {
        console.error('Error adding to cart:', err);
    }
}

async function updateCartQty(cartItemId, newQty) {
    try {
        const res = await fetch(`${BASE_URL}/api/cart/${cartItemId}?quantity=${newQty}`, {
            method: 'PUT',
            headers: getAuthHeaders()
        });

        const data = await res.json();
        if (res.ok) {
            fetchCart();
        } else {
            showToast(data.error || 'Update failed', 'error');
        }
    } catch (err) {
        console.error('Error updating quantity:', err);
    }
}

async function removeCartItem(cartItemId) {
    try {
        const res = await fetch(`${BASE_URL}/api/cart/${cartItemId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (res.ok) {
            showToast('Item removed from cart', 'success');
            fetchCart();
        }
    } catch (err) {
        console.error('Error removing item:', err);
    }
}

async function clearCart() {
    try {
        const res = await fetch(`${BASE_URL}/api/cart`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (res.ok) {
            showToast('Shopping cart cleared', 'success');
            fetchCart();
        }
    } catch (err) {
        console.error('Error clearing cart:', err);
    }
}

function renderCart() {
    const list = document.getElementById('cart-items-list');
    const badge = document.getElementById('cart-badge-count');
    const subtotalEl = document.getElementById('cart-subtotal-val');

    list.innerHTML = '';
    let totalItems = 0;
    let subtotal = 0;

    if (cart.length === 0) {
        list.innerHTML = `<div style="text-align: center; padding: 40px 0; color: var(--text-muted);">Your shopping cart is empty</div>`;
        badge.textContent = '0';
        subtotalEl.textContent = '$0.00';
        return;
    }

    cart.forEach(item => {
        totalItems += item.quantity;
        subtotal += item.productPrice * item.quantity;

        const imageUrl = item.productImageUrl ? (item.productImageUrl.startsWith('http') ? item.productImageUrl : `${BASE_URL}${item.productImageUrl}`) : `${BASE_URL}/uploads/default_watch.jpg`;

        const row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML = `
            <img src="${imageUrl}" class="cart-item-img" alt="${item.productName}" onerror="this.src='https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100'">
            <div class="cart-item-details">
                <div class="cart-item-name">${item.productName}</div>
                <div class="cart-item-brand">${item.productBrand}</div>
                <div class="cart-item-price">$${item.productPrice.toLocaleString()}</div>
                <div class="cart-item-actions">
                    <div class="quantity-controls">
                        <button class="qty-btn" onclick="adjustCartQty(${item.id}, ${item.quantity - 1})">-</button>
                        <span class="qty-value">${item.quantity}</span>
                        <button class="qty-btn" onclick="adjustCartQty(${item.id}, ${item.quantity + 1}, ${item.productStock})">+</button>
                    </div>
                    <button class="btn-icon" onclick="removeCartItem(${item.id})" style="color: #ef4444;"><i data-lucide="trash-2"></i></button>
                </div>
            </div>
        `;
        list.appendChild(row);
    });

    badge.textContent = totalItems;
    subtotalEl.textContent = `$${subtotal.toLocaleString()}`;
    lucide.createIcons();
}

function adjustCartQty(itemId, newQty, maxStock = 99) {
    if (newQty <= 0) {
        removeCartItem(itemId);
    } else if (newQty > maxStock) {
        showToast(`Stock limit reached. Only ${maxStock} available.`, 'error');
    } else {
        updateCartQty(itemId, newQty);
    }
}

// Checkout Page Functions
function prepareCheckoutPage() {
    const list = document.getElementById('checkout-summary-items');
    const totalEl = document.getElementById('checkout-summary-total');

    list.innerHTML = '';
    let total = 0;

    cart.forEach(item => {
        total += item.productPrice * item.quantity;
        const row = document.createElement('div');
        row.className = 'checkout-item-row';
        row.innerHTML = `
            <span class="checkout-item-name">${item.productName} x ${item.quantity}</span>
            <span class="checkout-item-price">$${(item.productPrice * item.quantity).toLocaleString()}</span>
        `;
        list.appendChild(row);
    });

    totalEl.textContent = `$${total.toLocaleString()}`;
}

async function handleCheckout(e) {
    e.preventDefault();
    const customerName = document.getElementById('checkout-name').value;
    const phone = document.getElementById('checkout-phone').value;
    const shippingAddress = document.getElementById('checkout-address').value;
    const paymentMethod = document.querySelector('input[name="payment-method"]:checked').value;

    const payload = { customerName, phone, shippingAddress, paymentMethod };

    try {
        const res = await fetch(`${BASE_URL}/api/orders`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (res.ok) {
            showToast(`Purchase confirmed! Ref: ${data.orderNumber}`, 'success');
            cart = [];
            renderCart();
            // Go to Orders view
            setActiveNavLink('nav-orders');
            showView('orders-view');
            fetchOrderHistory();
            
            // Clean inputs
            document.getElementById('checkout-form').reset();
        } else {
            showToast(data.error || 'Checkout failed', 'error');
        }
    } catch (err) {
        console.error('Error during checkout:', err);
        showToast('Checkout connection error', 'error');
    }
}

// User Order History Logic
async function fetchOrderHistory() {
    try {
        const res = await fetch(`${BASE_URL}/api/orders`, {
            method: 'GET',
            headers: getAuthHeaders()
        });

        if (res.ok) {
            const orders = await res.json();
            renderOrders(orders);
        }
    } catch (err) {
        console.error('Error fetching orders:', err);
    }
}

function renderOrders(orders) {
    const body = document.getElementById('orders-history-body');
    body.innerHTML = '';

    if (orders.length === 0) {
        body.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 30px;">You have not placed any orders yet.</td></tr>`;
        return;
    }

    orders.forEach(o => {
        const date = o.createdAt ? o.createdAt.replace('T', ' ').substring(0, 16) : 'N/A';
        const invoiceUrl = `${BASE_URL}/api/orders/${o.id}/invoice`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td style="font-weight: bold; color: #fff;">${o.orderNumber}</td>
            <td>${date}</td>
            <td>${o.customerName}</td>
            <td>$${o.totalAmount.toLocaleString()}</td>
            <td>${o.paymentMethod} (${o.paymentStatus})</td>
            <td><span class="status-badge status-${o.status.toLowerCase()}">${o.status}</span></td>
            <td>
                <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 11px;" onclick="printInvoice(${o.id})">
                    <i data-lucide="printer" style="width: 12px; height: 12px;"></i> View Invoice
                </button>
            </td>
        `;
        body.appendChild(row);
    });
    lucide.createIcons();
}

function printInvoice(orderId) {
    // Open in separate window with JWT token in query param or auth header context
    // Since browser new tab doesn't automatically send custom Authorization header,
    // we can implement a custom download logic or simply fetch and render HTML in a new tab:
    fetch(`${BASE_URL}/api/orders/${orderId}/invoice`, {
        headers: getAuthHeaders()
    })
    .then(res => res.text())
    .then(html => {
        const win = window.open("", "_blank");
        win.document.write(html);
        win.document.close();
    })
    .catch(err => {
        console.error('Error printing invoice:', err);
        showToast('Failed to generate invoice', 'error');
    });
}
