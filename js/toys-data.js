// ============================================
// toys-data.js - Toy data management module
// Dependency: storage.js, jQuery, toys-images.js
// ============================================

/**
 * Fix image path based on current page location
 * @param {string} imagePath - Original image path (e.g., 'image/toys/toy_001.jpg')
 * @returns {string} Corrected path based on current location
 */
function fixImagePath(imagePath) {
    if (!imagePath) return '';
    
    // If it's an absolute URL (http:// or https://), return as is
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }
    
    // If it's a data URL (base64), return as is
    if (imagePath.startsWith('data:')) {
        return imagePath;
    }
    
    // Get current page path
    const currentPath = window.location.pathname;
    
    // Check if we're in a subdirectory (pages-sales/, pages-customer/)
    if (currentPath.includes('/pages-sales/') || currentPath.includes('/pages-customer/')) {
        // If path doesn't start with ../, add it
        if (!imagePath.startsWith('../')) {
            return '../' + imagePath;
        }
        return imagePath;
    }
    
    // If we're in root directory, return as is
    return imagePath;
}

/**
 * Get toy image path with fallback support
 * Supports multiple image types: uploaded (Base64), URL, builtin (local path)
 * @param {Object} toy - Toy object
 * @returns {string} Image path
 */
function getToyImage(toy) {
    if (!toy) return '';
    
    // Comment removed
    if (toy.image) {
        const imageType = toy.imageType || 'builtin';
        
        // Comment removed
        if (imageType === 'uploaded') {
            // Comment removed
            return toy.image;
        } else if (imageType === 'url') {
            // Comment removed
            return toy.image;
        } else {
            // Comment removed
            return fixImagePath(toy.image);
        }
    }
    
    // Comment removed
    if (typeof getToyImageUrl === 'function') {
        return getToyImageUrl(toy.id);
    }
    
    // Comment removed
    if (toy.id) {
        const toyNumber = toy.id.replace('TOY', '').padStart(3, '0');
        const imagePath = `image/toys/toy_${toyNumber}.jpg`;
        return fixImagePath(imagePath);
    }
    
    // Comment removed
    return 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="200"%3E%3Crect fill="%23ddd" width="300" height="200"/%3E%3Ctext fill="%23999" font-family="Arial" font-size="18" x="50%25" y="50%25" text-anchor="middle" dominant-baseline="middle"%3ENo Image%3C/text%3E%3C/svg%3E';
}

/**
 * Toy data manager
 * Responsible for initializing, searching, filtering, and sorting toy data
 */

// ========== Initialize toy data ==========

/**
 * Initialize toy data
 * If there is no toy data in LocalStorage, create demo data
 */
function initToysData() {
    let toys = StorageManager.getToys();
    
    // If data already exists, do not initialize again
    if (toys && toys.length > 0) {
        console.log(`✅ Loaded ${toys.length} toys`);
        return toys;
    }
    
    // Create demo toy data
    toys = [
        {
            id: 'TOY001',
            name: 'Teddy bear',
            category: 'Plush toy',
            price: 299.00,
            stock: 50,
            description: 'Soft and cute teddy bear, suitable for children of all ages. High-quality plush material, safe and non-toxic.',
            image: 'image/toys/toy_001.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY002',
            name: 'Educational puzzle',
            category: 'Educational toy',
            price: 199.00,
            stock: 60,
            description: '1000-piece world map puzzle to learn geography while playing. Suitable for children aged 8 and above.',
            image: 'image/toys/toy_002.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY003',
            name: 'Lego bricks',
            category: 'Blocks',
            price: 899.00,
            stock: 30,
            description: 'Large Lego brick set with 500+ pieces. Helps develop creativity and hand-eye coordination.',
            image: 'image/toys/toy_003.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY004',
            name: 'Remote control car',
            category: 'Electronic toy',
            price: 599.00,
            stock: 25,
            description: 'High-speed remote control racing car, top speed 30km/h. Comes with rechargeable battery and long battery life.',
            image: 'image/toys/toy_004.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY005',
            name: 'Wooden train track set',
            category: 'Blocks',
            price: 549.00,
            stock: 28,
            description: 'Natural wooden train track set, freely combinable routes. Develops spatial awareness and logical thinking.',
            image: 'image/toys/toy_005.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY006',
            name: 'Kids football',
            category: 'Sports toy',
            price: 129.00,
            stock: 80,
            description: 'Standard size kids football, suitable for ages 6-12. Durable rubber material, suitable for indoor and outdoor use.',
            image: 'image/toys/toy_006.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY007',
            name: 'Watercolor painting set',
            category: 'Educational toy',
            price: 349.00,
            stock: 45,
            description: 'Professional watercolor set with 36 colors, brushes, and palette. Nurtures artistic talent.',
            image: 'image/toys/toy_007.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY008',
            name: 'Toy piano',
            category: 'Electronic toy',
            price: 399.00,
            stock: 50,
            description: 'Children’s electronic piano with built-in nursery rhymes. Cultivates musical sense while having fun.',
            image: 'image/toys/toy_008.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY009',
            name: 'Dinosaur model set',
            category: 'Educational toy',
            price: 429.00,
            stock: 32,
            description: 'Set of 12 realistic dinosaur models with detailed features. Includes dinosaur handbook to learn about prehistoric creatures.',
            image: 'image/toys/toy_009.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY010',
            name: 'Rubik’s cube',
            category: 'Educational toy',
            price: 89.00,
            stock: 100,
            description: 'Classic 3x3 Rubik’s cube to train logical thinking and hand-eye coordination. Suitable for children aged 6 and above.',
            image: 'image/toys/toy_010.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY011',
            name: 'Block castle',
            category: 'Blocks',
            price: 799.00,
            stock: 20,
            description: 'Large block castle set including towers, walls, soldiers, and more. Sparks imagination.',
            image: 'image/toys/toy_011.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY012',
            name: 'Remote control airplane',
            category: 'Electronic toy',
            price: 699.00,
            stock: 15,
            description: 'Quadcopter remote control airplane with stable flight. Equipped with LED lights for cooler night flying.',
            image: 'image/toys/toy_012.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY013',
            name: 'Car model',
            category: 'Model toy',
            price: 259.00,
            stock: 45,
            description: '1:24 scale die-cast car model with fine details. Doors and hood can be opened. Great for collection or as a gift.',
            image: 'image/toys/toy_013.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY014',
            name: 'Frisbee toy',
            category: 'Sports toy',
            price: 79.00,
            stock: 90,
            description: 'Outdoor frisbee toy with lightweight design, easy to throw. Great for parent-child time and group games.',
            image: 'image/toys/toy_014.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY015',
            name: 'Kids drawing board',
            category: 'Educational toy',
            price: 189.00,
            stock: 55,
            description: 'Magnetic drawing board for kids, reusable. Comes with multi-color pens and stamps to develop artistic creativity.',
            image: 'image/toys/toy_015.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY016',
            name: 'Toy guitar',
            category: 'Electronic toy',
            price: 299.00,
            stock: 38,
            description: 'Children’s electronic guitar with multiple built-in sound effects. Cultivates interest in music, suitable for beginners.',
            image: 'image/toys/toy_016.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY017',
            name: 'Bunny plush',
            category: 'Plush toy',
            price: 229.00,
            stock: 60,
            description: 'Cute bunny plush toy, soft and comfortable. High-quality stuffing, safe and non-toxic, a perfect companion.',
            image: 'image/toys/toy_017.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY018',
            name: 'Tangram puzzle',
            category: 'Educational toy',
            price: 69.00,
            stock: 120,
            description: 'Classic tangram educational toy with 100+ pattern cards. Trains spatial imagination and creativity.',
            image: 'image/toys/toy_018.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY019',
            name: 'Magnetic blocks',
            category: 'Blocks',
            price: 599.00,
            stock: 35,
            description: 'Colorful transparent magnetic blocks that can be freely assembled into various shapes. Develops spatial awareness and creativity.',
            image: 'image/toys/toy_019.jpg',
            createdAt: new Date().toISOString()
        },
        {
            id: 'TOY020',
            name: 'Remote control robot',
            category: 'Electronic toy',
            price: 899.00,
            stock: 18,
            description: 'Smart remote control robot with programmable control. Supports voice interaction, dancing, singing, and more.',
            image: 'image/toys/toy_020.jpg',
            createdAt: new Date().toISOString()
        }
    ];
    
    // Save to LocalStorage
    StorageManager.setToys(toys);
    console.log(`✅ Initialized ${toys.length} toys`);
    
    return toys;
}

// ========== Toy query ==========

/**
 * Get all toys
 * @returns {Array} Toy array
 */
function getAllToys() {
    return StorageManager.getToys();
}

/**
 * Get active products (not inactive)
 * @returns {Array} Active product array
 */
function getActiveToys() {
    return StorageManager.getActiveToys();
}

/**
 * Get toy by ID
 * @param {string} toyId - Toy ID
 * @returns {Object|null} Toy object
 */
function getToyById(toyId) {
    return StorageManager.getToyById(toyId);
}

/**
 * Get all categories
 * @returns {Array} Category array
 */
function getCategories() {
    const toys = getAllToys();
    const categories = [...new Set(toys.map(toy => toy.category))];
    return categories.sort();
}

// ========== Search and filter ==========

/**
 * Search toys
 * @param {string} keyword - Search keyword
 * @returns {Array} Matching toy array
 */
function searchToys(keyword) {
    if (!keyword || keyword.trim() === '') {
        return getAllToys();
    }
    
    const toys = getAllToys();
    const lowerKeyword = keyword.toLowerCase().trim();
    
    return toys.filter(toy => {
        return toy.name.toLowerCase().includes(lowerKeyword) ||
               toy.description.toLowerCase().includes(lowerKeyword) ||
               toy.category.toLowerCase().includes(lowerKeyword);
    });
}

/**
 * Filter toys by category
 * @param {string} category - Category name
 * @returns {Array} Toys in that category
 */
function filterByCategory(category) {
    if (!category || category === 'all' || category === 'All categories') {
        return getAllToys();
    }
    
    const toys = getAllToys();
    return toys.filter(toy => toy.category === category);
}

/**
 * Filter toys by price range
 * @param {number} minPrice - Minimum price
 * @param {number} maxPrice - Maximum price
 * @returns {Array} Toys within the price range
 */
function filterByPrice(minPrice, maxPrice) {
    const toys = getAllToys();
    return toys.filter(toy => {
        return toy.price >= minPrice && toy.price <= maxPrice;
    });
}

/**
 * Combined search and filter
 * @param {Object} options - Search options
 * @param {string} options.keyword - Search keyword
 * @param {string} options.category - Category
 * @param {number} options.minPrice - Minimum price
 * @param {number} options.maxPrice - Maximum price
 * @returns {Array} Toys that meet the criteria
 */
function searchAndFilter(options = {}) {
    let toys = getAllToys();
    
    // 1. Keyword search
    if (options.keyword && options.keyword.trim() !== '') {
        const lowerKeyword = options.keyword.toLowerCase().trim();
        toys = toys.filter(toy => {
            return toy.name.toLowerCase().includes(lowerKeyword) ||
                   toy.description.toLowerCase().includes(lowerKeyword) ||
                   toy.category.toLowerCase().includes(lowerKeyword);
        });
    }
    
    // 2. Category filter
    if (options.category && options.category !== 'all' && options.category !== 'All categories') {
        toys = toys.filter(toy => toy.category === options.category);
    }
    
    // 3. Price filter
    if (options.minPrice !== undefined && options.minPrice !== null) {
        toys = toys.filter(toy => toy.price >= options.minPrice);
    }
    
    if (options.maxPrice !== undefined && options.maxPrice !== null) {
        toys = toys.filter(toy => toy.price <= options.maxPrice);
    }
    
    return toys;
}

// ========== Sorting ==========

/**
 * Sort toys
 * @param {Array} toys - Toy array
 * @param {string} sortBy - Sort method
 * @returns {Array} Sorted toy array
 */
function sortToys(toys, sortBy = 'default') {
    const sortedToys = [...toys]; // Copy array to avoid mutating original
    
    switch(sortBy) {
        case 'price-asc':
            // Price: low to high
            return sortedToys.sort((a, b) => a.price - b.price);
            
        case 'price-desc':
            // Price: high to low
            return sortedToys.sort((a, b) => b.price - a.price);
            
        case 'name-asc':
            // Name: A-Z
            return sortedToys.sort((a, b) => a.name.localeCompare(b.name, 'en'));
            
        case 'name-desc':
            // Name: Z-A
            return sortedToys.sort((a, b) => b.name.localeCompare(a.name, 'en'));
            
        case 'stock':
            // Stock: high to low
            return sortedToys.sort((a, b) => b.stock - a.stock);
            
        case 'newest':
            // Newest
            return sortedToys.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
        default:
            // Default sorting
            return sortedToys;
    }
}

// ========== Toy management (sales functions) ==========

/**
 * Add toy (for sales staff)
 * @param {Object} toyData - Toy data
 * @returns {boolean} Whether it was successful
 */
function addToy(toyData) {
    try {
        const toys = getAllToys();
        
        // Generate ID
        const newId = 'TOY' + String(toys.length + 1).padStart(3, '0');
        
        // Create toy object
        const newToy = {
            id: newId,
            name: toyData.name,
            category: toyData.category,
            price: parseFloat(toyData.price),
            stock: parseInt(toyData.stock),
            description: toyData.description || '',
            image: toyData.image || 'image/toys/toy_001.jpg',
            createdAt: new Date().toISOString()
        };
        
        toys.push(newToy);
        StorageManager.setToys(toys);
        
        console.log('✅ Toy added successfully:', newToy.name);
        return true;
    } catch (error) {
        console.error('❌ Failed to add toy:', error);
        return false;
    }
}

/**
 * Update toy data (for sales staff)
 * @param {string} toyId - Toy ID
 * @param {Object} updateData - Data to update
 * @returns {boolean} Whether it was successful
 */
function updateToy(toyId, updateData) {
    try {
        const toys = getAllToys();
        const index = toys.findIndex(toy => toy.id === toyId);
        
        if (index === -1) {
            console.error('❌ Toy not found:', toyId);
            return false;
        }
        
        // Update data
        toys[index] = {
            ...toys[index],
            ...updateData,
            id: toyId, // Ensure ID is not modified
            updatedAt: new Date().toISOString()
        };
        
        StorageManager.setToys(toys);
        console.log('✅ Toy updated successfully:', toyId);
        return true;
    } catch (error) {
        console.error('❌ Failed to update toy:', error);
        return false;
    }
}

/**
 * Delete toy (for sales staff)
 * @param {string} toyId - Toy ID
 * @returns {boolean} Whether it was successful
 */
function deleteToy(toyId) {
    try {
        const toys = getAllToys();
        const filteredToys = toys.filter(toy => toy.id !== toyId);
        
        if (filteredToys.length === toys.length) {
            console.error('❌ Toy not found:', toyId);
            return false;
        }
        
        StorageManager.setToys(filteredToys);
        console.log('✅ Toy deleted successfully:', toyId);
        return true;
    } catch (error) {
        console.error('❌ Failed to delete toy:', error);
        return false;
    }
}

/**
 * Update stock
 * @param {string} toyId - Toy ID
 * @param {number} quantity - Quantity change (positive = increase, negative = decrease)
 * @returns {boolean} Whether it was successful
 */
function updateStock(toyId, quantity) {
    try {
        const toys = getAllToys();
        const toy = toys.find(t => t.id === toyId);
        
        if (!toy) {
            console.error('❌ Toy not found:', toyId);
            return false;
        }
        
        const newStock = toy.stock + quantity;
        
        if (newStock < 0) {
            console.error('❌ Insufficient stock');
            return false;
        }
        
        return updateToy(toyId, { stock: newStock });
    } catch (error) {
        console.error('❌ Failed to update stock:', error);
        return false;
    }
}

// ========== Statistics ==========

/**
 * Get toy statistics
 * @returns {Object} Statistics data
 */
function getToysStats() {
    const toys = getAllToys();
    
    return {
        total: toys.length,
        inStock: toys.filter(toy => toy.stock > 0).length,
        outOfStock: toys.filter(toy => toy.stock === 0).length,
        lowStock: toys.filter(toy => toy.stock > 0 && toy.stock <= 10).length,
        totalValue: toys.reduce((sum, toy) => sum + (toy.price * toy.stock), 0),
        avgPrice: toys.reduce((sum, toy) => sum + toy.price, 0) / toys.length,
        categories: getCategories().length
    };
}

/**
 * Get best-selling toys (based on order data)
 * @param {number} limit - Max number of items to return
 * @returns {Array} Best-selling toy array
 */
function getBestSellingToys(limit = 5) {
    const orders = StorageManager.getAllOrders();
    const salesCount = {};
    
    // Count sales quantity of each toy
    orders.forEach(order => {
        if (order.items && Array.isArray(order.items)) {
            order.items.forEach(item => {
                salesCount[item.toyId] = (salesCount[item.toyId] || 0) + item.quantity;
            });
        }
    });
    
    // Convert to array and sort
    const salesArray = Object.entries(salesCount).map(([toyId, count]) => ({
        toyId,
        count,
        toy: getToyById(toyId)
    }));
    
    salesArray.sort((a, b) => b.count - a.count);
    
    return salesArray.slice(0, limit);
}

// ========== Auto initialization ==========

/**
 * Automatically initialize toy data on page load
 */
$(document).ready(function() {
    initToysData();
    console.log('🧸 Toys-data.js loaded');
});
