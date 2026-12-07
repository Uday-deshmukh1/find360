const DEMO = [];

function formatPrice(n) {
    if (n >= 10000000) return '₹' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' Cr';
    if (n >= 100000) return '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + ' L';
    return '₹' + n.toLocaleString('en-IN');
}

function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function loadProperty() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) { showNotFound(); return; }

    let prop = null;

    if (String(id).startsWith('demo-')) {
        prop = DEMO.find(p => p.id === id);
    } else {
        try {
            const { data, error } = await supabase
                .from('properties')
                .select('*')
                .eq('id', id)
                .single();
            if (!error && data) prop = data;
        } catch (e) {}
    }

    if (!prop) { showNotFound(); return; }
    renderDetail(prop);
}

function showNotFound() {
    document.getElementById('detail-content').innerHTML = `
        <div class="no-property">
            <span class="material-symbols-outlined">search_off</span>
            <p>Property not found.</p>
        </div>`;
}

function renderDetail(p) {
    document.title = 'Find 360 - ' + p.title;

    let carouselHtml = '';
    if (p.image_urls && p.image_urls.length > 1) {
        const slides = p.image_urls.map((url, i) => `<img class="slide${i === 0 ? ' active' : ''}" src="${esc(url)}" alt="${esc(p.title)}"/>`).join('');
        const dots = p.image_urls.map((_, i) => `<span class="dot${i === 0 ? ' active' : ''}" data-i="${i}"></span>`).join('');
        carouselHtml = `<div class="detail-carousel" data-cur="0">${slides}<div class="dots">${dots}</div></div>`;
    } else if (p.image_urls && p.image_urls.length === 1) {
        carouselHtml = `<div class="detail-carousel"><img class="slide active" src="${esc(p.image_urls[0])}" alt="${esc(p.title)}"/></div>`;
    } else {
        carouselHtml = `<div class="detail-carousel" style="display:grid;place-items:center;"><span class="material-symbols-outlined" style="font-size:64px;color:#3d4a68;">home</span></div>`;
    }

    const verified = p.verified ? '<span style="color:#2dd4bf;font-size:13px;font-weight:600;">✓ Verified</span>' : '';

    if (p.is_sample) p = {...p, owner_name: 'Sample listing — contact information not confirmed', owner_email: '', owner_mobile: '', alt_mobile: ''};
    const ownerName = p.owner_name || 'Not available';

    const html = `
        ${carouselHtml}
        <div class="detail-price">${formatPrice(p.price)}</div>
        <div class="detail-title">${esc(p.title)} ${verified}</div>
        <div class="detail-desc">${esc(p.description || '')}</div>
        <div class="detail-meta">
            <span><span class="material-symbols-outlined">category</span>${esc(p.property_type || '—')}</span>
            <span><span class="material-symbols-outlined">bed</span>${esc(p.bhk || '—')}</span>
            ${p.location ? `<span><span class="material-symbols-outlined">location_on</span>${esc(p.location)}</span>` : ''}
        </div>
        <div class="owner-card">
            <h3><span class="material-symbols-outlined">person</span>Owner Details</h3>
            <div class="owner-field">
                <span class="owner-label">Name</span>
                <span class="owner-value">${esc(ownerName)}</span>
            </div>
            <div class="owner-field">
                <span class="owner-label">Email</span>
                <div class="owner-value">${esc(p.owner_email || (p.is_sample ? 'Not provided for sample listings' : 'Sign in to view contact information'))}</div>
            </div>
            <div class="owner-field">
                <span class="owner-label">Mobile</span>
                <div class="owner-value">${esc(p.owner_mobile || 'Not provided')}</div>
            </div>
        </div>
        <div class="sub-banner"><p>${p.is_sample ? 'This is a sample listing. The administrator must confirm its details before enquiries are available.' : 'Contact the owner directly to arrange a visit. Find360 does not collect payments.'}</p></div>
    `;

    document.getElementById('detail-content').innerHTML = html;
    startDetailCarousel();
}

function showSubscribe() { alert('Payments are not available. Find360 does not collect payments.'); }

        function startDetailCarousel() {
    const c = document.querySelector('.detail-carousel');
    if (!c) return;
    const slides = c.querySelectorAll('.slide');
    const dots = c.querySelectorAll('.dot');
    if (slides.length <= 1) return;
    setInterval(() => {
        let cur = parseInt(c.dataset.cur) || 0;
        slides[cur].classList.remove('active');
        dots[cur].classList.remove('active');
        cur = (cur + 1) % slides.length;
        slides[cur].classList.add('active');
        dots[cur].classList.add('active');
        c.dataset.cur = cur;
    }, 2500);
}

loadProperty();
