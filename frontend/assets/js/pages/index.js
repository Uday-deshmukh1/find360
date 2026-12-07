function openWaitlistModal(service) {
document.getElementById('modalTitle').innerText = 'Get Launch Alert: ' + service;
document.getElementById('waitlistModal').classList.remove('hidden');
    }
    function closeWaitlistModal() {
document.getElementById('waitlistModal').classList.add('hidden');
    }
