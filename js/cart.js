// ============================================
// cart.js - Cart management module
// Dependencies: storage.js, toys-data.js, ui.js, jQuery
// ============================================

/**
 * Cart manager
 * Handles cart create/read/update/delete operations
 */

// ========== Basic cart operations ==========

/**
 * Get cart content
 * @returns {Array} Cart item array
 */
function getCart() {
    return StorageManager.getCart();
}

/**
 * Add item to cart
 * @param {string} toyId - Toy ID
 * @param {number} quantity - Quantity
 * @returns {boolean} Whether operation succeeded
 */
function addToCart(toyId, quantity = 1) {
    try {
        // 1. Check login (guests can add to cart; login checked at checkout)
        const currentUser = StorageManager.getCurrentUser();
        if (currentUser && currentUser.role === 'sales') {
            showToast('Sales staff cannot purchase products', 'warning');
            return false;
        }
        
        // 2. Check if toy exists
        const toy = getToyById(toyId);
        if (!toy) {
            showToast('Product does not exist', 'error');
            return false;
        }
        
        // 3. Check stock
        if (toy.stock < quantity) {
            showToast(`Insufficient stock, only ${toy.stock} left`, 'warning');
            return false;
        }
        
        // 4. Get cart
        let cart = getCart();
        
        // 5. Check if item already in cart
        const existingItem = cart.find(item => item.toyId === toyId);
        
        if (existingItem) {
            // Update quantity
            const newQuantity = existingItem.quantity + quantity;
            
            if (newQuantity > toy.stock) {
                showToast(`You can buy at most ${toy.stock}`, 'warning');
                return false;
            }
            
            existingItem.quantity = newQuantity;
        } else {
            // Add new item
            cart.push({
                toyId: toyId,
                quantity: quantity,
                addedAt: new Date().toISOString()
            });
        }
        
        // 6. Save cart
        StorageManager.setCart(cart);
        
        // 7. Update cart badge
        if (typeof updateCartBadge === 'function') {
            updateCartBadge();
        }
        
        showToast('✅ Added to cart', 'success');
        console.log('✅ Added to cart:', toy.name, 'x', quantity);
        return true;
        
    } catch (error) {
        console.error('❌ Failed to add to cart:', error);
        showToast('Failed to add to cart', 'error');
        return false;
    }
}

/**
 * Update cart item quantity
 * @param {string} toyId - Toy ID
 * @param {number} newQuantity - New quantity
 * @returns {boolean} Whether operation succeeded
 */
function updateCartQuantity(toyId, newQuantity) {
    try {
        // 1. Check quantity validity
        if (newQuantity < 1) {
            showToast('Quantity must be at least 1', 'warning');
            return false;
        }
        
        // 2. Check stock
        const toy = getToyById(toyId);
        if (!toy) {
            showToast('Product does not exist', 'error');
            return false;
        }
        
        if (newQuantity > toy.stock) {
            showToast(`Insufficient stock, only ${toy.stock} left`, 'warning');
            return false;
        }
        
        // 3. Update cart
        let cart = getCart();
        const item = cart.find(item => item.toyId === toyId);
        
        if (!item) {
            showToast('This product is not in the cart', 'error');
            return false;
        }
        
        item.quantity = newQuantity;
        StorageManager.setCart(cart);
        
        // 4. Update cart badge
        if (typeof updateCartBadge === 'function') {
            updateCartBadge();
        }
        
        console.log('✅ Updated quantity:', toy.name, '→', newQuantity);
        return true;
        
    } catch (error) {
        console.error('❌ Failed to update quantity:', error);
        showToast('Update failed', 'error');
        return false;
    }
}

/**
 * Remove item from cart
 * @param {string} toyId - Toy ID
 * @returns {boolean} Whether operation succeeded
 */
function removeFromCart(toyId) {
    try {
        let cart = getCart();
        const originalLength = cart.length;
        
        cart = cart.filter(item => item.toyId !== toyId);
        
        if (cart.length === originalLength) {
            showToast('Product is not in the cart', 'warning');
            return false;
        }
        
        StorageManager.setCart(cart);
        
        // Update cart badge
        if (typeof updateCartBadge === 'function') {
            updateCartBadge();
        }
        
        showToast('Item removed', 'success');
        console.log('✅ Removed item:', toyId);
        return true;
        
    } catch (error) {
        console.error('❌ Failed to remove item:', error);
        showToast('Remove failed', 'error');
        return false;
    }
}

/**
 * Clear cart
 * @returns {boolean} Whether operation succeeded
 */
function clearCart() {
    try {
        StorageManager.clearCart();
        
        // Update cart badge
        if (typeof updateCartBadge === 'function') {
            updateCartBadge();
        }
        
        showToast('Cart has been cleared', 'success');
        console.log('✅ Cart cleared');
        return true;
        
    } catch (error) {
        console.error('❌ Failed to clear cart:', error);
        showToast('Clear failed', 'error');
        return false;
    }
}

// ========== Cart queries ==========

/**
 * Get cart details (including toy info)
 * @returns {Array} Cart details array
 */
function getCartDetails() {
    const cart = getCart();
    
    return cart.map(item => {
        const toy = getToyById(item.toyId);
        return {
            ...item,
            toy: toy,
            subtotal: toy ? toy.price * item.quantity : 0
        };
    }).filter(item => item.toy); // Filter out missing toys
}

/**
 * Calculate cart totals
 * @returns {Object} Totals info
 */
function getCartTotal() {
    const cart = getCartDetails();
    
    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const shipping = subtotal >= 500 ? 0 : 50; // Free shipping over $500
    const total = subtotal + shipping;
    
    return {
        subtotal: subtotal,
        shipping: shipping,
        total: total,
        itemCount: cart.reduce((sum, item) => sum + item.quantity, 0)
    };
}

/**
 * Check if cart is empty
 * @returns {boolean} Whether empty
 */
function isCartEmpty() {
    return getCart().length === 0;
}

/**
 * Get total quantity of items in cart
 * @returns {number} Total item quantity
 */
function getCartItemCount() {
    const cart = getCart();
    return cart.reduce((sum, item) => sum + item.quantity, 0);
}

// ========== Cart validation ==========

/**
 * Validate cart item stock
 * @returns {Object} Validation result
 */
function validateCart() {
    const cart = getCartDetails();
    const issues = [];
    
    cart.forEach(item => {
        if (!item.toy) {
            issues.push({
                toyId: item.toyId,
                issue: 'Product does not exist'
            });
        } else if (item.toy.stock === 0) {
            issues.push({
                toyId: item.toyId,
                toyName: item.toy.name,
                issue: 'Product is sold out'
            });
        } else if (item.quantity > item.toy.stock) {
            issues.push({
                toyId: item.toyId,
                toyName: item.toy.name,
                issue: `Insufficient stock (only ${item.toy.stock} left)`
            });
        }
    });
    
    return {
        isValid: issues.length === 0,
        issues: issues
    };
}

// ========== Cart rendering ==========

/**
 * Render cart list
 * @param {string} containerId - Container element ID
 */
function renderCartList(containerId = 'cartItemsList') {
    const $container = $(`#${containerId}`);
    
    if (!$container.length) {
        console.error('❌ Container not found:', containerId);
        return;
    }
    
    const cart = getCartDetails();
    
    if (cart.length === 0) {
        $container.html(`
            <div class="alert alert-info" style="text-align: center; padding: 2rem;">
                <h3>🛒 Your cart is empty</h3>
                <p>Go pick your favorite toys now!</p>
                <a href="toys.html" class="btn btn-primary">Browse toys</a>
            </div>
        `);
        return;
    }
    
    let html = '<div class="cart-items-list">';
    
    cart.forEach(item => {
        const toy = item.toy;
        // Comment removed
        const imagePath = getToyImage ? getToyImage(toy) : (toy.image || 'image/placeholder/toy-placeholder.jpg');
        
        html += `
            <div class="cart-item card" data-toy-id="${item.toyId}">
                <div class="cart-item-image">
                    <img src="${imagePath}" alt="${toy.name}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px;" onerror="this.src='image/placeholder/toy-placeholder.jpg'">
                </div>
                <div class="cart-item-details">
                    <h3>${toy.name}</h3>
                    <p class="toy-category">${toy.category}</p>
                    <p class="toy-price">${formatPrice(toy.price)}</p>
                </div>
                <div class="cart-item-quantity">
                    <label>Quantity:</label>
                    <div class="quantity-controls">
                        <button class="btn btn-sm decrease-qty" data-toy-id="${item.toyId}">-</button>
                        <input type="number" class="quantity-input" 
                               value="${item.quantity}" 
                               min="1" 
                               max="${toy.stock}" 
                               data-toy-id="${item.toyId}">
                        <button class="btn btn-sm increase-qty" data-toy-id="${item.toyId}">+</button>
                    </div>
                    <small>Stock: ${toy.stock}</small>
                </div>
                <div class="cart-item-subtotal">
                    <strong>${formatPrice(item.subtotal)}</strong>
                </div>
                <div class="cart-item-actions">
                    <button class="btn btn-danger btn-sm remove-item" data-toy-id="${item.toyId}">
                        🗑️ Remove
                    </button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    $container.html(html);
    
    // Bind events
    bindCartEvents();
}

/**
 * Update cart totals display
 */
function updateCartSummary() {
    const cart = getCartDetails();
    const total = getCartTotal();
    
    // Render order summary
    const $summary = $('#orderSummary');
    if ($summary.length) {
        let html = '';
        
        if (cart.length === 0) {
            html = '<p style="color: #999;">Your cart is empty</p>';
        } else {
            html = `
                <div class="summary-row">
                    <span>Subtotal:</span>
                    <span>${formatPrice(total.subtotal)}</span>
                </div>
                <div class="summary-row">
                    <span>Shipping:</span>
                    <span>${total.shipping === 0 ? 'Free shipping' : formatPrice(total.shipping)}</span>
                </div>
                <div class="summary-row total">
                    <strong>Total:</strong>
                    <strong>${formatPrice(total.total)}</strong>
                </div>
            `;
            
            // Free shipping hint
            if (total.subtotal > 0 && total.subtotal < 500) {
                const remaining = 500 - total.subtotal;
                html += `<div style="margin-top: 1rem; padding: 0.5rem; background: #fff3cd; border-radius: 8px;">
                    <small>💡 Spend ${formatPrice(remaining)} more to get free shipping!</small>
                </div>`;
            }
        }
        
        $summary.html(html);
    }
}

/**
 * Bind cart events
 */
function bindCartEvents() {
    // Increase quantity
    $('.increase-qty').off('click').on('click', function() {
        const toyId = $(this).data('toy-id');
        const $input = $(`.quantity-input[data-toy-id="${toyId}"]`);
        const currentQty = parseInt($input.val());
        const maxQty = parseInt($input.attr('max'));
        
        if (currentQty < maxQty) {
            updateCartQuantity(toyId, currentQty + 1);
            renderCartList();
            updateCartSummary();
        } else {
            showToast('Reached stock limit', 'warning');
        }
    });
    
    // Decrease quantity
    $('.decrease-qty').off('click').on('click', function() {
        const toyId = $(this).data('toy-id');
        const $input = $(`.quantity-input[data-toy-id="${toyId}"]`);
        const currentQty = parseInt($input.val());
        
        if (currentQty > 1) {
            updateCartQuantity(toyId, currentQty - 1);
            renderCartList();
            updateCartSummary();
        }
    });
    
    // Manually input quantity
    $('.quantity-input').off('change').on('change', function() {
        const toyId = $(this).data('toy-id');
        let newQty = parseInt($(this).val());
        const maxQty = parseInt($(this).attr('max'));
        
        if (isNaN(newQty) || newQty < 1) {
            newQty = 1;
        }
        if (newQty > maxQty) {
            newQty = maxQty;
            showToast('Reached stock limit', 'warning');
        }
        
        $(this).val(newQty);
        updateCartQuantity(toyId, newQty);
        renderCartList();
        updateCartSummary();
    });
    
    // Remove item
    $('.remove-item').off('click').on('click', function() {
        const toyId = $(this).data('toy-id');
        const toy = getToyById(toyId);
        
        if (confirm(`Are you sure you want to remove "${toy.name}"?`)) {
            removeFromCart(toyId);
            renderCartList();
            updateCartSummary();
        }
    });
}

// ========== Page initialization ==========

/**
 * Initialize cart page
 */
function initCartPage() {
    // Guests can also view cart, login is checked at checkout
    const currentUser = StorageManager.getCurrentUser();
    
    // If user is sales staff, show message
    if (currentUser && currentUser.role === 'sales') {
        showToast('Sales staff cannot use cart functionality', 'warning');
        setTimeout(() => {
            window.location.href = 'pages-sales/sales-dashboard.html';
        }, 2000);
        return;
    }
    
    // Render cart
    renderCartList();
    updateCartSummary();
    
    // Clear cart button
    if ($('#clearCartBtn').length) {
        $('#clearCartBtn').on('click', function() {
            if (confirm('Are you sure you want to clear the cart?')) {
                clearCart();
                renderCartList();
                updateCartSummary();
            }
        });
    }
    
    // Continue shopping button
    if ($('#continueShopping').length) {
        $('#continueShopping').on('click', function() {
            // Check if logged in
            const currentUser = StorageManager.getCurrentUser();
            if (!currentUser) {
                alert('⚠️ Please log in before shopping!');
                window.location.href = 'login.html';
                return;
            }
            
            // Logged in, go back to toys page
            window.location.href = 'toys.html';
        });
    }
    
    // Go to checkout button
    if ($('#checkoutBtn').length) {
        $('#checkoutBtn').on('click', function() {
            if (isCartEmpty()) {
                showToast('Your cart is empty', 'warning');
                return;
            }
            
            // Check if logged in
            const currentUser = StorageManager.getCurrentUser();
            if (!currentUser) {
                showToast('Please log in before checkout', 'warning');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1500);
                return;
            }
            
            if (currentUser.role !== 'customer') {
                showToast('Only customers can checkout', 'warning');
                return;
            }
            
            // Validate cart
            const validation = validateCart();
            if (!validation.isValid) {
                let message = 'There are issues with your cart:\n\n';
                validation.issues.forEach(issue => {
                    message += `• ${issue.toyName || issue.toyId}: ${issue.issue}\n`;
                });
                alert(message);
                return;
            }
            
            // Go to checkout page
            window.location.href = 'checkout.html';
        });
    }    
    console.log('✅ Cart page initialized');
}

// ========== Auto initialization ==========

$(document).ready(function() {
    const currentPath = window.location.pathname;
    
    if (currentPath.includes('cart.html')) {
        initCartPage();
    }
    
    console.log('🛒 Cart.js loaded');
});
