
import * as api from './store.js';
import { escapeHtml as e } from './domain.js';
import { foodArt, heroArt } from './art.js';

const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const content = document.querySelector('#dialog-content');

let all = [];
let rs = [];
let signup = false;
let search = '';
let diet = '';
let area = '';
let category = '';

const fmt = n => new Date(n).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
});

const toast = message => {
    const node = document.querySelector('#toast');
    if (!node) return;
    node.textContent = message;
    node.style.display = 'block';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.style.display = 'none', 4500);
};

function dialog(html) {
    content.innerHTML = html;
    modal.showModal();
}

document.querySelector('.close')?.addEventListener('click', () => modal.close());

modal?.addEventListener('click', ev => {
    if (ev.target === modal) modal.close();
});

function error(err) {
    const node = content.querySelector('.form-error');
    if (node) {
        node.textContent = err.message || 'Something went wrong.';
        node.hidden = false;
    } else {
        toast(err.message || 'Unable to complete request.');
    }
}

async function busy(button, fn) {
    if (button) button.disabled = true;
    try {
        await fn();
    } catch (err) {
        error(err);
    } finally {
        if (button) button.disabled = false;
    }
}

function needLogin() {
    if (api.currentUser()) return false;
    authDialog();
    return true;
}

function authDialog() {
    dialog(`
        <p class="eyebrow">Welcome, neighbour</p>
        <h2 class="dialog-title">${signup ? 'Join the table.' : 'Good to see you.'}</h2>

        <form id="auth-form">
            ${signup ? `
                <label>Your name
                    <input name="name" required maxlength="60">
                </label>
            ` : ''}

            <label>Email
                <input name="email" type="email" required>
            </label>

            <label>Password
                <input name="password" type="password" minlength="8" required>
            </label>

            <p class="form-error error" hidden></p>
            <button class="full" type="submit">
                ${signup ? 'Create account' : 'Sign in'}
            </button>
        </form>

        <button class="link" id="toggle-auth">
            ${signup ? 'Already a member? Sign in' : 'New here? Create an account'}
        </button>

        <button class="link" id="forgot">Forgot password?</button>
    `);

    document.querySelector('#toggle-auth').onclick = () => {
        signup = !signup;
        authDialog();
    };

    document.querySelector('#auth-form').onsubmit = ev => {
        ev.preventDefault();
        const form = new FormData(ev.target);

        busy(ev.submitter, async () => {
            await api.signIn(
                form.get('email'),
                form.get('password'),
                signup,
                form.get('name')
            );
            modal.close();
            toast('Welcome to FoodBridge.');
            await render();
        });
    };

    document.querySelector('#forgot').onclick = () => {
        const email = content.querySelector('[name=email]').value;
        if (!email) return error(Error('Enter your email first.'));

        busy(null, async () => {
            await api.resetPassword(email);
            toast('Password reset email requested.');
        });
    };
}

document.querySelector('#account')?.addEventListener('click', () => {
    const user = api.currentUser();

    if (!user) return authDialog();

    dialog(`
        <h2>Your account</h2>
        <p>${e(user.displayName || 'Neighbour')}</p>
        <p class="muted">${e(user.email)}</p>
        <button id="signout">Sign out</button>
    `);

    document.querySelector('#signout').onclick = () => {
        busy(document.querySelector('#signout'), async () => {
            if (typeof api.signOut !== 'function') {
                throw new Error('signOut function is not available in store.js');
            }
            await api.signOut();
            modal.close();
            toast('Signed out successfully.');
            await render();
        });
    };
});

function getItems() {
    let items = [...all];

    if (search) {
        const q = search.toLowerCase();
        items = items.filter(item =>
            `${item.title || ''} ${item.description || ''} ${item.area || ''}`
                .toLowerCase().includes(q)
        );
    }

    if (diet) {
        items = items.filter(item => item.diet === diet);
    }

    if (area) {
        items = items.filter(item => item.area === area);
    }

    if (category) {
        items = items.filter(item => item.category === category);
    }

    return items;
}

function renderCards() {
    const items = getItems();

    const grid = document.querySelector('#food-list');
    if (!grid) return;

    if (!items.length) {
        grid.innerHTML = '<p class="muted">No food listings found.</p>';
        return;
    }

    grid.innerHTML = items.map(item => `
        <article class="food-card">
            ${item.image
                ? `<img src="${e(item.image)}" alt="${e(item.title || 'Food')}" loading="lazy">`
                : foodArt(item.category || 'food')}
            <div class="food-card-body">
                <h3>${e(item.title || 'Food available')}</h3>
                <p>${e(item.description || '')}</p>
                <p>${e(item.area || '')}</p>
                <p>${e(item.diet || '')}</p>
                <button data-reserve="${e(item.id)}">Reserve food</button>
            </div>
        </article>
    `).join('');
}

function reserveDialog(id) {
    if (needLogin()) return;

    const item = all.find(x => String(x.id) === String(id));
    if (!item) return toast('Food listing not found.');

    dialog(`
        <h2>Reserve food</h2>
        <p>${e(item.title || 'Food available')}</p>
        <p>${e(item.description || '')}</p>
        <form id="reserve-form">
            <label>Message to donor
                <textarea name="message" maxlength="500"></textarea>
            </label>
            <p class="form-error error" hidden></p>
            <button type="submit">Confirm reservation</button>
        </form>
    `);

    document.querySelector('#reserve-form').onsubmit = ev => {
        ev.preventDefault();
        toast('Reservation feature needs to be connected to your store.js.');
    };
}

function shareDialog() {
    if (needLogin()) return;

    dialog(`
        <h2>Share food</h2>
        <form id="share-form">
            <label>Food name
                <input name="title" required maxlength="100">
            </label>
            <label>Description
                <textarea name="description" required maxlength="500"></textarea>
            </label>
            <label>Area
                <input name="area" required>
            </label>
            <label>Category
                <select name="category">
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Vegan">Vegan</option>
                    <option value="Other">Other</option>
                </select>
            </label>
            <p class="form-error error" hidden></p>
            <button type="submit">Share food</button>
        </form>
    `);

    document.querySelector('#share-form').onsubmit = ev => {
        ev.preventDefault();
        toast('Sharing needs to be connected to your store.js.');
    };
}

document.querySelector('#share-food')?.addEventListener('click', shareDialog);

document.addEventListener('click', ev => {
    const button = ev.target.closest('[data-reserve]');
    if (button) reserveDialog(button.dataset.reserve);
});

document.querySelector('#search')?.addEventListener('input', ev => {
    search = ev.target.value.trim();
    renderCards();
});

document.querySelector('#diet-filter')?.addEventListener('change', ev => {
    diet = ev.target.value;
    renderCards();
});

document.querySelector('#area-filter')?.addEventListener('change', ev => {
    area = ev.target.value;
    renderCards();
});

document.querySelector('#category-filter')?.addEventListener('change', ev => {
    category = ev.target.value;
    renderCards();
});

async function render() {
    try {
        if (typeof api.listFood === 'function') {
            all = await api.listFood();
        } else {
            all = [];
        }

        renderCards();
    } catch (err) {
        console.error('FoodBridge render error:', err);
        toast('Unable to load food listings.');
    }
}

async function start() {
    if (app) {
        app.innerHTML = `
            ${heroArt()}
            <section class="food-section">
                <h2>Available food</h2>
                <div id="food-list"></div>
            </section>
        `;
    }

    await render();
}

start();
