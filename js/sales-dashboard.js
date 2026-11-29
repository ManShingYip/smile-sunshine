/**
 * ====================================
 *  Sales Dashboard JavaScript
 * ====================================
 * Display statistics and recent orders
 */

$(document).ready(function() {
    console.log(' Sales dashboard loaded');
    
    // Check if current user is sales staff
    const currentUser = StorageManager.getCurrentUser();
    if (!currentUser || currentUser.role !== 'sales') {
        alert(' Please log in as sales staff first');
        window.location.href = '../login.html';
        return;
    }
    
    // Load statistics
    loadStatistics();
    
    // Load recent orders
    loadRecentOrders();

    // Load low stock warning
    loadLowStock();
});

/**
 * Render the low-stock warning card (link into inventory management)
 */
function loadLowStock() {
    const $container = $('#lowStockList');
    if (!$container.length) return;

    const toys = StorageManager.getToys() || [];
    const low = toys
        .filter(function (toy) { return Number(toy.stock) <= 10; })
        .sort(function (a, b) { return Number(a.stock) - Number(b.stock); });

    // 若冇真正低庫存，就顯示最低的三個，令這個區塊喺 demo 都發揮作用
    const list = low.length
        ? low
        : toys.slice().sort(function (a, b) { return Number(a.stock) - Number(b.stock); }).slice(0, 3);

    if (list.length === 0) {
        $container.html('<p style="color: var(--muted); margin: 0;">No products yet.</p>');
        return;
    }

    const note = low.length
        ? ''
        : '<p style="color: var(--muted); margin: 0 0 .6rem; font-size: .85rem;">' +
          'No product is below the reorder point — showing the three lowest.</p>';

    const html = list.map(function (toy) {
        const stock = Number(toy.stock);
        const level = stock === 0 ? 'out' : stock <= 10 ? 'low' : '';
        const image = typeof fixImagePath === 'function' ? fixImagePath(toy.image) : '../' + toy.image;
        return '<a class="low-stock-item" href="sales-stock-manage.html?highlight=' +
            encodeURIComponent(toy.id) + '">' +
            '<img src="' + image + '" alt="">' +
            '<span class="low-stock-name">' + toy.name + '</span>' +
            '<span class="toy-stock ' + level + '">' + stock + ' left</span>' +
            '</a>';
    }).join('');

    $container.html(note + '<div class="low-stock-grid">' + html + '</div>');
}

/**
 * Load statistics
 */
function loadStatistics() {
    // Get all orders
    const orders = StorageManager.getOrders();
    
    // Get all toys
    const toys = StorageManager.getToys();
    
    // Calculate statistics
    const totalOrders = orders.length;
    
    // Calculate total revenue (only completed orders)
    const completedOrders = orders.filter(order => order.status === 'delivered');
    const totalRevenue = completedOrders.reduce((sum, order) => sum + (order.totalPrice || order.total || 0), 0);
    
    // Calculate pending orders (pending and processing)
    const pendingOrders = orders.filter(order => 
        order.status === 'pending' || order.status === 'processing').length;
    
    // Total number of products
    const totalProducts = toys.length;
    
    // Update statistics cards
    $('#totalOrders').text(totalOrders);
    $('#totalRevenue').text('$' + totalRevenue.toLocaleString());
    $('#pendingOrders').text(pendingOrders);
    $('#totalProducts').text(totalProducts);
    
    console.log(' Statistics updated:', {
        totalOrders,
        totalRevenue,
        pendingOrders,
        totalProducts
    });
}

/**
 * Load recent orders
 */
function loadRecentOrders() {
    const orders = StorageManager.getOrders();
    
    if (orders.length === 0) {
        $('#recentOrdersTable').html(`<div style="text-align: center; padding: 2rem; color: #666;">
                <p> No order data yet</p>
                <p style="font-size: 0.9rem;">Once customers place orders, they will appear here</p>
            </div>`);
        return;
    }
    
    // Sort by date (newest first), take the latest 5 orders
    const recentOrders = orders
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);
    
    // Generate order table
    let tableHtml = `<table class="table">
            <thead>
                <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>`;
    
    recentOrders.forEach(order => {
        const statusText = getStatusText(order.status);
        const statusClass = getStatusClass(order.status);
        const date = new Date(order.createdAt).toLocaleString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'});
        
        tableHtml += `<tr>
                <td><strong>${order.id}</strong></td>
                <td>${order.userName || order.customerName || 'Unknown customer'}</td>
                <td><strong>$${(order.totalPrice || order.total || 0).toLocaleString()}</strong></td>
                <td><span class="status-badge status-${statusClass}">${statusText}</span></td>
                <td>${date}</td>
                <td>
                    <a href="sales-orders-manage.html?id=${order.id}" class="btn btn-sm btn-primary">
                        View details
                    </a>
                </td>
            </tr>`;
    });
    
    tableHtml += `</tbody>
        </table>
        <div style="text-align: center; margin-top: 1rem;">
            <a href="sales-orders-manage.html" class="btn btn-secondary">View all orders</a>
        </div>`;
    
    $('#recentOrdersTable').html(tableHtml);
    console.log(' Recent orders loaded:', recentOrders.length, 'orders');
}

/**
 * Get order status text
 */
function getStatusText(status) {
    const statusMap = {'pending': 'Pending','processing': 'Processing','shipped': 'Shipped','delivered': 'Completed','cancelled': 'Cancelled','pending-review': ' Pending review','approved': ' Approved','rejected': ' Rejected'};
    return statusMap[status] || status;
}

/**
 * Get order status CSS class
 */
function getStatusClass(status) {
    const classMap = {'pending': 'warning','processing': 'info','shipped': 'primary','delivered': 'success','cancelled': 'danger','pending-review': 'warning','approved': 'success','rejected': 'danger'};
    return classMap[status] || 'secondary';
}
