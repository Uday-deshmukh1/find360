const $ = (id) => document.getElementById(id);
let user = null;
let role = 'user';
let allProps = [];
let allUsers = [];
let editingId = null;

const ROLES = ['user', 'agent', 'admin'];
const STATUS_BADGE = { pending: 'violet', approved: 'green', rejected: 'red' };

const CLOUD_NAME = 'qqqx8zqw';
const UPLOAD_PRESET = 'find360_unsigne';

$('upload-btn').addEventListener('click', () => $('upload-input').click());

$('upload-input').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    const btn = $('upload-btn');
    btn.disabled = true;
    btn.textContent = 'Uploading...';
    for (const f of files) {
        try {
            const url = await uploadToCloudinary(f);
            addImageUrl(url);
        } catch (err) {
            console.error(err);
            showToast('Upload failed: ' + err.message);
        }
    }
    btn.disabled = false;
    btn.textContent = ' Upload photos';
    e.target.value = '';
});

async function uploadToCloudinary(file) { return uploadPhoto(file); }

        function addImageUrl(url) {
    const box = $('f-images');
    const cur = box.value.split(',').map(s => s.trim()).filter(Boolean);
    cur.push(url);
    box.value = cur.join(', ');
    renderUploadPreview();
}

function removeImageUrl(i) {
    const box = $('f-images');
    const cur = box.value.split(',').map(s => s.trim()).filter(Boolean);
    cur.splice(i, 1);
    box.value = cur.join(', ');
    renderUploadPreview();
}

function renderUploadPreview() {
    const urls = $('f-images').value.split(',').map(s => s.trim()).filter(Boolean);
    $('upload-preview').innerHTML = urls.map((u, i) =>
        '<div class="up-chip"><img src="' + esc(u) + '" alt=""/><button type="button" onclick="removeImageUrl(' + i + ')">&times;</button></div>'
    ).join('');
}

function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatPrice(n) {
    if (n >= 10000000) return '\u20B9' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' Cr';
    if (n >= 100000) return '\u20B9' + (n / 100000).toFixed(1).replace(/\.0$/, '') + ' L';
    return '\u20B9' + Number(n).toLocaleString('en-IN');
}

function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2200);
}

// ===== GUARD =====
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
    applyRoleUI();

    loadStats();
    loadRecent();
    loadProperties();
    if (role === 'admin') loadUsers();
    setupSearches();
});

function applyRoleUI() {
    const isAdmin = role === 'admin';
    $('side-label').textContent = isAdmin ? 'Admin Panel' : 'Your Dashboard';
    $('nav-props-label').textContent = isAdmin ? 'Properties' : 'My Listings';
    $('dash-title').textContent = isAdmin ? 'Admin Dashboard' : 'My Dashboard';
    $('dash-sub').textContent = isAdmin ? 'Everything at a glance' : 'Your listings at a glance';
    $('props-title').textContent = isAdmin ? 'Properties' : 'My Listings';
    $('props-sub').textContent = isAdmin
        ? 'Review, approve and manage all listings'
        : 'Submit a listing — the admin approves it before it goes live';
    $('add-btn-text').textContent = isAdmin ? 'Add property' : 'List a property';
    $('recent-title').textContent = isAdmin ? 'Recent listings' : 'My recent listings';
    $('users-sub').textContent = isAdmin ? 'Manage accounts, roles and bans' : 'Accounts on the platform';
    if (!isAdmin) {
        document.querySelector('[data-sec="users"]').style.display = "none";
        $('lbl-4').textContent = 'Rejected';
        $('stat-4').closest('.stat').querySelector('.icon').innerHTML = '<span class="material-symbols-outlined">block</span>';
    }
}

// ===== NAV =====
function showSection(sec) {
    document.querySelectorAll('.admin-main > section').forEach(s => s.style.display = 'none');
    $('sec-' + sec).style.display = 'block';
    document.querySelectorAll('.navlink[data-sec]').forEach(n => n.classList.toggle('active', n.dataset.sec === sec));
}

// ===== DASHBOARD STATS =====
async function loadStats() {
    if (role === 'admin') {
        const [props, verified, pending, users] = await Promise.all([
            supabase.from('properties').select('id', { count: 'exact', head: true }),
            supabase.from('properties').select('id', { count: 'exact', head: true }).eq('verified', true),
            supabase.from('properties').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
            supabase.from('users').select('id', { count: 'exact', head: true })
        ]);
        $('stat-1').textContent = props.count ?? '0';
        $('stat-2').textContent = verified.count ?? '0';
        $('stat-3').textContent = pending.count ?? '0';
        $('stat-4').textContent = users.count ?? '0';
    } else {
        const [all, approved, pending, rejected] = await Promise.all([
            supabase.from('properties').select('id', { count: 'exact', head: true }).eq('owner_id', user.id),
            supabase.from('properties').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).eq('status', 'approved'),
            supabase.from('properties').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).eq('status', 'pending'),
            supabase.from('properties').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).eq('status', 'rejected')
        ]);
        $('lbl-1').textContent = 'My listings';
        $('lbl-2').textContent = 'Approved';
        $('lbl-3').textContent = 'Pending';
        $('stat-1').textContent = all.count ?? '0';
        $('stat-2').textContent = approved.count ?? '0';
        $('stat-3').textContent = pending.count ?? '0';
        $('stat-4').textContent = rejected.count ?? '0';
    }
}

async function loadRecent() {
    let q = supabase.from('properties').select('*').order('created_at', { ascending: false }).limit(6);
    if (role !== 'admin') q = q.eq('owner_id', user.id);
    const { data } = await q;
    const tb = $('recent-table');
    if (!data || data.length === 0) {
        tb.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:26px;">' + (role === 'admin' ? 'No listings yet.' : 'You have no listings yet. Click "List a property".') + '</td></tr>';
        return;
    }
    tb.innerHTML = data.map(p => `
        <tr>
            <td class="tcell-strong">${esc(p.title)}</td>
            <td>${esc(p.property_type || '—')}</td>
            <td>${formatPrice(p.price)}</td>
            <td><span class="badge-pill ${STATUS_BADGE[p.status] || 'gray'}">${esc(p.status || 'pending')}</span></td>
        </tr>`).join('');
}

// ===== PROPERTIES =====
async function loadProperties() {
    let q = supabase.from('properties').select('*').order('created_at', { ascending: false });
    if (role !== 'admin') q = q.eq('owner_id', user.id);
    const { data, error } = await q;
    if (error) {
        console.error(error);
        $('props-table').innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--error);padding:26px;">Failed to load listings.</td></tr>';
        return;
    }
    allProps = data || [];
    renderProps();
}

function renderProps() {
    const q = ($('prop-search').value || '').toLowerCase();
    const list = allProps.filter(p =>
        !q || (p.title || '').toLowerCase().includes(q) || (p.property_type || '').toLowerCase().includes(q)
    );
    const tb = $('props-table');
    const isAdmin = role === 'admin';
    if (!list.length) {
        tb.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:26px;">' + (isAdmin ? 'No listings found.' : 'You have no listings yet.') + '</td></tr>';
        return;
    }
    tb.innerHTML = list.map(p => {
        let actions = `
            <button class="icon-btn" title="Edit" onclick="openPropertyModal('${p.id}')"><span class="material-symbols-outlined">edit</span></button>
            <button class="icon-btn danger" title="Delete" onclick="deleteProperty('${p.id}')"><span class="material-symbols-outlined">delete</span></button>`;
        if (isAdmin && p.status === 'pending') {
            actions = `
            <button class="btn btn-primary btn-sm" title="Approve" onclick="setStatus('${p.id}','approved')">Approve</button>
            <button class="btn btn-danger btn-sm" title="Reject" onclick="setStatus('${p.id}','rejected')">Reject</button>` + actions;
        }
        return `
        <tr>
            <td class="tcell-strong">${esc(p.title)}</td>
            <td>${esc(p.property_type || '—')}</td>
            <td>${esc(p.bhk || '—')}</td>
            <td>${formatPrice(p.price)}</td>
            <td><span class="badge-pill ${STATUS_BADGE[p.status] || 'gray'}">${esc(p.status || 'pending')}</span></td>
            <td><div class="row-actions">${actions}</div></td>
        </tr>`;
    }).join('');
}

async function setStatus(id, status) {
    const { error } = await supabase.from('properties').update({ status }).eq('id', id);
    if (error) { showToast('Failed: ' + error.message); return; }
    showToast(status === 'approved' ? 'Listing approved — it is now live.' : 'Listing rejected.');
    await loadProperties();
    await loadRecent();
    await loadStats();
}

function openPropertyModal(id) {
    editingId = id || null;
    const p = id ? allProps.find(x => x.id === id) : null;
    $('modal-title').textContent = p ? 'Edit listing' : 'List property';
    $('modal-sub').textContent = p ? 'Update your listing (it goes back to pending)' : 'Your listing goes to the admin for approval';
    $('f-title').value = p?.title || '';
    $('f-price').value = p?.price || '';
    $('f-type').value = p?.property_type || 'Rent';
    $('f-bhk').value = p?.bhk || '';
    $('f-location').value = p?.location || '';
    $('f-desc').value = p?.description || '';
    $('f-images').value = (p?.image_urls || []).join(', ');
    renderUploadPreview();
    $('f-verified').checked = !!p?.verified;
    $('f-owner-name').value = p?.owner_name || '';
    $('f-owner-email').value = p?.owner_email || user.email;
    $('f-owner-mobile').value = p?.owner_mobile || '';
    $('f-sample').checked = !!p?.is_sample;
    $('sample-control').style.display = role === 'admin' ? 'flex' : 'none';
    $('overlay').classList.add('show');
}

function closePropertyModal(e) {
    if (e && e.target !== $('overlay')) return;
    $('overlay').classList.remove('show');
    editingId = null;
}

async function saveProperty() {
    const title = $('f-title').value.trim();
    const price = parseInt($('f-price').value, 10);
    const property_type = $('f-type').value;
    const location = $('f-location').value.trim();
    if (!title || !Number.isSafeInteger(price) || price <= 0 || !location) {
        showToast('Title, price and location are required.');
        return;
    }

    const isAdmin = role === 'admin';
    const existing = editingId ? allProps.find(x => x.id === editingId) : null;
    const payload = {
        title,
        price,
        property_type,
        location,
        bhk: $('f-bhk').value.trim(),
        description: $('f-desc').value.trim(),
        image_urls: $('f-images').value.split(',').map(s => s.trim()).filter(Boolean),
        owner_name: $('f-owner-name').value.trim(),
        owner_email: $('f-owner-email').value.trim(),
        owner_mobile: $('f-owner-mobile').value.trim(),
        is_sample: isAdmin && $('f-sample').checked,
        verified: isAdmin && $('f-verified').checked
    };

    if (editingId) {
        payload.status = isAdmin ? existing?.status || 'pending' : 'pending';
        const { error } = await supabase.from('properties').update(payload).eq('id', editingId);
        if (error) { showToast('Save failed: ' + error.message); return; }
        showToast(isAdmin ? 'Listing updated.' : 'Listing updated — sent back for approval.');
    } else {
        payload.owner_id = isAdmin ? null : user.id;
        payload.status = isAdmin ? 'approved' : 'pending';
        const { error } = await supabase.from('properties').insert(payload);
        if (error) { showToast('Save failed: ' + error.message); return; }
        showToast(isAdmin ? 'Property added.' : 'Listing submitted — awaiting admin approval.');
    }

    $('overlay').classList.remove('show');
    editingId = null;
    await loadProperties();
    await loadRecent();
    await loadStats();
}

async function deleteProperty(id) {
    if (!confirm('Delete this listing permanently?')) return;
    const { error } = await supabase.from('properties').delete().eq('id', id);
    if (error) { showToast('Delete failed: ' + error.message); return; }
    showToast('Listing deleted.');
    await loadProperties();
    await loadRecent();
    await loadStats();
}

// ===== USERS =====
async function loadUsers() {
    const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (error) {
        console.error(error);
        $('users-table').innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--error);padding:26px;">Failed to load users.</td></tr>';
        return;
    }
    allUsers = data || [];
    renderUsers();
}

function renderUsers() {
    const q = ($('user-search').value || '').toLowerCase();
    const list = allUsers.filter(u =>
        !q ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
    );
    const tb = $('users-table');
    const isAdmin = role === 'admin';
    if (!list.length) {
        tb.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:26px;">No users found.</td></tr>';
        return;
    }
    tb.innerHTML = list.map(u => `
        <tr>
            <td>
                <div style="display:flex;align-items:center;gap:10px;">
                    ${u.profile_photo_url
                        ? `<img class="avatar" src="${esc(u.profile_photo_url)}" alt="" style="width:34px;height:34px;"/>`
                        : `<div class="avatar-ph" style="width:34px;height:34px;font-size:17px;"><span class="material-symbols-outlined">person</span></div>`}
                    <span class="tcell-strong">${esc(u.name || '—')}</span>
                    ${u.banned ? '<span class="badge-pill red">Banned</span>' : ''}
                </div>
            </td>
            <td>${esc(u.email || '—')}</td>
            <td>
                ${isAdmin
                    ? `<select class="role-select" data-id="${u.id}" onchange="changeRole(this)">${ROLES.map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select>`
                    : `<span class="tcell-strong">${esc(u.role || 'user')}</span>`}
            </td>
            <td>${fmtDate(u.created_at)}</td>
            <td>
                ${isAdmin ? `
                <div class="row-actions">
                    <button class="icon-btn ${u.banned ? '' : 'danger'}" title="${u.banned ? 'Unban' : 'Ban'}" onclick="toggleBan('${u.id}', ${u.banned})">
                        <span class="material-symbols-outlined">${u.banned ? 'lock_open' : 'block'}</span>
                    </button>
                    <button class="icon-btn danger" title="Delete" onclick="deleteUser('${u.id}', '${esc(u.name || u.email || '')}')"><span class="material-symbols-outlined">delete</span></button>
                </div>` : '—'}
            </td>
        </tr>`).join('');
}

async function changeRole(sel) {
    if (sel.dataset.id === user.id && sel.value !== 'admin') {
        if (!confirm('This is your own account. Removing admin access will lock you out of admin controls. Continue?')) {
            sel.value = 'admin';
            return;
        }
    }
    const { error } = await supabase.from('users').update({ role: sel.value }).eq('id', sel.dataset.id);
    if (error) { showToast('Role update failed: ' + error.message); await loadUsers(); return; }
    showToast('Role updated to ' + sel.value + '.');
    await loadStats();
}

async function toggleBan(id, currentlyBanned) {
    const action = currentlyBanned ? 'unban' : 'ban';
    if (!confirm('Are you sure you want to ' + action + ' this user?')) return;
    const { error } = await supabase.from('users').update({ banned: !currentlyBanned }).eq('id', id);
    if (error) { showToast(action + ' failed: ' + error.message); return; }
    showToast(action === 'ban' ? 'User banned. They can no longer sign in.' : 'User unbanned.');
    await loadUsers();
}

async function deleteUser(id, name) {
    if (!confirm('Delete user "' + name + '"? Their likes and listings stay visible but the account is removed.')) return;
    const { error } = await supabase.from('users').delete().eq('id', id);
    if (error) { showToast('Delete failed: ' + error.message); return; }
    showToast('User deleted.');
    await loadUsers();
    await loadStats();
}

// ===== SEARCH =====
function setupSearches() {
    let d1, d2;
    $('prop-search').addEventListener('input', () => { clearTimeout(d1); d1 = setTimeout(renderProps, 200); });
    $('user-search').addEventListener('input', () => { clearTimeout(d2); d2 = setTimeout(renderUsers, 200); });
}

// ===== LOGOUT =====
async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = 'index.html';
}
