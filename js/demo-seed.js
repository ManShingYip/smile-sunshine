// ============================================
// demo-seed.js - Demo data seeding
// Purpose: give every visitor a populated, presentable site
//          (demo accounts, orders in all statuses, reviews).
// Dependencies: storage.js, jQuery, toys-data.js (optional)
// ============================================

/**
 * Bump this value whenever the demo dataset below changes.
 * Browsers that already hold an older version will be re-seeded once.
 */
const DEMO_SEED_VERSION = 'demo-2026-11-29.1';
const DEMO_SEED_KEY = 'smileSunshine_demoSeedVersion';

/** Accounts advertised on the login page (one-click demo login). */
const DEMO_PASSWORD = 'demo123';

const DEMO_ACCOUNTS = {
    customer: {
        id: 'USER_DEMO_CUSTOMER',
        name: 'Demo Customer',
        email: 'customer@demo.com',
        password: DEMO_PASSWORD,
        role: 'customer',
        phone: '91234567',
        address: 'Flat A, 12 Fa Yuen Street, Mong Kok, Kowloon, Hong Kong',
        orders: [],
        wishlist: ['TOY001', 'TOY008', 'TOY019']
    },
    sales: {
        id: 'USER_DEMO_SALES',
        name: 'Demo Sales',
        email: 'sales@demo.com',
        password: DEMO_PASSWORD,
        role: 'sales',
        staffNumber: 'STAFF001',
        department: 'Sales'
    }
};

/** Extra customers so the sales dashboard / reports look realistic. */
const DEMO_EXTRA_CUSTOMERS = [
    {
        id: 'USER_DEMO_ANNA',
        name: 'Anna Lee',
        email: 'anna.lee@example.com',
        phone: '62345678',
        address: 'Room 1802, 88 King\'s Road, North Point, Hong Kong'
    },
    {
        id: 'USER_DEMO_MARCO',
        name: 'Marco Chan',
        email: 'marco.chan@example.com',
        phone: '53456789',
        address: '3/F, 45 Sha Tin Centre Street, Sha Tin, New Territories'
    },
    {
        id: 'USER_DEMO_PRIYA',
        name: 'Priya Shah',
        email: 'priya.shah@example.com',
        phone: '67891234',
        address: 'Unit B, 21 Johnston Road, Wan Chai, Hong Kong'
    }
];

/**
 * Fallback product info, used only when toys-data.js is not loaded on the page.
 * The real records always come from StorageManager.getToys().
 */
const DEMO_TOY_FALLBACK = {
    TOY001: { name: 'Teddy bear', price: 299, image: 'image/toys/toy_001.jpg' },
    TOY002: { name: 'Educational puzzle', price: 199, image: 'image/toys/toy_002.jpg' },
    TOY003: { name: 'Lego bricks', price: 899, image: 'image/toys/toy_003.jpg' },
    TOY004: { name: 'Remote control car', price: 599, image: 'image/toys/toy_004.jpg' },
    TOY005: { name: 'Wooden train track set', price: 549, image: 'image/toys/toy_005.jpg' },
    TOY006: { name: 'Kids football', price: 129, image: 'image/toys/toy_006.jpg' },
    TOY007: { name: 'Watercolor painting set', price: 349, image: 'image/toys/toy_007.jpg' },
    TOY008: { name: 'Toy piano', price: 399, image: 'image/toys/toy_008.jpg' },
    TOY009: { name: 'Dinosaur model set', price: 429, image: 'image/toys/toy_009.jpg' },
    TOY010: { name: 'Rubik\'s cube', price: 89, image: 'image/toys/toy_010.jpg' },
    TOY011: { name: 'Block castle', price: 799, image: 'image/toys/toy_011.jpg' },
    TOY012: { name: 'Remote control airplane', price: 699, image: 'image/toys/toy_012.jpg' },
    TOY013: { name: 'Car model', price: 259, image: 'image/toys/toy_013.jpg' },
    TOY014: { name: 'Frisbee toy', price: 79, image: 'image/toys/toy_014.jpg' },
    TOY015: { name: 'Kids drawing board', price: 189, image: 'image/toys/toy_015.jpg' },
    TOY016: { name: 'Toy guitar', price: 299, image: 'image/toys/toy_016.jpg' },
    TOY017: { name: 'Bunny plush', price: 229, image: 'image/toys/toy_017.jpg' },
    TOY018: { name: 'Tangram puzzle', price: 69, image: 'image/toys/toy_018.jpg' },
    TOY019: { name: 'Magnetic blocks', price: 599, image: 'image/toys/toy_019.jpg' },
    TOY020: { name: 'Remote control robot', price: 899, image: 'image/toys/toy_020.jpg' }
};

/**
 * Order blueprint. `daysAgo` controls the order date (0 = today).
 * `owner` refers to an account id; `status` must be one of ORDER_STATUS.
 * Every status used by the UI filter tabs appears at least once.
 */
const DEMO_ORDER_PLANS = [
    // --- Demo customer (so every "My Orders" tab has content) ---
    { owner: 'USER_DEMO_CUSTOMER', status: 'delivered', daysAgo: 42, items: [['TOY001', 1], ['TOY017', 1]], payment: 'credit', notes: 'Please gift-wrap it.' },
    { owner: 'USER_DEMO_CUSTOMER', status: 'delivered', daysAgo: 27, items: [['TOY019', 1]], payment: 'paypal' },
    { owner: 'USER_DEMO_CUSTOMER', status: 'shipped', daysAgo: 6, items: [['TOY008', 1], ['TOY010', 2]], payment: 'credit' },
    { owner: 'USER_DEMO_CUSTOMER', status: 'processing', daysAgo: 3, items: [['TOY002', 2]], payment: 'credit' },
    { owner: 'USER_DEMO_CUSTOMER', status: 'pending', daysAgo: 1, items: [['TOY013', 1]], payment: 'cod', notes: 'Call before delivery, thanks.' },
    { owner: 'USER_DEMO_CUSTOMER', status: 'cancelled', daysAgo: 15, items: [['TOY016', 1]], payment: 'credit', cancelNote: 'Customer changed their mind.' },

    // --- Other customers (sales views / reports) ---
    { owner: 'USER_DEMO_ANNA', status: 'delivered', daysAgo: 35, items: [['TOY003', 1]], payment: 'credit' },
    { owner: 'USER_DEMO_ANNA', status: 'delivered', daysAgo: 20, items: [['TOY005', 1], ['TOY018', 2]], payment: 'paypal' },
    { owner: 'USER_DEMO_MARCO', status: 'delivered', daysAgo: 12, items: [['TOY004', 1]], payment: 'credit' },
    { owner: 'USER_DEMO_MARCO', status: 'shipped', daysAgo: 4, items: [['TOY012', 1]], payment: 'credit' },
    { owner: 'USER_DEMO_PRIYA', status: 'processing', daysAgo: 2, items: [['TOY007', 1], ['TOY014', 2]], payment: 'cod' },
    { owner: 'USER_DEMO_PRIYA', status: 'pending', daysAgo: 0, items: [['TOY006', 1], ['TOY015', 1]], payment: 'paypal' },
    { owner: 'USER_DEMO_ANNA', status: 'cancelled', daysAgo: 9, items: [['TOY011', 1]], payment: 'credit', cancelNote: 'Out of stock at the time of order.' }
];

/** Custom (personalised) orders - shown with the review / message workflow. */
const DEMO_CUSTOM_PLANS = [
    {
        owner: 'USER_DEMO_CUSTOMER', status: 'pending-review', daysAgo: 2,
        baseToy: 'Teddy Bear', basePrice: 200, sizeName: 'Medium (35cm)', sizePrice: 50,
        colorName: 'Sky Blue', colorPrice: 30, customName: 'For Chloe', customNamePrice: 50,
        specialRequest: 'Please embroider a small star on the left ear.', specialPrice: 100,
        quantity: 1
    },
    {
        owner: 'USER_DEMO_CUSTOMER', status: 'approved', daysAgo: 8,
        baseToy: 'Rabbit Plush', basePrice: 180, sizeName: 'Large (50cm)', sizePrice: 100,
        colorName: 'Original colour', colorPrice: 0, customName: '', customNamePrice: 0,
        specialRequest: '', specialPrice: 0, quantity: 1,
        reviewNote: 'Design approved. Estimated production time: 7 working days.'
    },
    {
        owner: 'USER_DEMO_CUSTOMER', status: 'rejected', daysAgo: 18,
        baseToy: 'Puppy Plush', basePrice: 220, sizeName: 'Small (20cm)', sizePrice: 0,
        colorName: 'Pink', colorPrice: 30, customName: '', customNamePrice: 0,
        specialRequest: 'Add a real leather collar.', specialPrice: 100, quantity: 2,
        rejectionReason: 'The requested leather collar is not available for the 20cm size. Please choose another accessory.'
    }
];

/** Product reviews (rating + comment), shown on toy-detail pages. */
const DEMO_REVIEWS = {
    TOY001: [
        { user: 'USER_DEMO_CUSTOMER', rating: 5, comment: 'Very soft and well made. My daughter takes it everywhere.' },
        { user: 'USER_DEMO_ANNA', rating: 4, comment: 'Good quality for the price. Slightly smaller than expected.' }
    ],
    TOY002: [
        { user: 'USER_DEMO_MARCO', rating: 5, comment: 'The pieces fit together nicely and the map is educational.' },
        { user: 'USER_DEMO_PRIYA', rating: 4, comment: 'Took us two evenings to finish, but the kids enjoyed it.' }
    ],
    TOY003: [
        { user: 'USER_DEMO_ANNA', rating: 5, comment: 'Compatible with the bricks we already own. Great value set.' }
    ],
    TOY004: [
        { user: 'USER_DEMO_MARCO', rating: 4, comment: 'Fast and sturdy. Battery life could be better.' }
    ],
    TOY005: [
        { user: 'USER_DEMO_ANNA', rating: 5, comment: 'Beautiful wooden set. The track pieces are smooth and safe.' }
    ],
    TOY007: [
        { user: 'USER_DEMO_PRIYA', rating: 4, comment: 'Colours are vivid and it washes out of clothes easily.' }
    ],
    TOY008: [
        { user: 'USER_DEMO_CUSTOMER', rating: 5, comment: 'Sounds surprisingly good and the keys are the right size for small hands.' }
    ],
    TOY010: [
        { user: 'USER_DEMO_CUSTOMER', rating: 4, comment: 'Smooth turning and a good challenge for beginners.' }
    ],
    TOY019: [
        { user: 'USER_DEMO_CUSTOMER', rating: 5, comment: 'Magnetic blocks are strong and the colours are lovely.' }
    ],
    TOY020: [
        { user: 'USER_DEMO_MARCO', rating: 5, comment: 'The robot walks and dances as advertised. My son loves it.' }
    ]
};

// ========== Helpers ==========

function demoIsoDaysAgo(days, hour = 10, minute = 30) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
}

function demoDateFormat(isoString) {
    const d = new Date(isoString);
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

/** Build a lookup of live product data (falls back to the static table). */
function demoProductLookup() {
    const lookup = {};
    let toys = [];
    try {
        toys = StorageManager.getToys() || [];
    } catch (e) {
        toys = [];
    }

    if (toys.length === 0 && typeof initToysData === 'function') {
        try {
            toys = initToysData() || StorageManager.getToys() || [];
        } catch (e) {
            toys = [];
        }
    }

    toys.forEach(function (toy) {
        lookup[toy.id] = {
            name: toy.name,
            price: Number(toy.price) || 0,
            image: toy.image || ('image/toys/toy_' + toy.id.replace('TOY', '') + '.jpg')
        };
    });

    Object.keys(DEMO_TOY_FALLBACK).forEach(function (id) {
        if (!lookup[id]) lookup[id] = DEMO_TOY_FALLBACK[id];
    });

    return lookup;
}

function demoUserRecord(base, role) {
    const user = {
        id: base.id,
        name: base.name,
        email: base.email,
        password: DEMO_PASSWORD,
        role: role,
        createdAt: demoIsoDaysAgo(90, 9, 0)
    };

    if (role === 'customer') {
        user.phone = base.phone;
        user.address = base.address;
        user.orders = [];
        user.wishlist = base.wishlist ? base.wishlist.slice() : [];
    } else {
        user.staffNumber = base.staffNumber;
        user.department = base.department || 'Sales';
    }

    return user;
}

function demoStatusHistory(order, plan) {
    const entries = [];
    const push = function (from, to, when, note) {
        entries.push({
            fromStatus: from,
            toStatus: to,
            timestamp: when,
            changedBy: 'USER_DEMO_SALES',
            changedByName: 'Demo Sales',
            note: note || ''
        });
    };

    push(null, 'pending', order.createdAt, 'Order placed by customer.');

    if (plan.status === 'cancelled') {
        push('pending', 'cancelled', demoIsoDaysAgo(Math.max(plan.daysAgo - 1, 0), 15, 0), plan.cancelNote || 'Order cancelled.');
        return entries;
    }

    if (['processing', 'shipped', 'delivered'].indexOf(plan.status) !== -1) {
        push('pending', 'processing', order.processingDate, 'Payment confirmed.');
    }
    if (['shipped', 'delivered'].indexOf(plan.status) !== -1) {
        push('processing', 'shipped', order.shippedDate, 'Handed over to the courier.');
    }
    if (plan.status === 'delivered') {
        push('shipped', 'delivered', order.deliveredDate, 'Delivered and signed for.');
    }

    return entries;
}

function demoBuildOrder(plan, usersById, products, sequenceByDate) {
    const owner = usersById[plan.owner];
    if (!owner) return null;

    const items = [];
    let subtotal = 0;

    plan.items.forEach(function (pair) {
        const toyId = pair[0];
        const quantity = pair[1];
        const product = products[toyId];
        if (!product) return;

        const lineTotal = product.price * quantity;
        subtotal += lineTotal;
        items.push({
            toyId: toyId,
            toyName: product.name,
            toyImage: product.image,
            toyImageType: 'builtin',
            price: product.price,
            quantity: quantity,
            subtotal: lineTotal
        });
    });

    if (items.length === 0) return null;

    const shipping = subtotal >= 500 ? 0 : 50;
    const total = subtotal + shipping;

    const createdAt = demoIsoDaysAgo(plan.daysAgo, 10 + (plan.daysAgo % 8), 15);
    const datePrefix = 'ORD' + demoDateFormat(createdAt);
    sequenceByDate[datePrefix] = (sequenceByDate[datePrefix] || 0) + 1;

    const order = {
        id: datePrefix + String(sequenceByDate[datePrefix]).padStart(3, '0'),
        type: 'normal',
        userId: owner.id,
        userName: owner.name,
        userEmail: owner.email,
        status: plan.status,
        items: items,
        shippingAddress: {
            name: owner.name,
            phone: owner.phone,
            address: owner.address
        },
        contact: {
            name: owner.name,
            phone: owner.phone,
            address: owner.address
        },
        receiverName: owner.name,
        receiverPhone: owner.phone,
        paymentMethod: plan.payment,
        subtotal: subtotal,
        shipping: shipping,
        total: total,
        totalAmount: total,
        totalPrice: total,
        notes: plan.notes || '',
        orderDate: createdAt,
        createdAt: createdAt,
        updatedAt: createdAt,
        processingDate: null,
        shippedDate: null,
        deliveredDate: null,
        cancelledDate: null,
        statusHistory: [],
        comments: []
    };

    if (['processing', 'shipped', 'delivered'].indexOf(plan.status) !== -1) {
        order.processingDate = demoIsoDaysAgo(Math.max(plan.daysAgo - 1, 0), 11, 0);
    }
    if (['shipped', 'delivered'].indexOf(plan.status) !== -1) {
        order.shippedDate = demoIsoDaysAgo(Math.max(plan.daysAgo - 2, 0), 9, 30);
    }
    if (plan.status === 'delivered') {
        order.deliveredDate = demoIsoDaysAgo(Math.max(plan.daysAgo - 4, 0), 16, 45);
    }
    if (plan.status === 'cancelled') {
        order.cancelledDate = demoIsoDaysAgo(Math.max(plan.daysAgo - 1, 0), 15, 0);
        order.cancelReason = plan.cancelNote || 'Order cancelled.';
    }

    order.updatedAt = order.deliveredDate || order.shippedDate || order.processingDate || order.cancelledDate || createdAt;
    order.statusHistory = demoStatusHistory(order, plan);

    return order;
}

function demoBuildCustomOrder(plan, usersById, sequenceByDate) {
    const owner = usersById[plan.owner];
    if (!owner) return null;

    const createdAt = demoIsoDaysAgo(plan.daysAgo, 14, 20);
    const datePrefix = 'CUS' + demoDateFormat(createdAt);
    sequenceByDate[datePrefix] = (sequenceByDate[datePrefix] || 0) + 1;

    const totalPrice = (plan.basePrice + plan.sizePrice + plan.colorPrice + plan.customNamePrice + plan.specialPrice) * plan.quantity;

    const order = {
        id: datePrefix + String(sequenceByDate[datePrefix]).padStart(3, '0'),
        type: 'customize',
        userId: owner.id,
        userName: owner.name,
        userEmail: owner.email,
        customerName: owner.name,
        customerEmail: owner.email,
        customerPhone: owner.phone,
        deliveryAddress: owner.address,
        toyType: plan.baseToy.toLowerCase().split(' ')[0],
        toyTypeName: plan.baseToy,
        size: plan.sizeName.toLowerCase().split(' ')[0],
        sizeName: plan.sizeName,
        color: 'custom',
        colorName: plan.colorName,
        customName: plan.customName,
        specialRequest: plan.specialRequest,
        quantity: plan.quantity,
        basePrice: plan.basePrice,
        sizePrice: plan.sizePrice,
        colorPrice: plan.colorPrice,
        customNamePrice: plan.customNamePrice,
        specialPrice: plan.specialPrice,
        totalPrice: totalPrice,
        total: totalPrice,
        totalAmount: totalPrice,
        subtotal: totalPrice,
        shipping: 0,
        status: plan.status,
        paymentMethod: 'credit',
        orderDate: createdAt,
        createdAt: createdAt,
        updatedAt: createdAt,
        statusHistory: [],
        comments: [],
        rejectionReason: plan.rejectionReason || ''
    };

    order.statusHistory.push({
        fromStatus: null,
        toStatus: 'pending-review',
        timestamp: createdAt,
        changedBy: owner.id,
        changedByName: owner.name,
        note: 'Customisation request submitted.'
    });

    if (plan.status === 'approved') {
        order.statusHistory.push({
            fromStatus: 'pending-review',
            toStatus: 'approved',
            timestamp: demoIsoDaysAgo(Math.max(plan.daysAgo - 2, 0), 11, 15),
            changedBy: 'USER_DEMO_SALES',
            changedByName: 'Demo Sales',
            note: plan.reviewNote || 'Design approved.'
        });
        order.comments.push({
            id: 'comment_demo_' + order.id + '_1',
            userId: 'USER_DEMO_SALES',
            userName: 'Demo Sales',
            role: 'sales',
            content: plan.reviewNote || 'Design approved. We will start production shortly.',
            timestamp: demoIsoDaysAgo(Math.max(plan.daysAgo - 2, 0), 11, 16),
            isRead: true
        });
    }

    if (plan.status === 'rejected') {
        order.statusHistory.push({
            fromStatus: 'pending-review',
            toStatus: 'rejected',
            timestamp: demoIsoDaysAgo(Math.max(plan.daysAgo - 1, 0), 16, 0),
            changedBy: 'USER_DEMO_SALES',
            changedByName: 'Demo Sales',
            note: plan.rejectionReason || 'Request rejected.'
        });
        order.comments.push({
            id: 'comment_demo_' + order.id + '_1',
            userId: 'USER_DEMO_SALES',
            userName: 'Demo Sales',
            role: 'sales',
            content: plan.rejectionReason || 'Sorry, this request cannot be produced.',
            timestamp: demoIsoDaysAgo(Math.max(plan.daysAgo - 1, 0), 16, 1),
            isRead: true
        });
    }

    if (plan.status === 'pending-review') {
        order.comments.push({
            id: 'comment_demo_' + order.id + '_1',
            userId: owner.id,
            userName: owner.name,
            role: 'customer',
            content: 'Hi, is it possible to finish this before the end of the month? It is a birthday gift.',
            timestamp: demoIsoDaysAgo(Math.max(plan.daysAgo - 1, 0), 9, 40),
            isRead: false
        });
    }

    return order;
}

// ========== Seeding ==========

/**
 * Seed the demo dataset. Safe to call on every page load:
 * it only writes when the stored version differs from DEMO_SEED_VERSION.
 */
function seedDemoData(options) {
    const force = !!(options && options.force);

    try {
        if (!force && localStorage.getItem(DEMO_SEED_KEY) === DEMO_SEED_VERSION) {
            return { seeded: false, reason: 'already-seeded' };
        }

        if (typeof StorageManager === 'undefined') {
            return { seeded: false, reason: 'storage-missing' };
        }

        // 1. Users (merge by email, keep any account the visitor registered)
        const users = StorageManager.getUsers() || [];
        const usersById = {};

        users.forEach(function (user) {
            usersById[user.id] = user;
        });

        const demoUsers = [demoUserRecord(DEMO_ACCOUNTS.customer, 'customer'), demoUserRecord(DEMO_ACCOUNTS.sales, 'sales')];
        DEMO_EXTRA_CUSTOMERS.forEach(function (customer) {
            demoUsers.push(demoUserRecord(customer, 'customer'));
        });

        demoUsers.forEach(function (demoUser) {
            const existing = users.filter(function (user) {
                return user.email === demoUser.email || user.id === demoUser.id;
            })[0];

            if (existing) {
                usersById[demoUser.id] = existing;
                return;
            }

            users.push(demoUser);
            usersById[demoUser.id] = demoUser;
        });

        StorageManager.setUsers(users);

        // 2. Products
        const products = demoProductLookup();

        // 3. Orders (only when the demo orders are not present yet)
        const existingOrders = StorageManager.getAllOrders() || [];
        const existingIds = {};
        existingOrders.forEach(function (order) {
            existingIds[order.id] = true;
        });

        const sequenceByDate = {};
        const seededOrders = [];

        DEMO_ORDER_PLANS.forEach(function (plan) {
            const order = demoBuildOrder(plan, usersById, products, sequenceByDate);
            if (order && !existingIds[order.id]) {
                existingIds[order.id] = true;
                seededOrders.push(order);
            }
        });

        DEMO_CUSTOM_PLANS.forEach(function (plan) {
            const order = demoBuildCustomOrder(plan, usersById, sequenceByDate);
            if (order && !existingIds[order.id]) {
                existingIds[order.id] = true;
                seededOrders.push(order);
            }
        });

        if (seededOrders.length > 0) {
            StorageManager.setAllOrders(existingOrders.concat(seededOrders));
        }

        // 4. Reviews
        const reviews = StorageManager.get('reviews') || {};
        Object.keys(DEMO_REVIEWS).forEach(function (toyId) {
            if (!reviews[toyId]) reviews[toyId] = [];

            DEMO_REVIEWS[toyId].forEach(function (review, index) {
                const reviewer = usersById[review.user];
                if (!reviewer) return;

                const reviewId = 'REV_DEMO_' + toyId + '_' + (index + 1);
                const exists = reviews[toyId].some(function (item) {
                    return item.id === reviewId;
                });
                if (exists) return;

                reviews[toyId].push({
                    id: reviewId,
                    userId: reviewer.id,
                    userName: reviewer.name,
                    toyId: toyId,
                    rating: review.rating,
                    comment: review.comment,
                    images: [],
                    helpful: Math.floor(Math.random() * 6),
                    unhelpful: 0,
                    createdAt: demoIsoDaysAgo(10 + index * 7, 20, 10),
                    updatedAt: demoIsoDaysAgo(10 + index * 7, 20, 10),
                    verified: true
                });
            });
        });
        StorageManager.set('reviews', reviews);

        // 5. Guest cart: clear leftovers so the demo starts clean
        localStorage.removeItem(StorageManager.KEYS.CART + '_guest');

        localStorage.setItem(DEMO_SEED_KEY, DEMO_SEED_VERSION);

        console.log('[demo-seed] Seeded ' + seededOrders.length + ' orders, ' + users.length + ' users.');
        return { seeded: true, orders: seededOrders.length, users: users.length };
    } catch (error) {
        console.error('[demo-seed] Seeding failed:', error);
        return { seeded: false, reason: 'error' };
    }
}

/**
 * Remove the seeded demo data and start over.
 * Used by the "Reset demo data" button on the login page.
 */
function resetDemoData() {
    try {
        localStorage.removeItem(DEMO_SEED_KEY);
        localStorage.removeItem('smileSunshine_orders');
        localStorage.removeItem('reviews');

        const users = (StorageManager.getUsers() || []).filter(function (user) {
            return user.id.indexOf('USER_DEMO_') !== 0;
        });
        StorageManager.setUsers(users);

        StorageManager.removeCurrentUser();
    } catch (error) {
        console.error('[demo-seed] Reset failed:', error);
    }

    return seedDemoData({ force: true });
}

/** One-click login helpers, used by login.html. */
function demoLoginAs(role) {
    const account = role === 'sales' ? DEMO_ACCOUNTS.sales : DEMO_ACCOUNTS.customer;
    const users = StorageManager.getUsers() || [];
    let user = users.filter(function (item) {
        return item.email === account.email;
    })[0];

    if (!user) {
        seedDemoData({ force: true });
        user = (StorageManager.getUsers() || []).filter(function (item) {
            return item.email === account.email;
        })[0];
    }

    if (!user) {
        alert('Demo account is not available. Please refresh the page and try again.');
        return null;
    }

    StorageManager.setCurrentUser(user);

    // Carry over anything the visitor put in the guest cart
    if (user.role === 'customer' && typeof StorageManager.mergeGuestCart === 'function') {
        StorageManager.mergeGuestCart(user.id);
    }

    window.location.href = role === 'sales' ? 'pages-sales/sales-dashboard.html' : 'index.html';
    return user;
}

window.DemoSeed = {
    version: DEMO_SEED_VERSION,
    seed: seedDemoData,
    reset: resetDemoData,
    loginAs: demoLoginAs,
    accounts: DEMO_ACCOUNTS
};

// Auto-seed once per browser (and once per dataset version bump).
$(document).ready(function () {
    seedDemoData();
});
