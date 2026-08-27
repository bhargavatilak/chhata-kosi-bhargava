/* ============================================
   ADMIN PANEL - JavaScript
   ============================================ */

const API_BASE = '/api';

// ===== AUTH GUARD =====
(function() {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userRole = sessionStorage.getItem('userRole');
    if (!isLoggedIn || userRole !== 'admin') {
        window.location.href = 'login.html';
    }
})();

// ===== LOADING OVERLAY =====
window.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('loadingOverlay');
    const wrapper = document.getElementById('adminWrapper');

    // Show loading for 2 seconds
    setTimeout(() => {
        overlay.classList.add('hidden');
        wrapper.classList.add('visible');
    }, 2000);

    // Initialize all data
    initDashboard();
    renderMembers();
    renderRequests();
    renderEvents();
    renderBookings();
});

// ===== TOAST NOTIFICATION =====
function adminToast(message, type = 'success') {
    const existing = document.querySelector('.admin-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `admin-toast ${type}`;
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    toast.innerHTML = `<i class="fas ${icon}"></i><span>${message}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

// ===== SIDEBAR NAVIGATION =====
const menuItems = document.querySelectorAll('.sidebar-menu-item');
const sections = document.querySelectorAll('.admin-section');

menuItems.forEach(item => {
    item.addEventListener('click', () => {
        const target = item.getAttribute('data-section');

        // Update active menu
        menuItems.forEach(m => m.classList.remove('active'));
        item.classList.add('active');

        // Show target section
        sections.forEach(s => s.classList.remove('active'));
        document.getElementById('section-' + target).classList.add('active');

        // Refresh data when switching sections
        if (target === 'dashboard') initDashboard();
        if (target === 'members') renderMembers();
        if (target === 'requests') renderRequests();
        if (target === 'events') renderEvents();
        if (target === 'bookings') renderBookings();

        // Close sidebar on mobile
        document.getElementById('adminSidebar').classList.remove('open');
    });
});

// ===== SIDEBAR TOGGLE (Mobile) =====
document.getElementById('sidebarToggle').addEventListener('click', () => {
    document.getElementById('adminSidebar').classList.toggle('open');
});

// Close sidebar when clicking outside on mobile
document.addEventListener('click', (e) => {
    const sidebar = document.getElementById('adminSidebar');
    const toggle = document.getElementById('sidebarToggle');
    if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !toggle.contains(e.target)) {
        sidebar.classList.remove('open');
    }
});

// ===== LOGOUT =====
document.getElementById('adminLogout').addEventListener('click', () => {
    sessionStorage.clear();
    window.location.href = 'login.html';
});

// ===== DASHBOARD =====
async function initDashboard() {
    try {
        const [membersRes, requestsRes, eventsRes, bookingsRes] = await Promise.all([
            fetch(`${API_BASE}/members`),
            fetch(`${API_BASE}/requests`),
            fetch(`${API_BASE}/events`),
            fetch(`${API_BASE}/bookings`)
        ]);

        const members = await membersRes.json();
        const requests = await requestsRes.json();
        const events = await eventsRes.json();
        const bookings = await bookingsRes.json();

        document.getElementById('statMembers').textContent = members.length;
        document.getElementById('statRequests').textContent = requests.filter(r => r.status === 'Pending').length;
        document.getElementById('statEvents').textContent = events.length;
        document.getElementById('statBookings').textContent = bookings.length;

        renderRecentMembers(members);
    } catch (err) {
        console.error('Failed to init dashboard:', err);
    }
}

function renderRecentMembers(members) {
    const tbody = document.getElementById('recentMembersBody');

    if (members.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-msg">No members enrolled yet</td></tr>';
        return;
    }

    const recent = members.slice(-5).reverse();
    tbody.innerHTML = recent.map(m => `
        <tr>
            <td>${m.id || m.memberId}</td>
            <td>${m.name}</td>
            <td>${m.mobile}</td>
            <td>${m.email}</td>
            <td>${m.gender || '-'}</td>
        </tr>
    `).join('');
}

// ===== ENROLL MEMBER =====
document.getElementById('enrollForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('enrollName').value.trim();
    const mobile = document.getElementById('enrollMobile').value.trim();
    const aadhar = document.getElementById('enrollAadhar').value.trim();
    const email = document.getElementById('enrollEmail').value.trim();
    const password = document.getElementById('enrollPassword').value;
    const confirmPassword = document.getElementById('enrollConfirmPassword').value;
    const gender = document.getElementById('enrollGender').value;
    const dob = document.getElementById('enrollDob').value;
    const pincode = document.getElementById('enrollPincode').value.trim();
    const town = document.getElementById('enrollTown').value.trim();
    const address = document.getElementById('enrollAddress').value.trim();

    // Validations
    if (!name || !mobile || !aadhar || !email || !password || !dob) {
        adminToast('Please fill all required fields', 'error');
        return;
    }

    if (password !== confirmPassword) {
        adminToast('Passwords do not match!', 'error');
        return;
    }

    if (mobile.length < 10) {
        adminToast('Mobile number must be at least 10 digits', 'error');
        return;
    }

    if (aadhar.length < 12) {
        adminToast('Aadhar number must be 12 digits', 'error');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/members`);
        const members = await res.json();

        // Check for duplicate email or mobile
        if (members.find(m => m.email === email)) {
            adminToast('A member with this email already exists!', 'error');
            return;
        }
        if (members.find(m => m.mobile === mobile)) {
            adminToast('A member with this mobile already exists!', 'error');
            return;
        }

        const member = {
            id: 'CKB' + Date.now(),
            name,
            mobile,
            aadhar,
            email,
            password,
            gender,
            dob,
            pincode,
            town,
            address,
            photo: ''
        };

        // Handle photo
        const photoInput = document.getElementById('enrollPhoto');
        if (photoInput.files && photoInput.files[0]) {
            const reader = new FileReader();
            reader.onload = async function(event) {
                member.photo = event.target.result;
                await submitMember(member);
            };
            reader.readAsDataURL(photoInput.files[0]);
        } else {
            await submitMember(member);
        }
    } catch (err) {
        console.error('Error fetching members:', err);
    }
});

async function submitMember(member) {
    try {
        const res = await fetch(`${API_BASE}/members`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(member)
        });
        if (res.ok) {
            // === EMAILJS INTEGRATION ===
            try {
                await emailjs.send(
                    "service_e96hsdr", 
                    "template_aogjnzo", 
                    {
                        to_email: member.email,
                        to_name: member.name,
                        password: member.password
                    },
                    "o-xrmc9JoGoL-5GW2"
                );
                adminToast('Member enrolled and Email sent successfully!');
            } catch (emailErr) {
                console.error('Email failed:', emailErr);
                adminToast('Member enrolled, but email failed. Check console for details.', 'error');
            }

            document.getElementById('enrollForm').reset();
            initDashboard();
            renderMembers();
        } else {
            adminToast('Failed to enroll member', 'error');
        }
    } catch (err) {
        console.error('Error submitting member:', err);
    }
}

// ===== RENDER MEMBERS TABLE =====
async function renderMembers() {
    try {
        const res = await fetch(`${API_BASE}/members`);
        const members = await res.json();
        const tbody = document.getElementById('membersTableBody');

        if (members.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-msg">No members enrolled yet</td></tr>';
            return;
        }

        tbody.innerHTML = members.map(m => `
            <tr>
                <td>${m.id}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <img src="${m.photo || 'https://ui-avatars.com/api/?name='+m.name}" alt="" style="width:30px; height:30px; border-radius:50%; object-fit:cover;">
                        ${m.name}
                    </div>
                </td>
                <td>${m.mobile}</td>
                <td>${m.email}</td>
                <td>${m.gender}</td>
                <td>
                    <button class="btn-approve" onclick="openEditMemberModal('${m.id}')" title="Edit Member"><i class="fas fa-edit"></i></button>
                    <button class="btn-reject" onclick="deleteMember('${m.id}')" title="Delete Member"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');

        window._currentMembersCache = members;
    } catch (err) {
        console.error('Error fetching members:', err);
    }
}

async function deleteMember(id) {
    if (!confirm('Are you sure you want to delete this member?')) return;
    try {
        const res = await fetch(`${API_BASE}/members/${id}`, {
            method: 'DELETE'
        });
        if (res.ok) {
            adminToast('Member deleted successfully!');
            renderMembers();
            initDashboard();
        } else {
            adminToast('Failed to delete member', 'error');
        }
    } catch (err) {
        console.error('Error deleting member:', err);
    }
}

// ===== RENDER MEMBER REQUESTS =====
async function renderRequests() {
    try {
        const res = await fetch(`${API_BASE}/requests`);
        const requests = await res.json();
        const tbody = document.getElementById('requestsTableBody');

        if (requests.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="empty-msg">No member requests yet</td></tr>';
            return;
        }

        tbody.innerHTML = requests.map(r => {
            let actionsHtml = '';
            if (r.status === 'Pending') {
                actionsHtml = `
                    <button class="btn-approve" onclick="approveRequest('${r.id}')">Approve</button>
                    <button class="btn-reject" onclick="rejectRequest('${r.id}')">Reject</button>
                `;
            } else {
                actionsHtml = `<span class="status-completed">Completed</span>`;
            }

            let statusClass = '';
            if (r.status === 'Completed') statusClass = 'status-completed';
            else if (r.status === 'Rejected') statusClass = 'status-rejected';
            else statusClass = 'status-pending';

            return `
                <tr>
                    <td>${r.id || r.referenceId}</td>
                    <td>${r.memberName || r.memberId}</td>
                    <td>${r.changeType}</td>
                    <td>${r.newValue}</td>
                    <td>${r.proofType || '-'}</td>
                    <td><span class="${statusClass}">${r.status}</span></td>
                    <td>${r.remark || '-'}</td>
                    <td>${actionsHtml}</td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        console.error('Error fetching requests:', err);
    }
}

async function approveRequest(id) {
    const remark = prompt('Enter remark (optional):', 'Request Approved');
    if (remark === null) return;

    try {
        const res = await fetch(`${API_BASE}/requests/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Completed', remark: remark || 'Request Approved' })
        });
        if (res.ok) {
            adminToast('Request approved successfully!');
            renderRequests();
            initDashboard();
        } else {
            adminToast('Failed to approve request', 'error');
        }
    } catch (err) {
        console.error('Error approving request:', err);
    }
}

async function rejectRequest(id) {
    const remark = prompt('Enter rejection reason:', 'No valid id');
    if (remark === null) return;

    try {
        const res = await fetch(`${API_BASE}/requests/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Rejected', remark: remark || 'Rejected' })
        });
        if (res.ok) {
            adminToast('Request rejected!');
            renderRequests();
            initDashboard();
        } else {
            adminToast('Failed to reject request', 'error');
        }
    } catch (err) {
        console.error('Error rejecting request:', err);
    }
}

// ===== EVENT PAYMENT TYPE TOGGLE =====
document.getElementById('eventPaymentType').addEventListener('change', (e) => {
    const paidRow = document.getElementById('paidAmountRow');
    paidRow.style.display = e.target.value === 'Paid' ? 'grid' : 'none';
});

// ===== CREATE EVENT =====
document.getElementById('eventForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('eventName').value.trim();
    const category = document.getElementById('eventCategory').value;
    const date = document.getElementById('eventDate').value;
    const time = document.getElementById('eventTime').value;
    const place = document.getElementById('eventPlace').value.trim();
    const deadline = document.getElementById('eventDeadline').value;
    const seats = document.getElementById('eventSeats').value;
    const paymentType = document.getElementById('eventPaymentType').value;
    const amount = document.getElementById('eventAmount').value;

    if (!name || !category || !date || !time || !place) {
        adminToast('Please fill all required event fields', 'error');
        return;
    }

    if (paymentType === 'Paid' && (!amount || amount <= 0)) {
        adminToast('Please enter a valid amount for paid event', 'error');
        return;
    }

    const event = {
        id: 'EVT' + Date.now(),
        name,
        category,
        date,
        time,
        place,
        deadline,
        seats: seats || 'Unlimited',
        paymentType,
        amount: paymentType === 'Paid' ? amount : '0',
        createdAt: new Date().toISOString()
    };

    try {
        const res = await fetch(`${API_BASE}/events`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(event)
        });
        if (res.ok) {
            adminToast('Event created successfully!');
            document.getElementById('eventForm').reset();
            document.getElementById('paidAmountRow').style.display = 'none';
            renderEvents();
            initDashboard();
        } else {
            adminToast('Failed to create event', 'error');
        }
    } catch (err) {
        console.error('Error creating event:', err);
    }
});

// ===== RENDER EVENTS TABLE =====
async function renderEvents() {
    try {
        const res = await fetch(`${API_BASE}/events`);
        const events = await res.json();
        const tbody = document.getElementById('eventsTableBody');

        if (events.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-msg">No events created yet</td></tr>';
            return;
        }

        tbody.innerHTML = events.map(ev => `
            <tr>
                <td>${ev.name}</td>
                <td>${ev.category}</td>
                <td>${ev.date}</td>
                <td>${ev.time}</td>
                <td>${ev.paymentType === 'Paid' ? '₹' + ev.amount : 'Free'}</td>
                <td><button class="btn-delete" onclick="deleteEvent('${ev.id}')">Delete</button></td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Error fetching events:', err);
    }
}

async function deleteEvent(id) {
    if (!confirm('Are you sure you want to delete this event?')) return;
    try {
        const res = await fetch(`${API_BASE}/events/${id}`, {
            method: 'DELETE'
        });
        if (res.ok) {
            adminToast('Event deleted successfully!');
            renderEvents();
            initDashboard();
        } else {
            adminToast('Failed to delete event', 'error');
        }
    } catch (err) {
        console.error('Error deleting event:', err);
    }
}

// ===== RENDER BOOKINGS TABLE =====
async function renderBookings() {
    try {
        const response = await fetch('/api/bookings');
        const bookings = await response.json();
        const tbody = document.getElementById('bookingsTableBody');

        if (bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" class="empty-msg">No bookings yet</td></tr>';
            return;
        }

        tbody.innerHTML = bookings.map(b => {
            let statClass = 'status-pending';
            if (b.paymentStatus.includes('Confirmed') || b.paymentStatus.includes('Paid')) {
                statClass = 'status-completed';
            }
            
            const pnrHtml = b.pnr && b.pnr !== '-' ? `<br><small style="color:#7b1a1a; font-weight:bold;">${b.pnr}</small>` : '';
            
            let proofHtml = '-';
            if (b.transactionId || b.paymentProof) {
                proofHtml = `<div style="font-size:0.8rem;">`;
                if (b.transactionId) proofHtml += `<strong>Txn:</strong> ${b.transactionId}<br>`;
                if (b.paymentProof) proofHtml += `<button onclick="openProofModal('${b.id}')" style="background:none; border:none; color:blue; text-decoration:underline; cursor:pointer;">View Image</button>`;
                proofHtml += `</div>`;
            }

            let actionHtml = `<button class="btn-reject" onclick="deleteBooking('${b.id}')" title="Delete Booking"><i class="fas fa-trash"></i></button>`;
            if (b.paymentStatus.includes('Pending')) {
                actionHtml = `<button class="btn-approve" style="margin-bottom:5px;" onclick="verifyBooking('${b.id}')" title="Verify Payment"><i class="fas fa-check"></i></button><br>` + actionHtml;
            }

            return `
            <tr>
                <td>${b.id}</td>
                <td>${b.eventName}</td>
                <td>${b.memberName}</td>
                <td>${b.tickets || 1}</td>
                <td>${b.amount ? '₹' + b.amount : 'Free'}</td>
                <td>${b.paymentMethod || 'Free'}</td>
                <td><span class="${statClass}">${b.paymentStatus}</span>${pnrHtml}</td>
                <td>${proofHtml}</td>
                <td>${actionHtml}</td>
            </tr>
        `}).join('');
        
        // Cache bookings for proof modal lookup
        window._currentBookingsCache = bookings;
    } catch (error) {
        console.error(error);
        adminToast('Failed to load bookings', 'error');
    }
}

window.openProofModal = function(id) {
    const b = window._currentBookingsCache.find(x => x.id === id);
    if (b && b.paymentProof) {
        document.getElementById('proofImageDisplay').src = b.paymentProof;
        document.getElementById('proofModal').classList.add('active');
    }
};

window.closeProofModal = function() {
    document.getElementById('proofModal').classList.remove('active');
};

window.verifyBooking = async function(id) {
    if (confirm('Mark this payment as Verified?')) {
        try {
            await fetch(`/api/bookings/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ paymentStatus: 'Confirmed' })
            });
            adminToast('Booking verified successfully!');
            renderBookings();
            initDashboard();
        } catch (error) {
            console.error(error);
            adminToast('Error verifying booking', 'error');
        }
    }
};

window.deleteBooking = async function(id) {
    if (confirm('Are you sure you want to delete this booking?')) {
        try {
            const res = await fetch(`${API_BASE}/bookings/${id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                adminToast('Booking deleted successfully');
                renderBookings();
                initDashboard();
            } else {
                adminToast('Failed to delete booking', 'error');
            }
        } catch (err) {
            console.error('Error deleting booking:', err);
        }
    }
};
// ===== EDIT MEMBER LOGIC =====
window.openEditMemberModal = function(id) {
    const m = window._currentMembersCache.find(x => x.id === id);
    if (!m) return;
    document.getElementById('editMemberId').value = m.id;
    document.getElementById('editMemberName').value = m.name;
    document.getElementById('editMemberMobile').value = m.mobile;
    document.getElementById('editMemberAadhar').value = m.aadhar;
    document.getElementById('editMemberEmail').value = m.email;
    document.getElementById('editMemberDob').value = m.dob || '';
    document.getElementById('editMemberPincode').value = m.pincode || '';
    document.getElementById('editMemberTown').value = m.town || '';
    document.getElementById('editMemberAddress').value = m.address || '';
    document.getElementById('editMemberModal').classList.add('active');
};

window.closeEditMemberModal = function() {
    document.getElementById('editMemberModal').classList.remove('active');
};

window.saveEditMember = async function(e) {
    e.preventDefault();
    const id = document.getElementById('editMemberId').value;
    const body = {
        name: document.getElementById('editMemberName').value,
        mobile: document.getElementById('editMemberMobile').value,
        aadhar: document.getElementById('editMemberAadhar').value,
        email: document.getElementById('editMemberEmail').value,
        dob: document.getElementById('editMemberDob').value,
        pincode: document.getElementById('editMemberPincode').value,
        town: document.getElementById('editMemberTown').value,
        address: document.getElementById('editMemberAddress').value
    };
    try {
        const res = await fetch(`/api/members/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        if (res.ok) {
            adminToast('Member updated successfully!');
            closeEditMemberModal();
            renderMembers();
        } else {
            adminToast('Failed to update member', 'error');
        }
    } catch (err) {
        adminToast('Server error', 'error');
    }
};

// ===== APPOINTMENTS LOGIC =====
window.createSlot = async function(e) {
    e.preventDefault();
    const date = document.getElementById('slotDate').value;
    const time = document.getElementById('slotTime').value;
    try {
        const res = await fetch('/api/slots', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'SLT'+Date.now(), date, time })
        });
        if (res.ok) {
            adminToast('Slot added!');
            renderAppointments();
        }
    } catch (err) {
        adminToast('Server error', 'error');
    }
};

window.renderAppointments = async function() {
    try {
        // Fetch booked appointments
        const resApps = await fetch('/api/appointments');
        const apps = await resApps.json();
        const tbodyApps = document.getElementById('appointmentsTableBody');
        if (!apps.length) {
            tbodyApps.innerHTML = '<tr><td colspan="5" class="empty-msg">No appointments yet</td></tr>';
        } else {
            tbodyApps.innerHTML = apps.map(a => `
                <tr>
                    <td>${a.id}</td>
                    <td>${a.memberName}</td>
                    <td>${a.date}</td>
                    <td>${a.time}</td>
                    <td><span class="status-completed">Booked</span></td>
                </tr>
            `).join('');
        }

        // Fetch available slots
        const resSlots = await fetch('/api/slots');
        const slots = await resSlots.json();
        const tbodySlots = document.getElementById('availableSlotsTableBody');
        if (!slots.length) {
            tbodySlots.innerHTML = '<tr><td colspan="4" class="empty-msg">No open slots available</td></tr>';
        } else {
            tbodySlots.innerHTML = slots.map(s => `
                <tr>
                    <td>${s.id}</td>
                    <td>${s.date}</td>
                    <td>${s.time}</td>
                    <td><button class="btn-reject" onclick="deleteSlot('${s.id}')"><i class="fas fa-trash"></i></button></td>
                </tr>
            `).join('');
        }
    } catch (err) {}
};

window.deleteSlot = async function(id) {
    if(!confirm('Delete this available slot?')) return;
    try {
        const res = await fetch(`/api/slots/${id}`, { method: 'DELETE' });
        if(res.ok) {
            adminToast('Slot deleted');
            renderAppointments();
        }
    } catch(err) {}
};

// ===== VEHICLES LOGIC =====
window.renderVehicles = async function() {
    try {
        const res = await fetch('/api/vehicles');
        const vehs = await res.json();
        const tbody = document.getElementById('vehiclesTableBody');
        if (!vehs.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-msg">No vehicle reservations</td></tr>';
            return;
        }
        tbody.innerHTML = vehs.map(v => `
            <tr>
                <td>${v.id}</td>
                <td>${v.memberName}</td>
                <td>${v.eventName}<br><small>${v.pnr}</small></td>
                <td>${v.passengers}<br><small>${v.passengerNames}</small></td>
                <td><span class="${v.status==='Approved'?'status-completed':(v.status==='Rejected'?'status-rejected':'status-pending')}">${v.status}</span></td>
                <td>
                    ${v.status==='Pending' ? `
                    <button class="btn-approve" onclick="updateVehicleStatus('${v.id}', 'Approved')"><i class="fas fa-check"></i></button>
                    <button class="btn-reject" onclick="updateVehicleStatus('${v.id}', 'Rejected')"><i class="fas fa-times"></i></button>
                    ` : '-'}
                </td>
            </tr>
        `).join('');
    } catch (err) {}
};

window.updateVehicleStatus = async function(id, status) {
    try {
        const res = await fetch(`/api/vehicles/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        if (res.ok) {
            adminToast(`Vehicle ${status}!`);
            renderVehicles();
        }
    } catch (err) {}
};

// Add to section switching init logic if needed
document.querySelectorAll('.sidebar-menu-item').forEach(item => {
    item.addEventListener('click', () => {
        const section = item.getAttribute('data-section');
        if (section === 'appointments') renderAppointments();
        if (section === 'vehicles') renderVehicles();
    });
});
