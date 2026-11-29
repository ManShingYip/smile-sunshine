/**
 * ====================================
 * 📊 Sales Dashboard JavaScript
 * ====================================
 * Display statistics and recent orders
 */

$(document).ready(function() {
    console.log('📊 Sales dashboard loaded');
    
    // Check if current user is sales staff
    const currentUser = StorageManager.getCurrentUser();
    if (!currentUser || currentUser.role !== 'sales') {
        alert('⚠️ Please log in as sales staff first');
        window.location.href = '../login.html';
        return;
    }
    
    // Load statistics
    loadStatistics();
    
    // Load recent orders
    loadRecentOrders();
});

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
        order.status === 'pending' || order.status === 'processing'
    ).length;
    
    // Total number of products
    const totalProducts = toys.length;
    
    // Update statistics cards
    $('#totalOrders').text(totalOrders);
    $('#totalRevenue').text('$' + totalRevenue.toLocaleString());
    $('#pendingOrders').text(pendingOrders);
    $('#totalProducts').text(totalProducts);
    
    console.log('📊 Statistics updated:', {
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
        $('#recentOrdersTable').html(`
            <div style="text-align: center; padding: 2rem; color: #666;">
                <p>📭 No order data yet</p>
                <p style="font-size: 0.9rem;">Once customers place orders, they will appear here</p>
            </div>
        `);
        return;
    }
    
    // Sort by date (newest first), take the latest 5 orders
    const recentOrders = orders
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);
    
    // Generate order table
    let tableHtml = `
        <table class="data-table">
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
            <tbody>
    `;
    
    recentOrders.forEach(order => {
        const statusText = getStatusText(order.status);
        const statusClass = getStatusClass(order.status);
        const date = new Date(order.createdAt).toLocaleString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        tableHtml += `
            <tr>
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
            </tr>
        `;
    });
    
    tableHtml += `
            </tbody>
        </table>
        <div style="text-align: center; margin-top: 1rem;">
            <a href="sales-orders-manage.html" class="btn btn-secondary">View all orders</a>
        </div>
    `;
    
    $('#recentOrdersTable').html(tableHtml);
    console.log('📦 Recent orders loaded:', recentOrders.length, 'orders');
}

/**
 * Get order status text
 */
function getStatusText(status) {
    const statusMap = {
        'pending': 'Pending',
        'processing': 'Processing',
        'shipped': 'Shipped',
        'delivered': 'Completed',
        'cancelled': 'Cancelled',
        'pending-review': '⏳ Pending review',
        'approved': '✅ Approved',
        'rejected': '❌ Rejected'
    };
    return statusMap[status] || status;
}

/**
 * Get order status CSS class
 */
function getStatusClass(status) {
    const classMap = {
        'pending': 'warning',
        'processing': 'info',
        'shipped': 'primary',
        'delivered': 'success',
        'cancelled': 'danger',
        'pending-review': 'warning',
        'approved': 'success',
        'rejected': 'danger'
    };
    return classMap[status] || 'secondary';
}
