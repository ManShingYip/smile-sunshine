/**
 * Review Module - Review management system
 * Responsible for CRUD operations of toy reviews
 */

/**
 * Get all reviews of a toy
 * @param {string} toyId - Toy ID
 * @returns {Array} Review list
 */
function getReviews(toyId) {
    const reviews = StorageManager.get('reviews') || {};
    return reviews[toyId] || [];
}

/**
 * Get all reviews (all toys)
 * @returns {Object} All reviews
 */
function getAllReviews() {
    return StorageManager.get('reviews') || {};
}

/**
 * Add a review
 * @param {string} toyId - Toy ID
 * @param {Object} reviewData - Review data
 * @returns {Object} New review
 */
function addReview(toyId, reviewData) {
    const currentUser = StorageManager.getCurrentUser();
    
    if (!currentUser) {
        console.error('❌ You must be logged in to post a review');
        return null;
    }
    
    // Validate review data
    if (!reviewData.rating || !reviewData.comment) {
        console.error('❌ Review data is incomplete');
        return null;
    }
    
    // Check if the user has already reviewed this toy
    const existingReviews = getReviews(toyId);
    const hasReviewed = existingReviews.some(r => r.userId === currentUser.id);
    
    if (hasReviewed) {
        console.warn('⚠️ You have already reviewed this product');
        return null;
    }
    
    // Create review object
    const review = {
        id: generateReviewId(),
        userId: currentUser.id,
        userName: currentUser.name || currentUser.email.split('@')[0],
        toyId: toyId,
        rating: parseInt(reviewData.rating),
        comment: reviewData.comment.trim(),
        images: reviewData.images || [],
        helpful: 0,
        unhelpful: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        verified: hasUserPurchased(currentUser.id, toyId)
    };
    
    // Save review
    const allReviews = getAllReviews();
    if (!allReviews[toyId]) {
        allReviews[toyId] = [];
    }
    allReviews[toyId].push(review);
    StorageManager.set('reviews', allReviews);
    
    console.log('✅ Review posted:', review);
    return review;
}

/**
 * Update a review
 * @param {string} reviewId - Review ID
 * @param {Object} updateData - Update data
 * @returns {boolean} Whether it was successful
 */
function updateReview(reviewId, updateData) {
    const currentUser = StorageManager.getCurrentUser();
    
    if (!currentUser) {
        console.error('❌ You must be logged in to update a review');
        return false;
    }
    
    const allReviews = getAllReviews();
    let found = false;
    
    for (const toyId in allReviews) {
        const reviews = allReviews[toyId];
        const reviewIndex = reviews.findIndex(r => r.id === reviewId);
        
        if (reviewIndex !== -1) {
            const review = reviews[reviewIndex];
            
            // Check permission
            if (review.userId !== currentUser.id) {
                console.error('❌ You can only update your own reviews');
                return false;
            }
            
            // Update review
            if (updateData.rating) {
                review.rating = parseInt(updateData.rating);
            }
            if (updateData.comment) {
                review.comment = updateData.comment.trim();
            }
            review.updatedAt = new Date().toISOString();
            
            allReviews[toyId][reviewIndex] = review;
            found = true;
            break;
        }
    }
    
    if (found) {
        StorageManager.set('reviews', allReviews);
        console.log('✅ Review updated:', reviewId);
        return true;
    }
    
    console.error('❌ Review not found:', reviewId);
    return false;
}

/**
 * Delete a review
 * @param {string} reviewId - Review ID
 * @returns {boolean} Whether it was successful
 */
function deleteReview(reviewId) {
    const currentUser = StorageManager.getCurrentUser();
    
    if (!currentUser) {
        console.error('❌ You must be logged in to delete a review');
        return false;
    }
    
    const allReviews = getAllReviews();
    let found = false;
    
    for (const toyId in allReviews) {
        const reviews = allReviews[toyId];
        const reviewIndex = reviews.findIndex(r => r.id === reviewId);
        
        if (reviewIndex !== -1) {
            const review = reviews[reviewIndex];
            
            // Check permission (only the user themself or sales staff can delete)
            if (review.userId !== currentUser.id && currentUser.role !== 'sales') {
                console.error('❌ You do not have permission to delete this review');
                return false;
            }
            
            allReviews[toyId].splice(reviewIndex, 1);
            found = true;
            break;
        }
    }
    
    if (found) {
        StorageManager.set('reviews', allReviews);
        console.log('✅ Review deleted:', reviewId);
        return true;
    }
    
    console.error('❌ Review not found:', reviewId);
    return false;
}

/**
 * Mark a review as helpful/unhelpful
 * @param {string} reviewId - Review ID
 * @param {boolean} isHelpful - Whether it is helpful
 * @returns {boolean} Whether it was successful
 */
function markReviewHelpful(reviewId, isHelpful = true) {
    const allReviews = getAllReviews();
    let found = false;
    
    for (const toyId in allReviews) {
        const reviews = allReviews[toyId];
        const review = reviews.find(r => r.id === reviewId);
        
        if (review) {
            if (isHelpful) {
                review.helpful = (review.helpful || 0) + 1;
            } else {
                review.unhelpful = (review.unhelpful || 0) + 1;
            }
            found = true;
            break;
        }
    }
    
    if (found) {
        StorageManager.set('reviews', allReviews);
        console.log('✅ Review feedback recorded');
        return true;
    }
    
    return false;
}

/**
 * Get the average rating of a toy
 * @param {string} toyId - Toy ID
 * @returns {Object} {average, count, distribution}
 */
function getAverageRating(toyId) {
    const reviews = getReviews(toyId);
    
    if (reviews.length === 0) {
        return {
            average: 0,
            count: 0,
            distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
        };
    }
    
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let total = 0;
    
    reviews.forEach(review => {
        total += review.rating;
        distribution[review.rating]++;
    });
    
    return {
        average: (total / reviews.length).toFixed(1),
        count: reviews.length,
        distribution: distribution
    };
}

/**
 * Check whether the user has purchased the toy
 * @param {string} userId - User ID
 * @param {string} toyId - Toy ID
 * @returns {boolean} Whether the toy has been purchased
 */
function hasUserPurchased(userId, toyId) {
    const users = StorageManager.getUsers();
    const user = users.find(u => u.id === userId);
    
    if (!user || !user.orders) {
        return false;
    }
    
    return user.orders.some(order => 
        order.items && order.items.some(item => item.toyId === toyId)
    );
}

/**
 * Check whether the user can review the toy
 * @param {string} userId - User ID
 * @param {string} toyId - Toy ID
 * @returns {Object} {canReview, reason}
 */
function canUserReview(userId, toyId) {
    const currentUser = StorageManager.getCurrentUser();
    
    if (!currentUser) {
        return {
            canReview: false,
            reason: 'Please log in first'
        };
    }
    
    if (currentUser.role !== 'customer') {
        return {
            canReview: false,
            reason: 'Only customers can leave reviews'
        };
    }
    
    const reviews = getReviews(toyId);
    const hasReviewed = reviews.some(r => r.userId === userId);
    
    if (hasReviewed) {
        return {
            canReview: false,
            reason: 'You have already reviewed this product'
        };
    }
    
    return {
        canReview: true,
        reason: ''
    };
}

/**
 * Render review list
 * @param {string} toyId - Toy ID
 * @param {string} containerId - Container ID
 */
function renderReviews(toyId, containerId = 'reviewsList') {
    const $container = $(`#${containerId}`);
    
    if (!$container.length) {
        console.error('❌ Container not found:', containerId);
        return;
    }
    
    const reviews = getReviews(toyId);
    const currentUser = StorageManager.getCurrentUser();
    
    if (reviews.length === 0) {
        $container.html(`
            <div class="no-reviews">
                <p style="text-align: center; color: #999; padding: 2rem;">
                    😊 No reviews yet. Be the first to leave one!
                </p>
            </div>
        `);
        return;
    }
    
    // Sort by time (newest first)
    reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    let html = '<div class="reviews-list">';
    
    reviews.forEach(review => {
        const isOwner = currentUser && currentUser.id === review.userId;
        const canDelete = isOwner || (currentUser && currentUser.role === 'sales');
        const date = new Date(review.createdAt).toLocaleDateString('en-US');
        
        html += `
            <div class="review-item" data-review-id="${review.id}">
                <div class="review-header">
                    <div class="review-user">
                        <span class="user-avatar">👤</span>
                        <div>
                            <strong>${review.userName}</strong>
                            ${review.verified ? '<span class="verified-badge">✓ Verified purchase</span>' : ''}
                            <div class="review-date">${date}</div>
                        </div>
                    </div>
                    <div class="review-rating">${renderStars(review.rating)}</div>
                </div>
                
                <div class="review-content">
                    <p>${review.comment}</p>
                </div>
                
                <div class="review-footer">
                    <div class="review-helpful">
                        <button class="btn-helpful" data-review-id="${review.id}">
                            👍 Helpful (${review.helpful || 0})
                        </button>
                        <button class="btn-unhelpful" data-review-id="${review.id}">
                            👎 Not helpful (${review.unhelpful || 0})
                        </button>
                    </div>
                    
                    ${isOwner ? `
                        <div class="review-actions">
                            <button class="btn-edit-review" data-review-id="${review.id}">
                                ✏️ Edit
                            </button>
                            <button class="btn-delete-review" data-review-id="${review.id}">
                                🗑️ Delete
                            </button>
                        </div>
                    ` : canDelete ? `
                        <div class="review-actions">
                            <button class="btn-delete-review" data-review-id="${review.id}">
                                🗑️ Delete (sales staff)
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    $container.html(html);
    
    // Bind events
    bindReviewEvents();
}

/**
 * Render rating stars
 * @param {number} rating - Rating (1-5)
 * @returns {string} HTML
 */
function renderStars(rating) {
    let html = '<span class="stars">';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            html += '<span class="star filled">★</span>';
        } else {
            html += '<span class="star">☆</span>';
        }
    }
    html += '</span>';
    return html;
}

/**
 * Render rating summary
 * @param {string} toyId - Toy ID
 * @param {string} containerId - Container ID
 */
function renderRatingSummary(toyId, containerId = 'ratingSummary') {
    const $container = $(`#${containerId}`);
    
    if (!$container.length) {
        console.error('❌ Container not found:', containerId);
        return;
    }
    
    const ratingData = getAverageRating(toyId);
    
    const html = `
        <div class="rating-summary">
            <div class="rating-overview">
                <div class="rating-score">
                    <span class="score">${ratingData.average}</span>
                    <span class="max">/5</span>
                </div>
                <div class="rating-stars">${renderStars(Math.round(ratingData.average))}</div>
                <div class="rating-count">${ratingData.count} review(s)</div>
            </div>
            
            <div class="rating-distribution">
                ${[5, 4, 3, 2, 1].map(star => {
                    const count = ratingData.distribution[star];
                    const percentage = ratingData.count > 0 
                        ? Math.round((count / ratingData.count) * 100) 
                        : 0;
                    return `
                        <div class="rating-bar">
                            <span class="star-label">${star} ★</span>
                            <div class="bar-container">
                                <div class="bar-fill" style="width: ${percentage}%"></div>
                            </div>
                            <span class="count">${count}</span>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
    
    $container.html(html);
}

/**
 * Bind review events
 */
function bindReviewEvents() {
    // Helpful
    $('.btn-helpful').off('click').on('click', function() {
        const reviewId = $(this).data('review-id');
        if (markReviewHelpful(reviewId, true)) {
            const count = parseInt($(this).text().match(/\d+/)[0]) + 1;
            $(this).text(`👍 Helpful (${count})`);
        }
    });
    
    // Not helpful
    $('.btn-unhelpful').off('click').on('click', function() {
        const reviewId = $(this).data('review-id');
        if (markReviewHelpful(reviewId, false)) {
            const count = parseInt($(this).text().match(/\d+/)[0]) + 1;
            $(this).text(`👎 Not helpful (${count})`);
        }
    });
    
    // Edit review
    $('.btn-edit-review').off('click').on('click', function() {
        const reviewId = $(this).data('review-id');
        openEditReviewModal(reviewId);
    });
    
    // Delete review
    $('.btn-delete-review').off('click').on('click', function() {
        const reviewId = $(this).data('review-id');
        
        if (confirm('Are you sure you want to delete this review?')) {
            if (deleteReview(reviewId)) {
                $(this).closest('.review-item').fadeOut(300, function() {
                    $(this).remove();
                    
                    // Re-render review list
                    const toyId = $('.review-item').first().closest('[data-toy-id]').data('toy-id');
                    if (toyId) {
                        renderReviews(toyId);
                        renderRatingSummary(toyId);
                    }
                });
                
                alert('Review has been deleted');
            }
        }
    });
}

/**
 * Open edit review modal
 * @param {string} reviewId - Review ID
 */
function openEditReviewModal(reviewId) {
    // Get review data
    const allReviews = getAllReviews();
    let review = null;
    let toyId = null;
    
    // Find in reviews of all toys
    for (const [toy, reviews] of Object.entries(allReviews)) {
        const found = reviews.find(r => r.id === reviewId);
        if (found) {
            review = found;
            toyId = toy;
            break;
        }
    }
    
    if (!review) {
        alert('❌ Review not found!');
        return;
    }
    
    // Check permission
    const currentUser = StorageManager.getCurrentUser();
    if (!currentUser || review.userId !== currentUser.id) {
        alert('❌ You do not have permission to edit this review!');
        return;
    }
    
    // Save current editing review ID and toyId
    window.currentEditingReviewId = reviewId;
    window.currentEditingToyId = toyId;
    
    // Fill form
    $('#editRating').val(review.rating);
    $('#editComment').val(review.comment);
    
    // Set star display
    const $stars = $('#editRatingInput .star');
    $stars.removeClass('selected');
    $stars.each(function() {
        const rating = $(this).data('rating');
        if (rating <= review.rating) {
            $(this).addClass('selected');
        }
    });
    
    // Bind star click event
    $stars.off('click').on('click', function() {
        const rating = $(this).data('rating');
        $('#editRating').val(rating);
        
        $stars.removeClass('selected');
        $stars.each(function() {
            if ($(this).data('rating') <= rating) {
                $(this).addClass('selected');
            }
        });
    });
    
    // Show modal
    $('#editReviewModal').show();
}

/**
 * Close edit review modal
 */
function closeEditReviewModal() {
    $('#editReviewModal').hide();
    $('#editReviewForm')[0].reset();
    window.currentEditingReviewId = null;
    window.currentEditingToyId = null;
}

/**
 * Submit edited review
 */
function submitEditReview() {
    const reviewId = window.currentEditingReviewId;
    const toyId = window.currentEditingToyId;
    
    if (!reviewId || !toyId) {
        alert('❌ System error, please reopen the edit window!');
        return;
    }
    
    const rating = parseInt($('#editRating').val());
    const comment = $('#editComment').val().trim();
    
    // Validate
    if (!rating || rating < 1 || rating > 5) {
        alert('⚠️ Please select a rating (1-5 stars)');
        return;
    }
    
    if (!comment) {
        alert('⚠️ Please enter your review content');
        return;
    }
    
    // Update review
    const success = updateReview(reviewId, {
        rating: rating,
        comment: comment
    });
    
    if (success) {
        alert('✅ Review has been updated!');
        closeEditReviewModal();
        
        // Re-render review list
        renderReviews(toyId, 'reviewsList');
        renderRatingSummary(toyId, 'ratingSummary');
    } else {
        alert('❌ Update failed, please try again later!');
    }
}

/**
 * Generate review ID
 * @returns {string} Review ID
 */
function generateReviewId() {
    return 'review-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

// Initialization
console.log('✅ Review Module loaded');
