const $ = (id) => document.getElementById(id);

let user = null;
let role = 'user';
let allProperties = [];
let liked = new Set();
let activeType = null;
let listType = 'Rent';
let otpVerified = false;
let listUploads = [];
let isPremium = false;

function openPremiumModal() { showToast('Premium payments are not available yet. Listing and browsing are free.'); }

        function closePremiumModal() {
    $('premium-modal').style.display = 'none';
    document.body.style.overflow = '';
}

function selectPlan() { showToast('Payments are not configured. No charge was made.'); }

function updatePremiumBadge() {
    const badge = $('premium-badge');
    if (isPremium) {
        badge.innerHTML = '<span class="material-symbols-outlined">workspace_premium</span>Premium User';
        badge.classList.add('active');
        $('premium-menu-label').textContent = 'Premium User ✓';
        $('premium-menu-btn').classList.add('active');
    }
}

const PROPERTY_TYPES = ['Rent', 'Buy'];

const DEMO = [];

function formatPrice(n) {
    if (n >= 10000000) return '\u20B9' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' Cr';
    if (n >= 100000) return '\u20B9' + (n / 100000).toFixed(1).replace(/\.0$/, '') + ' L';
    return '\u20B9' + n.toLocaleString('en-IN');
}

function fmtDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { window.location.href = 'index.html'; return; }
    user = session.user;

    const { data: rec } = await supabase.from('users').select('role, banned').eq('id', user.id).maybeSingle();

    if (rec?.banned) {
        await supabase.auth.signOut();
        alert('Your account has been banned by the admin.');
        window.location.href = 'index.html';
        return;
    }

    role = rec?.role || 'user';
    $('admin-pill').style.display = 'flex';
    document.querySelector('.admin-text').textContent = role === 'admin' ? 'Admin' : 'My listings';

    loadProfile();
    activeType = 'Rent';
    await loadLikes();
    await loadProperties();

    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (['discover','favorites','account','list'].includes(tabParam)) {
        switchTab(tabParam);
        window.history.replaceState({}, '', 'app.html');
    }
});

// ===== PROFILE =====
function loadProfile() {
    const photo = user.user_metadata?.avatar_url || user.user_metadata?.picture || '';
    const name = user.user_metadata?.full_name || user.user_metadata?.name || 'User';
    $('profile-name').textContent = name;
    $('profile-email').textContent = user.email || '';
    $('list-email').value = user.email;
    $('list-email').readOnly = true;
    $('list-owner-name').value = name;
    if (photo) {
        const img = $('profile-photo');
        img.src = photo;
        img.style.display = 'block';
        $('profile-placeholder').style.display = 'none';
    }
}

// ===== TAB SWITCHING =====
let prevTab = 'discover';
function switchTab(tab) {
    prevTab = document.querySelector('.panel.active')?.id.replace('panel-', '') || 'discover';
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    $('panel-' + tab).classList.add('active');
    document.querySelector('.tab[data-tab="' + tab + '"]')?.classList.add('active');
}

function goBack() {
    const active = document.querySelector('.panel.active')?.id.replace('panel-', '') || 'discover';
    if (active === 'discover') {
        window.location.href = 'index.html';
    } else {
        switchTab(prevTab);
    }
}

// ===== TYPE FILTER =====
function selectType(type) {
    activeType = activeType === type ? null : type;
    document.querySelectorAll('.filters-row .chip').forEach(c => c.classList.remove('active'));
    if (activeType) {
        document.getElementById('type-' + activeType.toLowerCase()).classList.add('active');
    }
    filterAndRender();
}

function clearFilters() {
    activeType = 'Rent';
    document.querySelectorAll('.filters-row .chip').forEach(c => c.classList.remove('active'));
    document.getElementById('type-rent').classList.add('active');
    filterAndRender();
}

// ===== SEARCH =====

function filterAndRender() {
    let list = [...allProperties];
    if (activeType) list = list.filter(p => p.property_type === activeType);
    const term = $('property-search').value.trim().toLowerCase();
    const max = Number($('max-price').value);
    if (term) list = list.filter(p => (p.title + ' ' + p.location).toLowerCase().includes(term));
    if (max > 0) list = list.filter(p => p.price <= max);
    renderProps($('properties-list'), list, 'search');
    $('empty-state').style.display = list.length ? 'none' : 'flex';
}

// ===== PROPERTIES =====
async function loadProperties() {
    let dbProps = [];
    try {
        const { data, error } = await supabase
            .from('properties')
            .select('*')
            .eq('status', 'approved')
            .order('created_at', { ascending: false });

        if (error) {
            showToast('Could not load listings: ' + error.message);
        } else if (data && data.length > 0) {
            dbProps = data;
        }
    } catch (e) {
        console.error('Backend connection failed:', e);
    }
    const demoIds = new Set(DEMO.map(d => d.id));
    const uniqueDb = dbProps.filter(p => !demoIds.has(p.id));
    allProperties = uniqueDb;
    filterAndRender();
}

function cardHTML(p, inFav) {
    let imgHtml = '';
    if (p.image_urls && p.image_urls.length > 1) {
        const slides = p.image_urls.map((url, i) => `<img class="slide${i === 0 ? ' active' : ''}" src="${esc(url)}" alt="${esc(p.title)}" loading="lazy"/>`).join('');
        const dots = p.image_urls.map((_, i) => `<span class="dot${i === 0 ? ' active' : ''}" data-i="${i}"></span>`).join('');
        imgHtml = `<div class="carousel" data-cur="0">${slides}<div class="carousel-dots">${dots}</div></div>`;
    } else if (p.image_urls && p.image_urls.length === 1) {
        imgHtml = `<img src="${esc(p.image_urls[0])}" alt="${esc(p.title)}" loading="lazy"/>`;
    } else {
        imgHtml = `<span class="material-symbols-outlined ph">home</span>`;
    }
    const verified = p.is_sample ? '<span class="verify">Sample listing</span>' : p.verified
        ? `<span class="verify"><span class="material-symbols-outlined" style="font-size:13px;">verified</span>Verified</span>`
        : '';
    const isLiked = liked.has(p.id);
    return `
        <article class="prop">
            <div class="prop-img">
                ${imgHtml}
                ${verified}
                <button class="like ${isLiked ? 'liked' : ''}" onclick="toggleLike('${p.id}', this, ${inFav})">
                    <span class="material-symbols-outlined">${isLiked ? 'favorite' : 'favorite_border'}</span>
                </button>
            </div>
            <div class="prop-body">
                <div class="prop-price">${formatPrice(p.price)}</div>
                <div class="prop-title">${esc(p.title)}</div>
                ${p.description ? `<div class="prop-desc">${esc(p.description)}</div>` : ''}
                <div class="prop-meta">
                    <span><span class="material-symbols-outlined">category</span>${esc(p.property_type || '—')}</span>
                    <span><span class="material-symbols-outlined">bed</span>${esc(p.bhk || '—')}</span>
                    ${p.created_at ? `<span><span class="material-symbols-outlined">calendar_today</span>${fmtDate(p.created_at)}</span>` : ''}
                </div>
                <div class="prop-btns">
                    <button class="btn btn-ghost btn-sm prop-btn-detail" onclick="window.location.href='detail.html?id=${p.id}'">
                        <span class="material-symbols-outlined">info</span>Details
                    </button>
                    <button class="btn btn-primary btn-sm prop-btn-get" onclick="window.location.href='property.html?id=${p.id}'">
                        <span class="material-symbols-outlined">phone</span>Get
                    </button>
                </div>
            </div>
        </article>`;
}

function renderProps(container, list, inFav) {
    container.innerHTML = list.map(p => cardHTML(p, inFav === 'fav')).join('');
    startCarousels(container);
}

function startCarousels(container) {
    container.querySelectorAll('.carousel').forEach(c => {
        const slides = c.querySelectorAll('.slide');
        const dots = c.querySelectorAll('.dot');
        if (slides.length <= 1) return;
        const timer = setInterval(() => {
            if (!c.isConnected) { clearInterval(timer); return; }
            let cur = parseInt(c.dataset.cur) || 0;
            slides[cur].classList.remove('active');
            dots[cur].classList.remove('active');
            cur = (cur + 1) % slides.length;
            slides[cur].classList.add('active');
            dots[cur].classList.add('active');
            c.dataset.cur = cur;
        }, 2500);
    });
}

// ===== LIKES =====
async function loadLikes() {
    if (!user) return;
    const { data } = await supabase
        .from('likes')
        .select('property_id')
        .eq('user_id', user.id);
    liked = new Set((data || []).map(l => l.property_id));
}

async function toggleLike(id, btn, inFav) {
    if (!user || btn.disabled) return;
    btn.disabled = true;
    const isLiked = liked.has(id);
    const result = isLiked
        ? await supabase.from('likes').delete().eq('user_id', user.id).eq('property_id', id)
        : await supabase.from('likes').insert({ user_id: user.id, property_id: id });
    btn.disabled = false;
    if (result.error) { showToast(result.error.message); return; }
    if (isLiked) liked.delete(id); else liked.add(id);
    filterAndRender();
    if (inFav) renderFavorites();
}

        function switchToFavorites() {
    switchTab('favorites');
    renderFavorites();
}

function renderFavorites() {
    const favs = allProperties.filter(p => liked.has(p.id));
    renderProps($('favorites-list'), favs, 'fav');
    $('empty-favs').style.display = favs.length ? 'none' : 'flex';
}

// ===== LIST PROPERTY =====
function setListType(type) {
    listType = type;
    document.querySelectorAll('.type-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.type === type);
    });
}

function handleListUpload(input) {
    listUploads.forEach(item => URL.revokeObjectURL(item.url));
    listUploads = Array.from(input.files).slice(0, 12).map(file => ({file, url: URL.createObjectURL(file)}));
    renderListUploads();
}
function renderListUploads() {
    $('list-upload-preview').innerHTML = listUploads.map((item, i) => `<div class="preview-item"><img src="${item.url}" alt="Selected photo"/><button type="button" class="preview-remove" aria-label="Remove photo" onclick="removeListUpload(${i})">&times;</button></div>`).join('');
}
function removeListUpload(i) {
    URL.revokeObjectURL(listUploads[i].url); listUploads.splice(i, 1); renderListUploads();
}

        async function submitProperty() {
    const title = $('list-title').value.trim();
    const price = parseInt($('list-price').value, 10);
    const location = $('list-location').value.trim();
    const desc = $('list-desc').value.trim();
    const ownerName = $('list-owner-name').value.trim();
    const mobile = $('list-mobile').value.trim();
    const email = $('list-email').value.trim();
    const agreed = $('list-agree').checked;

    if (!title || !price || !location || !desc || !ownerName || !mobile || !email) {
        showToast('Fill all required fields');
        return;
    }

    if (!Number.isSafeInteger(price) || price <= 0) { showToast('Enter a positive price'); return; }
    if (!/^[+\d][\d\s()-]{6,19}$/.test(mobile)) { showToast('Enter a valid phone number'); return; }

    if (!agreed) {
        showToast('You must agree to the terms');
        return;
    }

    const btn = $('list-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    const images = $('list-images').value.split(',').map(s => s.trim()).filter(Boolean);
    let allImages;
    try {
        allImages = [...await Promise.all(listUploads.map(item => uploadPhoto(item.file))), ...images];
    } catch (error) {
        showToast(error.message); btn.disabled = false; btn.textContent = 'Submit Property'; return;
    }

    const payload = {
        title,
        price,
        property_type: listType,
        bhk: $('list-bhk').value.trim(),
        location,
        description: desc,
        image_urls: allImages,
        owner_name: ownerName,
        owner_mobile: mobile,
        owner_email: email,
        alt_mobile: $('list-alt-mobile').value.trim(),
        owner_id: user.id,
        status: 'pending'
    };

    const { error } = await supabase.from('properties').insert(payload);

    if (error) {
        showToast('Submit failed: ' + error.message);
        btn.disabled = false;
        btn.textContent = 'Submit Property';
        return;
    }

    $('list-form').style.display = 'none';
    $('list-success').style.display = 'flex';
    btn.disabled = false;
    btn.textContent = 'Submit Property';
}

function resetListForm() {
    $('list-form').style.display = 'flex';
    $('list-success').style.display = 'none';
    $('list-form').reset();
    $('list-upload-preview').innerHTML = '';
    $('list-email').value = user.email;
    listUploads.forEach(item => URL.revokeObjectURL(item.url));
    otpVerified = false;
    listUploads = [];
    listType = 'Rent';
    document.querySelectorAll('.type-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.type === 'Rent');
    });
}

async function connectGoogle() {
    const result = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: new URL('callback.html', window.location.href).href } });
    if (result.error) showToast(result.error.message);
}
// ===== LOGOUT =====
async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = 'index.html';
}

// ===== TOAST =====
function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2000);
}

// ===== THEME =====
function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    updateThemeIcon(next);
}

function updateThemeIcon(theme) {
    const icon = theme === 'light' ? 'dark_mode' : 'light_mode';
    const label = theme === 'light' ? 'Dark Theme' : 'Light Theme';
    $('theme-icon').textContent = icon;
    $('theme-icon-account').textContent = icon;
    $('theme-label').textContent = label;
}

(function() {
    const saved = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeIcon(saved);
})();

// ===== DOWNLOAD LOGO =====
function downloadLogo() {
    const link = document.createElement('a');
    link.href = 'assets/images/icon.svg';
    link.download = 'Find360-Logo.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Logo downloaded!');
}

// ===== ADD TO HOME SCREEN =====
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    $('install-btn').style.display = 'flex';
    $('install-menu-btn').style.display = 'flex';
});

async function installApp() {
    if (!deferredPrompt) {
        showToast('Open in browser menu to install');
        return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
        showToast('App installed!');
    }
    deferredPrompt = null;
    $('install-btn').style.display = 'none';
    $('install-menu-btn').style.display = 'none';
}
