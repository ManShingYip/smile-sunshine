/**
 * ====================================
 *  Form Validation Module
 * ====================================
 * Provides complete front-end form validation features
 */

const ValidationRules = {
    
    // ========== Name validation ==========
    name: {
        /**
         * Validate name
         * @param {string} name - Name
         * @returns {object} {isValid: boolean, message: string}
         */
        validate: function(name) {
            if (!name || name.trim().length === 0) {
                return {
                    isValid: false,
                    message: ' Name cannot be empty'};
            }
            
            if (name.trim().length < 2) {
                return {
                    isValid: false,
                    message: ' Name must be at least 2 characters'};
            }
            
            if (name.trim().length > 50) {
                return {
                    isValid: false,
                    message: ' Name cannot exceed 50 characters'};
            }
            
            // Check for invalid characters (only allow Chinese, English, spaces, dot, hyphen)
            const nameRegex = /^[\u4e00-\u9fa5a-zA-Z\s.\-]+$/;
            if (!nameRegex.test(name.trim())) {
                return {
                    isValid: false,
                    message: ' Name can only contain Chinese/English letters, spaces, dot (.) and hyphen (-)'};
            }
            
            return {
                isValid: true,
                message: ' Name format is correct'};
        }
    },
    
    // ========== Email validation ==========
    email: {
        /**
         * Validate Email format only (for real-time validation)
         * @param {string} email - Email address
         * @returns {object} {isValid: boolean, message: string}
         */
        validate: function(email) {
            if (!email || email.trim().length === 0) {
                return {
                    isValid: false,
                    message: ' Email cannot be empty'};
            }
            
            // Check email length (first check length)
            if (email.trim().length > 100) {
                return {
                    isValid: false,
                    message: ' Email cannot exceed 100 characters'};
            }
            
            // Email format check
            const emailRegex = /^[a-zA-Z0-9._%-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
            if (!emailRegex.test(email.trim())) {
                return {
                    isValid: false,
                    message: ' Invalid Email format (e.g., name@example.com)'};
            }
            
            //  Don't check for duplicates here - only validate format
            // Duplicate check will be done during final form submission
            
            return {
                isValid: true,
                message: ' Email format is correct'};
        },
        
        /**
         * Validate Email and check if already registered (for final submission)
         * @param {string} email - Email address
         * @returns {object} {isValid: boolean, message: string}
         */
        validateWithDuplicateCheck: function(email) {
            // First check format
            const formatResult = this.validate(email);
            if (!formatResult.isValid) {
                return formatResult;
            }
            
            // Then check if already registered. The account we are signed in
            // as is not a duplicate of itself: registration saves the user and
            // then the field blur re-validates, which used to report the brand
            // new account as "already registered" while it was being created.
            const users = StorageManager.getUsers();
            const current = StorageManager.getCurrentUser();
            const address = email.trim().toLowerCase();
            const isSelf = current && current.email && current.email.toLowerCase() === address;
            const exists = !isSelf && users.some(u => u.email.toLowerCase() === address);
            if (exists) {
                return {
                    isValid: false,
                    message: ' This Email is already registered, please use another Email'};
            }
            
            return {
                isValid: true,
                message: ' Email is available'};
        }
    },
    
    // ========== Password validation ==========
    password: {
        /**
         * Validate password strength
         * @param {string} password - Password
         * @returns {object} {isValid: boolean, message: string, strength: number}
         */
        validate: function(password) {
            if (!password || password.length === 0) {
                return {
                    isValid: false,
                    message: ' Password cannot be empty',
                    strength: 0
                };
            }
            
            if (password.length < 6) {
                return {
                    isValid: false,
                    message: ' Password must be at least 6 characters',
                    strength: 0
                };
            }
            
            if (password.length > 50) {
                return {
                    isValid: false,
                    message: ' Password cannot exceed 50 characters',
                    strength: 0
                };
            }
            
            // Calculate password strength
            let strength = 0;
            
            // Length bonus
            if (password.length >= 6) strength++;
            if (password.length >= 10) strength++;
            
            // Contains numbers
            if (/\d/.test(password)) strength++;
            
            // Contains lowercase letters
            if (/[a-z]/.test(password)) strength++;
            
            // Contains uppercase letters
            if (/[A-Z]/.test(password)) strength++;
            
            // Contains special characters
            if (/[^a-zA-Z0-9]/.test(password)) strength++;
            
            // Convert to 1-3 levels
            let level = 1; // weak
            if (strength >= 3) level = 2; // medium
            if (strength >= 5) level = 3; // strong
            
            let message = '';
            switch (level) {
                case 1:
                    message = ' Password strength: Weak (add numbers and special characters)';
                    break;
                case 2:
                    message = ' Password strength: Medium';
                    break;
                case 3:
                    message = ' Password strength: Strong';
                    break;
            }
            
            return {
                isValid: true,
                message: message,
                strength: level
            };
        },
        
        /**
         * Validate password confirmation
         * @param {string} password - Original password
         * @param {string} confirmPassword - Confirm password
         * @returns {object} {isValid: boolean, message: string}
         */
        validateConfirm: function(password, confirmPassword) {
            if (!confirmPassword || confirmPassword.length === 0) {
                return {
                    isValid: false,
                    message: ' Please enter your password again'};
            }
            
            if (password !== confirmPassword) {
                return {
                    isValid: false,
                    message: ' The two passwords do not match'};
            }
            
            return {
                isValid: true,
                message: ' Password confirmation is correct'};
        }
    },
    
    // ========== Phone validation ==========
    phone: {
        /**
         * Validate Hong Kong phone number
         * @param {string} phone - Phone number
         * @returns {object} {isValid: boolean, message: string}
         */
        validate: function(phone) {
            if (!phone || phone.trim().length === 0) {
                return {
                    isValid: false,
                    message: ' Phone number cannot be empty'};
            }
            
            // Remove spaces and hyphens
            const cleanPhone = phone.replace(/[\s\-]/g, '');
            
            // Check if it is 8 digits
            const phoneRegex = /^[0-9]{8}$/;
            if (!phoneRegex.test(cleanPhone)) {
                return {
                    isValid: false,
                    message: ' Please enter an 8-digit Hong Kong phone number'};
            }
            
            // Check if starts with a valid digit (2-9)
            const firstDigit = parseInt(cleanPhone[0]);
            if (firstDigit < 2) {
                return {
                    isValid: false,
                    message: ' Hong Kong phone numbers cannot start with 0 or 1'};
            }
            
            return {
                isValid: true,
                message: ' Phone number format is correct'};
        }
    },
    
    // ========== Address validation ==========
    address: {
        /**
         * Validate shipping address
         * @param {string} address - Address
         * @returns {object} {isValid: boolean, message: string}
         */
        validate: function(address) {
            if (!address || address.trim().length === 0) {
                return {
                    isValid: false,
                    message: ' Address cannot be empty'};
            }
            
            if (address.trim().length < 10) {
                return {
                    isValid: false,
                    message: ' Please enter a full address (at least 10 characters)'};
            }
            
            if (address.trim().length > 200) {
                return {
                    isValid: false,
                    message: ' Address cannot exceed 200 characters'};
            }
            
            return {
                isValid: true,
                message: ' Address format is correct'};
        }
    },
    
    // ========== Sales key validation ==========
    salesKey: {
        /**
         * Validate sales staff key
         * @param {string} key - Key
         * @returns {object} {isValid: boolean, message: string}
         */
        validate: function(key) {
            const VALID_SALES_KEY = 'SALES2024';
            
            if (!key || key.trim().length === 0) {
                return {
                    isValid: false,
                    message: ' Please enter the sales verification key'};
            }
            
            if (key.trim() !== VALID_SALES_KEY) {
                return {
                    isValid: false,
                    message: ' Invalid sales key, please contact your supervisor for the correct key'};
            }
            
            return {
                isValid: true,
                message: ' Sales key verification successful'};
        }
    }
};

// ========== UI update functions ==========

/**
 * Show field validation result
 * @param {string} fieldId - Field ID
 * @param {object} result - Validation result {isValid, message}
 */
function showValidationResult(fieldId, result) {
    const $field = $(`#${fieldId}`);
    const $error = $field.siblings('.validation-message');
    
    // Remove old classes
    $field.removeClass('is-valid is-invalid');
    
    if (result.isValid) {
        $field.addClass('is-valid');
        if ($error.length) {
            $error.removeClass('error').addClass('success').text(result.message).show();
        }
    } else {
        $field.addClass('is-invalid');
        if ($error.length) {
            $error.removeClass('success').addClass('error').text(result.message).show();
        }
    }
}

/**
 * Clear field validation result
 * @param {string} fieldId - Field ID
 */
function clearValidationResult(fieldId) {
    const $field = $(`#${fieldId}`);
    const $error = $field.siblings('.validation-message');
    
    $field.removeClass('is-valid is-invalid');
    if ($error.length) {
        $error.hide().text('');
    }
}

/**
 * Update password strength display
 * @param {number} strength - Strength level (1-3)
 */
function updatePasswordStrength(strength) {
    const $bar = $('#passwordStrengthBar');
    const $text = $('#passwordStrengthText');
    
    if (!$bar.length) return;
    
    $bar.removeClass('weak medium strong');
    
    switch (strength) {
        case 1:
            $bar.addClass('weak').css('width', '33%');
            $text.text('Password strength: Weak').css('color', '#e11d48');
            break;
        case 2:
            $bar.addClass('medium').css('width', '66%');
            $text.text('Password strength: Medium').css('color', '#d97706');
            break;
        case 3:
            $bar.addClass('strong').css('width', '100%');
            $text.text('Password strength: Strong').css('color', '#047857');
            break;
        default:
            $bar.css('width', '0%');
            $text.text('Please enter a password').css('color', '#999');
    }
}

console.log(' Validation.js loaded');
