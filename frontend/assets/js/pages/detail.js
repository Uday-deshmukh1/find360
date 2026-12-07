const DEMO = [];

function formatPrice(n) {
    if (n >= 10000000) return '₹' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' Cr';
    if (n >= 100000) return '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + ' L';
    if (n >= 1000) return '₹' + n.toLocaleString('en-IN');
    return '₹' + n + '/month';
}

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

async function loadProperty() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) { document.getElementById('detail-main').innerHTML = '<p class="text-center text-on-surface-variant py-20">Property not found.</p>'; return; }

    let prop = null;
    if (String(id).startsWith('demo-')) {
        prop = DEMO.find(p => p.id === id);
    } else {
        try {
            const { data, error } = await supabase.from('properties').select('*').eq('id', id).single();
            if (!error && data) prop = data;
        } catch (e) {}
    }
    if (!prop) { document.getElementById('detail-main').innerHTML = '<p class="text-center text-on-surface-variant py-20">Property not found.</p>'; return; }
    renderDetail(prop);
}

let currentSlide = 0;
let totalSlides = 0;
let carouselInterval;

function renderDetail(p) {
    document.title = 'Find 360 - ' + p.title;
    if (p.is_sample) p = {...p, owner_name: 'Sample listing — contact information not confirmed', owner_email: '', owner_mobile: '', alt_mobile: ''};
    const imgs = p.image_urls || [];
    totalSlides = imgs.length;
    currentSlide = 0;

    const slidesHtml = imgs.map((url, i) => `
        <div class="w-full h-full flex-shrink-0 relative">
            <img class="w-full h-full object-cover" src="${esc(url)}" alt="${esc(p.title)}"/>
            <div class="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-transparent to-surface-container-lowest/40 pointer-events-none"></div>
        </div>`).join('');

    const dotsHtml = imgs.map((_, i) => `
        <button aria-label="Slide ${i+1}" class="w-5 h-1.5 rounded-full bg-primary transition-all duration-300 indicator-dot" onclick="goToSlide(${i})"></button>`).join('');

    const priceLabel = p.property_type === 'Rent' ? '/ month' : '';
    const zeroBrokerage = p.property_type === 'Rent' ? '<span class="inline-flex px-2.5 py-1 rounded-full bg-primary/10 text-primary font-label-sm text-label-sm font-bold tracking-wider">ZERO BROKERAGE</span>' : '';

    const amenitiesHtml = (p.amenities || ['Covered Car Parking', '24/7 Security', 'Power Backup', 'High-Speed Wi-Fi', 'Lift', 'Water Supply']).map(a => `
        <div class="amenity-item p-space-sm rounded-lg bg-surface-container-high flex items-center gap-space-sm" data-cat="all">
            <span class="material-symbols-outlined text-primary text-[20px]">check_circle</span>
            <span class="font-body-sm text-body-sm text-on-surface font-medium truncate">${esc(a)}</span>
        </div>`).join('');

    const html = `
        <div class="flex flex-col w-full px-margin space-y-space-md">
            <!-- Carousel -->
            <div class="relative w-full rounded-xl overflow-hidden bg-surface-container shadow-xl select-none" id="carouselWrapper">
                <div class="relative w-full aspect-[4/3] sm:aspect-[16/10] overflow-hidden">
                    <div class="flex w-full h-full transition-transform duration-500 ease-out" id="sliderTrack">${slidesHtml}</div>
                </div>
                <div class="absolute top-space-sm left-space-sm right-space-sm flex items-center justify-between pointer-events-none">
                    <div class="flex items-center gap-space-xs pointer-events-auto">
                        ${p.verified ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/20 backdrop-blur-md text-primary font-label-sm text-label-sm shadow-sm"><span class="material-symbols-outlined text-[14px]" style="font-variation-settings: \'FILL\' 1;">verified</span>VERIFIED LISTING</span>' : ''}
                        <span class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-secondary-container/30 backdrop-blur-md text-secondary font-label-sm text-label-sm"><span class="material-symbols-outlined text-[13px]" style="font-variation-settings: 'FILL' 1;">star</span>TOP PICK</span>
                    </div>
                    <div class="pointer-events-auto"><span class="px-2.5 py-1 rounded-full bg-surface-container-lowest/80 backdrop-blur-md font-label-sm text-label-sm text-on-surface shadow"><span id="currentSlideNum">1</span> / ${totalSlides} Photos</span></div>
                </div>
                <div class="absolute bottom-space-md left-space-md pointer-events-auto">
                    <button class="flex items-center gap-space-xs px-3.5 py-1.5 rounded-full bg-surface-dim/80 backdrop-blur-xl text-on-surface hover:bg-surface-container-high transition-all shadow-lg active:scale-95 group" onclick="alert('Launching 360° interactive walkthrough...')">
                        <span class="material-symbols-outlined text-primary text-[20px] animate-spin" style="animation-duration: 9s;">360</span>
                        <span class="font-label-md text-label-md text-on-surface font-semibold tracking-wide">Interactive 360° Tour</span>
                        <span class="w-2 h-2 rounded-full bg-primary animate-ping"></span>
                    </button>
                </div>
                <div class="absolute bottom-space-md right-space-md flex items-center gap-1.5 pointer-events-auto" id="dotContainer">${dotsHtml}</div>
            </div>

            <!-- Property Info Card -->
            <div class="p-space-md rounded-xl bg-surface-container shadow-md flex flex-col space-y-space-sm">
                <div class="flex items-start justify-between gap-space-sm">
                    <div class="flex flex-col min-w-0">
                        <div class="flex items-baseline gap-space-xs">
                            <span class="font-headline-lg text-headline-lg text-primary font-bold tracking-tight">${formatPrice(p.price)}</span>
                            ${p.property_type === 'Rent' ? '<span class="font-label-md text-label-md text-on-surface-variant">/ month</span>' : ''}
                        </div>
                        <h1 class="font-headline-sm text-headline-sm text-on-surface font-semibold mt-1">${esc(p.title)}</h1>
                        <p class="font-body-sm text-body-sm text-on-surface-variant mt-0.5">${esc(p.location || '')}</p>
                    </div>
                    <div class="flex-shrink-0 text-right">${zeroBrokerage}</div>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-space-xs pt-space-xs">
                    <div class="p-space-sm rounded-lg bg-surface-container-high flex items-center gap-space-xs">
                        <div class="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary flex-shrink-0"><span class="material-symbols-outlined text-[20px]">bed</span></div>
                        <div class="flex flex-col min-w-0"><span class="font-label-sm text-label-sm text-on-surface-variant">Configuration</span><span class="font-label-md text-label-md text-on-surface truncate font-semibold">${esc(p.bhk || '—')}</span></div>
                    </div>
                    <div class="p-space-sm rounded-lg bg-surface-container-high flex items-center gap-space-xs">
                        <div class="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary flex-shrink-0"><span class="material-symbols-outlined text-[20px]">category</span></div>
                        <div class="flex flex-col min-w-0"><span class="font-label-sm text-label-sm text-on-surface-variant">Type</span><span class="font-label-md text-label-md text-on-surface truncate font-semibold">${esc(p.property_type || '—')}</span></div>
                    </div>
                    <div class="p-space-sm rounded-lg bg-surface-container-high flex items-center gap-space-xs">
                        <div class="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary flex-shrink-0"><span class="material-symbols-outlined text-[20px]">chair</span></div>
                        <div class="flex flex-col min-w-0"><span class="font-label-sm text-label-sm text-on-surface-variant">Furnishing</span><span class="font-label-md text-label-md text-on-surface truncate font-semibold">Fully Furnished</span></div>
                    </div>
                    <div class="p-space-sm rounded-lg bg-surface-container-high flex items-center gap-space-xs">
                        <div class="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary flex-shrink-0"><span class="material-symbols-outlined text-[20px]">key</span></div>
                        <div class="flex flex-col min-w-0"><span class="font-label-sm text-label-sm text-on-surface-variant">Availability</span><span class="font-label-md text-label-md text-on-surface truncate font-semibold">Ready to Move</span></div>
                    </div>
                </div>
            </div>

            <!-- Description -->
            <div class="p-space-md rounded-xl bg-surface-container shadow-md flex flex-col space-y-space-xs">
                <h2 class="font-title-lg text-title-lg text-on-surface font-semibold flex items-center gap-space-xs">
                    <span class="material-symbols-outlined text-primary text-[20px]">description</span>About this Home
                </h2>
                <div class="relative">
                    <p class="font-body-md text-body-md text-on-surface-variant leading-relaxed line-clamp-3" id="descContent">${esc(p.description || '')}</p>
                    <button class="mt-space-xs font-label-md text-label-md text-primary hover:underline flex items-center gap-1 font-semibold" id="toggleDescBtn" onclick="toggleDesc()">
                        <span>Read full description</span>
                        <span class="material-symbols-outlined text-[16px]" id="descArrow">expand_more</span>
                    </button>
                </div>
            </div>

            <!-- Amenities -->
            <div class="p-space-md rounded-xl bg-surface-container shadow-md flex flex-col space-y-space-md">
                <div class="flex items-center justify-between">
                    <h2 class="font-title-lg text-title-lg text-on-surface font-semibold flex items-center gap-space-xs">
                        <span class="material-symbols-outlined text-primary text-[20px]">apartment</span>Amenities & Inclusions
                    </h2>
                    <span class="font-label-sm text-label-sm text-primary">${(p.amenities || []).length || 6} Included</span>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-space-sm" id="amenitiesGrid">${amenitiesHtml}</div>
            </div>

            <!-- Location -->
            <div class="p-space-md rounded-xl bg-surface-container shadow-md flex flex-col space-y-space-sm">
                <div class="flex items-center justify-between">
                    <div>
                        <h2 class="font-title-lg text-title-lg text-on-surface font-semibold flex items-center gap-space-xs">
                            <span class="material-symbols-outlined text-primary text-[20px]">location_on</span>Neighborhood
                        </h2>
                        <p class="font-body-sm text-body-sm text-on-surface-variant">${esc(p.location || '')}</p>
                    </div>
                </div>
                <div class="relative w-full h-44 rounded-lg overflow-hidden bg-surface-container-high shadow-inner">
                    <div id="detail-map" style="width:100%;height:100%;border-radius:0.5rem;"></div>
                    <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-dim/90 backdrop-blur-md shadow-2xl animate-bounce">
                            <span class="w-2.5 h-2.5 rounded-full bg-primary animate-ping"></span>
                            <span class="font-label-sm text-label-sm text-on-surface font-bold">${esc(p.bhk || '')} • ${formatPrice(p.price)}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Owner Card -->
            <div class="p-space-md rounded-xl bg-surface-container shadow-md flex flex-col space-y-space-md mb-2">
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-space-sm">
                        <div class="relative">
                            <div class="w-12 h-12 rounded-full overflow-hidden bg-surface-container-high flex items-center justify-center">
                                <span class="material-symbols-outlined text-primary text-[24px]">person</span>
                            </div>
                            <span class="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-primary flex items-center justify-center text-surface text-[9px] font-bold">✓</span>
                        </div>
                        <div class="flex flex-col">
                            <div class="flex items-center gap-1.5">
                                <span class="font-title-lg text-title-lg text-on-surface font-semibold">${esc(p.owner_name || 'Owner')}</span>
                                <span class="px-1.5 py-0.5 rounded bg-surface-container-high text-primary font-label-sm text-label-sm font-bold">Owner</span>
                            </div>
                            <div class="flex items-center gap-2 mt-0.5 font-label-sm text-label-sm text-on-surface-variant">
                                <span class="flex items-center text-secondary gap-0.5 font-semibold"><span class="material-symbols-outlined text-[13px]" style="font-variation-settings: 'FILL' 1;">star</span>4.9</span>
                                <span>•</span>
                                <span class="text-primary font-medium">Replies in &lt;15 min</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-space-sm pt-space-xs">
                    <button class="h-11 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface font-title-lg text-title-lg font-semibold flex items-center justify-center gap-space-xs transition-all active:scale-95 shadow" onclick="openSubModal()">
                        <span class="material-symbols-outlined text-primary text-[18px]">chat</span><span class="font-label-lg text-label-lg">WhatsApp</span>
                    </button>
                    <button class="h-11 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface font-title-lg text-title-lg font-semibold flex items-center justify-center gap-space-xs transition-all active:scale-95 shadow" onclick="openSubModal()">
                        <span class="material-symbols-outlined text-primary text-[18px]">call</span><span class="font-label-lg text-label-lg">Call Owner</span>
                    </button>
                </div>
                <div class="p-space-xs rounded-lg bg-surface-container-high/50 flex items-center justify-center gap-1.5 text-center">
                    <span class="material-symbols-outlined text-primary text-[16px]">verified_user</span>
                    <span class="font-label-sm text-label-sm text-on-surface-variant">Identity & Property Ownership Verified by Find 360</span>
                </div>
            </div>
        </div>
    `;
    document.getElementById('detail-main').innerHTML = html;
    startCarousel();
    initMap(p.location || 'Amaravati, India');
}

function initMap(location) {
    if (!window.L) {
        document.getElementById('detail-map').textContent = 'Map unavailable. Location: ' + location;
        return;
    }
    const coords = {
        'Navsari, Amaravati': [20.9517, 77.7606],
        'Gadge Nagar, Amaravati': [20.9450, 77.7750],
        'VMV Road, Amaravati': [20.9380, 77.7680],
        'Rathi Nagar, Amaravati': [20.9550, 77.7820],
        'Amaravati, India': [20.9517, 77.7606]
    };
    const pos = coords[location] || [20.9517, 77.7606];
    setTimeout(() => {
        const map = L.map('detail-map', { zoomControl: false, attributionControl: false }).setView(pos, 15);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
        L.marker(pos).addTo(map).bindPopup('<b>' + esc(location) + '</b>').openPopup();
        setTimeout(() => map.invalidateSize(), 100);
    }, 200);
}

function startCarousel() {
    if (totalSlides <= 1) return;
    carouselInterval = setInterval(() => {
        currentSlide = (currentSlide + 1) % totalSlides;
        updateCarousel();
    }, 5000);
    const wrapper = document.getElementById('carouselWrapper');
    if (wrapper) {
        wrapper.addEventListener('mouseenter', () => clearInterval(carouselInterval));
        wrapper.addEventListener('mouseleave', () => {
            carouselInterval = setInterval(() => { currentSlide = (currentSlide + 1) % totalSlides; updateCarousel(); }, 5000);
        });
    }
}

function goToSlide(idx) { currentSlide = idx; updateCarousel(); }

function updateCarousel() {
    const track = document.getElementById('sliderTrack');
    const num = document.getElementById('currentSlideNum');
    const dots = document.querySelectorAll('.indicator-dot');
    if (track) track.style.transform = `translateX(-${currentSlide * 100}%)`;
    if (num) num.textContent = currentSlide + 1;
    dots.forEach((d, i) => {
        d.className = i === currentSlide
            ? "w-5 h-1.5 rounded-full bg-primary transition-all duration-300 indicator-dot"
            : "w-1.5 h-1.5 rounded-full bg-on-surface-variant/50 transition-all duration-300 indicator-dot";
    });
}

let descExpanded = false;
function toggleDesc() {
    const desc = document.getElementById('descContent');
    const arrow = document.getElementById('descArrow');
    const btn = document.querySelector('#toggleDescBtn span:first-child');
    descExpanded = !descExpanded;
    desc.classList.toggle('line-clamp-3', !descExpanded);
    arrow.textContent = descExpanded ? 'expand_less' : 'expand_more';
    btn.textContent = descExpanded ? 'Show less' : 'Read full description';
}

async function toggleFav() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { window.location.href = 'login.html'; return; }
    const id = new URLSearchParams(location.search).get('id');
    const { data, error } = await supabase.from('likes').select('id').eq('user_id', session.user.id).eq('property_id', id);
    if (error) { alert(error.message); return; }
    const result = data.length
        ? await supabase.from('likes').delete().eq('user_id', session.user.id).eq('property_id', id)
        : await supabase.from('likes').insert({user_id:session.user.id, property_id:id});
    if (result.error) { alert(result.error.message); return; }
    const icon = document.getElementById('favIcon');
    icon.textContent = data.length ? 'favorite_border' : 'favorite';
    icon.style.fontVariationSettings = data.length ? "'FILL' 0" : "'FILL' 1";
}

        let selectedPlan = null;

function openSubModal() { window.location.href = 'property.html?id=' + encodeURIComponent(new URLSearchParams(location.search).get('id')); }

        function shareProperty() {
    const url = window.location.href;
    const title = document.title;
    if (navigator.share) {
        navigator.share({ title: title, url: url }).catch(() => {});
    } else {
        navigator.clipboard.writeText(url).then(() => {
            const toast = document.createElement('div');
            toast.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#14b8a6;color:#04211c;padding:12px 24px;border-radius:12px;font-size:14px;font-weight:600;z-index:9999;box-shadow:0 8px 24px rgba(0,0,0,0.4);';
            toast.textContent = 'Link copied!';
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 2000);
        });
    }
}

loadProperty();
