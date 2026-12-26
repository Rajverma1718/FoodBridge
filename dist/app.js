import * as api from './store.js';
import { escapeHtml as e } from './domain.js';
import { foodArt, heroArt } from './art.js';

const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const content = document.querySelector('#dialog-content');

let all = [];
let rs = [];
let loading = false;
let signup = false;
let search = '';
let diet = '';
let area = '';
let category = '';

const fmt = n =>
    new Date(n).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit'
    });

const toast = t => {
    const n = document.querySelector('#toast');

    n.textContent = t;
    n.style.display = 'block';

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
        n.style.display = 'none';
    }, 4500);
};

function dialog(html) {
    content.innerHTML = html;
    modal.showModal();
}

document.querySelector('.close').onclick = () => modal.close();

modal.addEventListener('click', ev => {
    if (ev.target === modal) {
        modal.close();
    }
});

function error(err) {
    const n = content.querySelector('.form-error');

    if (n) {
        n.textContent = err.message || 'Something went wrong. Try again.';
        n.hidden = false;
    } else {
        toast(err.message || 'Unable to complete the request.');
    }
}

async function busy(button, fn) {
    button.disabled = true;

    try {
        await fn();
    } catch (err) {
        error(err);
    } finally {
        button.disabled = false;
    }
}

const banner = () =>
    api.live
        ? ''
        : `
            <div class="banner warn">
                <span>
                    <b>Interactive demo</b> · Fictional listings,
                    saved in this browser only. No real food pickups.
                </span>
                <span>Firebase connection pending</span>
            </div>
        `;

function needLogin() {
    if (api.currentUser()) {
        return false;
    }

    authDialog();
    return true;
}

// ===================================
// AUTHENTICATION
// ===================================

function authDialog() {
    dialog(`
        <p class="eyebrow">Welcome, neighbour</p>

        <h2 class="dialog-title">
            ${signup ? 'Join the table.' : 'Good to see you.'}
        </h2>

        <p class="muted">
            ${
                api.live
                    ? 'Sign in to share food or arrange a pickup.'
                    : 'Demo access — use a fictional email. No real account is created.'
            }
        </p>

        <form id="auth-form">

            ${
                signup
                    ? `
                        <label>
                            Your name
                            <input
                                name="name"
                                required
                                maxlength="60"
                                autocomplete="name"
                            >
                        </label>
                    `
                    : ''
            }

            <label>
                Email
                <input
                    name="email"
                    type="email"
                    required
                    autocomplete="email"
                >
            </label>

            ${
                api.live
                    ? `
                        <label>
                            Password
                            <input
                                name="password"
                                type="password"
                                minlength="8"
                                required
                                autocomplete="${
                                    signup
                                        ? 'new-password'
                                        : 'current-password'
                                }"
                            >
                        </label>
                    `
                    : ''
            }

            <p class="form-error error" hidden></p>

            <button class="full">
                ${signup ? 'Create account' : 'Sign in'}
            </button>

        </form>

        <button class="link" id="toggle-auth">
            ${
                signup
                    ? 'Already a member? Sign in'
                    : 'New here? Create an account'
            }
        </button>

        ${
            api.live
                ? '<button class="link" id="forgot">Forgot password?</button>'
                : ''
        }
    `);

    document.querySelector('#toggle-auth').onclick = () => {
        signup = !signup;
        modal.close();
        authDialog();
    };

    document.querySelector('#auth-form').onsubmit = ev => {
        ev.preventDefault();

        const f = new FormData(ev.target);

        busy(ev.submitter, async () => {
            await api.signIn(
                f.get('email'),
                f.get('password'),
                signup,
                f.get('name')
            );

            modal.close();
            toast('Welcome to FoodBridge.');

            await render();
        });
    };

    document.querySelector('#forgot')?.addEventListener('click', () => {
        const email = content.querySelector('[name=email]').value;

        if (!email) {
            return error(Error('Enter your email first.'));
        }

        api.resetPassword(email)
            .then(() =>
                toast('If an account exists, check your email for a reset link.')
            )
            .catch(error);
    });
}

document.querySelector('#account').onclick = () => {
    if (!api.currentUser()) {
        return authDialog();
    }

    dialog(`
        <h2>Your account</h2>

        <p>${e(api.currentUser().displayName || 'Neighbour')}</p>

        <p class="muted">
            ${e(api.currentUser().email)}
        </p>

        <button id="signout">Sign out</button>
    `);

    