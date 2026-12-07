if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()));
}
if (window.caches) {
    caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k))));
}

const $ = (id) => document.getElementById(id);
let mode = 'signin';

function callbackURL() {
    const p = window.location.pathname;
    const base = p.substring(0, p.lastIndexOf('/') + 1);
    return window.location.origin + base + 'callback.html';
}

function setStatus(msg, type) {
    $('auth-status').textContent = msg || '';
    $('auth-status').className = 'auth-status ' + (type || '');
}

function setSetupNote(type, html) {
    const note = $('setup-note');
    note.className = 'setup-note show ' + type;
    note.innerHTML = '<span class="material-symbols-outlined">info</span><span>' + html + '</span>';
}

if (location.hash.indexOf('access_token') !== -1 || location.hash.indexOf('error=') !== -1 || location.search.indexOf('code=') !== -1) {
    (async function () {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                window.location.replace('callback.html');
                return;
            }
        } catch (e) {}
        history.replaceState(null, '', location.pathname + location.search);
    })();
}

function setMode(m) {
    mode = m;
    $('tab-signin').classList.toggle('on', m === 'signin');
    $('tab-signup').classList.toggle('on', m === 'signup');
    $('auth-title').textContent = m === 'signin' ? 'This is Find 360' : 'Create your account';
    $('auth-sub').textContent = m === 'signin'
        ? 'Find properties, save favorites, and manage your listings.'
        : 'Join free and start exploring today.';
    $('auth-btn').textContent = m === 'signin' ? 'Sign in' : 'Create account';
    $('password').autocomplete = m === 'signin' ? 'current-password' : 'new-password';
    setStatus('');
}

$('tab-signin').addEventListener('click', () => setMode('signin'));
$('tab-signup').addEventListener('click', () => setMode('signup'));

$('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = $('email').value.trim();
    const password = $('password').value;
    const btn = $('auth-btn');
    btn.disabled = true;
    btn.textContent = mode === 'signin' ? 'Signing in...' : 'Creating account...';
    setStatus('');

    try {
    if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
            setStatus(error.message, 'err');
            btn.disabled = false;
            btn.textContent = 'Sign in';
            return;
        }
        window.location.href = 'callback.html';
    } else {
        const { data, error } = await supabase.auth.signUp({
            email, password,
            options: { data: { full_name: email.split('@')[0] } }
        });
        if (error) {
            setStatus(error.message, 'err');
            btn.disabled = false;
            btn.textContent = 'Create account';
            return;
        }
        if (data.session) {
                window.location.href = 'callback.html';
        } else {
            setStatus('Confirmation email sent. Click the link, then sign in.', 'ok');
            btn.disabled = false;
            btn.textContent = 'Create account';
        }
    }
    } catch (err) {
        console.error('Auth error:', err);
        setStatus(err.message || 'Something went wrong.', 'err');
        btn.disabled = false;
        btn.textContent = mode === 'signin' ? 'Sign in' : 'Create account';
    }
});

$('google-btn').addEventListener('click', async () => {
    const btn = $('google-btn');
    btn.disabled = true;
    $('google-btn-text').textContent = 'Redirecting...';
    try {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: callbackURL() }
        });
        if (error) throw error;
        if (data && data.url) {
            window.location.href = data.url;
            return;
        }
        throw new Error('Supabase returned no redirect URL.');
    } catch (err) {
        console.error('OAuth error:', err);
        btn.disabled = false;
        $('google-btn-text').textContent = 'Continue with Google';
        setStatus(err.message || 'Google sign-in failed', 'err');
        setSetupNote('warn',
            'Add <code>' + callbackURL() + '</code> to Supabase &rarr; Authentication &rarr; URL Configuration &rarr; <b>Redirect URLs</b>.');
    }
});
const authErrors = {
    google_not_configured: 'Google sign-in is not connected yet. Please use email and password.',
    google_expired: 'The Google sign-in session expired. Please try again.',
    google_cancelled: 'Google sign-in was cancelled. You can try again.',
    google_failed: 'Google could not verify your account. Please try again.',
    google_link_required: 'An email/password account already exists. Sign in with your password, then choose Connect Google in Account.',
    google_account_mismatch: 'Choose the Google account with the same email as your Find360 account.',
    account_disabled: 'This account has been disabled. Contact the site administrator.'
};
const authError = new URLSearchParams(location.search).get('auth_error');
if (authError) { setStatus(authErrors[authError] || 'Sign-in failed. Please try again.', 'err'); history.replaceState(null, '', location.pathname); }
