// ============================================
// auth.js - User authentication module
// Dependencies: storage.js, jQuery
// ============================================

// ========== Registration ==========

/**
 * User registration function
 * Handles registration flow for customers and sales staff
 */
function register() {
    // Clear previous error messages
    $('.error-message').hide().text('');
    $('#salesKeyError').hide().text('');
    
    // 1. Get form data
    const name = $('#registerName').val().trim();
    const email = $('#registerEmail').val().trim();
    const password = $('#registerPassword').val();
    const confirmPassword = $('#registerConfirmPassword').val();
    const role = $('input[name="role"]:checked').val();
    const agreeTerms = $('#agreeTerms').is(':checked');
    
    // 2. Check agreement to terms - MUST be checked before any other validation
    if (!agreeTerms) {
        showError('❌ You must read and agree to the Terms of Use and Privacy Policy before registering', 'registerError');
        $('html, body').animate({ scrollTop: $('#agreeTerms').offset().top - 100 }, 300);
        return false;
    }
    
    // 3. Basic validation - all fields are required
    if (!name || !email || !password || !confirmPassword) {
        showError('❌ Please fill in all required fields', 'registerError');
        return false;
    }
    
    // 3. Basic validation - all fields are required
    if (!name || !email || !password || !confirmPassword) {
        showError('❌ Please fill in all required fields', 'registerError');
        return false;
    }
    
    // 4. Name validation - 2-50 characters, allow letters, spaces, dot, hyphen
    const nameRegex = /^[\u4e00-\u9fa5a-zA-Z\s.\-]{2,50}$/;
    if (!nameRegex.test(name.trim())) {
        showError('❌ Invalid name format (2-50 characters, only letters, spaces, dot and hyphen allowed)', 'registerError');
        return false;
    }
    
    // 5. Email format validation - must be standard format
    if (!validateEmail(email)) {
        showError('❌ Invalid email format (e.g. name@example.com)', 'registerError');
        return false;
    }
    
    // 6. Email length check - no more than 100 characters
    if (email.length > 100) {
        showError('❌ Email length cannot exceed 100 characters', 'registerError');
        return false;
    }
    
    // 7. Email duplicate check - case insensitive
    const users = StorageManager.getUsers();
    if (users.some(user => user.email.toLowerCase() === email.toLowerCase())) {
        showError('❌ This email is already registered, please use another one', 'registerError');
        return false;
    }
    
    // 8. Password strength validation - at least 6 characters, no more than 50
    if (password.length < 6) {
        showError('❌ Password must be at least 6 characters', 'registerError');
        return false;
    }
    
    if (password.length > 50) {
        showError('❌ Password cannot exceed 50 characters', 'registerError');
        return false;
    }
    
    // 9. Password confirmation - must match exactly
    if (password !== confirmPassword) {
        showError('❌ The two passwords do not match', 'registerError');
        return false;
    }
    
    // 10. Role-specific validation
    let phone = '';
    let address = '';
    let salesKey = '';
    
    if (role === 'customer') {
        // Customer requires phone and address
        phone = $('#registerPhone').val().trim();
        address = $('#registerAddress').val().trim();
        
        if (!phone || !address) {
            showError('❌ Please enter phone number and address', 'registerError');
            return false;
        }
        
        // Phone number validation - must be 8 digits
        const cleanPhone = phone.replace(/[\s\-]/g, '');
        const phoneRegex = /^[2-9][0-9]{7}$/;
        if (!phoneRegex.test(cleanPhone)) {
            showError('❌ Please enter a valid Hong Kong phone number (8 digits, cannot start with 0 or 1)', 'registerError');
            return false;
        }
        
        // Address validation - 10-200 characters
        if (address.length < 10 || address.length > 200) {
            showError('❌ Address length must be between 10 and 200 characters', 'registerError');
            return false;
        }
        
    } else if (role === 'sales') {
        // Sales requires verification key
        salesKey = $('#registerSalesKey').val().trim();
        
        // ⚠️ Sales key validation (must match exactly, case sensitive)
        if (!salesKey) {
            showError('❌ Please enter the sales verification key', 'registerError');
            return false;
        }
        
        if (salesKey !== 'SALES2024') {
            $('#salesKeyError').text('❌ Incorrect sales key! Please make sure you have the correct, case-sensitive key provided by the company.').show();
            showError('❌ Sales key is incorrect', 'registerError');
            return false;
        }
    }
    
    // 10. Build user object
    let newUser = {
        id: generateUserId(),
        name: name.trim(),
        email: email.toLowerCase().trim(), // Store in lowercase for consistency
        password: password, // Note: should be encrypted in real projects
        role: role,
        createdAt: new Date().toISOString()
    };
    
    // 11. Role-specific data
    if (role === 'customer') {
        newUser.phone = phone.replace(/[\s\-]/g, ''); // Remove spaces and hyphens
        newUser.address = address.trim();
        newUser.orders = [];        // Order records
        newUser.wishlist = [];      // Wishlist (store toy IDs)
    } else if (role === 'sales') {
        newUser.staffNumber = generateStaffNumber(); // Auto-generate staff number
        newUser.department = 'Sales';
    }
    
    // 12. Save user
    const updatedUsers = StorageManager.getUsers();
    updatedUsers.push(newUser);
    StorageManager.setUsers(updatedUsers);
    
    // 13. Auto login
    StorageManager.setCurrentUser(newUser);
    
    // 13b. Carry over anything the visitor added as a guest
    if (newUser.role === 'customer' && typeof StorageManager.mergeGuestCart === 'function') {
        StorageManager.mergeGuestCart(newUser.id);
    }
    
    // 14. Show success message
    showSuccess('🎉 Registration successful! Redirecting...');
    
    // 15. Redirect based on role
    setTimeout(() => {
        if (role === 'customer') {
            window.location.href = 'index.html';
        } else if (role === 'sales') {
            window.location.href = 'pages-sales/sales-dashboard.html';
        }
    }, 1500);
    
    return true;
}

/**
 * Auto-generate staff number
 * Format: STAFF001, STAFF002, STAFF003...
 * @returns {string} Staff number
 */
function generateStaffNumber() {
    const users = StorageManager.getUsers();
    
    // Filter all sales users
    const salesUsers = users.filter(user => user.role === 'sales');
    
    // Calculate next number
    const nextNumber = salesUsers.length + 1;
    
    // Format as 3 digits (001, 002, 003...)
    const staffNumber = 'STAFF' + nextNumber.toString().padStart(3, '0');
    
    return staffNumber;
}

/**
 * Generate a unique user ID
 * @returns {string} User ID
 */
function generateUserId() {
    // Timestamp + random string
    return 'USER_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ========== Login ==========

/**
 * User login function
 * Validates user identity and sets login state
 */
function login() {
    // Clear previous error messages
    $('#loginError').hide().text('');
    
    // 1. Get form data
    const email = $('#loginEmail').val().trim();
    const password = $('#loginPassword').val();
    const rememberMe = $('#rememberMe').is(':checked'); // Get remember me checkbox state
    
    // 2. Field check - cannot be empty
    if (!email || !password) {
        $('#loginError').text('❌ Please enter email and password').show();
        return false;
    }
    
    // 3. Email format validation - must be valid
    if (!validateEmail(email)) {
        $('#loginError').text('❌ Invalid email format').show();
        return false;
    }
    
    // 4. Password length validation - at least 6 characters
    if (password.length < 6) {
        $('#loginError').text('❌ Password is too short (at least 6 characters)').show();
        return false;
    }
    
    // 5. Find user - email and password must match exactly
    const users = StorageManager.getUsers();
    const user = users.find(u => 
        u.email.toLowerCase() === email.toLowerCase() && 
        u.password === password
    );
    
    // 6. Validation failed - email or password incorrect
    if (!user) {
        $('#loginError').text('❌ Incorrect email or password, please try again').show();
        // Clear password field
        $('#loginPassword').val('');
        return false;
    }
    
    // 7. Login successful - set current user
    StorageManager.setCurrentUser(user);
    
    // 7b. Move anything added to the guest cart into this account
    if (user.role === 'customer' && typeof StorageManager.mergeGuestCart === 'function') {
        StorageManager.mergeGuestCart(user.id);
    }
    
    // 8. Handle "Remember Me" functionality
    if (rememberMe) {
        // Save email to localStorage for auto-fill next time
        localStorage.setItem('rememberedEmail', email.toLowerCase());
    } else {
        // Remove saved email if unchecked
        localStorage.removeItem('rememberedEmail');
    }
    
    // 9. Show success message
    const roleText = user.role === 'customer' ? 'customer' : 'sales staff';
    showSuccess(`✅ Login successful! Welcome ${roleText} ${user.name}`);
    
    // 10. Redirect based on role
    setTimeout(() => {
        if (user.role === 'customer') {
            window.location.href = 'index.html';
        } else if (user.role === 'sales') {
            window.location.href = 'pages-sales/sales-dashboard.html';
        } else {
            window.location.href = 'index.html';
        }
    }, 1000);
    
    return true;
}

/**
 * User logout function
 * Clears login state and redirects to home page
 */
function logout() {
    // 1. Confirmation dialog
    if (confirm('Are you sure you want to log out?')) {
        // 2. Clear current user
        StorageManager.removeCurrentUser();
        
        // 3. Show message
        alert('✅ Logged out successfully');
        
        // 4. Check current path and redirect
        // If in subdirectory (pages-customer/, pages-sales/), go up one level
        const currentPath = window.location.pathname;
        if (currentPath.includes('/pages-')) {
            window.location.href = '../index.html';
        } else {
            window.location.href = 'index.html';
        }
    }
}

// ========== Validation ==========

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} Whether format is valid
 */
function validateEmail(email) {
    // Validate email with regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {boolean} Whether password meets requirements
 */
function validatePassword(password) {
    // Basic requirement: at least 6 characters
    return password && password.length >= 6;
    
    // Advanced requirements (optional):
    // - At least 8 characters
    // - Include uppercase and lowercase letters
    // - Include numbers
    // const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    // return strongRegex.test(password);
}

// ========== UI helper functions ==========

/**
 * Show error message
 * @param {string} message - Error message
 * @param {string} elementId - Element ID to display the error
 */
function showError(message, elementId = 'loginError') {
    const $errorElement = $(`#${elementId}`);
    
    if ($errorElement.length) {
        $errorElement.text(message).show().css({
            'color': '#d32f2f',
            'background-color': '#ffebee',
            'padding': '10px',
            'border-radius': '4px',
            'margin-bottom': '10px'
        });
        
        // Auto hide after 3 seconds
        setTimeout(() => {
            $errorElement.fadeOut();
        }, 3000);
    } else {
        // If target element not found, fallback to alert
        alert(message);
    }
}

/**
 * Show success message
 * @param {string} message - Success message
 */
function showSuccess(message) {
    // Create success message element
    const $successDiv = $('<div class="alert alert-success">')
        .html(message)
        .css({
            'position': 'fixed',
            'top': '20px',
            'left': '50%',
            'transform': 'translateX(-50%)',
            'background-color': '#4caf50',
            'color': 'white',
            'padding': '15px 30px',
            'border-radius': '4px',
            'box-shadow': '0 2px 8px rgba(0,0,0,0.2)',
            'z-index': '9999',
            'font-size': '16px'
        })
        .hide()
        .appendTo('body')
        .fadeIn(300);
    
    // Fade out and remove after 2 seconds
    setTimeout(() => {
        $successDiv.fadeOut(300, function() {
            $(this).remove();
        });
    }, 2000);
}

// ========== Page initialization ==========

/**
 * login.html initialization
 */
function initLoginPage() {
    // Check if already logged in
    const currentUser = StorageManager.getCurrentUser();
    if (currentUser) {
        // Already logged in, redirect directly
        if (currentUser.role === 'customer') {
            window.location.href = 'index.html';
        } else if (currentUser.role === 'sales') {
            window.location.href = 'pages-sales/sales-dashboard.html';
        }
        return;
    }
    
    // Load remembered email if exists
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
        $('#loginEmail').val(rememberedEmail);
        $('#rememberMe').prop('checked', true);
    }
    
    // 1. Login button click
    $('#loginBtn').on('click', function(e) {
        e.preventDefault();
        login();
    });
    
    // 2. Login with Enter key
    $('#loginEmail, #loginPassword').on('keypress', function(e) {
        if (e.which === 13) { // Enter key
            e.preventDefault();
            login();
        }
    });
    
    // 3. Switch to register form
    $('#showRegister').on('click', function(e) {
        e.preventDefault();
        window.location.href = 'register.html';
    });
    
    console.log('✅ Login page initialized');
}

/**
 * register.html initialization
 */
function initRegisterPage() {
    // Check if already logged in
    const currentUser = StorageManager.getCurrentUser();
    if (currentUser) {
        // Already logged in, redirect directly
        if (currentUser.role === 'customer') {
            window.location.href = 'index.html';
        } else if (currentUser.role === 'sales') {
            window.location.href = 'pages-sales/sales-dashboard.html';
        }
        return;
    }
    
    // 1. Register button click
    $('#registerBtn').on('click', function(e) {
        e.preventDefault();
        register();
    });
    
    // 2. Role switch event
    $('input[name="role"]').on('change', function() {
        const role = $(this).val();
        
        if (role === 'customer') {
            $('#customerFieldsGroup').slideDown(300);
            $('#salesKeyGroup').slideUp(300);
        } else if (role === 'sales') {
            $('#customerFieldsGroup').slideUp(300);
            $('#salesKeyGroup').slideDown(300);
        }
    });
    
    // 3. Switch to login form
    $('#showLogin').on('click', function(e) {
        e.preventDefault();
        window.location.href = 'login.html';
    });
    
    // 4. Realtime password validation
    $('#registerPassword, #registerConfirmPassword').on('input', function() {
        const password = $('#registerPassword').val();
        const confirmPassword = $('#registerConfirmPassword').val();
        
        if (confirmPassword && password !== confirmPassword) {
            $('#confirmPasswordError').text('⚠️ Passwords do not match').show().css('color', '#ff9800');
        } else {
            $('#confirmPasswordError').hide();
        }
    });
    
    // 5. Realtime email validation
    $('#registerEmail').on('blur', function() {
        const email = $(this).val().trim();
        if (email && !validateEmail(email)) {
            showError('Invalid email format', 'registerError');
        }
    });
    
    console.log('✅ Register page initialized');
}

// ========== Permission Control ==========

/**
 * Check page access permission
 * Prevents unauthorized users from accessing protected pages by copying URLs
 * @param {string} requiredRole - Required role ('customer' or 'sales')
 * @param {string} redirectUrl - Redirect URL if permission denied
 */
function checkPagePermission(requiredRole, redirectUrl = '../login.html') {
    const currentUser = StorageManager.getCurrentUser();
    
    // Not logged in - redirect to login page
    if (!currentUser) {
        console.warn('⚠️ Access denied: User not logged in');
        alert('⚠️ Please login first to access this page');
        window.location.href = redirectUrl;
        return false;
    }
    
    // Role mismatch - redirect to appropriate page
    if (currentUser.role !== requiredRole) {
        console.warn(`⚠️ Access denied: User role is ${currentUser.role}, required ${requiredRole}`);
        
        if (requiredRole === 'sales') {
            // Non-sales user trying to access sales pages
            alert('⚠️ This is a sales staff only area. You will be redirected to the customer homepage.');
            window.location.href = '../index.html';
        } else if (requiredRole === 'customer') {
            // Non-customer user trying to access customer pages
            alert('⚠️ This is a customer only area. You will be redirected to the sales dashboard.');
            window.location.href = '../pages-sales/sales-dashboard.html';
        }
        return false;
    }
    
    // Permission verified
    console.log(`✅ Permission verified: ${currentUser.role} accessing ${requiredRole} page`);
    return true;
}

/**
 * Initialize Sales page permission check
 * Call this function at the beginning of all pages-sales/*.html
 */
function initSalesPageProtection() {
    const isPermitted = checkPagePermission('sales', '../login.html');
    
    if (isPermitted) {
        const currentUser = StorageManager.getCurrentUser();
        console.log(`✅ Sales page loaded: ${currentUser.name} (${currentUser.staffNumber})`);
        
        // Update user info display
        updateSalesUserDisplay(currentUser);
    }
}

/**
 * Initialize Customer page permission check
 * Call this function at the beginning of all pages-customer/*.html
 */
function initCustomerPageProtection() {
    const isPermitted = checkPagePermission('customer', '../login.html');
    
    if (isPermitted) {
        const currentUser = StorageManager.getCurrentUser();
        console.log(`✅ Customer page loaded: ${currentUser.name}`);
    }
}

/**
 * Update Sales user display on navbar
 * @param {Object} user - Current user object
 */
function updateSalesUserDisplay(user) {
    // Update user info in navbar
    const userInfoElements = document.querySelectorAll('.user-only span');
    userInfoElements.forEach(element => {
        if (element.textContent.includes('SALES')) {
            element.textContent = `👤 ${user.name.toUpperCase()} (${user.staffNumber})`;
        }
    });
}

// ========== Auto initialization ==========

/**
 * Auto execute when DOM is ready
 */
$(document).ready(function() {
    // Initialize corresponding features based on current page
    const currentPage = window.location.pathname;
    
    // Auto-protect Sales pages
    if (currentPage.includes('/pages-sales/')) {
        initSalesPageProtection();
    }
    
    // Auto-protect Customer pages
    if (currentPage.includes('/pages-customer/')) {
        initCustomerPageProtection();
    }
    
    // Login page initialization
    if (currentPage.includes('login.html')) {
        initLoginPage();
    } 
    // Register page initialization
    else if (currentPage.includes('register.html')) {
        initRegisterPage();
    }
    
    console.log('🔐 Auth.js loaded');
});
