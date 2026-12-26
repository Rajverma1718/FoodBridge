export function validateListing(v, now = Date.now()) {

    if (!v.title?.trim() || v.title.length > 100) {
        throw Error('Enter a food title (up to 100 characters).');
    }

    if (!Number.isInteger(v.total) || v.total < 1 || v.total > 200) {
        throw Error('Choose between 1 and 200 portions.');
    }

    if (!['meal', 'bakery', 'produce'].includes(v.category)) {
        throw Error('Choose a food category.');
    }

    if (!['Vegetarian', 'Vegan', 'Non-vegetarian'].includes(v.diet)) {
        throw Error('Choose a dietary type.');
    }

    if (!v.area?.trim() || !v.address?.trim() || !v.donorName?.trim()) {
        throw Error('Add your name, area and pickup address.');
    }

    if (!v.allergens?.trim() || !v.storage?.trim()) {
        throw Error('Describe allergens and storage conditions.');
    }

    if (!Number.isFinite(v.preparedAt) || v.preparedAt > now) {
        throw Error('Preparation time cannot be in the future.');
    }

    if (
        v.deadline <= now ||
        v.deadline > now + 86400000 ||
        v.deadline <= v.preparedAt
    ) {
        throw Error(
            'Pickup deadline must be after preparation and within the next 24 hours.'
        );
    }

    return v;
}

export function canReserve(l, qty, user, now = Date.now()) {

    if (!user) {
        throw Error('Sign in to reserve food.');
    }

    if (l.ownerId === user.uid) {
        throw Error('You cannot reserve your own donation.');
    }

    if (l.status !== 'open' || l.deadline <= now) {
        throw Error('This listing is no longer available.');
    }

    if (
        !Number.isInteger(qty) ||
        qty < 1 ||
        qty > l.available
    ) {
        throw Error('That many portions are no longer available.');
    }
}

export function escapeHtml(s) {

    return String(s ?? '').replace(
        /[&<>"']/g,
        c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c])
    );
}