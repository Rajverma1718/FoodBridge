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
  if (ev.target === modal) modal.close();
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
    : `<div class="banner warn">
        <span>
          <b>Interactive demo</b> · Fictional listings, saved in this browser only.
          No real food pickups.
        </span>
        <span>Firebase connection pending</span>
      </div>`;

function needLogin() {
  if (api.currentUser()) return false;
  authDialog();
  return true;
}

function authDialog() {
  dialog(`
    <p class="eyebrow">Welcome, neighbour</p>

    <h2 class="dialog-title">
      ${signup ? 'Join the table.' : 'Good to see you.'}
    </h2>

    <p class="muted">
      ${api.live
        ? 'Sign in to share food or arrange a pickup.'
        : 'Demo access — use a fictional email. No real account is created.'}
    </p>

    <form id="auth-form">
      ${signup
        ? `<label>
            Your name
            <input name="name" required maxlength="60" autocomplete="name">
          </label>`
        : ''}

      <label>
        Email
        <input name="email" type="email" required autocomplete="email">
      </label>

      ${api.live
        ? `<label>
            Password
            <input
              name="password"
              type="password"
              minlength="8"
              required
              autocomplete="${signup ? 'new-password' : 'current-password'}"
            >
          </label>`
        : ''}

      <p class="form-error error" hidden></p>

      <button class="full">
        ${signup ? 'Create account' : 'Sign in'}
      </button>
    </form>

    <button class="link" id="toggle-auth">
      ${signup
        ? 'Already a member? Sign in'
        : 'New here? Create an account'}
    </button>

    ${api.live
      ? '<button class="link" id="forgot">Forgot password?</button>'
      : ''}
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
      .then(() => toast('If an account exists, check your email for a reset link.'))
      .catch(error);
  });
}

document.querySelector('#account').onclick = () => {
  if (!api.currentUser()) return authDialog();

  dialog(`
    <h2>Your account</h2>
    <p>${e(api.currentUser().displayName || 'Neighbour')}</p>
    <p class="muted">${e(api.currentUser().email)}</p>
    <button id="signout">Sign out</button>
  `);

  document.querySelector('#signout').onclick = async () => {
    await api.signOut();
    modal.close();
    toast('Signed out.');
  };
};

document.querySelector('#share').onclick = shareDialog;

function shareDialog() {
  if (needLogin()) return;

  const now = new Date();

  const local = n =>
    new Date(n.getTime() - n.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);

  dialog(`
    <p class="eyebrow">Make someone’s day</p>

    <h2>Share a little extra.</h2>

    <p class="muted">
      Only share food you can describe honestly and store appropriately.
      All listings are free.
    </p>

    <form id="share-form">
      <label>
        Food title
        <input
          name="title"
          placeholder="e.g. Fresh vegetable rice and dal"
          required
          maxlength="100"
        >
      </label>

      <div class="form-row">
        <label>
          Category
          <select name="category">
            <option value="meal">Prepared meal</option>
            <option value="bakery">Bread & bakery</option>
            <option value="produce">Fruit & produce</option>
          </select>
        </label>

        <label>
          Diet
          <select name="diet">
            <option>Vegetarian</option>
            <option>Vegan</option>
            <option>Non-vegetarian</option>
          </select>
        </label>
      </div>

      <div class="form-row">
        <label>
          Portions
          <input name="total" type="number" min="1" max="200" value="5" required>
        </label>

        <label>
          Donor / organisation name
          <input
            name="donorName"
            value="${e(api.currentUser().displayName || '')}"
            required
            maxlength="80"
          >
        </label>
      </div>

      <label>
        Neighbourhood
        <input
          name="area"
          placeholder="e.g. Kurla West, Mumbai"
          required
          maxlength="80"
        >
      </label>

      <label>
        Exact pickup address
        <textarea
          name="address"
          required
          maxlength="400"
          placeholder="Shared only with people who reserve your food"
        ></textarea>
      </label>

      <div class="form-row">
        <label>
          Prepared / packed at
          <input
            name="preparedAt"
            type="datetime-local"
            value="${local(now)}"
            required
          >
        </label>

        <label>
          Collect before
          <input
            name="deadline"
            type="datetime-local"
            value="${local(new Date(+now + 7200000))}"
            required
          >
        </label>
      </div>

      <label>
        Ingredients and allergens
        <textarea
          name="allergens"
          required
          maxlength="500"
          placeholder="List ingredients, known allergens and possible cross-contact."
        ></textarea>
      </label>

      <label>
        Storage conditions
        <textarea
          name="storage"
          required
          maxlength="500"
          placeholder="How has the food been kept since preparation?"
        ></textarea>
      </label>

      <label>
        Additional details
        <textarea
          name="description"
          maxlength="1000"
          placeholder="Portion size, packaging and container instructions"
        ></textarea>
      </label>

      <label class="check">
        <input type="checkbox" required>

        <span>
          I have described the food accurately. It is free to collect,
          and I will remove it if it is no longer suitable to share.
        </span>
      </label>

      <p class="form-error error" hidden></p>

      <button class="full">Publish free food listing ↗</button>
    </form>
  `);

  document.querySelector('#share-form').onsubmit = ev => {
    ev.preventDefault();

    const v = Object.fromEntries(new FormData(ev.target));

    v.total = Number(v.total);
    v.preparedAt = new Date(v.preparedAt).getTime();
    v.deadline = new Date(v.deadline).getTime();

    busy(ev.submitter, async () => {
      await api.createListing(v);

      modal.close();
      location.hash = 'donations';

      toast('Your food is listed. Thank you for sharing.');

      await render();
    });
  };
}

function card(l) {
  return `
    <article class="food-card">
      <div class="food-image ${e(l.category)}">
        ${foodArt(l.category)}
        <span class="badge">${e(l.diet)}</span>
      </div>

      <div class="card-body">
        <div class="row">
          <span class="tiny">${e(l.donorName)}</span>
          <span class="badge green">FREE</span>
        </div>

        <h3>${e(l.title)}</h3>

        <p class="meta">
          ⌖ ${e(l.area)} · ${l.available} portions available
        </p>

        <div class="card-bottom">
          <span>Collect by ${e(fmt(l.deadline))}</span>
          <button data-detail="${e(l.id)}">View food ↗</button>
        </div>
      </div>
    </article>
  `;
}

function browse() {
  const available = all.filter(
    l =>
      l.status === 'open' &&
      l.deadline > Date.now() &&
      l.available > 0
  );

  app.innerHTML = banner() + `
    <section class="hero">
      <div>
        <div class="eyebrow">Good food. Shared locally.</div>

        <h1>
          A little extra food.<br>
          A <em>big difference.</em>
        </h1>

        <p>
          Connect with neighbours sharing fresh, surplus food.
          Find something nearby, or turn your extra portions into
          someone’s next meal.
        </p>

        <div class="hero-actions">
          <a class="button" href="#food">Find free food ↗</a>
          <button class="quiet" data-share>Share your extra</button>
        </div>

        <span class="tiny">
          Free to share. Free to collect. Everyone is welcome.
        </span>
      </div>

      <div class="hero-art">
        ${heroArt}
        <span class="art-tag">A GOOD THING TO PASS ON</span>
        <span class="float-label">
          Made with care. Shared with neighbours.
        </span>
      </div>
    </section>

    <div class="trust">
      <span><b>♡</b> No cost, no questions about income</span>
      <span><b>⌖</b> Shared in your neighbourhood</span>
      <span><b>↗</b> Small actions, meaningful change</span>
    </div>

    <section class="section" id="food">
      <div class="section-top">
        <div>
          <p class="eyebrow">The neighbourhood table</p>
          <h2>Good food, close to you.</h2>
          <p class="tiny">
            Availability changes as neighbours reserve portions.
          </p>
        </div>

        <span id="result-count" class="tiny"></span>
      </div>

      <div class="filters">
        <input
          id="search"
          aria-label="Search food or neighbourhood"
          placeholder="Search food or neighbourhood"
          value="${e(search)}"
        >

        <select id="area" aria-label="Filter neighbourhood">
          <option value="">All neighbourhoods</option>
          ${[...new Set(available.map(l => l.area))]
            .map(a => `
              <option ${a === area ? 'selected' : ''}>${e(a)}</option>
            `)
            .join('')}
        </select>

        <select id="diet" aria-label="Filter dietary type">
          <option value="">All dietary types</option>
          ${['Vegetarian', 'Vegan', 'Non-vegetarian']
            .map(d => `
              <option ${d === diet ? 'selected' : ''}>${d}</option>
            `)
            .join('')}
        </select>

        <select id="category" aria-label="Filter category">
          <option value="">All food</option>
          <option value="meal">Meals</option>
          <option value="bakery">Bakery</option>
          <option value="produce">Produce</option>
        </select>
      </div>

      <div id="food-grid" class="grid"></div>

      <div class="cta">
        <div>
          <p class="eyebrow">Something left to give?</p>
          <h2>Your extra could be someone’s enough.</h2>
          <p>
            Share a few portions. Make a connection. Keep good food going.
          </p>
        </div>

        <button data-share>Share food ↗</button>
      </div>
    </section>
  `;

  const filter = () => {
    const rows = available.filter(
      l =>
        (!search ||
          `${l.title} ${l.area} ${l.donorName}`
            .toLowerCase()
            .includes(search.toLowerCase())) &&
        (!area || l.area === area) &&
        (!diet || l.diet === diet) &&
        (!category || l.category === category)
    );

    document.querySelector('#food-grid').innerHTML = rows.length
      ? rows.map(card).join('')
      : `
        <div class="empty">
          <h3>No food listed here right now.</h3>
          <p>
            Try another neighbourhood or check back later.
            You can also share extra food.
          </p>
          <button data-share>Share food</button>
        </div>
      `;

    document.querySelector('#result-count').textContent =
      `${rows.length} available listing${rows.length === 1 ? '' : 's'}`;

    bindActions();
  };

  document.querySelector('#search').oninput = ev => {
    search = ev.target.value;
    filter();
  };

  ['area', 'diet', 'category'].forEach(k => {
    document.getElementById(k).value = ({ area, diet, category })[k];

    document.getElementById(k).onchange = ev => {
      if (k === 'area') area = ev.target.value;
      if (k === 'diet') diet = ev.target.value;
      if (k === 'category') category = ev.target.value;

      filter();
    };
  });

  filter();
}

function bindActions() {
  app.querySelectorAll('[data-share]').forEach(b => {
    b.onclick = shareDialog;
  });

  app.querySelectorAll('[data-detail]').forEach(b => {
    b.onclick = () => detail(b.dataset.detail);
  });
}

function detail(id) {
  const l = all.find(l => l.id === id);
  if (!l) return;

  dialog(`
    <div class="food-image ${e(l.category)}" style="border-radius:12px">
      ${foodArt(l.category)}
    </div>

    <h2>${e(l.title)}</h2>

    <p class="muted">
      Shared by ${e(l.donorName)} · ${e(l.area)}
    </p>

    <div class="detail-grid">
      <div>
        <small>Dietary type</small>
        ${e(l.diet)}
      </div>

      <div>
        <small>Available</small>
        ${l.available} portions · Free
      </div>

      <div>
        <small>Prepared / packed</small>
        ${e(fmt(l.preparedAt))}
      </div>

      <div>
        <small>Collect before</small>
        ${e(fmt(l.deadline))}
      </div>
    </div>

    <div class="info">
      <b>Ingredients & allergens</b><br>
      ${e(l.allergens)}<br><br>

      <b>Storage</b><br>
      ${e(l.storage)}
    </div>

    <p>${e(l.description)}</p>

    <p class="tiny">
      Review the details and ask the donor about uncertainty at pickup.
      A listing is not a food safety certification.
    </p>

    <form id="reserve-form">
      <label>
        How many portions?
        <input
          name="quantity"
          type="number"
          value="1"
          min="1"
          max="${l.available}"
          required
        >
      </label>

      <p class="form-error error" hidden></p>

      <button
        class="full"
        ${l.deadline <= Date.now() || l.status !== 'open' || !l.available
          ? 'disabled'
          : ''}
      >
        Reserve free food ↗
      </button>
    </form>

    <button class="link" id="report">Report a concern</button>
  `);

  document.querySelector('#reserve-form').onsubmit = ev => {
    ev.preventDefault();

    if (!api.currentUser()) {
      modal.close();
      authDialog();
      return;
    }

    busy(ev.submitter, async () => {
      await api.reserve(
        l,
        Number(new FormData(ev.target).get('quantity'))
      );

      modal.close();
      location.hash = 'activity';

      toast('Reserved. Your pickup details are in My pickups.');

      await render();
    });
  };

  document.querySelector('#report').onclick = () => {
    modal.close();

    if (needLogin()) return;

    dialog(`
      <h2>Report a concern</h2>

      <p>
        Tell us what needs attention.
        Reports are stored for the project administrator.
      </p>

      <form id="report-form">
        <label>
          Concern
          <textarea name="reason" required maxlength="1000"></textarea>
        </label>

        <p class="form-error error" hidden></p>

        <button>Submit report</button>
      </form>
    `);

    document.querySelector('#report-form').onsubmit = ev => {
      ev.preventDefault();

      busy(ev.submitter, async () => {
        await api.report(id, new FormData(ev.target).get('reason'));

        modal.close();
        toast('Report received.');
      });
    };
  };
}

function activity(donor = false) {
  const u = api.currentUser();

  if (!u) {
    app.innerHTML = banner() + `
      <section class="section">
        <div class="empty">
          <h2>
            ${donor
              ? 'Your food-sharing space.'
              : 'Your next pickup starts here.'}
          </h2>

          <p>
            Sign in to see your ${donor ? 'donations' : 'reservations'}.
          </p>

          <button id="login-page">Sign in</button>
        </div>
      </section>
    `;

    document.querySelector('#login-page').onclick = authDialog;
    return;
  }

  const mine = rs.filter(
    r => donor ? r.ownerId === u.uid : r.recipientId === u.uid
  );

  const donations = all.filter(l => l.ownerId === u.uid);

  app.innerHTML = banner() + `
    <section class="section">
      <p class="eyebrow">
        ${donor ? 'The joy of sharing' : 'A place at the table'}
      </p>

      <div class="section-top">
        <div>
          <h1 style="font-size:42px">
            ${donor ? 'My donations' : 'My pickups'}
          </h1>

          <p class="muted">
            ${donor
              ? 'Manage your listings and confirm food handovers.'
              : 'Your reservations, collection details and history.'}
          </p>
        </div>

        ${donor
          ? '<button data-share>Share more food ↗</button>'
          : ''}
      </div>

      <div class="stats">
        <div class="stat">
          <strong>
            ${donor
              ? donations.length
              : mine.filter(r => r.status === 'reserved').length}
          </strong>
          <span>${donor ? 'Food listings' : 'Active pickups'}</span>
        </div>

        <div class="stat">
          <strong>
            ${mine
              .filter(r => r.status === 'collected')
              .reduce((s, r) => s + r.quantity, 0)}
          </strong>
          <span>Portions collected</span>
        </div>

        <div class="stat">
          <strong>
            ${mine.filter(r => r.status === 'collected').length}
          </strong>
          <span>Completed pickups</span>
        </div>
      </div>

      ${donor
        ? `
          <h2>Your listings</h2>

          ${donations.length
            ? donations.map(l => `
              <article class="activity-card">
                <div class="row">
                  <h3>${e(l.title)}</h3>

                  <span class="badge">
                    ${e(
                      l.status === 'open' && l.deadline <= Date.now()
                        ? 'expired'
                        : l.status
                    )}
                  </span>
                </div>

                <p class="muted">
                  ${l.available} of ${l.total} portions available ·
                  ${e(l.area)} · ${e(fmt(l.deadline))}
                </p>

                ${l.status === 'open'
                  ? `<button class="quiet" data-close="${e(l.id)}">
                      Close listing
                    </button>`
                  : ''}
              </article>
            `).join('')
            : '<div class="empty">Your first donation could make someone’s day.</div>'}

          <h2>Pickup requests</h2>
        `
        : ''}

      ${mine.length
        ? mine
            .sort((a, b) => b.createdAt - a.createdAt)
            .map(r => {
              const l = all.find(l => l.id === r.listingId);

              return `
                <article class="activity-card">
                  <div class="row">
                    <h3>${e(l?.title || 'Food listing')}</h3>

                    <span class="badge ${r.status === 'reserved' ? 'green' : ''}">
                      ${e(r.status)}
                    </span>
                  </div>

                  <p class="muted">
                    ${r.quantity} portion${r.quantity > 1 ? 's' : ''} ·
                    ${e(l?.area || '')}
                    ${donor ? '· ' + e(r.recipientName) : ''}
                  </p>

                  <p class="tiny">
                    ${l ? 'Collect before ' + e(fmt(l.deadline)) : ''}
                  </p>

                  ${r.status === 'reserved'
                    ? `
                      <div class="toolbar">
                        <button data-pickup="${e(r.id)}">
                          ${donor ? 'View pickup code' : 'View pickup details'}
                        </button>

                        ${donor
                          ? `<button class="quiet" data-collect="${e(r.id)}">
                              Confirm collection
                            </button>`
                          : `<button class="quiet" data-cancel="${e(r.id)}">
                              Cancel reservation
                            </button>`}
                      </div>
                    `
                    : ''}
                </article>
              `;
            })
            .join('')
        : `
          <div class="empty">
            <h3>No ${donor ? 'pickup requests' : 'reservations'} yet.</h3>

            <p>
              ${donor
                ? 'Requests will appear when neighbours reserve your food.'
                : 'Browse the neighbourhood table to find free food.'}
            </p>

            <a class="button" href="#browse">Find food ↗</a>
          </div>
        `}
    </section>
  `;

  bindActions();

  app.querySelectorAll('[data-close]').forEach(b => {
    b.onclick = () =>
      confirmAction(
        'Close this listing?',
        'New reservations will stop. Please honour existing reservations or contact recipients at pickup.',
        () => api.closeListing(all.find(l => l.id === b.dataset.close))
      );
  });

  app.querySelectorAll('[data-cancel]').forEach(b => {
    b.onclick = () =>
      confirmAction(
        'Cancel your reservation?',
        'Your portions will become available to another neighbour.',
        () =>
          api.changeReservation(
            rs.find(r => r.id === b.dataset.cancel),
            'cancelled'
          )
      );
  });

  app.querySelectorAll('[data-collect]').forEach(b => {
    b.onclick = () => {
      const r = rs.find(r => r.id === b.dataset.collect);

      dialog(`
        <h2>Confirm food handover</h2>

        <p>
          Ask the recipient for their six-digit code.
          Only confirm after handing over the food.
        </p>

        <form id="collect-form">
          <label>
            Pickup code
            <input
              name="code"
              required
              pattern="[0-9]{6}"
              inputmode="numeric"
              maxlength="6"
            >
          </label>

          <p class="form-error error" hidden></p>

          <button>Confirm collection</button>
        </form>
      `);

      document.querySelector('#collect-form').onsubmit = ev => {
        ev.preventDefault();

        busy(ev.submitter, async () => {
          if (new FormData(ev.target).get('code') !== r.code) {
            throw Error('The pickup code does not match.');
          }

          await api.changeReservation(r, 'collected');

          modal.close();
          toast('Collection confirmed. Thank you for sharing.');

          await render();
        });
      };
    };
  });

  app.querySelectorAll('[data-pickup]').forEach(b => {
    b.onclick = async () => {
      try {
        const r = rs.find(r => r.id === b.dataset.pickup);
        const p = await api.pickup(r.listingId);

        dialog(`
          <h2>Your pickup details</h2>

          <div class="info">
            <b>Address</b><br>
            ${e(p.address)}<br><br>

            <b>Pickup code</b><br>

            <span style="font-size:30px;letter-spacing:5px">
              ${e(r.code)}
            </span>
          </div>

          <p>
            Show your code to the donor when collecting your
            ${r.quantity} portions. Check the food details and
            bring a clean container if requested.
          </p>

          ${!api.live
            ? '<p class="error">Demo reservation only. Do not travel for this listing.</p>'
            : ''}
        `);
      } catch (err) {
        error(err);
      }
    };
  });
}

function confirmAction(title, body, fn) {
  dialog(`
    <h2>${e(title)}</h2>
    <p>${e(body)}</p>
    <p class="form-error error" hidden></p>
    <button id="confirm">Confirm</button>
  `);

  document.querySelector('#confirm').onclick = ev =>
    busy(ev.target, async () => {
      await fn();

      modal.close();
      toast('Updated.');

      await render();
    });
}

function guide() {
  app.innerHTML = banner() + `
    <section class="section">
      <p class="eyebrow">A kinder neighbourhood</p>

      <h1 style="font-size:48px">
        Good food. Simple connections.
      </h1>

      <div class="steps">
        <div class="step">
          <strong>01</strong>
          <h3>Find or share</h3>
          <p>
            Browse free food by area and dietary type,
            or list your extra portions.
          </p>
        </div>

        <div class="step">
          <strong>02</strong>
          <h3>Reserve what you need</h3>
          <p>
            Choose your portions. Pickup addresses become
            visible after reservation.
          </p>
        </div>

        <div class="step">
          <strong>03</strong>
          <h3>Meet and collect</h3>
          <p>
            Collect before the deadline. Share your pickup
            code with the donor to confirm handover.
          </p>
        </div>
      </div>

      <h2>Share with care.</h2>

      <div class="info">
        <p>
          <b>For donors:</b> Describe preparation times, ingredients,
          allergens and storage accurately. Keep food protected and
          remove listings if you cannot offer it as described.
          Never share food that is spoiled or has uncertain handling.
        </p>

        <p>
          <b>For recipients:</b> Review the food details and ask about
          anything unclear. Donor information is self-reported.
          Decline food if you have concerns, especially if you have an allergy.
        </p>

        <p>
          <b>For everyone:</b> Food is free. Reserve only what you can collect.
          Never request payment or income proof. Use the report option
          for concerning listings.
        </p>

        <p>
          <b>Your privacy:</b> Neighbourhoods and food details are public.
          Exact pickup addresses are restricted to the donor and signed-in
          recipients with a reservation. Do not add phone numbers, private
          addresses or other sensitive information to public descriptions.
        </p>
      </div>

      <a class="button" href="#browse">Find free food ↗</a>
    </section>
  `;
}

let renderId = 0;

async function render(err) {
  const id = ++renderId;

  if (err) {
    app.innerHTML = `
      <section class="section">
        <div class="error">
          Unable to connect: ${e(err.message)}.
          Please refresh after checking the connection.
        </div>
      </section>
    `;

    return;
  }

  try {
    [all, rs] = await Promise.all([
      api.listings(),
      api.reservations()
    ]);

    if (id !== renderId) return;

    document.querySelector('#account').textContent =
      api.currentUser()?.displayName ||
      (api.currentUser() ? 'My account' : 'Sign in');

    const route = location.hash.slice(1) || 'browse';

    document.querySelectorAll('nav a').forEach(a => {
      a.classList.toggle('active', a.hash === ('#' + route));
    });

    if (route === 'activity') {
      activity();
    } else if (route === 'donations') {
      activity(true);
    } else if (route === 'guide') {
      guide();
    } else {
      browse();
    }
  } catch (err) {
    if (id === renderId) {
      app.innerHTML = `
        <section class="section">
          <h2>We couldn’t load the neighbourhood table.</h2>

          <p class="error">${e(err.message)}</p>

          <button id="retry">Try again</button>
        </section>
      `;

      document.querySelector('#retry').onclick = () => render();
    }
  }
}

window.addEventListener('hashchange', () => {
  render();

  if (location.hash !== '#food') {
    window.scrollTo(0, 0);
  }
});

setInterval(() => {
  if (!modal.open) render();
}, 60000);

app.innerHTML = `
  <section class="section">
    <h2>Setting the table…</h2>
  </section>
`;

api.init(render).catch(render);