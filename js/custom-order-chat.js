/**
 * ====================================
 * 💬 Custom Order Communication System
 * ====================================
 * Handles comments, status updates and communication for custom orders
 */

/**
 * Comment manager
 */
const CommentManager = {
    
    /**
     * Add a comment to an order
     * @param {string} orderId - Order ID
     * @param {string} content - Comment content
     * @returns {Object|null} New comment object or null
     */
    addComment: function(orderId, content) {
        const currentUser = StorageManager.getCurrentUser();
        
        if (!currentUser) {
            console.error('❌ You must be logged in to leave a comment');
            return null;
        }
        
        if (!content || content.trim() === '') {
            console.error('❌ Comment content cannot be empty');
            return null;
        }
        
        // Get order
        const allOrders = StorageManager.getAllOrders();
        const order = allOrders.find(o => o.id === orderId);
        
        if (!order) {
            console.error('❌ Order not found:', orderId);
            return null;
        }
        
        // Permission check: customers can only comment on their own orders; sales can comment on all orders
        if (currentUser.role === 'customer' && order.userId !== currentUser.id) {
            console.error('❌ You are not allowed to comment on this order');
            return null;
        }
        
        // Build comment object
        const comment = {
            id: 'comment_' + Date.now(),
            userId: currentUser.id,
            userName: currentUser.name || currentUser.username || currentUser.email?.split('@')[0] || 'Unknown user',
            role: currentUser.role,
            content: content.trim(),
            timestamp: new Date().toISOString(),
            isRead: false
        };
        
        // Initialize comments array
        if (!order.comments) {
            order.comments = [];
        }
        
        // Add comment
        order.comments.push(comment);
        
        // Update order
        const orderIndex = allOrders.findIndex(o => o.id === orderId);
        allOrders[orderIndex] = order;
        StorageManager.setAllOrders(allOrders);
        
        console.log('✅ Comment added:', comment);
        return comment;
    },
    
    /**
     * Get all comments for an order
     * @param {string} orderId - Order ID
     * @returns {Array} Comment array
     */
    getComments: function(orderId) {
        const allOrders = StorageManager.getAllOrders();
        const order = allOrders.find(o => o.id === orderId);
        
        if (!order) {
            console.error('❌ Order not found:', orderId);
            return [];
        }
        
        return order.comments || [];
    },
    
    /**
     * Mark a comment as read
     * @param {string} orderId - Order ID
     * @param {string} commentId - Comment ID
     * @returns {boolean} Whether operation succeeded
     */
    markAsRead: function(orderId, commentId) {
        const allOrders = StorageManager.getAllOrders();
        const order = allOrders.find(o => o.id === orderId);
        
        if (!order || !order.comments) {
            return false;
        }
        
        const comment = order.comments.find(c => c.id === commentId);
        if (comment) {
            comment.isRead = true;
            
            const orderIndex = allOrders.findIndex(o => o.id === orderId);
            allOrders[orderIndex] = order;
            StorageManager.setAllOrders(allOrders);
            
            return true;
        }
        
        return false;
    },
    
    /**
     * Get unread comment count
     * @param {string} orderId - Order ID
     * @param {string} forRole - For which role to count unread (customer or sales)
     * @returns {number} Unread count
     */
    getUnreadCount: function(orderId, forRole) {
        const comments = this.getComments(orderId);
        
        // Count unread comments sent by the other side
        const targetRole = forRole === 'customer' ? 'sales' : 'customer';
        return comments.filter(c => c.role === targetRole && !c.isRead).length;
    }
};

/**
 * Order status management
 */
const CustomOrderManager = {
    
    /**
     * Allowed status transition rules
     */
    STATUS_FLOW: {
        'pending-review': ['approved', 'need-modification', 'rejected'],
        'need-modification': ['approved', 'rejected'],
        'approved': ['processing'],
        'processing': ['shipped'],
        'shipped': ['delivered'],
        'rejected': [], // Final state
        'delivered': []  // Final state
    },
    
    /**
     * Status display text
     */
    STATUS_TEXT: {
        'pending-review': '⏳ Under review',
        'need-modification': '📝 Needs modification',
        'approved': '✅ Approved',
        'rejected': '❌ Rejected',
        'processing': '🏭 In production',
        'shipped': '🚚 Shipped',
        'delivered': '✅ Delivered'
    },
    
    /**
     * Update order status
     * @param {string} orderId - Order ID
     * @param {string} newStatus - New status
     * @param {Object} options - Options {note, adjustedPrice, priceReason}
     * @returns {boolean} Whether operation succeeded
     */
    updateStatus: function(orderId, newStatus, options = {}) {
        const currentUser = StorageManager.getCurrentUser();
        
        // Permission check: only sales can update status
        if (!currentUser || currentUser.role !== 'sales') {
            console.error('❌ Only sales staff can update order status');
            return false;
        }
        
        // Get order
        const allOrders = StorageManager.getAllOrders();
        const order = allOrders.find(o => o.id === orderId);
        
        if (!order) {
            console.error('❌ Order not found:', orderId);
            return false;
        }
        
        // Check if status transition is allowed
        const allowedStatuses = this.STATUS_FLOW[order.status] || [];
        if (!allowedStatuses.includes(newStatus)) {
            console.error(`❌ Not allowed to change from "${order.status}" to "${newStatus}"`);
            return false;
        }
        
        // Record old status
        const oldStatus = order.status;
        
        // Update status
        order.status = newStatus;
        order.updatedAt = new Date().toISOString();
        
        // Initialize status history
        if (!order.statusHistory) {
            order.statusHistory = [];
        }
        
        // Add status change record
        const historyEntry = {
            fromStatus: oldStatus,
            toStatus: newStatus,
            timestamp: new Date().toISOString(),
            changedBy: currentUser.id,
            changedByName: currentUser.name || currentUser.username || 'Sales staff',
            note: options.note || ''
        };
        
        order.statusHistory.push(historyEntry);
        
        // Handle rejection reason
        if (newStatus === 'rejected' && options.note) {
            order.rejectionReason = options.note;
        }
        
        // Handle price adjustment
        if (options.adjustedPrice && options.adjustedPrice !== order.totalPrice) {
            order.originalPrice = order.totalPrice;
            order.adjustedPrice = options.adjustedPrice;
            order.priceAdjustmentReason = options.priceReason || 'Sales adjustment';
            order.totalPrice = options.adjustedPrice; // Update total price
        }
        
        // Add sales note
        if (options.note) {
            order.salesNotes = options.note;
        }
        
        // Update order
        const orderIndex = allOrders.findIndex(o => o.id === orderId);
        allOrders[orderIndex] = order;
        StorageManager.setAllOrders(allOrders);
        
        console.log(`✅ Order status updated: ${oldStatus} → ${newStatus}`, order);
        
        // Automatically add system comment
        this.addSystemComment(orderId, newStatus, options.note);
        
        return true;
    },
    
    /**
     * Approve order
     * @param {string} orderId - Order ID
     * @param {string} note - Note
     * @returns {boolean} Whether operation succeeded
     */
    approve: function(orderId, note = '') {
        return this.updateStatus(orderId, 'approved', { 
            note: note || 'Order has been approved and production will start soon' 
        });
    },
    
    /**
     * Reject order
     * @param {string} orderId - Order ID
     * @param {string} reason - Rejection reason
     * @returns {boolean} Whether operation succeeded
     */
    reject: function(orderId, reason) {
        if (!reason || reason.trim() === '') {
            console.error('❌ A reason is required to reject an order');
            return false;
        }
        
        return this.updateStatus(orderId, 'rejected', { 
            note: reason 
        });
    },
    
    /**
     * Request order modification
     * @param {string} orderId - Order ID
     * @param {string} suggestion - Modification suggestion
     * @param {number} adjustedPrice - Adjusted price (optional)
     * @param {string} priceReason - Price adjustment reason (optional)
     * @returns {boolean} Whether operation succeeded
     */
    requestModification: function(orderId, suggestion, adjustedPrice = null, priceReason = '') {
        if (!suggestion || suggestion.trim() === '') {
            console.error('❌ A suggestion is required to request modification');
            return false;
        }
        
        const options = { note: suggestion };
        
        if (adjustedPrice) {
            options.adjustedPrice = adjustedPrice;
            options.priceReason = priceReason;
        }
        
        return this.updateStatus(orderId, 'need-modification', options);
    },
    
    /**
     * Add system comment (status change notification)
     * @param {string} orderId - Order ID
     * @param {string} newStatus - New status
     * @param {string} note - Note
     */
    addSystemComment: function(orderId, newStatus, note) {
        const allOrders = StorageManager.getAllOrders();
        const order = allOrders.find(o => o.id === orderId);
        
        if (!order) return;
        
        if (!order.comments) {
            order.comments = [];
        }
        
        const statusText = this.STATUS_TEXT[newStatus] || newStatus;
        let content = `📢 System notice: order status has been updated to "${statusText}"`;
        
        if (note) {
            content += `\n\n${note}`;
        }
        
        const systemComment = {
            id: 'system_' + Date.now(),
            userId: 'system',
            userName: 'System',
            role: 'system',
            content: content,
            timestamp: new Date().toISOString(),
            isRead: false,
            isSystem: true
        };
        
        order.comments.push(systemComment);
        
        const orderIndex = allOrders.findIndex(o => o.id === orderId);
        allOrders[orderIndex] = order;
        StorageManager.setAllOrders(allOrders);
    },
    
    /**
     * Get full order info
     * @param {string} orderId - Order ID
     * @returns {Object|null} Order object
     */
    getOrder: function(orderId) {
        const allOrders = StorageManager.getAllOrders();
        return allOrders.find(o => o.id === orderId) || null;
    },
    
    /**
     * Check if user can view order
     * @param {string} orderId - Order ID
     * @param {Object} user - User object
     * @returns {boolean} Whether user has permission
     */
    canViewOrder: function(orderId, user) {
        if (!user) return false;
        
        const order = this.getOrder(orderId);
        if (!order) return false;
        
        // Sales can view all orders
        if (user.role === 'sales') return true;
        
        // Customers can only view their own orders
        return order.userId === user.id;
    },
    
    /**
     * Check if user can manage order (update status)
     * @param {Object} user - User object
     * @returns {boolean} Whether user has permission
     */
    canManageOrder: function(user) {
        return user && user.role === 'sales';
    }
};

/**
 * Format date and time
 * @param {string} isoString - ISO date string
 * @returns {string} Formatted date and time
 */
function formatDateTime(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diff = now - date;
    
    // Within 1 minute
    if (diff < 60000) {
        return 'Just now';
    }
    
    // Within 1 hour
    if (diff < 3600000) {
        const minutes = Math.floor(diff / 60000);
        return `${minutes} minutes ago`;
    }
    
    // Today
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
    
    // Yesterday
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
    
    // Other dates
    return date.toLocaleDateString('en-US', { 
        month: '2-digit', 
        day: '2-digit', 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

console.log('✅ Custom order communication system loaded');
