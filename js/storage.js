// ============================================
// storage.js - LocalStorage data management module
// Dependency: jQuery
// ============================================

/**
 * StorageManager - LocalStorage manager
 * Unified read/write operations for all LocalStorage data
 */
const StorageManager = {
    
    // ========== Storage key constants ==========
    KEYS: {
        USERS: 'smileSunshine_users',           // All users
        CURRENT_USER: 'smileSunshine_currentUser', // Currently logged-in user
        TOYS: 'smileSunshine_toys',             // Toy data
        CART: 'smileSunshine_cart',             // Shopping cart
        ORDERS: 'smileSunshine_orders'          // All orders
    },
    
    // ========== General methods ==========
    
    /**
     * Generic read method
     * @param {string} key - LocalStorage key name
     * @param {*} defaultValue - Default value (optional)
     * @returns {*} Read value or default value
     */
    get: function(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : defaultValue;
        } catch (error) {
            console.error(`Failed to read ${key}:`, error);
            return defaultValue;
        }
    },
    
    /**
     * Generic save method
     * @param {string} key - LocalStorage key name
     * @param {*} value - Value to save
     * @returns {boolean} Whether it was successful
     */
    set: function(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error(`Failed to save ${key}:`, error);
            return false;
        }
    },
    
    /**
     * Generic remove method
     * @param {string} key - LocalStorage key name
     * @returns {boolean} Whether it was successful
     */
    remove: function(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error(`Failed to remove ${key}:`, error);
            return false;
        }
    },
    
    // ========== User related ==========
    
    /**
     * Get all users
     * @returns {Array} User array
     */
    getUsers: function() {
        try {
            const usersJSON = localStorage.getItem(this.KEYS.USERS);
            return usersJSON ? JSON.parse(usersJSON) : [];
        } catch (error) {
            console.error('Failed to read user data:', error);
            return [];
        }
    },
    
    /**
     * Save all users
     * @param {Array} users - User array
     * @returns {boolean} Whether it was successful
     */
    setUsers: function(users) {
        try {
            localStorage.setItem(this.KEYS.USERS, JSON.stringify(users));
            return true;
        } catch (error) {
            console.error('Failed to save user data:', error);
            return false;
        }
    },
    
    /**
     * Get current logged-in user
     * @returns {Object|null} User object or null
     */
    getCurrentUser: function() {
        try {
            const userJSON = localStorage.getItem(this.KEYS.CURRENT_USER);
            return userJSON ? JSON.parse(userJSON) : null;
        } catch (error) {
            console.error('Failed to read current user:', error);
            return null;
        }
    },
    
    /**
     * Set current logged-in user
     * @param {Object} user - User object
     * @returns {boolean} Whether it was successful
     */
    setCurrentUser: function(user) {
        try {
            localStorage.setItem(this.KEYS.CURRENT_USER, JSON.stringify(user));
            return true;
        } catch (error) {
            console.error('Failed to set current user:', error);
            return false;
        }
    },
    
    /**
     * Remove current user (logout)
     * @returns {boolean} Whether it was successful
     */
    removeCurrentUser: function() {
        try {
            localStorage.removeItem(this.KEYS.CURRENT_USER);
            return true;
        } catch (error) {
            console.error('Failed to remove current user:', error);
            return false;
        }
    },
    
    /**
     * Update user data
     * @param {Object} updatedUser - Updated user object
     * @returns {boolean} Whether it was successful
     */
    updateUser: function(updatedUser) {
        try {
            // 1. Update user in the user list
            const users = this.getUsers();
            const index = users.findIndex(u => u.id === updatedUser.id);
            
            if (index !== -1) {
                users[index] = updatedUser;
                this.setUsers(users);
                
                // 2. If it is the current user, also update current user data
                const currentUser = this.getCurrentUser();
                if (currentUser && currentUser.id === updatedUser.id) {
                    this.setCurrentUser(updatedUser);
                }
                
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Failed to update user data:', error);
            return false;
        }
    },
    
    // ========== Toy related ==========
    
    /**
     * Get all toys
     * @returns {Array} Toy array
     */
    getToys: function() {
        try {
            const toysJSON = localStorage.getItem(this.KEYS.TOYS);
            return toysJSON ? JSON.parse(toysJSON) : [];
        } catch (error) {
            console.error('Failed to read toy data:', error);
            return [];
        }
    },
    
    /**
     * Save all toys
     * @param {Array} toys - Toy array
     * @returns {boolean} Whether it was successful
     */
    setToys: function(toys) {
        try {
            localStorage.setItem(this.KEYS.TOYS, JSON.stringify(toys));
            return true;
        } catch (error) {
            console.error('Failed to save toy data:', error);
            return false;
        }
    },
    
    /**
     * Get toy by ID
     * @param {string|number} toyId - Toy ID
     * @returns {Object|null} Toy object or null
     */
    getToyById: function(toyId) {
        const toys = this.getToys();
        return toys.find(toy => toy.id == toyId) || null;
    },
    
    /**
        * Update toy data
        * @param {Object} updatedToy - Updated toy object
        * @returns {boolean} Whether it was successful
     */
    updateToy: function(updatedToy) {
        try {
            const toys = this.getToys();
            const index = toys.findIndex(t => t.id === updatedToy.id);
            
            if (index !== -1) {
                toys[index] = updatedToy;
                return this.setToys(toys);
            }
            
            console.warn(`Toy ${updatedToy.id} does not exist`);
            return false;
        } catch (error) {
            console.error('Failed to update toy data:', error);
            return false;
        }
    },
    
    // ========== Inventory management methods ========== ⭐ New
    
    /**
     * Check whether a single product has enough stock
     * @param {string} toyId - Toy ID
     * @param {number} quantity - Required quantity
     * @returns {boolean} Whether the stock is sufficient
     */
    checkStock: function(toyId, quantity) {
        const toy = this.getToyById(toyId);
        if (!toy) {
            console.warn(`Product ${toyId} does not exist`);
            return false;
        }
        return toy.stock >= quantity;
    },
    
    /**
     * Batch check cart stock
     * @param {Array} cartItems - Cart item array [{ toyId, quantity }]
     * @returns {Object} { isValid: boolean, insufficientItems: Array }
     */
    checkCartStock: function(cartItems) {
        const insufficientItems = [];
        
        cartItems.forEach(item => {
            const toy = this.getToyById(item.toyId);
            if (!toy) {
                insufficientItems.push({
                    toyId: item.toyId,
                    name: 'Unknown product',
                    requested: item.quantity,
                    available: 0
                });
            } else if (toy.stock < item.quantity) {
                insufficientItems.push({
                    toyId: item.toyId,
                    name: toy.name,
                    requested: item.quantity,
                    available: toy.stock
                });
            }
        });
        
        return {
            isValid: insufficientItems.length === 0,
            insufficientItems: insufficientItems
        };
    },
    
    /**
     * Deduct stock (with validation)
     * @param {string} toyId - Toy ID
     * @param {number} quantity - Deduction quantity
     * @param {string} reason - Reason for deduction
     * @returns {Object} { success: boolean, message: string, newStock: number }
     */
    deductStock: function(toyId, quantity, reason = 'Order deduction') {
        const toy = this.getToyById(toyId);
        
        if (!toy) {
            return { 
                success: false, 
                message: `Product does not exist (ID: ${toyId})`,
                newStock: 0
            };
        }
        
        if (toy.stock < quantity) {
            return { 
                success: false, 
                message: `Insufficient stock: ${toy.name} needs ${quantity}, only ${toy.stock} left`,
                newStock: toy.stock
            };
        }
        
        // Deduct stock
        const oldStock = toy.stock;
        toy.stock -= quantity;
        this.updateToy(toy);
        
        // Record stock change
        this.addStockRecord(toyId, -quantity, reason, oldStock, toy.stock);
        
        console.log(`✅ Stock deduction successful: ${toy.name} (${oldStock} → ${toy.stock})`);
        
        return { 
            success: true, 
            message: 'Deduction successful',
            newStock: toy.stock 
        };
    },
    
    /**
     * Restore stock
     * @param {string} toyId - Toy ID
     * @param {number} quantity - Restore quantity
     * @param {string} reason - Reason for restore
     * @returns {Object} { success: boolean, message: string, newStock: number }
     */
    restoreStock: function(toyId, quantity, reason = 'Order cancelled') {
        const toy = this.getToyById(toyId);
        
        if (!toy) {
            return { 
                success: false, 
                message: `Product does not exist (ID: ${toyId})`,
                newStock: 0
            };
        }
        
        // Restore stock
        const oldStock = toy.stock;
        toy.stock += quantity;
        this.updateToy(toy);
        
        // Record stock change
        this.addStockRecord(toyId, quantity, reason, oldStock, toy.stock);
        
        console.log(`✅ Stock restore successful: ${toy.name} (${oldStock} → ${toy.stock})`);
        
        return { 
            success: true, 
            message: 'Restore successful',
            newStock: toy.stock 
        };
    },
    
    /**
     * Update stock (manual adjustment)
     * @param {string} toyId - Toy ID
     * @param {number} newStock - New stock quantity
     * @param {string} reason - Adjustment reason
     * @returns {Object} { success: boolean, message: string, newStock: number }
     */
    updateStock: function(toyId, newStock, reason = 'Manual adjustment') {
        const toy = this.getToyById(toyId);
        
        if (!toy) {
            return { 
                success: false, 
                message: `Product does not exist (ID: ${toyId})`,
                newStock: 0
            };
        }
        
        if (newStock < 0) {
            return { 
                success: false, 
                message: 'Stock cannot be negative',
                newStock: toy.stock
            };
        }
        
        // Update stock
        const oldStock = toy.stock;
        const change = newStock - oldStock;
        toy.stock = newStock;
        this.updateToy(toy);
        
        // Record stock change
        this.addStockRecord(toyId, change, reason, oldStock, newStock);
        
        console.log(`✅ Stock adjustment successful: ${toy.name} (${oldStock} → ${newStock})`);
        
        return { 
            success: true, 
            message: 'Adjustment successful',
            newStock: newStock 
        };
    },
    
    /**
    * Record stock change
    * @param {string} toyId - Toy ID
    * @param {number} change - Change amount (positive = increase, negative = decrease)
    * @param {string} reason - Reason
    * @param {number} oldStock - Old stock
    * @param {number} newStock - New stock
    * @returns {boolean} Whether it was successful
     */
    addStockRecord: function(toyId, change, reason, oldStock, newStock) {
        try {
            const currentUser = this.getCurrentUser();
            const toy = this.getToyById(toyId);
            
            if (!toy) return false;
            
            // Read existing records
            let history = JSON.parse(localStorage.getItem('smileSunshine_stockHistory') || '{}');
            if (!history[toyId]) {
                history[toyId] = [];
            }
            
            // Create new record
            const record = {
                id: 'STK' + Date.now(),
                toyId: toyId,
                toyName: toy.name,
                change: change,
                reason: reason,
                oldStock: oldStock,
                newStock: newStock,
                operator: currentUser ? currentUser.id : 'SYSTEM',
                operatorName: currentUser ? (currentUser.name || currentUser.username) : 'SYSTEM',
                createdAt: new Date().toISOString()
            };
            
            history[toyId].push(record);
            
            // Only keep the latest 100 records
            if (history[toyId].length > 100) {
                history[toyId] = history[toyId].slice(-100);
            }
            
            // Save records
            localStorage.setItem('smileSunshine_stockHistory', JSON.stringify(history));
            
            return true;
        } catch (error) {
            console.error('Failed to record stock change:', error);
            return false;
        }
    },
    
    /**
     * Get stock change history
     * @param {string} toyId - Toy ID
     * @returns {Array} Stock change record array
     */
    getStockHistory: function(toyId) {
        try {
            const history = JSON.parse(localStorage.getItem('smileSunshine_stockHistory') || '{}');
            return history[toyId] || [];
        } catch (error) {
            console.error('Failed to read stock history:', error);
            return [];
        }
    },
    
    /**
     * Get active products (not inactive)
     * @returns {Array} Active product array
     */
    getActiveToys: function() {
        const toys = this.getToys();
        return toys.filter(toy => !toy.status || toy.status === 'active');
    },
    
    /**
        * Deactivate product
        * @param {string} toyId - Toy ID
        * @param {string} reason - Reason for deactivation
        * @returns {boolean} Whether it was successful
     */
    inactivateToy: function(toyId, reason) {
        const toy = this.getToyById(toyId);
        if (!toy) return false;
        
        const currentUser = this.getCurrentUser();
        
        toy.status = 'inactive';
        toy.inactiveAt = new Date().toISOString();
        toy.inactiveBy = currentUser ? currentUser.id : 'SYSTEM';
          toy.inactiveReason = reason || 'Temporarily deactivated';
        
        return this.updateToy(toy);
    },
    
    /**
      * Reactivate product
      * @param {string} toyId - Toy ID
      * @returns {boolean} Whether it was successful
     */
    activateToy: function(toyId) {
        const toy = this.getToyById(toyId);
        if (!toy) return false;
        
        toy.status = 'active';
        toy.inactiveAt = null;
        toy.inactiveBy = null;
        toy.inactiveReason = '';
        
        return this.updateToy(toy);
    },
    
    // ========== Cart related ==========
    
    /**
     * Get current user's cart
     * @returns {Array} Cart item array
     */
    getCart: function() {
        try {
            const currentUser = this.getCurrentUser();
            
            // Guests keep a cart under a dedicated key, so they can add items
            // before signing in. It is merged into the account on login.
            const cartKey = `${this.KEYS.CART}_${currentUser ? currentUser.id : 'guest'}`;
            const cartJSON = localStorage.getItem(cartKey);
            const cart = cartJSON ? JSON.parse(cartJSON) : [];
            
            console.log(`🛒 Load cart [${currentUser ? currentUser.username || currentUser.name : 'Guest'}]:`, cart.length, 'item(s)');
            return cart;
        } catch (error) {
            console.error('❌ Failed to load cart:', error);
            return [];
        }
    },
    
    /**
     * Save cart
     * @param {Array} cartItems - Cart item array
     * @returns {boolean} Whether it was successful
     */
    setCart: function(cartItems) {
        try {
            const currentUser = this.getCurrentUser();
            
            // Guests write to the guest cart key (merged on login).
            const cartKey = `${this.KEYS.CART}_${currentUser ? currentUser.id : 'guest'}`;
            localStorage.setItem(cartKey, JSON.stringify(cartItems));
            console.log(`💾 Save cart [${currentUser ? currentUser.username || currentUser.name : 'Guest'}]:`, cartItems.length, 'item(s)');
            return true;
        } catch (error) {
            console.error('❌ Failed to save cart:', error);
            return false;
        }
    },
    
    /**
     * Merge the guest cart into a customer's cart after login.
     * @param {string} userId - Logged-in user id
     * @returns {boolean} Whether anything was merged
     */
    mergeGuestCart: function(userId) {
        try {
            const guestKey = `${this.KEYS.CART}_guest`;
            const guestJSON = localStorage.getItem(guestKey);
            if (!guestJSON) return false;
            
            const guestCart = JSON.parse(guestJSON) || [];
            if (guestCart.length === 0) {
                localStorage.removeItem(guestKey);
                return false;
            }
            
            const userKey = `${this.KEYS.CART}_${userId}`;
            const userCart = JSON.parse(localStorage.getItem(userKey) || '[]');
            
            guestCart.forEach(function (item) {
                const existing = userCart.find(function (entry) {
                    return entry.toyId === item.toyId;
                });
                if (existing) {
                    existing.quantity += item.quantity;
                } else {
                    userCart.push(item);
                }
            });
            
            localStorage.setItem(userKey, JSON.stringify(userCart));
            localStorage.removeItem(guestKey);
            return true;
        } catch (error) {
            console.error('❌ Failed to merge guest cart:', error);
            return false;
        }
    },
    
    /**
     * Empty shopping cart
     * @returns {boolean} Whether it was successful
     */
    clearCart: function() {
        return this.setCart([]);
    },
    
    
    // ========== Wishlist related ==========
    
    /**
     * Get current user's wishlist
     * @returns {Array} Wishlist toy ID array
     */
    getWishlist: function() {
        try {
            const currentUser = this.getCurrentUser();
            if (!currentUser || currentUser.role !== 'customer') return [];
            
            return currentUser.wishlist || [];
        } catch (error) {
            console.error('Failed to read wishlist:', error);
            return [];
        }
    },
    
    /**
     * Save wishlist
     * @param {Array} wishlistIds - Toy ID array
     * @returns {boolean} Whether it was successful
     */
    setWishlist: function(wishlistIds) {
        try {
            const currentUser = this.getCurrentUser();
            if (!currentUser || currentUser.role !== 'customer') return false;
            
            currentUser.wishlist = wishlistIds;
            return this.updateUser(currentUser);
        } catch (error) {
            console.error('Failed to save wishlist:', error);
            return false;
        }
    },
    
    // ========== Order related ==========
    
    /**
     * Get all orders
     * @returns {Array} Order array
     */
    getAllOrders: function() {
        try {
            const ordersJSON = localStorage.getItem(this.KEYS.ORDERS);
            return ordersJSON ? JSON.parse(ordersJSON) : [];
        } catch (error) {
            console.error('Failed to read order data:', error);
            return [];
        }
    },
    
    /**
     * Save all orders
     * @param {Array} orders - Order array
     * @returns {boolean} Whether it was successful
     */
    setAllOrders: function(orders) {
        try {
            localStorage.setItem(this.KEYS.ORDERS, JSON.stringify(orders));
            return true;
        } catch (error) {
            console.error('Failed to save order data:', error);
            return false;
        }
    },
    
    /**
     * Get all orders (alias method)
     * @returns {Array} Order array
     */
    getOrders: function() {
        return this.getAllOrders();
    },
    
    /**
        * Save all orders (alias method)
        * @param {Array} orders - Order array
        * @returns {boolean} Whether it was successful
     */
    setOrders: function(orders) {
        return this.setAllOrders(orders);
    },
    
    /**
        * Get current user's orders
        * @returns {Array} Order array
     */
    getUserOrders: function() {
        try {
            const currentUser = this.getCurrentUser();
            if (!currentUser) return [];
            
            const allOrders = this.getAllOrders();
            return allOrders.filter(order => order.userId === currentUser.id);
        } catch (error) {
            console.error('Failed to read user orders:', error);
            return [];
        }
    },
    
    /**
     * Add order
     * @param {Object} order - Order object
     * @returns {boolean} Whether it was successful
     */
    addOrder: function(order) {
        try {
            const orders = this.getAllOrders();
            orders.push(order);
            return this.setAllOrders(orders);
        } catch (error) {
            console.error('Failed to add order:', error);
            return false;
        }
    },
    
    /**
     * Get order by ID
     * @param {string} orderId - Order ID
     * @returns {Object|null} Order object or null
     */
    getOrderById: function(orderId) {
        const orders = this.getAllOrders();
        return orders.find(order => order.id === orderId) || null;
    },
    
    /**
        * Update order
        * @param {Object} updatedOrder - Updated order object
        * @returns {boolean} Whether it was successful
     */
    updateOrder: function(updatedOrder) {
        try {
            const orders = this.getAllOrders();
            const index = orders.findIndex(o => o.id === updatedOrder.id);
            
            if (index !== -1) {
                orders[index] = updatedOrder;
                return this.setAllOrders(orders);
            }
            
            return false;
        } catch (error) {
            console.error('Failed to update order:', error);
            return false;
        }
    },
    
    // ========== Utility functions ==========
    
    /**
     * Clear all data (reset system)
     * ⚠️ Dangerous operation: will delete all LocalStorage data
     */
    clearAll: function() {
        if (confirm('⚠️ Warning: This operation will delete all data, including users, toys, orders, etc. Are you sure you want to continue?')) {
            Object.values(this.KEYS).forEach(key => {
                localStorage.removeItem(key);
            });
            console.log('✅ All data has been cleared');
            return true;
        }
        return false;
    },
    
    /**
     * Export all data (for backup)
     * @returns {Object} Object containing all data
     */
    exportData: function() {
        return {
            users: this.getUsers(),
            currentUser: this.getCurrentUser(),
            toys: this.getToys(),
            orders: this.getAllOrders(),
            exportDate: new Date().toISOString()
        };
    },
    
    /**
     * Import data (for restore)
     * @param {Object} data - Data object to import
     * @returns {boolean} Whether it was successful
     */
    importData: function(data) {
        try {
            if (data.users) this.setUsers(data.users);
            if (data.toys) this.setToys(data.toys);
            if (data.orders) this.setAllOrders(data.orders);
            console.log('✅ Data import successful');
            return true;
        } catch (error) {
            console.error('Failed to import data:', error);
            return false;
        }
    },
    
    /**
     * Get storage usage information
     * @returns {Object} Usage information
     */
    getStorageInfo: function() {
        let totalSize = 0;
        const info = {};
        
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                const size = (localStorage[key].length * 2) / 1024; // KB
                totalSize += size;
                info[key] = size.toFixed(2) + ' KB';
            }
        }
        
        info['Total'] = totalSize.toFixed(2) + ' KB';
        info['Remaining space (estimated)'] = (5120 - totalSize).toFixed(2) + ' KB'; // Assume 5MB limit
        
        return info;
    }
};

// ========== Initialization message ==========
console.log('💾 Storage.js loaded');
console.log('📊 Storage usage info:', StorageManager.getStorageInfo());
