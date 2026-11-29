// ============================================
// app.js - Main application controller
// Dependencies: All other JS modules
// ============================================

/**
 * Application initializer
 * Handles page detection and corresponding initialization logic
 *  Must be loaded after all other JS files
 */

// ========== Page detection ==========

/**
 * Get current page name
 * @returns {string} Page name
 */
function getCurrentPage() {
    const path = window.location.pathname;
    const pageName = path.split('/').pop() || 'index.html';
    return pageName.replace('.html', '');
}

// ========== Home page initialization ==========

/**
 * Initialize home page
 */
function initIndexPage() {
    console.log(' Initialize home page');
    
    // Load featured toys
    loadFeaturedToys();
    
    // Bind CTA button
    $('#ctaButton').on('click', function() {
        window.location.href = 'toys.html';
    });
}

/**
 * Load featured toys (for home page)
 */
function loadFeaturedToys() {
    const $container = $('#featuredToys');
    if (!$container.length) {
        console.log(' No featured toys container on home page, skip loading');
        return;
    }
    
    const toys = getAllToys();
    const featured = toys.slice(0, 6); // Take first 6
    
    let html = '<div class="toys-grid">';
    
    featured.forEach(toy => {
        // Get correct image path for this toy
        const imagePath = getToyImage ? getToyImage(toy) : fixImagePath(toy.image);
        
        html += `<div class="toy-card" data-toy-id="${toy.id}">
                <div class="toy-image">
                    <img src="${imagePath}" alt="${toy.name}" onerror="this.src='image/placeholder/toy-placeholder.jpg'">
                </div>
                <div class="toy-info">
                    <p class="toy-category">${toy.category}</p>
                    <h3 class="toy-name">${toy.name}</h3>
                    <p class="toy-price">${formatPrice(toy.price)}</p>
                    <p class="toy-description">${toy.description}</p>
                    <a href="toy-detail.html?id=${toy.id}" class="btn btn-primary">View details</a>
                </div>
            </div>`;
    });
    
    html += '</div>';
    $container.html(html);

    // Cards are injected after i18n's first pass; ask it to translate them.
    if (window.SS_I18N) {
        SS_I18N.apply();
    }
}

// ========== Toys browsing page ==========

/**
 * Initialize toys browsing page
 */
function initToysPage() {
    console.log(' Initialize toys browsing page');
    
    // Bind search events
    if ($('#searchInput').length) {
        $('#searchInput').on('input', function() {
            applyToysFiltersAndSort();
        });
    }
    
    if ($('#searchBtn').length) {
        $('#searchBtn').on('click', function() {
            applyToysFiltersAndSort();
        });
    }
    
    // Bind sort dropdown
    if ($('#sortSelect').length) {
        $('#sortSelect').on('change', function() {
            applyToysFiltersAndSort();
        });
    }
    
    // Bind category checkboxes
    $('.category-filter').on('change', function() {
        applyToysFiltersAndSort();
    });
    
    // Bind price range radio buttons
    $('.price-filter').on('change', function() {
        applyToysFiltersAndSort();
    });
    
    // Reset filters button
    $('#resetFiltersBtn').on('click', function() {
        // Uncheck all category filters
        $('.category-filter').prop('checked', false);
        
        // Reset price range to "all"$('input[name="priceRange"][value="all"]').prop('checked', true);
        
        // Reset search input
        $('#searchInput').val('');
        
        // Reset sort
        $('#sortSelect').val('default');
        
        // Reload grid
        loadToysGrid();
        
        showToast(' All filters have been reset', 'success');
    });
    
    // Load toys grid after binding events
    loadToysGrid();
}

/**
 * Load category filter options
 */
function loadCategoryFilter() {
    const categories = getCategories();
    const $filter = $('#categoryFilter');
    
    if (!$filter.length) return;
    
    $filter.html('<option value="all">All categories</option>');
    
    categories.forEach(category => {
        $filter.append(`<option value="${category}">${category}</option>`);
    });
}

/**
 * Apply filters and sorting (for toys.html)
 */
function applyToysFiltersAndSort() {
    console.log(' Apply filters and sorting');
    
    // Get search keyword
    const keyword = $('#searchInput').length ? $('#searchInput').val().trim() : '';
    
    // Get selected categories (multi-select)
    const selectedCategories = [];
    $('.category-filter:checked').each(function() {
        selectedCategories.push($(this).val());
    });
    
    // Get price range
    const priceRange = $('input[name="priceRange"]:checked').val() || 'all';
    let minPrice = 0;
    let maxPrice = Infinity;
    
    if (priceRange !== 'all') {
        if (priceRange === '1000+') {
            minPrice = 1000;
            maxPrice = Infinity;
        } else {
            const parts = priceRange.split('-');
            minPrice = parseInt(parts[0]) || 0;
            maxPrice = parseInt(parts[1]) || Infinity;
        }
    }
    
    // Get sort option
    const sortBy = $('#sortSelect').length ? $('#sortSelect').val() : 'default';
    
    // Start filtering
    // Check current user role
    const currentUser = StorageManager.getCurrentUser();
    let toys;
    
    // Sales can see all products, customers only active ones
    if (currentUser && currentUser.role === 'sales') {
        toys = getAllToys();
    } else {
        toys = getActiveToys();
    }
    
    // 1. Keyword search
    if (keyword) {
        const lowerKeyword = keyword.toLowerCase();
        toys = toys.filter(toy => {
            return toy.name.toLowerCase().includes(lowerKeyword) ||
                   toy.description.toLowerCase().includes(lowerKeyword) ||
                   toy.category.toLowerCase().includes(lowerKeyword);
        });
    }
    
    // 2. Category filter
    if (selectedCategories.length > 0) {
        toys = toys.filter(toy => selectedCategories.includes(toy.category));
    }
    
    // 3. Price range filter
    toys = toys.filter(toy => toy.price >= minPrice && toy.price <= maxPrice);
    
    // 4. Sorting
    if (sortBy !== 'default') {
        if (sortBy === 'price-asc') {
            toys.sort((a, b) => a.price - b.price);
        } else if (sortBy === 'price-desc') {
            toys.sort((a, b) => b.price - a.price);
        } else if (sortBy === 'name-asc') {
            toys.sort((a, b) => a.name.localeCompare(b.name, 'zh-TW'));
        } else if (sortBy === 'name-desc') {
            toys.sort((a, b) => b.name.localeCompare(a.name, 'zh-TW'));
        }
    }
    
    // Update result count
    if ($('#resultCount').length) {
        $('#resultCount').text(toys.length);
    }
    
    // Render results
    renderToysGrid(toys);
    
    console.log(` Found ${toys.length} items`);
}

/**
 * Apply filters and sorting (legacy compatible)
 */
function applyFiltersAndSort() {
    // If on toys.html page, use new function
    if ($('.category-filter').length > 0) {
        applyToysFiltersAndSort();
        return;
    }
    
    // Otherwise use simplified version
    const keyword = $('#searchInput').length ? $('#searchInput').val() : '';
    const category = $('#categoryFilter').length ? $('#categoryFilter').val() : 'all';
    const priceRange = $('#priceFilter').length ? $('#priceFilter').val() : '';
    const sortBy = $('#sortBy').length ? $('#sortBy').val() : 'default';
    
    // Parse price range
    let minPrice = 0;
    let maxPrice = Infinity;
    
    if (priceRange) {
        const parts = priceRange.split('-');
        minPrice = parseInt(parts[0]) || 0;
        maxPrice = parseInt(parts[1]) || Infinity;
    }
    
    // Search and filter
    let toys = searchAndFilter({
        keyword: keyword,
        category: category === 'all' ? null : category,
        minPrice: minPrice,
        maxPrice: maxPrice
    });
    
    // Sort
    toys = sortToys(toys, sortBy);
    
    // Render
    renderToysGrid(toys);
}

/**
 * Load toys grid
 */
function loadToysGrid() {
    // Check current user role
    const currentUser = StorageManager.getCurrentUser();
    let toys;
    
    // Sales can see all products (including inactive)
    if (currentUser && currentUser.role === 'sales') {
        toys = getAllToys();
    } else {
        // Customers and guests only see active products
        toys = getActiveToys();
    }
    
    renderToysGrid(toys);
}

/**
 * Render toys grid
 * @param {Array} toys - Toys array
 */
function renderToysGrid(toys) {
    const $container = $('#toysGrid');
    const $resultCount = $('#resultCount');
    const $noResults = $('#noResultsMessage');
    
    if (!$container.length) return;
    
    // Update result count
    if ($resultCount.length) {
        $resultCount.text(toys.length);
    }
    
    if (toys.length === 0) {
        $container.hide();
        if ($noResults.length) {
            $noResults.show();
        } else {
            $container.html(`<div class="alert alert-info" style="text-align: center; padding: 2rem;">
                    <h3> No matching products found</h3>
                    <p>Please try different search criteria</p>
                </div>`);
            $container.show();
        }
        return;
    }
    
    // Show container and hide no-results message
    $container.show();
    if ($noResults.length) {
        $noResults.hide();
    }
    
    let html = '';
    
    toys.forEach(toy => {
        // Simplified stock status
        let stockClass = '';
        let stockText = '';
        
        if (toy.stock === 0) {
            stockClass = 'out';
            stockText = 'Out of stock';
        } else if (toy.stock <= 10) {
            stockClass = 'low';
            stockText = 'Low stock';
        } else {
            stockClass = '';
            stockText = 'In stock';
        }
        
        // Check whether in wishlist (safety check)
        const inWishlist = (typeof isInWishlist === 'function' && isInWishlist(toy.id));
        
        // Get correct image path for this toy
        const imagePath = getToyImage ? getToyImage(toy) : fixImagePath(toy.image);
        
        html += `<div class="toy-card" data-toy-id="${toy.id}">
                <div class="toy-image">
                    <img src="${imagePath}" alt="${toy.name}" onerror="this.src='image/placeholder/toy-placeholder.jpg'">
                    <button class="wishlist-btn ${inWishlist ? 'active' : ''}" data-toy-id="${toy.id}" aria-label="Add to wishlist">
                        <i data-lucide="heart" class="icon"></i>
                    </button>
                </div>
                <div class="toy-info">
                    <p class="toy-category">${toy.category}</p>
                    <h3 class="toy-name">${toy.name}</h3>
                    <p class="toy-price">${formatPrice(toy.price)}</p>
                    <p class="toy-description">${toy.description}</p>
                    <p class="toy-stock ${stockClass}"> ${stockText}</p>
                    <div class="toy-actions">
                        <a href="toy-detail.html?id=${toy.id}" class="btn btn-secondary btn-sm" style="flex: 1;">Details</a>
                        ${toy.stock > 0 
                            ? `<button class="btn btn-primary btn-sm quick-add-btn" data-toy-id="${toy.id}" style="flex: 2;">Add to cart</button>`: '<button class="btn btn-secondary btn-sm" disabled style="flex: 2;">Out of stock</button>'}
                    </div>
                </div>
            </div>`;
    });
    
    $container.html(html);

    // Bind events
    bindToysGridEvents();

    // Filtering re-renders the grid, so newly injected labels need a pass too
    if (window.SS_I18N) {
        SS_I18N.apply();
    }
}

/**
 * Bind toys grid events
 */
function bindToysGridEvents() {
    console.log(' Bind toys grid events');
    
    // Use event delegation to bind quick add-to-cart button
    $('#toysGrid').off('click', '.quick-add-btn').on('click', '.quick-add-btn', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        // Guests keep browsing and build a guest cart; sign-in is only required
        // at checkout, where the cart is merged into the account.
        const toyId = $(this).data('toy-id');
        console.log(' Click add to cart:', toyId);
        
        if (typeof addToCart === 'function') {
            const success = addToCart(toyId, 1);
            console.log('Add to cart result:', success);
            
            // Update cart badge
            if (success && typeof updateCartBadge === 'function') {
                updateCartBadge();
            }
        } else {
            console.error(' addToCart function does not exist');
        }
    });
    
    // Use event delegation to bind wishlist button
    $('#toysGrid').off('click', '.wishlist-btn').on('click', '.wishlist-btn', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const toyId = $(this).data('toy-id');
        console.log(' Click wishlist:', toyId);

        // A wishlist belongs to an account, so guests are asked to sign in first
        if (!checkPermission('customer')) {
            return;
        }

        if (typeof toggleWishlist === 'function') {
            const isAdded = toggleWishlist(toyId);
            $(this).toggleClass('active', isAdded);
        } else {
            console.error(' toggleWishlist function does not exist');
        }
    });
    
    console.log(' Event binding completed');
}

// ========== Toy detail page ==========

/**
 * Initialize toy detail page
 */
function initToyDetailPage() {
    console.log(' Initialize toy detail page');
    
    // Get toy ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const toyId = urlParams.get('id');
    
    if (!toyId) {
        showToast('Product does not exist', 'error');
        setTimeout(() => {
            window.location.href = 'toys.html';
        }, 2000);
        return;
    }
    
    // Load toy details
    const toy = getToyById(toyId);
    
    if (!toy) {
        showToast('Product does not exist', 'error');
        setTimeout(() => {
            window.location.href = 'toys.html';
        }, 2000);
        return;
    }
    
    // Render toy details
    renderToyDetail(toy);
    
    // ? Bind quantity increase/decrease buttons
    $('#increaseQty').on('click', function() {
        const $qtyInput = $('#quantity');
        const currentQty = parseInt($qtyInput.val()) || 1;
        const maxQty = parseInt($qtyInput.attr('max')) || 99;
        
        if (currentQty < maxQty) {
            $qtyInput.val(currentQty + 1);
        } else {
            showToast('Reached maximum purchase quantity', 'warning');
        }
    });
    
    $('#decreaseQty').on('click', function() {
        const $qtyInput = $('#quantity');
        const currentQty = parseInt($qtyInput.val()) || 1;
        const minQty = parseInt($qtyInput.attr('min')) || 1;
        
        if (currentQty > minQty) {
            $qtyInput.val(currentQty - 1);
        }
    });
    
    // ? Prevent invalid quantity input
    $('#quantity').on('input', function() {
        let value = parseInt($(this).val());
        const min = parseInt($(this).attr('min')) || 1;
        const max = parseInt($(this).attr('max')) || 99;
        
        if (isNaN(value) || value < min) {
            $(this).val(min);
        } else if (value > max) {
            $(this).val(max);
        }
    });
    
    // Bind add-to-cart
    $('#addToCartBtn').on('click', function() {
        const quantity = parseInt($('#quantity').val()) || 1;
        if (typeof addToCart === 'function') {
            addToCart(toy.id, quantity);
        }
    });
    
    // Bind wishlist (a wishlist belongs to an account, so guests are asked to sign in)
    $('#addToWishlistBtn').on('click', function() {
        if (!checkPermission('customer')) {
            return;
        }
        if (typeof toggleWishlist === 'function') {
            const isAdded = toggleWishlist(toy.id);
            $(this).text(isAdded ? ' Added to wishlist' : ' Add to wishlist');
        }
    });
    
    // Note: Review system is initialized by inline script in toy-detail.html
    // No need to initialize here to avoid conflicts
    
    //  Remove "You may also like" recommendations for guests (no order history)
    // Or show only after login
    const currentUser = StorageManager.getCurrentUser();
    if (!currentUser) {
        // Hide recommendations for guests
        if ($('#recommendedSection').length) {
            $('#recommendedSection').hide();
        }
    }
}

/**
 * Render toy details
 * @param {Object} toy - Toy object
 */
function renderToyDetail(toy) {
    // Basic info - ensure correct image path
    const toyImage = toy.image && !toy.image.includes('placeholder.com') 
        ? toy.image 
        : 'image/toys/toy_001.jpg';
    
    $('#toyImage')
        .attr('src', toyImage)
        .attr('alt', toy.name)
        .on('error', function() {
            // Prevent infinite loop: only run once
            $(this).off('error');
            $(this).attr('src', 'image/toys/toy_001.jpg');
        });
    
    $('#toyName, #toyNameBreadcrumb').text(toy.name);
    $('#toyCategory').text(toy.category);
    $('#toyPrice').text(toy.price);
    $('#toyDescription').text(toy.description);
    
    // Stock status display (with colors)
    const $stockElement = $('#toyStock');
    if (toy.stock === 0) {
        $stockElement.text('Out of stock').css('color', '#e11d48');
    } else if (toy.stock <= 5) {
        $stockElement.text(`Low stock (only ${toy.stock} left)`).css('color', '#d97706');
    } else {
        $stockElement.text(`In stock (${toy.stock} available)`).css('color', '#047857');
    }
    
    // Quantity selector
    if (toy.stock > 0) {
        $('#quantity').attr('max', toy.stock).val(1);
    } else {
        $('#quantity').attr('max', 0).val(0).prop('disabled', true);
    }
    
    // Render action buttons
    renderActionButtons(toy);
    
    // Update wishlist button state
    updateWishlistButtonState(toy.id);
    
    // Load related product recommendations
    loadRelatedToys(toy);
}

/**
 * Render action buttons (based on user role and stock)
 */
function renderActionButtons(toy) {
    const $container = $('#actionButtons');
    const currentUser = StorageManager.getCurrentUser();
    
    let html = '';
    
    if (!currentUser) {
        // Guest: browsable and addable, exactly like a signed-in customer.
        // Sign-in is deferred to checkout so nobody has to register to explore.
        const disabled = toy.stock === 0 ? 'disabled' : '';
        const btnText = toy.stock === 0 ? 'Out of stock' : 'Add to cart';

        html = `<div class="alert alert-info" style="margin-bottom: 1rem;">
                <small>Browsing as a guest. Your cart is saved on this device and will
                follow you after you sign in.</small>
            </div>
            <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
                <button class="btn btn-primary" id="addToCartBtn" ${disabled} style="flex: 2;">
                    ${btnText}
                </button>
                <button class="btn btn-secondary" id="addToWishlistBtn" style="flex: 1;">
                    Wishlist
                </button>
            </div>
            <button class="btn btn-secondary" onclick="window.location.href='toys.html'" style="width: 100%;">
                Back to product list
            </button>`;
    } else if (currentUser.role === 'customer') {
        // Customer: show purchase buttons
        const disabled = toy.stock === 0 ? 'disabled' : '';
        const btnText = toy.stock === 0 ? ' Out of stock' : ' Add to cart';
        
        html = `<div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
                <button class="btn btn-primary" id="addToCartBtn" ${disabled} style="flex: 2;">
                    ${btnText}
                </button>
                <button class="btn btn-secondary" id="addToWishlistBtn" style="flex: 1;">
                     Wishlist
                </button>
            </div>
            <button class="btn btn-secondary" onclick="window.location.href='toys.html'" style="width: 100%;">
                 Back to product list
            </button>`;
    } else if (currentUser.role === 'sales') {
        // Sales: show management options
        html = `<div class="alert alert-info">
                <p>‍ You are a sales staff member and can manage this product</p>
                <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                    <a href="pages-sales/sales-toys-manage.html" class="btn btn-primary" style="flex: 1;">
                         Manage products
                    </a>
                    <button class="btn btn-secondary" onclick="window.location.href='toys.html'" style="flex: 1;">
                         Back to list
                    </button>
                </div>
            </div>`;
    }
    
    $container.html(html);

    // Action buttons are injected after i18n's first pass on toy-detail
    if (window.SS_I18N) {
        SS_I18N.apply();
    }
}

/**
 * Update wishlist button state
 */
function updateWishlistButtonState(toyId) {
    const $btn = $('#addToWishlistBtn');
    if (!$btn.length) return;
    
    const wishlist = getWishlist();
    const isInWishlist = wishlist.includes(toyId);
    
    if (isInWishlist) {
        $btn.text(' In wishlist').addClass('active');
    } else {
        $btn.text(' Add to wishlist').removeClass('active');
    }
}

/**
 * Load related product recommendations
 */
function loadRelatedToys(currentToy) {
    const $section = $('#recommendedSection');
    const $container = $('#relatedToys');
    
    if (!$section.length || !$container.length) return;
    
    // Show recommendations only to logged-in users
    const currentUser = StorageManager.getCurrentUser();
    if (!currentUser || currentUser.role !== 'customer') {
        $section.hide();
        return;
    }
    
    // Check whether user has order history
    if (!currentUser.orders || currentUser.orders.length === 0) {
        $section.hide();
        console.log(' User has no order history, do not show recommendations');
        return;
    }
    
    $section.show();
    
    // Find other products in the same category
    const allToys = getAllToys();
    const relatedToys = allToys
        .filter(toy => toy.category === currentToy.category && toy.id !== currentToy.id)
        .slice(0, 4); // Up to 4
    
    if (relatedToys.length === 0) {
        $container.html('<p style="color: #999;">No related products for now</p>');
        return;
    }
    
    let html = '';
    relatedToys.forEach(toy => {
        const stockBadge = toy.stock === 0 ?'<span class="badge" style="background: #e11d48;">Out of stock</span>' : 
            toy.stock <= 5 ?'<span class="badge" style="background: #d97706;">Low stock</span>' :'<span class="badge" style="background: #047857;">In stock</span>';
        
        // Ensure local image path to avoid external link issues
        const toyImage = toy.image && !toy.image.includes('placeholder.com') 
            ? toy.image 
            : 'image/toys/toy_001.jpg';
        
        html += `<div class="toy-card" style="cursor: pointer;" onclick="window.location.href='toy-detail.html?id=${toy.id}'">
                <div class="toy-image">
                    <img src="${toyImage}" alt="${toy.name}" onerror="this.onerror=null; this.src='image/toys/toy_001.jpg';">
                    ${stockBadge}
                </div>
                <div class="toy-info">
                    <p class="toy-category">${toy.category}</p>
                    <h4 style="font-size: 1rem; margin: 0.5rem 0;">${toy.name}</h4>
                    <p class="toy-price">${formatPrice(toy.price)}</p>
                </div>
            </div>`;
    });
    
    $container.html(html);
}

// ========== Cart page ==========

/**
 * Initialize cart page
 * (Actual logic is in cart.js initCartPage)
 */
function initCartPageApp() {
    console.log(' Initialize cart page (app.js)');
    // cart.js will auto-initialize
}

// ========== Checkout page ==========

/**
 * Initialize checkout page
 */
function initCheckoutPage() {
    console.log(' Initialize checkout page');
	
    // Check permission
    if (!checkPermission('customer')) {
        return;
    }
    
    // Check cart
    if (isCartEmpty()) {
        showToast('Your cart is empty', 'warning');
        setTimeout(() => {
            window.location.href = 'cart.html';
        }, 2000);
        return;
    }
    
    // Load order summary
    loadOrderSummary();
    
    // Fill in user data
    const currentUser = StorageManager.getCurrentUser();
    if (currentUser) {
        $('#receiverName').val(currentUser.name);
        $('#receiverPhone').val(currentUser.phone);
        $('#shippingAddress').val(currentUser.address);
    }
    
    // Bind submit order
    $('#checkoutForm').on('submit', function(e) {
        e.preventDefault();
        submitOrder();
    });
}

/**
 * Load order summary
 */
function loadOrderSummary() {
    const cart = getCartDetails();
    const total = getCartTotal();
    
    // Render items list
    const $itemsList = $('#orderItemsList');
    let html = '';
    
    cart.forEach(item => {
        html += `<div class="order-item">
                <img src="${item.toy.image}" alt="${item.toy.name}" style="width: 60px;">
                <div class="item-info">
                    <strong>${item.toy.name}</strong>
                    <small>${formatPrice(item.toy.price)} × ${item.quantity}</small>
                </div>
                <span>${formatPrice(item.subtotal)}</span>
            </div>`;
    });
    
    $itemsList.html(html);
    
    // Show totals
    $('#checkoutSubtotal').text(formatPrice(total.subtotal));
    $('#checkoutShipping').text(total.shipping === 0 ? 'Free shipping' : formatPrice(total.shipping));
    $('#checkoutTotal').text(formatPrice(total.total));
    
    // Add free shipping hint (consistent with cart page)
    const $shippingHint = $('#shippingHint');
    if ($shippingHint.length) {
        if (total.subtotal > 0 && total.subtotal < 500) {
            const remaining = 500 - total.subtotal;
            $shippingHint.html(`<div style="margin-top: 1rem; padding: 0.75rem; background: #fff3cd; border-radius: 8px; border-left: 4px solid #d97706;">
                    <small style="color: #856404;"> Spend ${formatPrice(remaining)} more to get free shipping!</small>
                </div>`).show();
        } else if (total.shipping === 0 && total.subtotal >= 500) {
            $shippingHint.html(`<div style="margin-top: 1rem; padding: 0.75rem; background: #d4edda; border-radius: 8px; border-left: 4px solid #059669;">
                    <small style="color: #155724;"> You've qualified for free shipping!</small>
                </div>`).show();
        } else {
            $shippingHint.hide();
        }
    }
}

/**
 * Submit order
 */
function submitOrder() {
    // Get form data
    const orderData = {
        receiverName: $('#receiverName').val(),
        receiverPhone: $('#receiverPhone').val(),
        shippingAddress: $('#shippingAddress').val(),
        paymentMethod: $('input[name="paymentMethod"]:checked').val(),
        notes: $('#orderNotes').val(),
        ...getCartTotal()
    };
    
    // Validation
    if (!orderData.receiverName || !orderData.receiverPhone || !orderData.shippingAddress) {
        showToast('Please fill in complete receiver information', 'warning');
        return;
    }
    
    // Create order
    showLoading('Processing order...');
    
    setTimeout(() => {
        const order = createOrder(orderData);
        hideLoading();
        
        if (order) {
            // Redirect to order confirmation page
            window.location.href = `order-confirmation.html?id=${order.id}`;
        }
    }, 1000);
}

// ========== Order confirmation page ==========

/**
 * Initialize order confirmation page
 */
function initOrderConfirmationPage() {
    console.log(' Initialize order confirmation page');
    
    // Get order ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('id');
    
    if (!orderId) {
        showToast('Order does not exist', 'error');
        setTimeout(() => {
            window.location.href = 'orders.html';
        }, 2000);
        return;
    }
    
    // Load order data
    const order = getOrderById(orderId);
    
    if (!order) {
        showToast('Order does not exist', 'error');
        setTimeout(() => {
            window.location.href = 'orders.html';
        }, 2000);
        return;
    }
    
    // Render order data
    renderOrderConfirmation(order);
}

/**
 * Render order confirmation
 * @param {Object} order - Order object
 */
function renderOrderConfirmation(order) {
    $('#orderId').text(order.id);
    $('#orderDate').text(formatDate(order.createdAt));
    $('#orderTotal').text(formatPrice(order.total));
    
    // Render items list
    let html = '';
    order.items.forEach(item => {
        html += `<div class="order-item">
                <img src="${item.toyImage}" alt="${item.toyName}">
                <div>${item.toyName} × ${item.quantity}</div>
                <div>${formatPrice(item.subtotal)}</div>
            </div>`;
    });
    $('#orderItemsList').html(html);
}

// ========== Customer home ==========

/**
 * Initialize customer home
 */
function initCustomerHome() {
    console.log(' Initialize customer home');
    
    // Check permission
    if (!checkPermission('customer')) {
        return;
    }
    
    // Show recommended products
    loadRecommendedToys();
}

/**
 * Load recommended products
 */
function loadRecommendedToys() {
    const toys = getAllToys();
    const recommended = toys.slice(0, 4); // Take first 4
    
    const $container = $('#recommendedToys');
    if (!$container.length) return;
    
    let html = '<div class="toys-grid">';
    
    recommended.forEach(toy => {
        html += `<div class="toy-card card">
                <img src="${toy.image}" alt="${toy.name}">
                <h3>${toy.name}</h3>
                <p>${formatPrice(toy.price)}</p>
                <a href="../toy-detail.html?id=${toy.id}" class="btn btn-primary">View details</a>
            </div>`;
    });
    
    html += '</div>';
    $container.html(html);
}

// ========== Sales dashboard ==========

/**
 * Initialize sales dashboard
 */
function initSalesDashboard() {
    console.log(' Initialize sales dashboard');
    
    // Check permission
    if (!checkPermission('sales')) {
        return;
    }
    
    // Load statistics
    loadDashboardStats();
}

/**
 * Load dashboard statistics
 */
function loadDashboardStats() {
    // Toys statistics
    const toysStats = getToysStats();
    $('#totalToys').text(toysStats.total);
    $('#inStockToys').text(toysStats.inStock);
    $('#outOfStockToys').text(toysStats.outOfStock);
    
    // Orders statistics
    const ordersStats = getOrdersStats();
    $('#totalOrders').text(ordersStats.total);
    $('#pendingOrders').text(ordersStats.pending);
    $('#totalRevenue').text(formatPrice(ordersStats.totalRevenue));
}

// ========== Toys management page ==========

/**
 * Initialize toys management page
 */
function initToysManage() {
    console.log(' Initialize toys management page');
    
    // If page uses a custom management system, skip default logic
    if (window.useCustomToysManage) {
        console.log(' Using custom toys management system');
        return;
    }
    
    // Check permission
    if (!checkPermission('sales')) {
        return;
    }
    
    // Load toys list
    loadToysManageList();
    
    // Bind add toy
    $('#addToyForm').on('submit', function(e) {
        e.preventDefault();
        handleAddToy();
    });
}

/**
 * Load toys management list
 */
function loadToysManageList() {
    const toys = getAllToys();
    const $table = $('#toysManageTable tbody');
    
    if (!$table.length) return;
    
    let html = '';
    
    toys.forEach(toy => {
        html += `<tr data-toy-id="${toy.id}">
                <td>${toy.id}</td>
                <td><img src="${toy.image}" alt="${toy.name}" style="width: 50px;"></td>
                <td>${toy.name}</td>
                <td>${toy.category}</td>
                <td>${formatPrice(toy.price)}</td>
                <td>${toy.stock}</td>
                <td>
                    <button class="btn btn-sm btn-primary edit-toy-btn" data-toy-id="${toy.id}">Edit</button>
                    <button class="btn btn-sm btn-danger delete-toy-btn" data-toy-id="${toy.id}">Delete</button>
                </td>
            </tr>`;
    });
    
    $table.html(html);
    
    // Bind events
    $('.edit-toy-btn').on('click', function() {
        const toyId = $(this).data('toy-id');
        // TODO: implement edit feature
        alert('Edit feature under development...');
    });
    
    $('.delete-toy-btn').on('click', function() {
        const toyId = $(this).data('toy-id');
        const toy = getToyById(toyId);
        
        if (confirm(`Are you sure you want to delete "${toy.name}"?`)) {
            deleteToy(toyId);
            loadToysManageList();
        }
    });
}

/**
 * Handle adding a new toy
 */
function handleAddToy() {
    const toyData = {
        name: $('#toyName').val(),
        category: $('#toyCategory').val(),
        price: parseFloat($('#toyPrice').val()),
        stock: parseInt($('#toyStock').val()),
        description: $('#toyDescription').val(),
        image: $('#toyImage').val() || 'https://via.placeholder.com/300'};
    
    const success = addToy(toyData);
    
    if (success) {
        $('#addToyForm')[0].reset();
        loadToysManageList();
    }
}

// ========== Main initialization function ==========

/**
 * Application main initialization
 */
function initApp() {
    console.log(' Application initialization starting...');
    console.log(' Current page:', getCurrentPage());
    
    const page = getCurrentPage();
    
    // Run corresponding initialization based on page
    switch(page) {
        case 'index':
            initIndexPage();
            break;
        case 'toys':
            initToysPage();
            break;
        case 'toy-detail':
            initToyDetailPage();
            break;
        case 'cart':
            initCartPageApp();
            break;
        case 'checkout':
            initCheckoutPage();
            break;
        case 'order-confirmation':
            initOrderConfirmationPage();
            break;
        case 'customer-home':
            initCustomerHome();
            break;
        case 'customer-orders':
            // initCustomerOrdersPage() is in orders.js
            break;
        case 'customer-wishlist':
            // initWishlistPage() is in wishlist.js
            break;
        case 'sales-dashboard':
            initSalesDashboard();
            break;
        case 'sales-toys-manage':
            initToysManage();
            break;
        case 'sales-orders-manage':
            // initSalesOrdersPage() is in orders.js
            break;
        default:
            console.log(' No special initialization needed');
    }
    
    console.log(' Application initialization completed');
}

// ========== Auto initialization ==========

$(document).ready(function() {
    // Delay 100ms to ensure all modules are loaded
    setTimeout(initApp, 100);
    
    console.log(' App.js loaded');
});
