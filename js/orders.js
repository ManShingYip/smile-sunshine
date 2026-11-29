// ============================================
// orders.js - Order system management module
// Dependencies: storage.js, toys-data.js, cart.js, ui.js, jQuery
// ============================================

/**
 * Order Manager
 * Responsible for creating, querying, and updating order statuses
 */

// Order status constant
const ORDER_STATUS = {
    PENDING: 'pending',           // Pending
    PROCESSING: 'processing',     // Processing
    SHIPPED: 'shipped',           // Shipped
    DELIVERED: 'delivered',       // Delivered
    CANCELLED: 'cancelled',       // Cancelled
    PENDING_REVIEW: 'pending-review',  // Pending review (custom order)
    APPROVED: 'approved',         // Approved (custom order)
    REJECTED: 'rejected'// Rejected (custom order)
};

// Order status display text
const ORDER_STATUS_TEXT = {'pending': 'Pending','processing': 'Processing','shipped': 'Shipped','delivered': 'Delivered','cancelled': 'Cancelled','pending-review': ' Pending review','approved': ' Approved','rejected': ' Rejected'};

// ========== Order ID generation ==========

/**
 * Generate order ID
 * @returns {string} Order ID (format: ORD20251129001)
 */
function generateOrderId() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    
    // Get number of orders created today
    const allOrders = StorageManager.getAllOrders();
    const todayPrefix = `ORD${year}${month}${day}`;
    const todayOrders = allOrders.filter(order => 
        order.id && order.id.startsWith(todayPrefix)
    );
    
    const nextNumber = todayOrders.length + 1;
    
    return `${todayPrefix}${String(nextNumber).padStart(3, '0')}`;
}

// ========== Order creation ==========

/**
 * Validate cart (check stock)
 * @returns {Object} { isValid: boolean, issues: Array }
 */
function validateCart() {
    const cart = getCartDetails();
    const issues = [];
    
    cart.forEach(item => {
        const toy = item.toy;
        
        // Check if product exists
        if (!toy) {
            issues.push({
                toyId: item.toyId,
                toyName: 'Unknown product',
                issue: 'Product does not exist'});
            return;
        }
        
        // Check if product is inactive
        if (toy.status === 'inactive') {
            issues.push({
                toyId: item.toyId,
                toyName: toy.name,
                issue: 'Product is no longer available'});
            return;
        }
        
        // Check if stock is sufficient
        if (toy.stock < item.quantity) {
            issues.push({
                toyId: item.toyId,
                toyName: toy.name,
                issue: `Insufficient stock (need ${item.quantity}, only ${toy.stock} left)`});
        }
    });
    
    return {
        isValid: issues.length === 0,
        issues: issues
    };
}

/**
 * Update stock
 * @param {string} toyId - Toy ID
 * @param {number} change - Change amount (positive = increase, negative = decrease)
 * @returns {boolean} Whether succeeded
 */
function updateStock(toyId, change) {
    try {
        const toy = StorageManager.getToyById(toyId);
        if (!toy) {
            console.error(`Product ${toyId} does not exist`);
            return false;
        }
        
        const newStock = toy.stock + change;
        if (newStock < 0) {
                    console.error(`Insufficient stock: ${toy.name} (current: ${toy.stock}, change: ${change})`);
            return false;
        }
        
        toy.stock = newStock;
        return StorageManager.updateToy(toy);
    } catch (error) {
                console.error('Failed to update stock:', error);
        return false;
    }
}

/**
         * Create order
         * @param {Object} orderData - Order data
         * @returns {Object|null} Order object or null
 */
function createOrder(orderData) {
    try {
                // 1. Check login
        const currentUser = StorageManager.getCurrentUser();
        if (!currentUser || currentUser.role !== 'customer') {
                    showToast('Please log in as a customer first', 'warning');
            return null;
        }
        
                // 2. Check cart
        const cart = getCartDetails();
        if (cart.length === 0) {
                    showToast('Your cart is empty', 'warning');
            return null;
        }
        
                // 3. Validate stock
        const validation = validateCart();
        if (!validation.isValid) {
                    let message = 'There are issues with your cart:\n\n';
            validation.issues.forEach(issue => {
                message += `• ${issue.toyName}: ${issue.issue}\n`;
            });
                    showToast('There are issues with your cart, please check', 'error');
            alert(message);
            return null;
        }
        
                // 4. Build order object
        const order = {
            id: generateOrderId(),
            type: 'normal',
            userId: currentUser.id,
            userName: currentUser.name,
            userEmail: currentUser.email,
            status: ORDER_STATUS.PENDING,
            items: cart.map(item => ({
                toyId: item.toyId,
                toyName: item.toy.name,
                toyImage: item.toy.image,
                toyImageType: item.toy.imageType || 'builtin', // Comment removed
                price: item.toy.price,
                quantity: item.quantity,
                subtotal: item.subtotal
            })),
            shippingAddress: {
                name: orderData.receiverName || currentUser.name,
                phone: orderData.receiverPhone || currentUser.phone,
                address: orderData.shippingAddress || currentUser.address
            },
            paymentMethod: orderData.paymentMethod || 'credit_card',
            subtotal: orderData.subtotal,
            shipping: orderData.shipping,
            total: orderData.total,
            totalAmount: orderData.total,
            totalPrice: orderData.total,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            notes: orderData.notes || '',
            orderDate: new Date().toISOString(),
            comments: [],
            statusHistory: [{
                fromStatus: null,
                toStatus: ORDER_STATUS.PENDING,
                timestamp: new Date().toISOString(),
                changedBy: currentUser.id,
                changedByName: currentUser.name,
                note: 'Order placed by customer.'}]
        };
        
        // 5. Deduct stock (use new StorageManager method)
        let stockUpdateFailed = false;
        const stockErrors = [];
        
        order.items.forEach(item => {
            const result = StorageManager.deductStock(
                item.toyId, 
                item.quantity,`Order deduction (${order.id})`);
            
            if (!result.success) {
                stockUpdateFailed = true;
                stockErrors.push(`${item.toyName}: ${result.message}`);
            }
        });
        
        if (stockUpdateFailed) {
            const errorMsg = 'Failed to deduct stock:\n\n' + stockErrors.join('\n');
            alert(errorMsg);
            showToast('Stock update failed, please try again later', 'error');
            return null;
        }
        
        // 6. Save order
        const success = StorageManager.addOrder(order);
        if (!success) {
            showToast('Failed to create order', 'error');
            return null;
        }
        
        // 7. Clear cart
        clearCart();
        
        console.log(' Order created successfully:', order.id);
        return order;
        
    } catch (error) {
        console.error(' Failed to create order:', error);
        showToast('Failed to create order', 'error');
        return null;
    }
}

// ========== Order queries ==========

/**
 * Get all orders (for sales)
 * @returns {Array} Orders array
 */
function getAllOrders() {
    return StorageManager.getAllOrders();
}

/**
 * Get current user's orders
 * @returns {Array} Orders array
 */
function getUserOrders() {
    const currentUser = StorageManager.getCurrentUser();
    if (!currentUser) {
        return [];
    }
    
    return StorageManager.getUserOrders(currentUser.id);
}

/**
 * Get order by ID
 * @param {string} orderId - Order ID
 * @returns {Object|null} Order object or null
 */
function getOrderById(orderId) {
    return StorageManager.getOrderById(orderId);
}

/**
 * Filter orders by status
 * @param {string} status - Order status
 * @param {boolean} allOrders - Whether to query all orders (for sales)
 * @returns {Array} Orders array
 */
function getOrdersByStatus(status, allOrders = false) {
    const orders = allOrders ? getAllOrders() : getUserOrders();
    
    if (status === 'all') {
        return orders;
    }
    
    return orders.filter(order => order.status === status);
}

/**
 * Search orders
 * @param {string} keyword - Search keyword (order ID, product name, receiver)
 * @param {boolean} allOrders - Whether to query all orders (for sales)
 * @returns {Array} Orders array
 */
function searchOrders(keyword, allOrders = false) {
    const orders = allOrders ? getAllOrders() : getUserOrders();
    
    if (!keyword) {
        return orders;
    }
    
    const lowerKeyword = keyword.toLowerCase();
    
    return orders.filter(order => {
        // Search by order ID
        if (order.id.toLowerCase().includes(lowerKeyword)) {
            return true;
        }
        
        // Search by receiver name
        if (order.shippingAddress.name.toLowerCase().includes(lowerKeyword)) {
            return true;
        }
        
        // Search by product name
        const hasMatchingItem = order.items.some(item => 
            item.toyName.toLowerCase().includes(lowerKeyword)
        );
        
        return hasMatchingItem;
    });
}

// ========== Order status update ==========

/**
 * Update order status (for sales)
 * @param {string} orderId - Order ID
 * @param {string} newStatus - New status
 * @returns {boolean} Whether succeeded
 */
function updateOrderStatus(orderId, newStatus) {
    try {
        // 1. Check permission
        const currentUser = StorageManager.getCurrentUser();
        if (!currentUser || currentUser.role !== 'sales') {
            showToast('You do not have permission to update order status', 'error');
            return false;
        }
        
        // 2. Check status validity
        if (!Object.values(ORDER_STATUS).includes(newStatus)) {
            showToast('Invalid order status', 'error');
            return false;
        }
        
        // 3. Get order
        const order = getOrderById(orderId);
        if (!order) {
            showToast('Order does not exist', 'error');
            return false;
        }
        
        // 4. Check status flow constraints
        const statusFlow = {'pending': ['processing', 'cancelled'],           // Pending → Processing or Cancelled'processing': ['shipped', 'cancelled'],           // Processing → Shipped or Cancelled'shipped': ['delivered'],                         // Shipped → Delivered (final)'delivered': [],                                  // Delivered (final)'cancelled': []                                   // Cancelled (final)
        };
        
        const currentStatus = order.status;
        const allowedNextStatuses = statusFlow[currentStatus] || [];
        
        if (!allowedNextStatuses.includes(newStatus)) {
            if (currentStatus === 'shipped') {
                showToast(' Order has been shipped and can only be changed to "Delivered"', 'error');
            } else if (currentStatus === 'delivered') {
                showToast(' Order is completed and cannot be updated', 'error');
            } else if (currentStatus === 'cancelled') {
                showToast(' Order has been cancelled and cannot be updated', 'error');
            } else {
                showToast(` It is not allowed to change directly from "${ORDER_STATUS_TEXT[currentStatus]}" to "${ORDER_STATUS_TEXT[newStatus]}"`, 'error');
            }
            return false;
        }
        
        // 5. Update status
        const now = new Date().toISOString();
        order.status = newStatus;
        order.updatedAt = now;

        // Keep the tracking timeline in sync
        if (newStatus === 'processing') order.processingDate = now;
        if (newStatus === 'shipped') order.shippedDate = now;
        if (newStatus === 'delivered') order.deliveredDate = now;

        // Cancelling from the sales side must return the stock as well
        if (newStatus === 'cancelled') {
            order.cancelledDate = now;
            if (order.type !== 'customize') {
                order.items.forEach(item => {
                    StorageManager.restoreStock(
                        item.toyId,
                        item.quantity,`Order cancelled by sales (${orderId})`);
                });
            }
        }

        if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
        order.statusHistory.push({
            fromStatus: currentStatus,
            toStatus: newStatus,
            timestamp: now,
            changedBy: currentUser.id,
            changedByName: currentUser.name,
            note: 'Status updated by sales.'});

        const success = StorageManager.updateOrder(order);
        
        if (success) {
            showToast(`Order status updated to "${ORDER_STATUS_TEXT[newStatus]}"`, 'success');
            console.log(' Order status updated:', orderId, currentStatus, '→', newStatus);
            return true;
        } else {
            showToast('Update failed', 'error');
            return false;
        }
        
    } catch (error) {
        console.error(' Failed to update order status:', error);
        showToast('Update failed', 'error');
        return false;
    }
}

/**
 * Cancel order (for customers)
 * @param {string} orderId - Order ID
 * @returns {boolean} Whether succeeded
 */
function cancelOrder(orderId) {
    try {
        // 1. Get order
        const order = getOrderById(orderId);
        if (!order) {
            showToast('Order does not exist', 'error');
            return false;
        }
        
        // 2. Check if order belongs to current user
        const currentUser = StorageManager.getCurrentUser();
        if (!currentUser || order.userId !== currentUser.id) {
            showToast('You do not have permission to cancel this order', 'error');
            return false;
        }
        
        // 3. Check order status (only pending or processing can be cancelled)
        if (order.status !== ORDER_STATUS.PENDING && order.status !== ORDER_STATUS.PROCESSING) {
            showToast('This order cannot be cancelled', 'warning');
            return false;
        }
        
        // 4. Restore stock (use new StorageManager method)
        //    用 !== 'customize' 而非 === 'normal'，因為舊訂單與種子資料沒有 type 欄位
        if (order.type !== 'customize') {
            order.items.forEach(item => {
                const result = StorageManager.restoreStock(
                    item.toyId, 
                    item.quantity,`Order cancelled (${orderId})`);
                
                if (result.success) {
                    console.log(` Stock restored: ${item.toyName} +${item.quantity}`);
                } else {
                    console.error(` Failed to restore stock: ${result.message}`);
                }
            });
        }
        
        // 5. Update order status
        const cancelledAt = new Date().toISOString();
        order.status = ORDER_STATUS.CANCELLED;
        order.cancelledDate = cancelledAt;
        order.updatedAt = cancelledAt;

        if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
        order.statusHistory.push({
            fromStatus: 'pending',
            toStatus: ORDER_STATUS.CANCELLED,
            timestamp: cancelledAt,
            changedBy: currentUser.id,
            changedByName: currentUser.name,
            note: 'Order cancelled by customer.'});

        const success = StorageManager.updateOrder(order);
        
        if (success) {
            showToast('Order has been cancelled', 'success');
            console.log(' Order cancelled:', orderId);
            return true;
        } else {
            showToast('Cancellation failed', 'error');
            return false;
        }
        
    } catch (error) {
        console.error(' Failed to cancel order:', error);
        showToast('Cancellation failed', 'error');
        return false;
    }
}

/**
 * Approve customized order (for sales)
 * @param {string} orderId - Order ID
 * @returns {boolean} Whether succeeded
 */
function approveCustomizeOrder(orderId) {
    try {
        // 1. Check permission
        const currentUser = StorageManager.getCurrentUser();
        if (!currentUser || currentUser.role !== 'sales') {
            showToast('You do not have permission to approve orders', 'error');
            return false;
        }
        
        // 2. Get order
        const order = getOrderById(orderId);
        if (!order) {
            showToast('Order does not exist', 'error');
            return false;
        }
        
        // 3. Check order type
        if (order.type !== 'customize') {
            showToast('This is not a customized order', 'error');
            return false;
        }
        
        // 4. Check order status
        if (order.status !== 'pending-review') {
            showToast('This order cannot be approved', 'error');
            return false;
        }
        
        // 5. Update status
        order.status = 'approved';
        order.approvedBy = currentUser.id;
        order.approvedAt = new Date().toISOString();
        order.updatedAt = new Date().toISOString();
        const success = StorageManager.updateOrder(order);
        
        if (success) {
            showToast(' Customized order has been approved', 'success');
            console.log(' Order approved:', orderId);
            return true;
        } else {
            showToast('Approval failed', 'error');
            return false;
        }
        
    } catch (error) {
        console.error(' Failed to approve order:', error);
        showToast('Approval failed', 'error');
        return false;
    }
}

/**
 * Reject customized order (for sales)
 * @param {string} orderId - Order ID
 * @param {string} reason - Rejection reason
 * @returns {boolean} Whether succeeded
 */
function rejectCustomizeOrder(orderId, reason) {
    try {
        // 1. Check permission
        const currentUser = StorageManager.getCurrentUser();
        if (!currentUser || currentUser.role !== 'sales') {
            showToast('You do not have permission to reject orders', 'error');
            return false;
        }
        
        // 2. Get order
        const order = getOrderById(orderId);
        if (!order) {
            showToast('Order does not exist', 'error');
            return false;
        }
        
        // 3. Check order type
        if (order.type !== 'customize') {
            showToast('This is not a customized order', 'error');
            return false;
        }
        
        // 4. Check order status
        if (order.status !== 'pending-review') {
            showToast('This order cannot be rejected', 'error');
            return false;
        }
        
        // 5. Update status
        order.status = 'rejected';
        order.rejectedBy = currentUser.id;
        order.rejectedAt = new Date().toISOString();
        order.rejectionReason = reason || 'Does not meet customization requirements';
        order.updatedAt = new Date().toISOString();
        const success = StorageManager.updateOrder(order);
        
        if (success) {
            showToast(' Customized order has been rejected', 'success');
            console.log(' Order rejected:', orderId);
            return true;
        } else {
            showToast('Rejection failed', 'error');
            return false;
        }
        
    } catch (error) {
        console.error(' Failed to reject order:', error);
        showToast('Rejection failed', 'error');
        return false;
    }
}

/**
 * Show status update dialog (for sales)
 * @param {string} orderId - Order ID
 */
function showUpdateStatusDialog(orderId) {
    const order = getOrderById(orderId);
    if (!order) {
        showToast('Order does not exist', 'error');
        return;
    }
    
    // Decide available statuses based on order type and current status
    let availableStatuses = [];
    
    if (order.type === 'customize') {
        // Custom order status flow
        if (order.status === 'approved') {
            availableStatuses = [
                {value: 'processing', text: 'Processing - start production'},
                {value: 'shipped', text: 'Shipped - production finished and shipped'},
                {value: 'delivered', text: 'Delivered - customer has received the order'}
            ];
        } else if (order.status === 'processing') {
            availableStatuses = [
                {value: 'shipped', text: 'Shipped - production finished and shipped'},
                {value: 'delivered', text: 'Delivered - customer has received the order'}
            ];
        } else if (order.status === 'shipped') {
            availableStatuses = [
                {value: 'delivered', text: 'Delivered - customer has received the order'}
            ];
        }
    } else {
        // Normal order status flow
        if (order.status === 'pending') {
            availableStatuses = [
                {value: 'processing', text: 'Processing - start processing order'},
                {value: 'shipped', text: 'Shipped - ship directly'},
                {value: 'delivered', text: 'Delivered - customer has received the order'}
            ];
        } else if (order.status === 'processing') {
            availableStatuses = [
                {value: 'shipped', text: 'Shipped - order has been shipped'},
                {value: 'delivered', text: 'Delivered - customer has received the order'}
            ];
        } else if (order.status === 'shipped') {
            availableStatuses = [
                {value: 'delivered', text: 'Delivered - customer has received the order'}
            ];
        }
    }
    
    if (availableStatuses.length === 0) {
        showToast('This order status cannot be updated', 'warning');
        return;
    }
    
    // Replace window.prompt with a small in-page modal
    openStatusModal(order, availableStatuses, function (newStatus) {
        const success = updateOrderStatus(orderId, newStatus);
        if (success) {
            // Re-render the order list (no need to reload the page).
            setTimeout(() => {
                const currentPath = window.location.pathname;
                if (currentPath.includes('sales-orders-manage.html')) {
                    const statusFilter = $('#statusFilter').val();
                    const orders = statusFilter === 'all' ? getAllOrders() : getOrdersByStatus(statusFilter, true);
                    renderOrdersList('ordersContainer', orders);
                } else {
                    location.reload();
                }
            }, 400);
        }
    });
}

/**
 * Generic text prompt modal (replaces window.prompt)
 * @param {Object} options {title, message, defaultValue, confirmText}
 * @param {function(string)} onConfirm
 */
function openTextModal(options, onConfirm) {
    $('#textPromptModal').remove();

    const $modal = $(
        '<div id="textPromptModal" class="modal-overlay" role="dialog" aria-modal="true">' +
        '  <div class="modal-content" style="max-width: 460px;">' +
        '    <h3 style="margin:0 0 .35rem;">' + (options.title || 'Enter a value') + '</h3>' +
        (options.message
            ? '    <p style="margin:0 0 .9rem; color: var(--muted); font-size:.9rem;">' + options.message + '</p>'
            : '') +
        '    <textarea class="form-control" id="textPromptValue" rows="3" style="width:100%;"></textarea>' +
        '    <div style="display:flex; justify-content:flex-end; gap:.5rem; margin-top:1rem;">' +
        '      <button type="button" class="btn btn-secondary" data-close>Cancel</button>' +
        '      <button type="button" class="btn btn-primary" data-confirm>' +
        (options.confirmText || 'Confirm') + '</button>' +
        '    </div>' +
        '  </div>' +
        '</div>'
    );

    $modal.appendTo('body');
    $modal.find('#textPromptValue').val(options.defaultValue || '').trigger('focus');

    function close() {
        $modal.remove();
    }

    $modal.on('click', function (event) {
        if (event.target === this || $(event.target).is('[data-close]')) close();
    });

    $modal.on('click', '[data-confirm]', function () {
        const value = $modal.find('#textPromptValue').val();
        close();
        onConfirm(value);
    });

    $(document).one('keydown.textPrompt', function (event) {
        if (event.key === 'Escape') close();
    });
}

/**
 * Status picker modal (replaces the native prompt dialog)
 * @param {Object} order
 * @param {Array<{value:string,text:string}>} options
 * @param {function(string)} onConfirm
 */
function openStatusModal(order, options, onConfirm) {
    $('#statusPickerModal').remove();

    const buttons = options.map(function (option) {
        return '<button type="button" class="status-option" data-status="' + option.value + '">' +
            '<span class="status-option-value">' + ORDER_STATUS_TEXT[option.value] + '</span>' +
            '<span class="status-option-text">' + option.text + '</span>' +
            '</button>';
    }).join('');

    const $modal = $(
        '<div id="statusPickerModal" class="modal-overlay" role="dialog" aria-modal="true">' +
        '  <div class="modal-content" style="max-width: 460px;">' +
        '    <h3 style="margin:0 0 .25rem;">Update order status</h3>' +
        '    <p style="margin:0 0 1rem; color: var(--muted); font-size:.9rem;">' +
        '      ' + order.id + ' · currently ' + ORDER_STATUS_TEXT[order.status] +
        '    </p>' +
        '    <div class="status-option-list">' + buttons + '</div>' +
        '    <div style="display:flex; justify-content:flex-end; margin-top:1rem;">' +
        '      <button type="button" class="btn btn-secondary" data-close>Cancel</button>' +
        '    </div>' +
        '  </div>' +
        '</div>'
    );

    $modal.appendTo('body');
    if (typeof refreshIcons === 'function') refreshIcons($modal[0]);

    $modal.on('click', function (event) {
        if (event.target === this || $(event.target).is('[data-close]')) {
            $modal.remove();
        }
    });

    $modal.on('click', '.status-option', function () {
        const value = $(this).data('status');
        $modal.remove();
        onConfirm(value);
    });

    $(document).one('keydown.statusPicker', function (event) {
        if (event.key === 'Escape') $modal.remove();
    });
}

// ========== Order statistics ==========

/**
 * Get order statistics
 * @returns {Object} Stats data
 */
function getOrdersStats() {
    const orders = getAllOrders();
    
    const stats = {
        total: orders.length,
        pending: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
        totalRevenue: 0,
        avgOrderValue: 0
    };
    
    orders.forEach(order => {
        // Count per status
        stats[order.status] = (stats[order.status] || 0) + 1;
        
        // Calculate total revenue (exclude cancelled)
        if (order.status !== ORDER_STATUS.CANCELLED) {
            stats.totalRevenue += order.total;
        }
    });
    
    // Calculate average order value
    const activeOrders = orders.filter(o => o.status !== ORDER_STATUS.CANCELLED);
    stats.avgOrderValue = activeOrders.length > 0 
        ? stats.totalRevenue / activeOrders.length 
        : 0;
    
    return stats;
}

// ========== Order rendering ==========

/**
 * Render normal order card
 * @param {Object} order - Order object
 * @param {string} statusClass - Status CSS class
 * @returns {string} HTML string
 */
function renderNormalOrderCard(order, statusClass) {
    return `<div class="order-card card ${statusClass}" data-order-id="${order.id}">
            <div class="order-header">
                <h3>Order ID: ${order.id}</h3>
                <span class="order-status status-${order.status}">
                    ${ORDER_STATUS_TEXT[order.status]}
                </span>
            </div>
            <div class="order-info">
                <p><strong>Order time:</strong> ${formatDate(order.createdAt)}</p>
                <p><strong>Receiver:</strong> ${order.shippingAddress?.name || order.userName || 'Not provided'}</p>
                <p><strong>Phone:</strong> ${order.shippingAddress?.phone || order.userPhone || 'Not provided'}</p>
                <p><strong>Shipping address:</strong> ${order.shippingAddress?.address || order.deliveryAddress || 'Not provided'}</p>
            </div>
            <div class="order-items">
                <h4>Ordered items:</h4>
                <ul>
                    ${(order.items && order.items.length > 0) ? order.items.map(item => {
                        // Comment removed
                        let imagePath;
                        if (item.toyImageType === 'uploaded') {
                            // Comment removed
                            imagePath = item.toyImage || 'image/toys/toy_001.jpg';
                        } else if (item.toyImageType === 'url') {
                            // Comment removed
                            imagePath = item.toyImage || 'image/toys/toy_001.jpg';
                        } else {
                            // Comment removed
                            const toyImage = item.toyImage || item.image || 'image/toys/toy_001.jpg';
                            imagePath = fixImagePath(toyImage);
                        }
                        
                        return `<li>
                                <img src="${imagePath}" alt="${item.toyName || item.name}"style="width: 50px; height: 50px; object-fit: cover;"onerror="this.onerror=null; this.src='${fixImagePath('image/toys/toy_001.jpg')}';">
                                ${item.toyName || item.name} × ${item.quantity} = ${formatPrice(item.subtotal)}
                            </li>`;
                    }).join('') : '<li style="color: #999;">No product information</li>'}
                </ul>
            </div>
            <div class="order-total">
                <p><strong>Order amount:</strong> ${formatPrice(order.total || order.totalPrice || 0)}</p>
            </div>
            <div class="order-actions">
                ${(order.items && order.items.length > 0) ? `<button class="btn btn-primary view-order-btn" data-order-id="${order.id}">
                    View details
                </button>` : ''}
                ${(() => {
                    const currentUser = StorageManager.getCurrentUser();
                    const isSales = currentUser && currentUser.role === 'sales';
                    const isCustomer = currentUser && currentUser.role === 'customer';
                    
                    // Sales-only buttons
                    if (isSales && ['pending', 'processing', 'shipped'].includes(order.status)) {
                        return `<button class="btn btn-info update-status-btn" data-order-id="${order.id}">
                                 Update status
                            </button>`;
                    }
                    
                    // Customer-only buttons
                    if (isCustomer && (order.status === ORDER_STATUS.PENDING || order.status === ORDER_STATUS.PROCESSING)) {
                        return `<button class="btn btn-danger cancel-order-btn" data-order-id="${order.id}">
                                Cancel order
                            </button>`;
                    }
                    
                    return '';
                })()}
            </div>
        </div>`;
}

/**
 * Render customized order card
 * @param {Object} order - Customized order object
 * @param {string} statusClass - Status CSS class
 * @returns {string} HTML string
 */
function renderCustomizeOrderCard(order, statusClass) {
    // Customization info directly from order object
    const toyTypeName = order.toyTypeName || order.toyType || 'Not specified';
    const sizeName = order.sizeName || order.size || 'Not specified';
    const customName = order.customName || '';
    const colorName = order.colorName || 'Default color';
    const specialRequest = order.specialRequest || '';
    
    // Build customization details
    let customDetails = [];
    if (customName) {
        customDetails.push(`Engraving: ${customName}`);
    }
    if (order.color && order.color !== 'default') {
        customDetails.push(`Color: ${colorName}`);
    }
    if (specialRequest) {
        customDetails.push(`Special request: ${specialRequest}`);
    }
    
    // Recipient info
    const recipientName = order.customerName || order.contact?.name || order.shippingAddress?.name || order.userName || 'Not provided';
    const recipientPhone = order.customerPhone || order.contact?.phone || order.shippingAddress?.phone || 'Not provided';
    const recipientAddress = order.deliveryAddress || order.contact?.address || order.shippingAddress?.address || 'Not provided';
    
    return `<div class="order-card card customize-order ${statusClass}" data-order-id="${order.id}">
            <div class="order-header">
                <h3>
                    Order ID: ${order.id}
                    <span style="background: linear-gradient(135deg, #f43f5e 0%, #be123c 100%); 
                                 color: white; padding: 0.25rem 0.75rem; border-radius: 20px; 
                                 font-size: 0.85rem; margin-left: 0.5rem;">
                         Customized
                    </span>
                </h3>
                <span class="order-status status-${order.status}">
                    ${ORDER_STATUS_TEXT[order.status] || order.status}
                </span>
            </div>
            
            <div class="order-info">
                <p><strong>Order time:</strong> ${formatDate(order.createdAt)}</p>
                <p><strong>Receiver:</strong> ${recipientName}</p>
                <p><strong>Phone:</strong> ${recipientPhone}</p>
                <p><strong>Shipping address:</strong> ${recipientAddress}</p>
            </div>
            
            <div class="order-items customize-details">
                <h4>Customized product details:</h4>
                <div style="background: #f8f9fa; padding: 1rem; border-radius: 8px; margin-top: 0.5rem;">
                    <p><strong> Toy type:</strong> ${toyTypeName}</p>
                    <p><strong> Size:</strong> ${sizeName}</p>
                    <p><strong> Quantity:</strong> ${order.quantity || 1}</p>
                    ${customDetails.length > 0 ? `<div style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid #dee2e6;">
                            <p><strong>Personalization options:</strong></p>
                            <ul style="margin-left: 1.5rem; margin-top: 0.5rem;">
                                ${customDetails.map(detail => `<li>${detail}</li>`).join('')}
                            </ul>
                        </div>` : ''}
                </div>
            </div>
            
            <div class="order-total">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span>Base price:</span>
                    <span>${formatPrice(order.basePrice || 0)}</span>
                </div>
                ${order.sizePrice > 0 ? `<div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>Size fee:</span>
                        <span>+${formatPrice(order.sizePrice)}</span>
                    </div>` : ''}
                ${order.customNamePrice > 0 ? `<div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>Engraving fee:</span>
                        <span>+${formatPrice(order.customNamePrice)}</span>
                    </div>` : ''}
                ${order.colorPrice > 0 ? `<div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>Color fee:</span>
                        <span>+${formatPrice(order.colorPrice)}</span>
                    </div>` : ''}
                ${order.specialPrice > 0 ? `<div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>Special request fee:</span>
                        <span>+${formatPrice(order.specialPrice)}</span>
                    </div>` : ''}
                <div style="display: flex; justify-content: space-between; padding-top: 0.5rem; border-top: 1px solid var(--line); font-size: 1.15rem; font-weight: 700; color: var(--ink);">
                    <span>Total:</span>
                    <span>${formatPrice(order.totalPrice || order.total || 0)}</span>
                </div>
            </div>
            
            ${order.status === 'pending-review' ? `<div style="background: #fff3cd; padding: 1rem; border-radius: 8px; margin: 1rem 0; border-left: 4px solid #d97706;">
                    <p style="margin: 0; color: #856404;">
                        <strong> Order under review</strong><br>
                        Our sales staff will contact you within 1-2 working days to confirm order details.
                    </p>
                </div>` : ''}
            
            ${order.status === 'approved' ? `<div style="background: #d4edda; padding: 1rem; border-radius: 8px; margin: 1rem 0; border-left: 4px solid #059669;">
                    <p style="margin: 0; color: #155724;">
                        <strong> Order approved</strong><br>
                        Your customized toy is about to go into production and is expected to be completed in 7-14 working days.
                    </p>
                </div>` : ''}
            
            ${order.status === 'rejected' ? `<div style="background: #f8d7da; padding: 1rem; border-radius: 8px; margin: 1rem 0; border-left: 4px solid #e11d48;">
                    <p style="margin: 0; color: #721c24;">
                        <strong> Order rejected</strong><br>
                        ${order.rejectionReason ? `Reason: ${order.rejectionReason}` : 'Please contact customer service for more details.'}
                    </p>
                </div>` : ''}
            
            ${order.notes ? `<div style="background: #e7f3ff; padding: 1rem; border-radius: 8px; margin: 1rem 0;">
                    <p style="margin: 0; color: #004085;">
                        <strong> Notes:</strong> ${order.notes}
                    </p>
                </div>` : ''}
            
            <div class="order-actions">
                <button class="btn btn-primary view-order-btn" data-order-id="${order.id}">
                    View details
                </button>
                ${(() => {
                    const currentUser = StorageManager.getCurrentUser();
                    const isSales = currentUser && currentUser.role === 'sales';
                    const isCustomer = currentUser && currentUser.role === 'customer';
                    
                    // Sales-only buttons
                    if (isSales) {
                        if (order.status === 'pending-review') {
                            return `<button class="btn btn-success approve-customize-btn" data-order-id="${order.id}">
                                     Approve order
                                </button>
                                <button class="btn btn-danger reject-customize-btn" data-order-id="${order.id}">
                                     Reject order
                                </button>`;
                        } else if (['approved', 'processing', 'shipped'].includes(order.status)) {
                            return `<button class="btn btn-info update-status-btn" data-order-id="${order.id}">
                                     Update status
                                </button>`;
                        }
                    }
                    
                    // Customer-only buttons
                    if (isCustomer && order.status === 'pending-review') {
                        return `<button class="btn btn-danger cancel-order-btn" data-order-id="${order.id}">
                                Cancel order
                            </button>`;
                    }
                    
                    return '';
                })()}
            </div>
        </div>`;
}

/**
 * Render orders list
 * @param {string} containerId - Container element ID
 * @param {Array} orders - Orders array
 */
function renderOrdersList(containerId, orders) {
    const $container = $(`#${containerId}`);
    
    if (!$container.length) {
        console.error(' Container not found:', containerId);
        return;
    }
    
    if (!orders || orders.length === 0) {
        $container.html(`<div class="alert alert-info" style="text-align: center; padding: 2rem;">
                <h3> No orders</h3>
                <p>There are currently no orders matching the criteria</p>
            </div>`);

        if (window.SS_I18N) {
            SS_I18N.apply();
        }
        return;
    }
    
    // Sort by date (newest first)
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    let html = '<div class="orders-list">';
    
    orders.forEach(order => {
        const statusClass = order.status === ORDER_STATUS.CANCELLED ? 'cancelled': order.status === ORDER_STATUS.DELIVERED ? 'completed': 'active';
        
        // Check whether customized order
        const isCustomize = order.type === 'customize';
        
        if (isCustomize) {
            // Render customized order
            html += renderCustomizeOrderCard(order, statusClass);
        } else {
            // Render normal order
            html += renderNormalOrderCard(order, statusClass);
        }
    });
    
    html += '</div>';
    $container.html(html);

    // Bind events
    bindOrdersEvents();

    // Order cards are injected after i18n's first pass
    if (window.SS_I18N) {
        SS_I18N.apply();
    }
}

/**
 * Bind order events
 */
function bindOrdersEvents() {
    // View details
    $('.view-order-btn').off('click').on('click', function() {
        const orderId = $(this).data('order-id');
        
        // Fix: decide path based on current page location
        const currentPath = window.location.pathname;
        let targetUrl;
        
        if (currentPath.includes('/pages-sales/') || currentPath.includes('\\pages-sales\\')) {
            // In pages-sales subdirectory, go up one level
            targetUrl = `../order-detail.html?id=${orderId}`;
        } else {
            // In root directory
            targetUrl = `order-detail.html?id=${orderId}`;
        }
        
        window.location.href = targetUrl;
    });
    
    // Cancel order
    $('.cancel-order-btn').off('click').on('click', function() {
        const orderId = $(this).data('order-id');
        const order = getOrderById(orderId);
        
        if (confirm(`Are you sure you want to cancel order "${order.id}"?\nStock of products in this order will be restored.`)) {
            const success = cancelOrder(orderId);
            if (success) {
                // Re-render
                const orders = getUserOrders();
                renderOrdersList('ordersContainer', orders);
            }
        }
    });
    
    // Approve customized order (for sales)
    $('.approve-customize-btn').off('click').on('click', function() {
        const orderId = $(this).data('order-id');
        const order = getOrderById(orderId);
        
        if (confirm(`Are you sure you want to approve customized order "${order.id}"?\n\nProduction will start after approval.`)) {
            const success = approveCustomizeOrder(orderId);
            if (success) {
                // Re-render the order list (no need to reload the page).
                setTimeout(() => {
                    const currentPath = window.location.pathname;
                    if (currentPath.includes('sales-orders-manage.html')) {
                        // Sales orders management page
                        const statusFilter = $('#statusFilter').val();
                        const orders = statusFilter === 'all' ? getAllOrders() : getOrdersByStatus(statusFilter, true);
                        renderOrdersList('ordersContainer', orders);
                    } else {
                        // Other pages: reload
                        location.reload();
                    }
                }, 500);
            }
        }
    });
    
    // Reject customized order (for sales)
    $('.reject-customize-btn').off('click').on('click', function() {
        const orderId = $(this).data('order-id');
        const order = getOrderById(orderId);
        
        openTextModal({
            title: 'Reject customisation request',
            message: 'Order ' + order.id + '. The reason will be sent to the customer.',
            defaultValue: 'Does not meet customization requirements',
            confirmText: 'Reject order'
        }, function (reason) {
            if (!reason || !reason.trim()) return;

            const success = rejectCustomizeOrder(orderId, reason);
            if (!success) return;

            setTimeout(() => {
                const currentPath = window.location.pathname;
                if (currentPath.includes('sales-orders-manage.html')) {
                    const statusFilter = $('#statusFilter').val();
                    const orders = statusFilter === 'all' ? getAllOrders() : getOrdersByStatus(statusFilter, true);
                    renderOrdersList('ordersContainer', orders);
                } else {
                    location.reload();
                }
            }, 400);
        });
    });
    
    // Update order status (for sales)
    $('.update-status-btn').off('click').on('click', function() {
        const orderId = $(this).data('order-id');
        showUpdateStatusDialog(orderId);
    });
}

// ========== Page initialization ==========

/**
 * Initialize customer orders page
 */
function initCustomerOrdersPage() {
    // Check permission
    if (!checkPermission('customer')) {
        return;
    }
    
    // Get orders
    const orders = getUserOrders();
    
    // Render orders list
    renderOrdersList('ordersContainer', orders);
    
    // Status filter
    $('#statusFilter').on('change', function() {
        const status = $(this).val();
        const filteredOrders = getOrdersByStatus(status, false);
        renderOrdersList('ordersContainer', filteredOrders);
    });
    
    console.log(' Customer orders page initialized');
}

/**
 * Initialize sales orders management page
 */
function initSalesOrdersPage() {
    // Check permission
    if (!checkPermission('sales')) {
        return;
    }
    
    // Get all orders
    const orders = getAllOrders();
    
    // Render orders list
    renderOrdersList('ordersContainer', orders);
    
    // Show statistics
    const stats = getOrdersStats();
    $('#totalOrders').text(stats.total);
    $('#pendingOrders').text(stats.pending);
    $('#totalRevenue').text(formatPrice(stats.totalRevenue));
    
    // Status filter
    $('#statusFilter').on('change', function() {
        const status = $(this).val();
        const filteredOrders = getOrdersByStatus(status, true);
        renderOrdersList('ordersContainer', filteredOrders);
    });
    
    // Search orders
    $('#searchOrders').on('input', function() {
        const keyword = $(this).val();
        const filteredOrders = searchOrders(keyword, true);
        renderOrdersList('ordersContainer', filteredOrders);
    });

    // Deep link support: ?status=pending 或 ?id=ORD...
    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get('status');
    const idParam = params.get('id');

    if (statusParam && statusParam !== 'all') {
        $('#statusFilter').val(statusParam);
        renderOrdersList('ordersContainer', getOrdersByStatus(statusParam, true));
    }

    if (idParam) {
        if (!statusParam || statusParam === 'all') {
            $('#statusFilter').val('all');
            renderOrdersList('ordersContainer', orders);
        }
        // 等 DOM 落地後高亮並捲到該筆訂單
        setTimeout(function() {
            const $button = $('.view-order-btn[data-order-id="' + idParam + '"]').first();
            if (!$button.length) {
                showToast('Order not found in the current list', 'warning');
                return;
            }
            const $card = $button.closest('.order-card, .orders-list > *').first();
            $card.addClass('order-highlight');
            if ($card[0] && $card[0].scrollIntoView) {
                $card[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 150);
    }
    
    console.log(' Sales orders management page initialized');
}

// ========== Auto initialization ==========

$(document).ready(function() {
    const currentPath = window.location.pathname;
    
    if (currentPath.includes('customer-orders.html')) {
        initCustomerOrdersPage();
    } else if (currentPath.includes('sales-orders-manage.html')) {
        initSalesOrdersPage();
    }
    
    console.log(' Orders.js loaded');
});
