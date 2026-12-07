const statusEl = document.getElementById('status');
const errorEl = document.getElementById('error');
const subEl = document.querySelector('.cb-sub');

function showError(msg) {
    statusEl.style.display = 'none';
    subEl.style.display = 'none';
    errorEl.textContent = msg;
    errorEl.style.display = 'block';
    setTimeout(() => window.location.href = 'index.html', 3200);
}

function go(url) {
    setTimeout(() => window.location.href = url, 350);
}

async function handle() {
    try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
            showError('No active session. Please sign in again.');
            return;
        }

        const user = session.user;
        statusEl.textContent = 'Setting up your account...';

        const { data: rec, error } = await supabase.from('users').select('id, role, banned').eq('id', user.id).maybeSingle();
        if (error || !rec) { showError(error?.message || 'Account profile is unavailable. Please sign in again.'); return; }

                const r = rec?.data || rec;
        const role = r?.role || 'user';

        if (r?.banned) {
            await supabase.auth.signOut();
            showError('Your account has been banned by the admin.');
            return;
        }

        statusEl.textContent = role === 'admin' ? 'Opening dashboard...' : 'Welcome!';
        go(role === 'admin' ? 'admin.html' : 'app.html?tab=account');
    } catch (err) {
        console.error('Callback error:', err);
        showError('Something went wrong. Please try again.');
    }
}

handle();
