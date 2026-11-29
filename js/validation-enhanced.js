/**
 * Enhanced Validation Module
 * Provides visual validation feedback and real-time validation hints
 */

/**
 * Add validation icon to input field
 * @param {jQuery} $input - Input element
 * @param {boolean} isValid - Whether the value is valid
 */
function showValidationIcon($input, isValid) {
    // Remove existing icon
    $input.siblings('.validation-icon').remove();
    
    // Add new icon
    const icon = isValid ? '✓' : '✕';
    const iconClass = isValid ? 'success' : 'error';
    
    const $icon = $('<span>')
        .addClass(`validation-icon ${iconClass} show`)
        .text(icon);
    
    $input.after($icon);
    
    // Update input status
    $input.removeClass('valid invalid')
          .addClass(isValid ? 'valid' : 'invalid');
}

/**
 * Show validation message
 * @param {jQuery} $input - Input element
 * @param {string} message - Message content
 * @param {string} type - Message type (success/error/warning/info)
 */
function showValidationMessage($input, message, type = 'error') {
    // Remove existing message
    $input.siblings('.validation-message').remove();
    
    if (!message) return;
    
    // Icon mapping
    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };
    
    // Create message element
    const $message = $('<div>')
        .addClass(`validation-message ${type}`)
        .html(`
            <span class="validation-message-icon">${icons[type]}</span>
            <span>${message}</span>
        `);
    
    $input.after($message);
    
    // Trigger animation
    setTimeout(() => $message.addClass('show'), 10);
}

/**
 * Clear validation state
 * @param {jQuery} $input - Input element
 */
function clearValidationState($input) {
    $input.removeClass('valid invalid');
    $input.siblings('.validation-icon').remove();
    $input.siblings('.validation-message').remove();
}

/**
 * Enhanced email validation
 * @param {jQuery} $input - Email input field
 */
function enhancedEmailValidation($input) {
    $input.on('blur', function() {
        const email = $(this).val().trim();
        
        if (!email) {
            clearValidationState($(this));
            return;
        }
        
        const result = ValidationRules.email.validate(email);
        showValidationIcon($(this), result.isValid);
        
        if (!result.isValid) {
            showValidationMessage($(this), result.message, 'error');
        } else {
            showValidationMessage($(this), '✓ Email format is correct', 'success');
        }
    });
    
    $input.on('input', function() {
        const email = $(this).val().trim();
        if (email.length > 0) {
            const result = ValidationRules.email.validate(email);
            if (result.isValid) {
                showValidationIcon($(this), true);
                showValidationMessage($(this), '✓ Email format is correct', 'success');
            }
        }
    });
}

/**
 * Password strength checker
 * @param {string} password - Password
 * @returns {Object} {strength, score, feedback}
 */
function checkPasswordStrength(password) {
    let score = 0;
    const feedback = [];
    
    // Length check
    if (password.length >= 8) {
        score += 25;
        feedback.push('✓ Length is sufficient');
    } else {
        feedback.push('✕ At least 8 characters are required');
    }
    
    // Uppercase letters
    if (/[A-Z]/.test(password)) {
        score += 25;
        feedback.push('✓ Contains uppercase letters');
    } else {
        feedback.push('✕ Needs to contain uppercase letters');
    }
    
    // Lowercase letters
    if (/[a-z]/.test(password)) {
        score += 25;
        feedback.push('✓ Contains lowercase letters');
    } else {
        feedback.push('✕ Needs to contain lowercase letters');
    }
    
    // Numbers
    if (/[0-9]/.test(password)) {
        score += 15;
        feedback.push('✓ Contains numbers');
    } else {
        feedback.push('✕ It is recommended to include numbers');
    }
    
    // Special characters
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        score += 10;
        feedback.push('✓ Contains special characters');
    }
    
    // Determine strength
    let strength = 'weak';
    if (score >= 75) {
        strength = 'strong';
    } else if (score >= 50) {
        strength = 'medium';
    }
    
    return {
        strength,
        score,
        feedback
    };
}

/**
 * Render password strength indicator
 * @param {jQuery} $passwordInput - Password input field
 */
function renderPasswordStrength($passwordInput) {
    // Remove existing indicator
    $passwordInput.siblings('.password-strength').remove();
    
    // Create indicator HTML
    const $strengthIndicator = $(`
        <div class="password-strength">
            <div class="password-strength-label">
                <span>Password strength:</span>
                <span class="strength-text"></span>
            </div>
            <div class="password-strength-bar">
                <div class="password-strength-fill"></div>
            </div>
        </div>
    `);
    
    $passwordInput.after($strengthIndicator);
    
    // Listen for input
    $passwordInput.on('input', function() {
        const password = $(this).val();
        
        if (!password) {
            $strengthIndicator.find('.strength-text').text('');
            $strengthIndicator.find('.password-strength-fill')
                .removeClass('weak medium strong')
                .css('width', '0');
            return;
        }
        
        const result = checkPasswordStrength(password);
        
        // Update text
        const strengthLabels = {
            weak: 'Weak',
            medium: 'Medium',
            strong: 'Strong'
        };
        
        $strengthIndicator.find('.strength-text')
            .text(strengthLabels[result.strength])
            .removeClass('weak medium strong')
            .addClass(result.strength);
        
        // Update progress bar
        $strengthIndicator.find('.password-strength-fill')
            .removeClass('weak medium strong')
            .addClass(result.strength);
    });
}

/**
 * Render password requirements list
 * @param {jQuery} $passwordInput - Password input field
 */
function renderPasswordRequirements($passwordInput) {
    // Remove existing list
    $passwordInput.siblings('.password-requirements').remove();
    
    // Create requirements list HTML
    const $requirements = $(`
        <div class="password-requirements">
            <div class="password-requirements-title">Password requirements:</div>
            <div class="requirement-item" data-rule="length">
                <span class="icon unchecked">○</span>
                <span>At least 8 characters</span>
            </div>
            <div class="requirement-item" data-rule="uppercase">
                <span class="icon unchecked">○</span>
                <span>Contains uppercase letters (A-Z)</span>
            </div>
            <div class="requirement-item" data-rule="lowercase">
                <span class="icon unchecked">○</span>
                <span>Contains lowercase letters (a-z)</span>
            </div>
            <div class="requirement-item" data-rule="number">
                <span class="icon unchecked">○</span>
                <span>Contains numbers (0-9)</span>
            </div>
            <div class="requirement-item" data-rule="special">
                <span class="icon unchecked">○</span>
                <span>Contains special characters (recommended)</span>
            </div>
        </div>
    `);
    
    $passwordInput.siblings('.password-strength').after($requirements);
    
    // Listen for input
    $passwordInput.on('input', function() {
        const password = $(this).val();
        
        // Update each requirement state
        const rules = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
        };
        
        Object.keys(rules).forEach(rule => {
            const $item = $requirements.find(`.requirement-item[data-rule="${rule}"]`);
            const isMet = rules[rule];
            
            $item.toggleClass('met', isMet);
            $item.find('.icon')
                .removeClass('unchecked checked')
                .addClass(isMet ? 'checked' : 'unchecked')
                .text(isMet ? '✓' : '○');
        });
    });
}

/**
 * Enhanced password validation
 * @param {jQuery} $passwordInput - Password input field
 * @param {jQuery} $confirmInput - Confirm password input field (optional)
 */
function enhancedPasswordValidation($passwordInput, $confirmInput = null) {
    // Render password strength indicator
    renderPasswordStrength($passwordInput);
    
    // Render password requirements list
    renderPasswordRequirements($passwordInput);
    
    // Password input validation
    $passwordInput.on('blur', function() {
        const password = $(this).val();
        
        if (!password) {
            clearValidationState($(this));
            return;
        }
        
        const result = ValidationRules.password.validate(password);
        showValidationIcon($(this), result.isValid);
        
        if (!result.isValid) {
            showValidationMessage($(this), result.message, 'error');
        }
    });
    
    // Confirm password validation
    if ($confirmInput) {
        $confirmInput.on('input blur', function() {
            const password = $passwordInput.val();
            const confirmPassword = $(this).val();
            
            if (!confirmPassword) {
                clearValidationState($(this));
                return;
            }
            
            const isMatch = password === confirmPassword;
            showValidationIcon($(this), isMatch);
            
            if (isMatch) {
                showValidationMessage($(this), '✓ Passwords match', 'success');
            } else {
                showValidationMessage($(this), '✕ Passwords do not match', 'error');
            }
        });
    }
}

/**
 * Enhanced phone number validation
 * @param {jQuery} $input - Phone number input field
 */
function enhancedPhoneValidation($input) {
    $input.on('blur', function() {
        const phone = $(this).val().trim();
        
        if (!phone) {
            clearValidationState($(this));
            return;
        }
        
        const result = ValidationRules.phone.validate(phone);
        showValidationIcon($(this), result.isValid);
        
        if (!result.isValid) {
            showValidationMessage($(this), result.message, 'error');
        } else {
            showValidationMessage($(this), '✓ Phone number format is correct', 'success');
        }
    });
}

/**
 * Live character count
 * @param {jQuery} $textarea - Textarea element
 * @param {number} maxLength - Maximum length
 */
function addCharacterCount($textarea, maxLength) {
    const $charCount = $('<div class="char-count"></div>');
    $textarea.after($charCount);
    
    function updateCount() {
        const length = $textarea.val().length;
        const remaining = maxLength - length;
        
        $charCount.text(`${length} / ${maxLength}`);
        
        $charCount.removeClass('warning error');
        if (remaining < 50) {
            $charCount.addClass('warning');
        }
        if (remaining < 0) {
            $charCount.addClass('error');
        }
    }
    
    $textarea.on('input', updateCount);
    updateCount();
}

/**
 * Enhanced form submit behavior
 * @param {jQuery} $form - Form element
 */
function enhanceFormSubmit($form) {
    $form.on('submit', function(e) {
        // Add submitting state
        $(this).addClass('form-submitting');
        
        // Disable submit button
        $(this).find('button[type="submit"]').prop('disabled', true);
    });
}

/**
 * Show form success message
 * @param {jQuery} $form - Form element
 * @param {string} message - Success message
 */
function showFormSuccess($form, message) {
    const $successMessage = $(`
        <div class="form-success-message fade-in">
            <span class="icon">✓</span>
            <div>
                <strong>Success!</strong>
                <p>${message}</p>
            </div>
        </div>
    `);
    
    $form.prepend($successMessage);
    
    // Automatically disappear after 3 seconds
    setTimeout(() => {
        $successMessage.fadeOut(300, function() {
            $(this).remove();
        });
    }, 3000);
}

/**
 * Show form error summary
 * @param {jQuery} $form - Form element
 * @param {Array} errors - Error list
 */
function showFormErrors($form, errors) {
    // Remove existing error summary
    $form.find('.form-error-summary').remove();
    
    if (!errors || errors.length === 0) return;
    
    const $errorSummary = $(`
        <div class="form-error-summary shake">
            <div class="title">
                <span class="icon">✕</span>
                <span>Please fix the following errors:</span>
            </div>
            <ul>
                ${errors.map(error => `<li>${error}</li>`).join('')}
            </ul>
        </div>
    `);
    
    $form.prepend($errorSummary);
    
    // Scroll to error summary
    $('html, body').animate({
        scrollTop: $errorSummary.offset().top - 100
    }, 300);
}

/**
 * Initialize enhanced validation (auto-apply to all forms)
 */
function initEnhancedValidation() {
    // Email input fields
    $('input[type="email"]').each(function() {
        enhancedEmailValidation($(this));
    });
    
    // Password input fields
    $('input[type="password"][name="password"]').each(function() {
        const $confirmPassword = $('input[type="password"][name="confirmPassword"]');
        enhancedPasswordValidation($(this), $confirmPassword.length ? $confirmPassword : null);
    });
    
    // Phone number input fields
    $('input[type="tel"]').each(function() {
        enhancedPhoneValidation($(this));
    });
    
    // Textarea character count
    $('textarea[maxlength]').each(function() {
        const maxLength = parseInt($(this).attr('maxlength'));
        addCharacterCount($(this), maxLength);
    });
    
    // Enhanced form submit
    $('form').each(function() {
        enhanceFormSubmit($(this));
    });
    
    console.log('✅ Enhanced validation initialized');
}

// Auto initialize when page is loaded
$(document).ready(function() {
    initEnhancedValidation();
});

console.log('✅ Enhanced Validation Module loaded');
