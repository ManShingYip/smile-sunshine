// ============================================
// ui.js - UI control module
// Dependencies: storage.js, jQuery
// ============================================

/**
 * UI Manager
 * Responsible for navbar, hamburger menu, cart badge and other UI elements
 */

// ========== Navbar management ==========

/**
 * Generate navbar content
 * Fill empty navbars with navigation items
 * Supports #mainNav and #navbarMenu IDs
 */
function generateNavbar() {
    // Try to find the navbar container (supports two IDs)
    let $nav = $('#navbarMenu');
    if ($nav.length === 0) {
        $nav = $('#mainNav');
    }
    
    // If both containers are not found, do not generate
    if ($nav.length === 0) {
        console.log(' Navbar container not found (#navbarMenu or #mainNav)');
        return;
    }
    
    // If navbar already has content and .customer-only classes, it is static navbar in index.html
    // In this case, do not regenerate, only update visibility state
    const hasStaticNav = $nav.find('.customer-only, .guest-only, .user-only').length > 0;
    if (hasStaticNav) {
        console.log(' Detected static navbar (index.html), updating visibility state');
        updateStaticNavbar();
        return;
    }
    
    // If navbar already has content but is not static, clear it first
    if ($nav.children().length > 0) {
        console.log(' Clear existing navbar and regenerate');
        $nav.empty();
    }
    
    console.log(' Generate dynamic navbar');
    
    // Detect current page location (root vs subdirectory)
    const currentPath = window.location.pathname;
    const isInSubdir = currentPath.includes('/pages-customer/') || currentPath.includes('/pages-sales/');
    const pathPrefix = isInSubdir ? '../' : '';
    
    console.log(' Current path:', currentPath);
    console.log(' In subdirectory:', isInSubdir);
    console.log(' Path prefix:', pathPrefix || '(none)');
    
    // Check current user
    const currentUser = StorageManager.getCurrentUser();
    
    if (!currentUser) {
        // Guest navbar
        const guestNavHtml = `<li><a href="${pathPrefix}index.html">Home</a></li>
            <li><a href="${pathPrefix}toys.html">Browse Toys</a></li>
            <li><a href="${pathPrefix}cart.html" class="cart-icon">
                 Cart
                <span class="cart-badge" id="cartBadge">0</span>
            </a></li>
            <li><a href="${pathPrefix}about.html">About Us</a></li>
            <li><a href="${pathPrefix}login.html">Login</a></li>
            <li><a href="${pathPrefix}register.html">Register</a></li>`;
        $nav.html(guestNavHtml);
        
    } else if (currentUser.role === 'customer') {
        // Customer navbar - do not show "About Us" or profile link
        const customerNavHtml = `<li><a href="${pathPrefix}index.html">Home</a></li>
            <li><a href="${pathPrefix}toys.html">Browse Toys</a></li>
            <li><a href="${pathPrefix}pages-customer/customer-customize.html"> Customize</a></li>
            <li><a href="${pathPrefix}wishlist.html"> Wishlist</a></li>
            <li><a href="${pathPrefix}cart.html" class="cart-icon">
                 Cart
                <span class="cart-badge" id="cartBadge">0</span>
            </a></li>
            <li><a href="${pathPrefix}orders.html"> My Orders</a></li>
            <li><a href="#" id="logoutBtn" class="logout-btn"> Logout</a></li>`;
        $nav.html(customerNavHtml);
        updateCartBadge();
        
    } else if (currentUser.role === 'sales') {
        // Sales staff navbar - do not show home or profile
        const salesNavHtml = `<li><a href="sales-dashboard.html">Sales Dashboard</a></li>
            <li><a href="sales-toys-manage.html">Toy Management</a></li>
            <li><a href="sales-stock-manage.html">Inventory</a></li>
            <li><a href="sales-orders-manage.html">Order Management</a></li>
            <li><a href="sales-reports.html">Sales Reports</a></li>
            <li><span class="staff-badge"> ${currentUser.name} (${currentUser.staffNumber})</span></li>
            <li><a href="#" id="logoutBtn" class="logout-btn"> Logout</a></li>`;
        $nav.html(salesNavHtml);
    }
    
    // Bind logout event
    $('#logoutBtn').off('click').on('click', function(e) {
        e.preventDefault();
        logout(); // auth.js  logout function
    });
    
    $nav.addClass('navbar-menu'); // Ensure navbar style class exists
}

/**
 * Update static navbar status (for index.html)
 * Do not regenerate HTML, only update show/hide
 */
function updateStaticNavbar() {
    const currentUser = StorageManager.getCurrentUser();
    
    if (currentUser) {
        // Logged-in state
        $('.user-only').show();
        $('.guest-only').hide();
        $('body').addClass('logged-in');
        
        // Update user name and link
        const displayName = currentUser.role === 'sales'? `${currentUser.name} (${currentUser.staffNumber})`: currentUser.name;
        
        const profileUrl = currentUser.role === 'customer'? 'pages-customer/customer-profile.html': 'pages-sales/sales-profile.html';
        
        $('#userGreeting').text(' ' + displayName).attr('href', profileUrl);
        
        // Customer-only features
        if (currentUser.role === 'customer') {
            $('.customer-only').show();
            updateCartBadge();
        } else {
            $('.customer-only').hide();
            $('#cartBadge').hide();
        }
        
        // Bind logout event
        $('#logoutBtn').off('click').on('click', function(e) {
            e.preventDefault();
            logout();
        });
        
    } else {
        // Not logged in
        $('.user-only').hide();
        $('.guest-only').show();
        $('.customer-only').hide();
        $('body').removeClass('logged-in');
        $('#cartBadge').text('0').hide();
    }
}

/**
 * Update navbar status
 * Update navbar display based on login status and user role
 */
function updateNavbar() {
    // Regenerate navbar (will generate correct navbar for current user status)
    generateNavbar();
    
    const currentUser = StorageManager.getCurrentUser();
    
    if (currentUser) {
        // Logged-in state
        $('body').addClass('logged-in');
        
        // Update cart badge (customers only)
        if (currentUser.role === 'customer') {
            updateCartBadge();
        }
    } else {
        // Not logged in
        $('body').removeClass('logged-in');
        $('#cartBadge').text('0').hide();
    }

    // The navbar may have just been regenerated from English templates, which
    // also drops the language switcher. Put both back.
    if (window.SS_I18N) {
        SS_I18N.refresh();
    }
}

/**
 * Update cart quantity badge
 */
function updateCartBadge() {
    const cart = StorageManager.getCart();
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    const $badge = $('#cartBadge');
    
    if (totalItems > 0) {
        $badge.text(totalItems).show();
    } else {
        $badge.text('0').hide();
    }
}

// ========== Hamburger menu ==========

/**
 * Initialize hamburger menu
 * Responsive design: show hamburger menu on mobile
 */
function initHamburgerMenu() {
    // generateNavbar() accepts either id, but this function used to hard-code
    // #navbarMenu. On the seven pages that mark their list as #mainNav
    // (cart, checkout, orders, toy-detail, wishlist, …) the button did nothing.
    const $menu = $('#navbarMenu').length ? $('#navbarMenu') : $('#mainNav');

    // Nine pages ship an empty navbar that JavaScript fills in, and they never
    // had a hamburger button — so on a phone the menu could not be opened at
    // all. Create it here, before the click handler is bound.
    if (!$('#hamburgerBtn').length) {
        const button = $(
            '<button class="hamburger-menu" id="hamburgerBtn" aria-label="Menu">' +
            '<span></span><span></span><span></span></button>'
        );
        if ($menu.length) {
            $menu.before(button);
        } else if ($('.navbar-container').length) {
            $('.navbar-container').append(button);
        }
    }

    $('#hamburgerBtn').on('click', function() {
        // Toggle button animation state
        $(this).toggleClass('active');

        // Toggle menu visibility
        $menu.toggleClass('active');

        // Toggle body scroll (prevent background from scrolling)
        if ($menu.hasClass('active')) {
            $('body').css('overflow', 'hidden');
        } else {
            $('body').css('overflow', '');
        }
    });

    // Auto-close menu after clicking item (mobile). Delegated, because
    // generateNavbar() replaces the list contents after this runs.
    $menu.on('click', 'a', function() {
        if (window.innerWidth <= 768) {
            $('#hamburgerBtn').removeClass('active');
            $menu.removeClass('active');
            $('body').css('overflow', '');
        }
    });

    // Reset when window size changes
    $(window).on('resize', function() {
        if (window.innerWidth > 768) {
            $('#hamburgerBtn').removeClass('active');
            $menu.removeClass('active');
            $('body').css('overflow', '');
        }
    });
}

// ========== Loading animation ==========

/**
 * Show loading animation
 * @param {string} message - Loading message
 */
function showLoading(message = 'Loading...') {
    // Remove old loading element
    $('#loadingOverlay').remove();
    
    // Create loading overlay
    const $overlay = $('<div id="loadingOverlay">')
        .css({'position': 'fixed','top': '0','left': '0','width': '100%','height': '100%','background': 'rgba(0, 0, 0, 0.7)','z-index': '99999','display': 'flex','justify-content': 'center','align-items': 'center'});
    
    // Create loading content
    const $content = $('<div>')
        .css({'background': 'white','padding': '30px','border-radius': '8px','text-align': 'center','box-shadow': '0 4px 12px rgba(0,0,0,0.3)'})
        .html(`<div class="loading-spinner" style="border: 4px solid #f3f3f3;
                border-top: 4px solid var(--brand);
                border-radius: 50%;
                width: 40px;
                height: 40px;
                animation: spin 1s linear infinite;
                margin: 0 auto 15px;"></div>
            <p style="margin: 0; color: #333; font-size: 16px;">${message}</p>`);
    
    // Add CSS animation
    if (!$('#spinnerAnimation').length) {
        $('<style id="spinnerAnimation">')
            .text(`@keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }`)
            .appendTo('head');
    }
    
    $overlay.append($content).appendTo('body');
}

/**
 * Hide loading animation
 */
function hideLoading() {
    $('#loadingOverlay').fadeOut(300, function() {
        $(this).remove();
    });
}

// ========== Toast messages ==========

/**
 * Show notification message (Toast)
 * @param {string} message - Message content
 * @param {string} type - Message type ('success', 'error', 'warning', 'info')
 * @param {number} duration - Display duration (ms)
 */
function showToast(message, type = 'info', duration = 3000) {
    // Toasts are produced in JS, so the HTML extractor never sees them. Route
    // the text through the dictionary; unknown strings fall back to English.
    if (window.SS_I18N) {
        message = SS_I18N.t(message);
    }

    // Type configuration: colour + Lucide icon name
    const colors = {
        'success': { bg: '#059669', icon: 'circle-check' },
        'error': { bg: '#e11d48', icon: 'circle-x' },
        'warning': { bg: '#d97706', icon: 'triangle-alert' },
        'info': { bg: '#0f766e', icon: 'info' }
    };

    const config = colors[type] || colors.info;

    // Create Toast element
    const $toast = $('<div class="toast-message">')
        .css({
            'position': 'fixed',
            // Below the navbar: at 20px it sat on top of the language switch
            // and swallowed the click that followed a form submit.
            'top': '5rem',
            'right': '20px',
            'pointer-events': 'none',
            'background': config.bg,
            'color': 'white',
            'padding': '14px 20px',
            'border-radius': '0.6rem',
            'box-shadow': '0 4px 16px rgba(28, 25, 23, 0.18)',
            'z-index': '10000',
            'display': 'flex',
            'align-items': 'center',
            'gap': '0.55rem',
            'max-width': '400px',
            'font-size': '0.92rem',
            'font-weight': '500',
            'animation': 'slideInRight 0.3s ease-out'
        })
        .html(
            '<i data-lucide="' + config.icon + '" class="icon"></i>' +
            '<span style="flex: 1;">' + message + '</span>'
        );

    if (typeof refreshIcons === 'function') {
        refreshIcons($toast[0]);
    }
    
    // Add animation
    if (!$('#toastAnimation').length) {
        $('<style id="toastAnimation">')
            .text(`@keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOutRight {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                }`)
            .appendTo('head');
    }
    
    // Show Toast
    $toast.appendTo('body');
    
    // Auto hide
    setTimeout(() => {
        $toast.css('animation', 'slideOutRight 0.3s ease-out');
        setTimeout(() => $toast.remove(), 300);
    }, duration);
    
    // Click to close
    $toast.on('click', function() {
        $(this).css('animation', 'slideOutRight 0.3s ease-out');
        setTimeout(() => $(this).remove(), 300);
    });
}

// ========== Confirm dialog ==========

/**
 * Show confirmation dialog
 * @param {string} message - Confirmation message
 * @param {function} onConfirm - Callback after confirm
 * @param {function} onCancel - Callback after cancel
 */
function showConfirm(message, onConfirm, onCancel) {
    // Remove old dialog
    $('#confirmDialog').remove();
    
    // Create dialog
    const $overlay = $('<div id="confirmDialog">')
        .css({'position': 'fixed','top': '0','left': '0','width': '100%','height': '100%','background': 'rgba(0, 0, 0, 0.5)','z-index': '99999','display': 'flex','justify-content': 'center','align-items': 'center'});
    
    const $dialog = $('<div>')
        .css({'background': 'white','padding': '30px','border-radius': '8px','max-width': '400px','box-shadow': '0 4px 20px rgba(0,0,0,0.3)'})
        .html(`<h3 style="margin: 0 0 20px; color: #333;">Confirm Action</h3>
            <p style="margin: 0 0 25px; color: #666; line-height: 1.6;">${message}</p>
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button id="confirmCancel" class="btn" style="background: #ccc; color: #333;">Cancel</button>
                <button id="confirmOk" class="btn btn-primary">Confirm</button>
            </div>`);
    
    $overlay.append($dialog);
    
    // Bind events
    $dialog.find('#confirmOk').on('click', function() {
        $overlay.remove();
        if (onConfirm) onConfirm();
    });
    
    $dialog.find('#confirmCancel').on('click', function() {
        $overlay.remove();
        if (onCancel) onCancel();
    });
    
    // Click background to close
    $overlay.on('click', function(e) {
        if (e.target === this) {
            $(this).remove();
            if (onCancel) onCancel();
        }
    });
    
    $overlay.appendTo('body');
}

// ========== Permission check ==========

/**
 * Path prefix that walks back to the site root from the current page.
 * Root pages return ''; pages-customer/ and pages-sales/ return '../'.
 * Every redirect goes through this, which is what stops a sub-directory page
 * from sending the browser to /pages-sales/index.html (a guaranteed 404).
 * @returns {string}
 */
function ssBasePath() {
    return /\/pages-(customer|sales)\//.test(window.location.pathname) ? '../' : '';
}

/**
 * Build a site-root-relative URL that works from any page depth.
 * @param {string} target - e.g. 'login.html' or 'pages-sales/sales-dashboard.html'
 * @returns {string}
 */
function ssUrl(target) {
    return ssBasePath() + target;
}

/**
 * Show a warning without blocking the page with alert().
 * @param {string} message
 * @param {string} [type] - toast type
 */
function ssWarn(message, type) {
    if (typeof showToast === 'function') {
        showToast(message, type || 'warning');
    }
}

/**
 * Check user permission and redirect somewhere that actually exists.
 *
 * At most one redirect is scheduled per page load: ui.js and auth.js both
 * guard the pages-customer and pages-sales trees, and two guards racing used
 * to send the browser to whichever relative path happened to resolve first.
 *
 * @param {string} [requiredRole] - Required role ('customer' or 'sales')
 * @param {string} [loginUrl] - Explicit login URL, already depth-correct
 * @returns {boolean} Whether the user may stay on this page
 */
function checkPermission(requiredRole, loginUrl) {
    const currentUser = StorageManager.getCurrentUser();

    if (!currentUser) {
        ssWarn('Please sign in to continue', 'warning');
        const target = loginUrl || ssUrl('login.html');
        if (!window.__ssRedirecting) {
            window.__ssRedirecting = true;
            setTimeout(function () { window.location.replace(target); }, 700);
        }
        return false;
    }

    if (requiredRole && currentUser.role !== requiredRole) {
        ssWarn('You do not have permission to access this page', 'error');
        const target = requiredRole === 'sales'
            ? ssUrl('index.html')
            : ssUrl('pages-sales/sales-dashboard.html');
        if (!window.__ssRedirecting) {
            window.__ssRedirecting = true;
            setTimeout(function () { window.location.replace(target); }, 700);
        }
        return false;
    }

    return true;
}

/**
 * Guard the /pages-customer/ and /pages-sales/ trees by path.
 * @returns {boolean}
 */
function enforcePageRole() {
    const currentPath = window.location.pathname;

    if (currentPath.includes('/pages-sales/')) {
        return checkPermission('sales');
    }
    if (currentPath.includes('/pages-customer/')) {
        return checkPermission('customer');
    }

    return true;
}

// ========== Formatting utilities ==========

/**
 * Format price
 * @param {number} price - Price
 * @returns {string} Formatted price string
 */
function formatPrice(price) {
    return 'HK$' + parseFloat(price).toFixed(2);
}

/**
 * Format date
 * @param {string|Date} date - Date
 * @returns {string} Formatted date string
 */
function formatDate(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}`;
}

/**
 * Format relative time
 * @param {string|Date} date - Date
 * @returns {string} Relative time string (e.g., 2 hours ago)
 */
function formatRelativeTime(date) {
    const now = new Date();
    const past = new Date(date);
    const diff = now - past;
    
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 7) {
        return formatDate(date);
    } else if (days > 0) {
        return days + ' days ago';
    } else if (hours > 0) {
        return hours + ' hours ago';
    } else if (minutes > 0) {
        return minutes + ' minutes ago';
    } else {
        return 'just now';
    }
}

// ========== Page initialization ==========

/**
 * Initialize all UI elements
 * Called on each page load
 */
function initUI() {
    // 1. Initialize hamburger menu
    initHamburgerMenu();
    
    // 2. Update navbar
    updateNavbar();
    
    // 3. Check page permission
    enforcePageRole();
    
    console.log(' UI.js initialized');
}

// ========== Auto initialization ==========

/**
 * Automatically execute when DOM is fully loaded
 */
$(document).ready(function() {
    const currentPath = window.location.pathname;
    
    // customer-profile.html used to skip the navbar entirely (it had its own
    // red header). It now uses the standard one, so the skip is gone.
    
    // Initialize UI (except login.html and register.html)
    if (!currentPath.includes('login.html') && !currentPath.includes('register.html')) {
        initUI();
    }
    
    console.log(' UI.js loaded');
});
