// Timevo Store - Admin Panel Logic
const BASE_URL = ''; // Relative paths to prevent CORS issues when hosted together

// Credentials
let token = localStorage.getItem('timevo_token') || null;
let user = JSON.parse(localStorage.getItem('timevo_user')) || null;

// Verify Admin Status
if (!token || !user || user.role !== 'ROLE_ADMIN') {
    alert('Access Denied. Administrator credentials required.');
    window.location.href = 'index.html';
}

// Auth headers helper (without Content-Type for multipart upload requests)
function getAuthHeaders(includeContentType = true) {
    const headers = {};
    if (includeContentType) {
        headers['Content-Type'] = 'application/json';
    }
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
}

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', () => {
    initDashboard();
});

function initDashboard() {
    registerEventListeners();
    fetchInventory();
    fetchOrders();
    lucide.createIcons();
}

function registerEventListeners() {
    // Tabs toggles
    document.getElementById('tab-inventory').addEventListener('click', () => {
        setActiveTab('tab-inventory', 'inventory-section');
    });

    document.getElementById('tab-orders').addEventListener('click', () => {
        setActiveTab('tab-orders', 'orders-section');
    });

    // Add Product Modal
    document.getElementById('add-product-btn').addEventListener('click', () => {
        openProductFormModal();
    });

    document.getElementById('form-modal-close-btn').addEventListener('click', () => {
        closeModal('product-form-modal');
    });

    // Form submit
    document.getElementById('product-form').addEventListener('submit', handleProductFormSubmit);

    // Image upload preview
    document.getElementById('form-image').addEventListener('change', (e) => {
        const file = e.target.files[0];
        const preview = document.getElementById('form-image-preview');
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                preview.src = event.target.result;
                preview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        } else {
            preview.style.display = 'none';
        }
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('timevo_token');
        localStorage.removeItem('timevo_user');
        window.location.href = 'index.html';
    });
}

function setActiveTab(tabId, sectionId) {
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');

    document.querySelectorAll('.store-view').forEach(el => el.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
    setTimeout(() => modal.style.display = 'none', 300);
}

// Toast Notifications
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

// Fetch Inventory Products
async function fetchInventory() {
    try {
        const res = await fetch(`${BASE_URL}/api/products`);
        if (res.ok) {
            const products = await res.json();
            renderInventory(products);
        }
    } catch (err) {
        console.error('Error fetching inventory:', err);
        showToast('Connection error fetching products', 'error');
    }
}

function renderInventory(products) {
    const tbody = document.getElementById('inventory-table-body');
    tbody.innerHTML = '';

    if (products.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 30px;">No products found in database. Add new ones to begin.</td></tr>`;
        return;
    }

    products.forEach(p => {
        const imageUrl = p.imageUrl ? (p.imageUrl.startsWith('http') ? p.imageUrl : `${BASE_URL}${p.imageUrl}`) : `${BASE_URL}/uploads/default_watch.jpg`;
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <img src="${imageUrl}" style="width: 50px; height: 50px; border-radius: 4px; object-fit: cover; border: 1px solid var(--border);" alt="Watch Thumb" onerror="this.src='https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=60'">
            </td>
            <td style="font-weight: 600; color: var(--accent);">${p.brand}</td>
            <td style="font-weight: 500; color: #fff;">${p.name}</td>
            <td>${p.category}</td>
            <td style="font-weight: 600;">$${p.price.toLocaleString()}</td>
            <td style="${p.stock < 3 ? 'color: #ef4444; font-weight: bold;' : ''}">${p.stock} units</td>
            <td style="text-align: right;">
                <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 12px; margin-right: 8px;" onclick="editProduct(${p.id})">
                    <i data-lucide="edit" style="width: 13px; height: 13px;"></i> Edit
                </button>
                <button class="btn btn-danger" style="padding: 6px 12px; font-size: 12px;" onclick="deleteProduct(${p.id})">
                    <i data-lucide="trash-2" style="width: 13px; height: 13px;"></i> Delete
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
    lucide.createIcons();
}

// Product Form Modal Management
let isEditMode = false;
let editingImageUrl = null;

function openProductFormModal(product = null) {
    const modal = document.getElementById('product-form-modal');
    const title = document.getElementById('form-modal-title');
    const preview = document.getElementById('form-image-preview');
    
    // Reset Form
    document.getElementById('product-form').reset();
    preview.style.display = 'none';

    if (product) {
        isEditMode = true;
        title.textContent = 'Edit Product';
        
        document.getElementById('form-product-id').value = product.id;
        document.getElementById('form-brand').value = product.brand;
        document.getElementById('form-name').value = product.name;
        document.getElementById('form-category').value = product.category;
        document.getElementById('form-price').value = product.price;
        document.getElementById('form-stock').value = product.stock;
        document.getElementById('form-description').value = product.description || '';
        
        editingImageUrl = product.imageUrl;
        if (product.imageUrl) {
            preview.src = product.imageUrl.startsWith('http') ? product.imageUrl : `${BASE_URL}${product.imageUrl}`;
            preview.style.display = 'block';
        }
    } else {
        isEditMode = false;
        title.textContent = 'Add New Product';
        document.getElementById('form-product-id').value = '';
        editingImageUrl = null;
    }

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
}

// Form Submission handling (Multipart Form Upload)
async function handleProductFormSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('form-product-id').value;
    const brand = document.getElementById('form-brand').value;
    const name = document.getElementById('form-name').value;
    const category = document.getElementById('form-category').value;
    const price = document.getElementById('form-price').value;
    const stock = document.getElementById('form-stock').value;
    const description = document.getElementById('form-description').value;
    const imageFile = document.getElementById('form-image').files[0];

    // Build form data
    const formData = new FormData();
    formData.append('brand', brand);
    formData.append('name', name);
    formData.append('category', category);
    formData.append('price', price);
    formData.append('stock', stock);
    formData.append('description', description);
    
    if (imageFile) {
        formData.append('image', imageFile);
    }

    let url = `${BASE_URL}/api/admin/products`;
    let method = 'POST';

    if (isEditMode) {
        url = `${BASE_URL}/api/admin/products/${id}`;
        method = 'PUT';
        if (editingImageUrl) {
            formData.append('existingImageUrl', editingImageUrl);
        }
    }

    try {
        const res = await fetch(url, {
            method: method,
            headers: getAuthHeaders(false), // Do not add Content-Type for FormData
            body: formData
        });

        if (res.ok) {
            showToast(isEditMode ? 'Product updated successfully' : 'Product added successfully', 'success');
            closeModal('product-form-modal');
            fetchInventory();
        } else {
            const data = await res.json();
            showToast(data.error || 'Failed to save product', 'error');
        }
    } catch (err) {
        console.error('Error saving product:', err);
        showToast('Connection error saving product', 'error');
    }
}

// Edit product details
async function editProduct(id) {
    try {
        const res = await fetch(`${BASE_URL}/api/products/${id}`);
        if (res.ok) {
            const product = await res.json();
            openProductFormModal(product);
        }
    } catch (err) {
        console.error('Error fetching product detail:', err);
    }
}

// Delete product details
async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product? This action is irreversible.')) {
        return;
    }

    try {
        const res = await fetch(`${BASE_URL}/api/admin/products/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(true)
        });

        if (res.ok) {
            showToast('Product deleted successfully', 'success');
            fetchInventory();
        } else {
            const data = await res.json();
            showToast(data.error || 'Failed to delete product', 'error');
        }
    } catch (err) {
        console.error('Error deleting product:', err);
    }
}

// Fetch all customer orders
async function fetchOrders() {
    try {
        const res = await fetch(`${BASE_URL}/api/admin/orders`, {
            method: 'GET',
            headers: getAuthHeaders(true)
        });

        if (res.ok) {
            const orders = await res.json();
            renderOrders(orders);
        }
    } catch (err) {
        console.error('Error fetching customer orders:', err);
    }
}

function renderOrders(orders) {
    const tbody = document.getElementById('admin-orders-table-body');
    tbody.innerHTML = '';

    if (orders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 30px;">No customer orders found in logs.</td></tr>`;
        return;
    }

    orders.forEach(o => {
        const date = o.createdAt ? o.createdAt.replace('T', ' ').substring(0, 16) : 'N/A';
        const invoiceUrl = `${BASE_URL}/api/orders/${o.id}/invoice`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td style="font-weight: bold; color: #fff;">${o.orderNumber}</td>
            <td>${date}</td>
            <td>
                <div style="font-weight: 500; color: #fff;">${o.customerName}</div>
                <div style="font-size: 11px; color: var(--text-muted); max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${o.shippingAddress}">${o.shippingAddress}</div>
            </td>
            <td>${o.phone}</td>
            <td style="font-weight: 600; color: #fff;">$${o.totalAmount.toLocaleString()}</td>
            <td>
                <div>${o.paymentMethod}</div>
                <div style="font-size: 11px; color: var(--text-muted);">${o.paymentStatus}</div>
            </td>
            <td>
                <span class="status-badge status-${o.status.toLowerCase()}">${o.status}</span>
            </td>
            <td>
                <select class="filter-select" style="padding: 6px 12px; font-size: 12px; margin-right: 8px;" onchange="updateOrderStatus(${o.id}, this.value)">
                    <option value="PENDING" ${o.status === 'PENDING' ? 'selected' : ''}>Pending</option>
                    <option value="SHIPPED" ${o.status === 'SHIPPED' ? 'selected' : ''}>Shipped</option>
                    <option value="DELIVERED" ${o.status === 'DELIVERED' ? 'selected' : ''}>Delivered</option>
                    <option value="CANCELLED" ${o.status === 'CANCELLED' ? 'selected' : ''}>Cancelled</option>
                </select>
                <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 12px;" onclick="printInvoice(${o.id})">
                    <i data-lucide="printer" style="width: 12px; height: 12px;"></i> Invoice
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
    lucide.createIcons();
}

async function updateOrderStatus(orderId, newStatus) {
    try {
        const res = await fetch(`${BASE_URL}/api/admin/orders/${orderId}/status?status=${newStatus}`, {
            method: 'PUT',
            headers: getAuthHeaders(true)
        });

        if (res.ok) {
            showToast(`Order status updated to ${newStatus}`, 'success');
            fetchOrders();
        } else {
            const data = await res.json();
            showToast(data.error || 'Failed to update order status', 'error');
        }
    } catch (err) {
        console.error('Error updating order status:', err);
    }
}

function printInvoice(orderId) {
    fetch(`${BASE_URL}/api/orders/${orderId}/invoice`, {
        headers: getAuthHeaders(true)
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
