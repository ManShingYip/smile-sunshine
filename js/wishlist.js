// ============================================
// wishlist.js - Wishlist management module
// Dependencies: storage.js, toys-data.js, ui.js, jQuery
// ============================================

/**
 * Wishlist manager
 * Responsible for adding, removing, and querying wishlist items
 */

// ========== Basic wishlist operations ==========

/**
 * Get wishlist
 * @returns {Array} Toy ID array
 */
function getWishlist() {
    return StorageManager.getWishlist();
}

/**
 * Add item to wishlist
 * @param {string} toyId - Toy ID
 * @returns {boolean} Whether the operation succeeded
 */
function addToWishlist(toyId) {
    try {
        // 1. Check if user is logged in (guests are allowed, but login is recommended)
        const currentUser = StorageManager.getCurrentUser();
        if (!currentUser) {
            showToast('Please log in before using the wishlist', 'warning');
            return false;
        }
        
        if (currentUser.role === 'sales') {
            showToast('Sales staff cannot use the wishlist', 'warning');
            return false;
        }
        
        // 2. Check if toy exists
        const toy = getToyById(toyId);
        if (!toy) {
            showToast('Item does not exist', 'error');
            return false;
        }
        
        // 3. Get wishlist
        let wishlist = getWishlist();
        
        // 4. Check if item is already in wishlist
        if (wishlist.includes(toyId)) {
            showToast('Item is already in your wishlist', 'info');
            return false;
        }
        
        // 5. Add to wishlist
        wishlist.push(toyId);
        StorageManager.setWishlist(wishlist);
        
        showToast('❤️ Added to wishlist', 'success');
        console.log('✅ Added to wishlist:', toy.name);
        return true;
        
    } catch (error) {
        console.error('❌ Failed to add to wishlist:', error);
        showToast('Failed to add', 'error');
        return false;
    }
}

/**
 * Remove item from wishlist
 * @param {string} toyId - Toy ID
 * @param {boolean} silent - Whether to remove silently (no toast)
 * @returns {boolean} Whether the operation succeeded
 */
function removeFromWishlist(toyId, silent = false) {
    try {
        let wishlist = getWishlist();
        const originalLength = wishlist.length;
        
        wishlist = wishlist.filter(id => id !== toyId);
        
        if (wishlist.length === originalLength) {
            if (!silent) {
                showToast('Item is not in the wishlist', 'warning');
            }
            return false;
        }
        
        StorageManager.setWishlist(wishlist);
        
        if (!silent) {
            showToast('Item removed', 'success');
        }
        console.log('✅ Removed from wishlist:', toyId);
        return true;
        
    } catch (error) {
        console.error('❌ Failed to remove item:', error);
        if (!silent) {
            showToast('Failed to remove', 'error');
        }
        return false;
    }
}

/**
 * Clear wishlist
 * @returns {boolean} Whether the operation succeeded
 */
function clearWishlist() {
    try {
        StorageManager.setWishlist([]);
        showToast('Wishlist has been cleared', 'success');
        console.log('✅ Wishlist cleared');
        return true;
        
    } catch (error) {
        console.error('❌ Failed to clear wishlist:', error);
        showToast('Failed to clear', 'error');
        return false;
    }
}

/**
 * Toggle wishlist status (add/remove)
 * @param {string} toyId - Toy ID
 * @returns {boolean} New status (true=added, false=removed)
 */
function toggleWishlist(toyId) {
    if (isInWishlist(toyId)) {
        removeFromWishlist(toyId);
        return false;
    } else {
        addToWishlist(toyId);
        return true;
    }
}

// ========== Wishlist query ==========

/**
 * Check whether item is in wishlist
 * @param {string} toyId - Toy ID
 * @returns {boolean} Whether item is in wishlist
 */
function isInWishlist(toyId) {
    const wishlist = getWishlist();
    return wishlist.includes(toyId);
}

/**
 * Get detailed wishlist items (including toy info)
 * @returns {Array} Toy object array
 */
function getWishlistDetails() {
    const wishlist = getWishlist();
    
    return wishlist
        .map(toyId => getToyById(toyId))
        .filter(toy => toy); // Filter out non-existent toys
}

/**
 * Get wishlist item count
 * @returns {number} Item count
 */
function getWishlistCount() {
    return getWishlist().length;
}

/**
 * Check whether wishlist is empty
 * @returns {boolean} Whether wishlist is empty
 */
function isWishlistEmpty() {
    return getWishlist().length === 0;
}

// ========== Cart integration ==========

/**
 * Move wishlist item to cart
 * @param {string} toyId - Toy ID
 * @param {number} quantity - Quantity
 * @returns {boolean} Whether the operation succeeded
 */
function moveToCart(toyId, quantity = 1) {
    try {
        // 1. Check whether item is in wishlist
        if (!isInWishlist(toyId)) {
            showToast('Item is not in the wishlist', 'warning');
            return false;
        }
        
        // 2. Add to cart
        if (typeof addToCart === 'function') {
            const success = addToCart(toyId, quantity);
            
            if (success) {
                // 3. Remove from wishlist (silent, without toast)
                removeFromWishlist(toyId, true);
                return true;
            }
        } else {
            console.error('❌ addToCart function does not exist');
            showToast('Failed to add to cart', 'error');
            return false;
        }
        
    } catch (error) {
        console.error('❌ Failed to move to cart:', error);
        showToast('Operation failed', 'error');
        return false;
    }
}

/**
 * Move all wishlist items to cart
 * @returns {Object} Result statistics
 */
function moveAllToCart() {
    const wishlist = getWishlist();
    let successCount = 0;
    let failCount = 0;
    
    wishlist.forEach(toyId => {
        if (moveToCart(toyId, 1)) {
            successCount++;
        } else {
            failCount++;
        }
    });
    
    return {
        success: successCount,
        fail: failCount,
        total: wishlist.length
    };
}

// ========== Wishlist rendering ==========

/**
 * Render wishlist
 * @param {string} containerId - Container element ID
 */
function renderWishlist(containerId = 'wishlistItems') {
    const $container = $(`#${containerId}`);
    
    if (!$container.length) {
        console.error('❌ Container not found:', containerId);
        return;
    }
    
    const wishlistItems = getWishlistDetails();
    
    if (wishlistItems.length === 0) {
        $container.html(`
            <div class="alert alert-info" style="text-align: center; padding: 2rem;">
                <h3>❤️ Your wishlist is empty</h3>
                <p>Go pick some toys you like!</p>
                <a href="toys.html" class="btn btn-primary">Browse toys</a>
            </div>
        `);
        return;
    }
    
    let html = '<div class="wishlist-grid">';
    
    wishlistItems.forEach(toy => {
        const stockStatus = toy.stock > 0 
            ? `<span class="in-stock">In stock (${toy.stock})</span>` 
            : '<span class="out-of-stock">Out of stock</span>';
        
        html += `
            <div class="toy-card card" data-toy-id="${toy.id}">
                <div class="toy-image">
                    <img src="${toy.image}" alt="${toy.name}">
                        <button class="wishlist-btn active" 
                            data-toy-id="${toy.id}" 
                            title="Remove from wishlist">
                        ❤️
                    </button>
                </div>
                <div class="toy-info">
                    <h3>${toy.name}</h3>
                    <p class="toy-category">${toy.category}</p>
                    <p class="toy-price">${formatPrice(toy.price)}</p>
                    <p class="toy-stock">${stockStatus}</p>
                    <div class="toy-actions">
                        ${toy.stock > 0 
                            ? `<button class="btn btn-primary add-to-cart-btn" data-toy-id="${toy.id}">
                                Add to cart
                               </button>` 
                            : '<button class="btn btn-secondary" disabled>Out of stock</button>'
                        }
                        <button class="btn btn-danger remove-wishlist-btn" data-toy-id="${toy.id}">
                            Remove
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    $container.html(html);
    
    // Bind events
    bindWishlistEvents();
}

/**
 * Bind wishlist events
 */
function bindWishlistEvents() {
    // Heart button (remove)
    $('.wishlist-btn').off('click').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const toyId = $(this).data('toy-id');
        removeFromWishlist(toyId);
        renderWishlist();
        updateWishlistCount();
    });
    
    // Remove button
    $('.remove-wishlist-btn').off('click').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const toyId = $(this).data('toy-id');
        const toy = getToyById(toyId);
        
        if (confirm(`Are you sure you want to remove "${toy.name}" from your wishlist?`)) {
            removeFromWishlist(toyId);
            renderWishlist();
            updateWishlistCount();
        }
    });
    
    // Add to cart button
    $('.add-to-cart-btn').off('click').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const toyId = $(this).data('toy-id');
        moveToCart(toyId, 1);
        renderWishlist();
        updateWishlistCount();
    });
}

/**
 * Update wish list display
 */
function updateWishlistCount() {
    const count = getWishlistCount();
    $('.wishlist-count').text(count);
    
    if (count > 0) {
        $('.wishlist-count').show();
    } else {
        $('.wishlist-count').hide();
    }
}

// ========== Page initialization ==========

/**
 * Initialize wishlist page
 */
function initWishlistPage() {
    // Check permission
    if (!checkPermission('customer')) {
        return;
    }
    
    // Render wishlist
    renderWishlist();
    updateWishlistCount();
    
    // Clear wishlist button
    $('#clearWishlist').on('click', function() {
        if (isWishlistEmpty()) {
            showToast('Your wishlist is already empty', 'info');
            return;
        }
        
        if (confirm('Are you sure you want to clear your wishlist?')) {
            clearWishlist();
            renderWishlist();
            updateWishlistCount();
        }
    });
    
    // Add all to cart button
    $('#addAllToCart').on('click', function() {
        if (isWishlistEmpty()) {
            showToast('Your wishlist is empty', 'info');
            return;
        }
        
        showLoading('Adding items to cart...');
        
        setTimeout(() => {
            const result = moveAllToCart();
            hideLoading();
            
            if (result.success > 0) {
                showToast(`Successfully added ${result.success} item(s)`, 'success');
                renderWishlist();
                updateWishlistCount();
            }
            
            if (result.fail > 0) {
                showToast(`${result.fail} item(s) failed to add`, 'warning');
            }
        }, 500);
    });
    
    console.log('✅ Wishlist page initialized');
}

// ========== Auto initialization ==========

$(document).ready(function() {
    const currentPath = window.location.pathname;
    
    if (currentPath.includes('wishlist.html')) {
        initWishlistPage();
    }
    
    console.log('❤️ Wishlist.js loaded');
});
