/**
 * ====================================
 * ✨ Toy customization JavaScript
 * ====================================
 * Handles creation and submission of customized orders
 */

$(document).ready(function() {
    console.log('✨ Customize page loaded');
    
    // Check login status
    checkLoginStatus();
    
    // Initialize form
    initCustomizeForm();
    
    // Bind form events
    bindFormEvents();
    
    // Initialize contact info
    initContactInfo();
});

/**
 * Check login status
 */
function checkLoginStatus() {
    const currentUser = StorageManager.getCurrentUser();
    
    if (!currentUser) {
        alert('⚠️ Please log in before using the customization service');
        window.location.href = '../login.html';
        return;
    }
    
    if (currentUser.role === 'sales') {
        alert('⚠️ Sales staff cannot use the customization service');
        window.location.href = '../index.html';
        return;
    }
}

/**
 * Initialize form
 */
function initCustomizeForm() {
    updatePreview();
    calculatePrice();
}

/**
 * Bind form events
 */
function bindFormEvents() {
    // Toy type change
    $('#toyType').on('change', function() {
        updatePreview();
        calculatePrice();
    });
    
    // Size change
    $('#size').on('change', function() {
        updatePreview();
        calculatePrice();
    });
    
    // Quantity change
    $('#quantity').on('change', function() {
        updatePreview();
        calculatePrice();
    });
    
    // Custom name enable/disable
    $('#enableCustomName').on('change', function() {
        const isEnabled = $(this).is(':checked');
        $('#customName').prop('disabled', !isEnabled);
        if (!isEnabled) {
            $('#customName').val('');
        }
        updatePreview();
        calculatePrice();
    });
    
    // Custom name content change
    $('#customName').on('input', function() {
        updatePreview();
    });
    
    // Custom color enable/disable
    $('#enableCustomColor').on('change', function() {
        const isEnabled = $(this).is(':checked');
        $('#colorOptions').css({
            'opacity': isEnabled ? '1' : '0.5',
            'pointer-events': isEnabled ? 'auto' : 'none'
        });
        if (!isEnabled) {
            $('#color-default').prop('checked', true);
        }
        updatePreview();
        calculatePrice();
    });
    
    // Color selection change
    $('input[name="color"]').on('change', function() {
        updatePreview();
    });
    
    // Special request enable/disable
    $('#enableSpecialRequest').on('change', function() {
        const isEnabled = $(this).is(':checked');
        $('#specialRequest').prop('disabled', !isEnabled);
        if (!isEnabled) {
            $('#specialRequest').val('');
        }
        updatePreview();
        calculatePrice();
    });
    
    // Special request content change
    $('#specialRequest').on('input', function() {
        updatePreview();
    });
    
    // Form submit
    $('#customizeForm').on('submit', function(e) {
        e.preventDefault();
        submitCustomOrder();
    });
}

/**
 * Initialize contact info (auto-fill from user data)
 */
function initContactInfo() {
    const currentUser = StorageManager.getCurrentUser();
    
    if (currentUser) {
        $('#contactName').val(currentUser.name || '');
        $('#contactEmail').val(currentUser.email || '');
        $('#contactPhone').val(currentUser.phone || '');
        $('#deliveryAddress').val(currentUser.address || '');
    }
}

/**
 * Update preview
 */
function updatePreview() {
    // Toy type
    const toyType = $('#toyType option:selected').text();
    $('#preview-toy').text(toyType || 'Not selected');
    
    // Size
    const size = $('#size option:selected').text();
    $('#preview-size').text(size);
    
    // Quantity
    const quantity = $('#quantity').val();
    $('#preview-quantity').text(quantity);
    
    // Custom name
    const customName = $('#customName').val();
    if ($('#enableCustomName').is(':checked') && customName) {
        $('#preview-name-row').show();
        $('#preview-name').text(customName);
    } else {
        $('#preview-name-row').hide();
    }
    
    // Color
    if ($('#enableCustomColor').is(':checked')) {
        const colorName = $('input[name="color"]:checked').next('label').find('span').text();
        $('#preview-color-row').show();
        $('#preview-color').text(colorName);
    } else {
        $('#preview-color-row').hide();
    }
    
    // Special request
    const specialRequest = $('#specialRequest').val();
    if ($('#enableSpecialRequest').is(':checked') && specialRequest) {
        $('#preview-special-row').show();
        $('#preview-special').text(specialRequest.substring(0, 50) + (specialRequest.length > 50 ? '...' : ''));
    } else {
        $('#preview-special-row').hide();
    }
}

/**
 * Calculate price
 */
function calculatePrice() {
    let totalPrice = 0;
    
    // Base price
    const toyPrice = parseInt($('#toyType option:selected').data('price')) || 0;
    const quantity = parseInt($('#quantity').val()) || 1;
    const basePrice = toyPrice * quantity;
    $('#price-base').text('$' + basePrice);
    totalPrice += basePrice;
    
    // Size extra price
    const sizePrice = parseInt($('#size option:selected').data('price')) || 0;
    const sizeTotalPrice = sizePrice * quantity;
    $('#price-size').text('$' + sizeTotalPrice);
    totalPrice += sizeTotalPrice;
    
    // Custom name
    if ($('#enableCustomName').is(':checked') && $('#customName').val()) {
        $('#price-name-row').show();
        totalPrice += 50 * quantity;
    } else {
        $('#price-name-row').hide();
    }
    
    // Color
    if ($('#enableCustomColor').is(':checked') && $('input[name="color"]:checked').val() !== 'default') {
        $('#price-color-row').show();
        totalPrice += 30 * quantity;
    } else {
        $('#price-color-row').hide();
    }
    
    // Special design
    if ($('#enableSpecialRequest').is(':checked') && $('#specialRequest').val()) {
        $('#price-special-row').show();
        totalPrice += 100 * quantity;
    } else {
        $('#price-special-row').hide();
    }
    
    // Update total price
    $('#price-total').text('$' + totalPrice);
}

/**
 * Submit custom order
 */
function submitCustomOrder() {
    // Validate required fields
    if (!$('#toyType').val()) {
        alert('❌ Please select a toy type');
        return;
    }
    
    if (!$('#contactName').val() || !$('#contactPhone').val() || 
        !$('#contactEmail').val() || !$('#deliveryAddress').val()) {
        alert('❌ Please fill in complete contact information');
        return;
    }
    
    // Build order object
    const currentUser = StorageManager.getCurrentUser();
    const toyTypeName = $('#toyType option:selected').text();
    const sizeName = $('#size option:selected').text();
    const colorName = $('#enableCustomColor').is(':checked') 
        ? $('input[name="color"]:checked').next('label').find('span').text() 
        : 'Original color';
    
    const customOrder = {
        id: 'CUSTOM' + Date.now(),
        type: 'customize',
        userId: currentUser.id,
        customerName: $('#contactName').val(),
        customerEmail: $('#contactEmail').val(),
        customerPhone: $('#contactPhone').val(),
        deliveryAddress: $('#deliveryAddress').val(),
        
        // Customization options
        toyType: $('#toyType').val(),
        toyTypeName: toyTypeName,
        size: $('#size').val(),
        sizeName: sizeName,
        quantity: parseInt($('#quantity').val()),
        
        // Personalization options
        customName: $('#enableCustomName').is(':checked') ? $('#customName').val() : '',
        color: $('#enableCustomColor').is(':checked') ? $('input[name="color"]:checked').val() : 'default',
        colorName: colorName,
        specialRequest: $('#enableSpecialRequest').is(':checked') ? $('#specialRequest').val() : '',
        
        // Prices
        basePrice: parseInt($('#toyType option:selected').data('price')) || 0,
        sizePrice: parseInt($('#size option:selected').data('price')) || 0,
        customNamePrice: $('#enableCustomName').is(':checked') && $('#customName').val() ? 50 : 0,
        colorPrice: $('#enableCustomColor').is(':checked') && $('input[name="color"]:checked').val() !== 'default' ? 30 : 0,
        specialPrice: $('#enableSpecialRequest').is(':checked') && $('#specialRequest').val() ? 100 : 0,
        totalPrice: parseInt($('#price-total').text().replace('$', '')),
        
        // Status
        status: 'pending-review', // Waiting for sales review
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    // Save to LocalStorage (using StorageManager unified API)
    const allOrders = StorageManager.getAllOrders();
    allOrders.push(customOrder);
    StorageManager.setAllOrders(allOrders);
    
    console.log('✅ Custom order submitted:', customOrder);
    console.log('📦 Saved to smileSunshine_orders, total', allOrders.length, 'orders');
    
    // Show success message
    alert(`✅ Custom order submitted successfully!\n\nOrder ID: ${customOrder.id}\nTotal amount: $${customOrder.totalPrice}\n\nOur sales staff will contact you within 1-2 working days to confirm details.\nYou can view this order status in "My Orders".`);
    
    // Redirect to orders page
    window.location.href = '../orders.html';
}
