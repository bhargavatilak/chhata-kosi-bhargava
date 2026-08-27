/* ============================================
   MEMBER PANEL - JavaScript
   ============================================ */

// ===== AUTH GUARD & DATA =====
let currentMember = null;
(function() {
    const isLoggedIn = sessionStorage.getItem('isLoggedIn');
    const userRole = sessionStorage.getItem('userRole');
    
    if (!isLoggedIn || userRole !== 'member') {
        window.location.href = 'login.html';
        return;
    }

    try {
        currentMember = JSON.parse(sessionStorage.getItem('currentMember'));
    } catch(e) {}
    
    if (!currentMember) {
        sessionStorage.clear();
        window.location.href = 'login.html';
    }
})();

// ===== LOADING OVERLAY =====
window.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('loadingOverlay');
    const wrapper = document.getElementById('adminWrapper');

    if (currentMember) {
        const firstName = currentMember.name.split(' ')[0];
        document.getElementById('welcomeLoadingName').textContent = `Welcome, ${firstName}`;
        document.getElementById('topbarName').textContent = firstName;
    }

    // Show loading for 2 seconds
    setTimeout(() => {
        overlay.classList.add('hidden');
        wrapper.classList.add('visible');
    }, 2000);

    // Initialize data
    initProfile();
    renderTrackRequests();
    renderEvents();
    renderTickets();
});

// ===== TOAST NOTIFICATION =====
function memberToast(message, type = 'success') {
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

        // Refresh data 
        if (target === 'track') renderTrackRequests();
        if (target === 'events') renderEvents();
        if (target === 'tickets') renderTickets();

        // Close sidebar on mobile
        document.getElementById('adminSidebar').classList.remove('open');
    });
});

document.getElementById('sidebarToggle').addEventListener('click', () => {
    document.getElementById('adminSidebar').classList.toggle('open');
});

// ===== LOGOUT =====
document.getElementById('memberLogout').addEventListener('click', () => {
    sessionStorage.clear();
    window.location.href = 'login.html';
});

// ===== PROFILE =====
function initProfile() {
    if (!currentMember) return;
    document.getElementById('profileName').textContent = currentMember.name;
    document.getElementById('profileId').textContent = currentMember.memberId;
    document.getElementById('profileMobile').textContent = currentMember.mobile;
    document.getElementById('profileEmail').textContent = currentMember.email;
            
    const aadharEl = document.getElementById('profileAadhar');
    if(aadharEl) {
        aadharEl.textContent = currentMember.aadhar;
        aadharEl.classList.add('no-copy');
        aadharEl.setAttribute('oncopy', 'return false');
        aadharEl.setAttribute('oncut', 'return false');
        aadharEl.setAttribute('oncontextmenu', 'return false');
        aadharEl.title = "Copying is disabled for security";
    }
            
    document.getElementById('profileDob').textContent = currentMember.dob;
    document.getElementById('profileAddress').textContent = `${currentMember.address}, ${currentMember.town} - ${currentMember.pincode}`;
    
    if (currentMember.photo) {
        document.getElementById('profilePhoto').src = currentMember.photo;
    }
}

// ===== MEMBER REQUEST =====
document.getElementById('requestForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const changeType = document.getElementById('reqChangeType').value;
    const proofType = document.getElementById('reqProofType').value;
    const newValue = document.getElementById('reqNewValue').value.trim();

    if (!changeType || !newValue) {
        return memberToast('Please fill all fields', 'error');
    }

    try {
        await fetch('/api/requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: 'REQ' + Date.now(),
                memberId: currentMember.memberId,
                memberName: currentMember.name,
                changeType,
                proofType,
                newValue,
                status: 'Pending',
                remark: '',
                date: new Date().toISOString()
            })
        });
        
        memberToast('Request submitted successfully!');
        document.getElementById('requestForm').reset();
        renderTrackRequests();
    } catch (error) {
        console.error(error);
        memberToast('Error submitting request', 'error');
    }
});

// ===== TRACK REQUEST =====
async function renderTrackRequests() {
    try {
        const response = await fetch('/api/requests');
        const requests = await response.json();
        const myRequests = requests.filter(r => r.memberId === currentMember.memberId).reverse();
        const tbody = document.getElementById('trackRequestsBody');
        
        if (myRequests.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-msg">No requests submitted yet</td></tr>';
            return;
        }
        
        tbody.innerHTML = myRequests.map(r => {
            let statusClass = 'status-pending';
            if (r.status === 'Completed') statusClass = 'status-completed';
            if (r.status === 'Rejected') statusClass = 'status-rejected';
            
            const dateStr = new Date(r.date).toLocaleDateString();
            return `<tr>
                <td>${r.id}</td>
                <td style="text-transform: capitalize;">${r.changeType}</td>
                <td>${r.newValue}</td>
                <td>${dateStr}</td>
                <td><span class="${statusClass}">${r.status}</span></td>
                <td>${r.remark || '-'}</td>
            </tr>`;
        }).join('');
    } catch (error) {
        console.error(error);
    }
}

// ===== EVENTS =====
async function renderEvents() {
    try {
        const [eventsRes, bookingsRes] = await Promise.all([
            fetch('/api/events'),
            fetch('/api/bookings')
        ]);
        const events = await eventsRes.json();
        const bookings = await bookingsRes.json();
        const container = document.getElementById('eventsContainer');
        
        // Filter out events I already booked - wait, don't filter them out now!
        const myBookedEventIds = bookings.filter(b => b.memberId === currentMember.memberId).map(b => b.eventId);

        if (events.length === 0) {
            container.innerHTML = '<div class="admin-card"><p class="empty-msg" style="padding: 20px;">No events available.</p></div>';
            return;
        }

        container.innerHTML = events.map(ev => {
            const isPaid = ev.paymentType === 'Paid';
            const priceHtml = isPaid ? `<div class="event-price">₹${ev.amount}</div>` : `<div class="event-price free">Free</div>`;
            const isBooked = myBookedEventIds.includes(ev.id);
            
            let actionHtml = '';
            if (isBooked) {
                actionHtml = `<button class="btn-admin" style="width: 100%; margin-top: 10px; background: #999; cursor: not-allowed;" disabled>Already Booked</button>`;
            } else {
                actionHtml = `<button class="btn-admin" style="width: 100%; margin-top: 10px;" onclick="openBookingModal('${ev.id}')">Book Tickets</button>`;
            }

            return `
            <div class="admin-card" style="margin-bottom: 20px; padding: 0;">
                <div class="event-card" style="border: none; margin: 0;">
                    <div class="event-info">
                        <h4>${ev.name} <span style="font-size: 0.8rem; background: #eee; padding: 2px 8px; border-radius: 12px; margin-left: 10px;">${ev.category}</span></h4>
                        <p><i class="fas fa-calendar"></i> ${ev.date} at ${ev.time}</p>
                        <p><i class="fas fa-map-marker-alt"></i> ${ev.place}</p>
                        ${ev.deadline ? `<p><i class="fas fa-clock"></i> Deadline: ${ev.deadline}</p>` : ''}
                    </div>
                    <div class="event-action">
                        ${priceHtml}
                        ${actionHtml}
                    </div>
                </div>
            </div>
            `;
        }).join('');
    } catch (error) {
        console.error(error);
    }
}

window.togglePaymentProof = function() {
    const method = document.getElementById('bookPaymentMethod').value;
    const proofContainer = document.getElementById('paymentProofContainer');
    if (method === 'Online') {
        proofContainer.style.display = 'block';
    } else {
        proofContainer.style.display = 'none';
    }
};

window.openBookingModal = async function(eventId) {
    try {
        const res = await fetch('/api/events');
        const events = await res.json();
        const ev = events.find(e => e.id === eventId);
        if (!ev) return;

        document.getElementById('bookEventId').value = ev.id;
        document.getElementById('bookEventName').textContent = ev.name;
        document.getElementById('bookEventDetails').textContent = `${ev.date} | ${ev.time} | ${ev.place}`;
        
        const priceInput = document.getElementById('bookTicketPrice');
        const paymentMethodContainer = document.getElementById('paymentMethodContainer');
        const qrDisplay = document.getElementById('eventQrDisplay');
        const upiDisplay = document.getElementById('eventUpiDisplay');
        
        if (ev.paymentType === 'Paid') {
            priceInput.value = ev.amount;
            paymentMethodContainer.style.display = 'block';
            if (ev.qrCode) {
                qrDisplay.src = ev.qrCode;
                qrDisplay.style.display = 'inline-block';
            } else {
                qrDisplay.style.display = 'none';
            }
            if (ev.upiId) {
                upiDisplay.textContent = 'UPI: ' + ev.upiId;
            } else {
                upiDisplay.textContent = '';
            }
            document.getElementById('bookPaymentMethod').value = 'Online';
            togglePaymentProof();
        } else {
            priceInput.value = '0';
            paymentMethodContainer.style.display = 'none';
            document.getElementById('paymentProofContainer').style.display = 'none';
        }
        
        document.getElementById('bookTicketCount').value = 1;
        document.getElementById('bookTxnId').value = '';
        document.getElementById('bookProofImg').value = '';
        calculateTotal();
        
        document.getElementById('bookingModal').classList.add('active');
    } catch (err) {
        memberToast('Error loading event details', 'error');
    }
};

window.closeBookingModal = function() {
    document.getElementById('bookingModal').classList.remove('active');
};

window.calculateTotal = function() {
    const count = parseInt(document.getElementById('bookTicketCount').value) || 1;
    const price = parseFloat(document.getElementById('bookTicketPrice').value) || 0;
    const total = count * price;
    document.getElementById('bookTotalAmount').textContent = `₹${total}`;
};

window.processBooking = async function() {
    const eventId = document.getElementById('bookEventId').value;
    const count = parseInt(document.getElementById('bookTicketCount').value) || 1;
    const price = parseFloat(document.getElementById('bookTicketPrice').value) || 0;
    const total = count * price;
    const method = document.getElementById('bookPaymentMethod').value;
    
    try {
        const res = await fetch('/api/events');
        const events = await res.json();
        const ev = events.find(e => e.id === eventId);
        if (!ev) return;

        if (count < 1) {
            memberToast('Please select at least 1 ticket.', 'error');
            return;
        }

        const isPaid = ev.paymentType === 'Paid';
        let transactionId = '';
        let paymentProof = '';
        
        if (isPaid && method === 'Online') {
            transactionId = document.getElementById('bookTxnId').value.trim();
            const proofFile = document.getElementById('bookProofImg').files[0];
            
            if (!transactionId && !proofFile) {
                memberToast('Please provide a Transaction ID or upload a screenshot.', 'error');
                return;
            }
            
            if (proofFile) {
                const reader = new FileReader();
                reader.readAsDataURL(proofFile);
                await new Promise(resolve => reader.onload = () => {
                    paymentProof = reader.result;
                    resolve();
                });
            }
        }

        const completeBooking = async (paymentMethod, paymentStatus) => {
            let pnr = '-';
            if (ev.category === 'Tour') {
                pnr = 'PNR' + Math.floor(100000 + Math.random() * 900000);
            }

            const bookingData = {
                id: 'BKG' + Date.now(),
                eventId: ev.id,
                eventName: ev.name,
                memberId: currentMember.memberId,
                memberName: currentMember.name,
                bookingDate: new Date().toISOString().split('T')[0],
                tickets: count,
                amount: total,
                paymentMethod: paymentMethod,
                paymentStatus: paymentStatus,
                pnr: pnr,
                transactionId: transactionId,
                paymentProof: paymentProof
            };

            const bookRes = await fetch('/api/bookings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bookingData)
            });

            if (bookRes.ok) {
                closeBookingModal();
                renderEvents();
                renderTickets();
            } else {
                memberToast('Error saving booking.', 'error');
            }
        };
        
        if (isPaid && method === 'Online') {
            await completeBooking('Online (QR)', 'Pending Verification');
            memberToast('Booking submitted! Waiting for Admin verification.', 'success');
        } else if (isPaid && method === 'Cash') {
            await completeBooking('Cash', 'Pending Cash');
            memberToast('Booking submitted for Cash payment!', 'success');
        } else {
            await completeBooking('Free', 'Confirmed');
            memberToast('Free tickets booked successfully!', 'success');
        }
    } catch (err) {
        memberToast('Server error while processing booking', 'error');
    }
};

window.handleResetPassword = async function(event) {
    event.preventDefault();
    const oldPass = document.getElementById('resetOldPass').value;
    const newPass = document.getElementById('resetNewPass').value;
    const confirmPass = document.getElementById('resetConfirmPass').value;

    if (newPass !== confirmPass) {
        memberToast('New passwords do not match!', 'error');
        return;
    }

    try {
        const res = await fetch('/api/reset-password', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                id: currentMember.memberId, 
                oldPassword: oldPass, 
                newPassword: newPass 
            })
        });

        const data = await res.json();
        if (res.ok && data.success) {
            memberToast('Password updated successfully!', 'success');
            document.getElementById('resetPasswordForm').reset();
        } else {
            memberToast(data.error || 'Failed to reset password.', 'error');
        }
    } catch (err) {
        memberToast('Server error.', 'error');
    }
};

// ===== VEHICLE RESERVE =====
window.searchPnr = async function() {
    const pnr = document.getElementById('vehPnrInput').value.trim();
    if(!pnr) return memberToast('Please enter a PNR number', 'error');

    try {
        const [bookingsRes, vehiclesRes] = await Promise.all([
            fetch('/api/bookings'),
            fetch('/api/vehicles')
        ]);
        const bookings = await bookingsRes.json();
        const vehicles = await vehiclesRes.json();
        
        const booking = bookings.find(b => b.pnr === pnr && b.memberId === currentMember.memberId);

        if(!booking) {
            return memberToast('Valid PNR not found for your account.', 'error');
        }

        // Check if vehicle already reserved for this PNR
        if(vehicles.find(v => v.pnr === pnr)) {
            return memberToast('Vehicle already reserved for this PNR.', 'error');
        }

        document.getElementById('vehEventName').textContent = booking.eventName;
        document.getElementById('vehTicketCount').textContent = booking.tickets;
        document.getElementById('vehHiddenPnr').value = booking.pnr;
        document.getElementById('vehHiddenEvent').value = booking.eventName;

        const container = document.getElementById('passengerNamesContainer');
        let html = '<h5 style="margin-bottom:10px; color:#333;">Enter Passenger Names</h5>';
        for(let i = 1; i <= booking.tickets; i++) {
            html += `
            <div class="form-field" style="margin-bottom: 10px;">
                <input type="text" id="passName_${i}" placeholder="Passenger ${i} Full Name" required>
            </div>
            `;
        }
        container.innerHTML = html;

        document.getElementById('vehicleForm').style.display = 'block';
    } catch (error) {
        console.error(error);
        memberToast('Error searching PNR', 'error');
    }
};

document.getElementById('vehicleForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pnr = document.getElementById('vehHiddenPnr').value;
    const eventName = document.getElementById('vehHiddenEvent').value;
    const count = parseInt(document.getElementById('vehTicketCount').textContent);
    
    let passengerNames = [];
    for(let i=1; i<=count; i++) {
        const name = document.getElementById(`passName_${i}`).value.trim();
        if(!name) return memberToast(`Please enter name for Passenger ${i}`, 'error');
        passengerNames.push(name);
    }

    try {
        await fetch('/api/vehicles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: 'RES' + Date.now(),
                memberId: currentMember.memberId,
                memberName: currentMember.name,
                pnr: pnr,
                eventName: eventName,
                passengers: count,
                passengerNames: passengerNames.join(', '),
                status: 'Pending'
            })
        });
        
        memberToast('Vehicle reservation submitted!');
        document.getElementById('vehicleForm').style.display = 'none';
        document.getElementById('vehPnrInput').value = '';
        renderTickets();
    } catch (error) {
        console.error(error);
        memberToast('Error submitting reservation', 'error');
    }
});

// ===== TICKETS =====
async function renderTickets() {
    try {
        const [bookingsRes, vehiclesRes] = await Promise.all([
            fetch('/api/bookings'),
            fetch('/api/vehicles')
        ]);
        const bookings = await bookingsRes.json();
        const vehicles = await vehiclesRes.json();
        
        // Event Bookings
        const myBookings = bookings.filter(b => b.memberId === currentMember.memberId).reverse();
        const evtBody = document.getElementById('ticketsEventBody');
        
        if (myBookings.length === 0) {
            evtBody.innerHTML = '<tr><td colspan="6" class="empty-msg">No events booked</td></tr>';
        } else {
            evtBody.innerHTML = myBookings.map(b => {
                let statClass = 'status-pending';
                if (b.paymentStatus.includes('Confirmed') || b.paymentStatus.includes('Paid')) {
                    statClass = 'status-completed';
                }
                const pnrHtml = b.pnr && b.pnr !== '-' ? `<br><small style="color:#7b1a1a; font-weight:bold;">${b.pnr}</small>` : '';
                return `<tr>
                    <td>${b.id}</td>
                    <td>${b.eventName}</td>
                    <td>${b.bookingDate}</td>
                    <td>${b.tickets || 1}</td>
                    <td>${b.amount ? '₹'+b.amount : 'Free'}</td>
                    <td><span class="${statClass}">${b.paymentStatus}</span>${pnrHtml}</td>
                </tr>`;
            }).join('');
        }

        // Vehicle Reservations
        const myVehicles = vehicles.filter(v => v.memberId === currentMember.memberId).reverse();
        const vehBody = document.getElementById('ticketsVehicleBody');

        if (myVehicles.length === 0) {
            vehBody.innerHTML = '<tr><td colspan="5" class="empty-msg">No vehicle reservations</td></tr>';
        } else {
            vehBody.innerHTML = myVehicles.map(v => {
                let statClass = 'status-pending';
                if (v.status === 'Approved') statClass = 'status-completed';
                if (v.status === 'Rejected') statClass = 'status-rejected';
                
                return `<tr>
                    <td>${v.id}</td>
                    <td>${v.pnr}</td>
                    <td>${v.eventName}</td>
                    <td><div style="max-width: 200px; font-size:0.85rem; line-height: 1.3;">${v.passengers} Ticket(s)<br><small style="color:#666;">${v.passengerNames}</small></div></td>
                    <td><span class="${statClass}">${v.status}</span></td>
                </tr>`;
            }).join('');
        }
    } catch (error) {
        console.error(error);
    }
}

// ===== SLOTS & APPOINTMENTS =====
async function fetchAvailableSlots() {
    try {
        const res = await fetch('/api/slots');
        const slots = await res.json();
        const select = document.getElementById('availableSlots');
        
        if (slots.length === 0) {
            select.innerHTML = '<option value="" disabled selected>No slots available right now</option>';
            return;
        }

        select.innerHTML = '<option value="" disabled selected>Select a Date & Time</option>' + 
            slots.map(s => `<option value="${s.id}" data-date="${s.date}" data-time="${s.time}">${s.date} at ${s.time}</option>`).join('');
    } catch (err) {
        console.error('Error fetching slots:', err);
    }
}

window.bookSlot = async function(e) {
    e.preventDefault();
    const select = document.getElementById('availableSlots');
    const slotId = select.value;
    if (!slotId) {
        memberToast('Please select a slot', 'error');
        return;
    }
    const option = select.options[select.selectedIndex];
    const date = option.getAttribute('data-date');
    const time = option.getAttribute('data-time');

    try {
        const res = await fetch('/api/appointments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: 'APP' + Date.now(),
                memberId: currentMember.memberId,
                memberName: currentMember.name,
                slotId,
                date,
                time
            })
        });
        if (res.ok) {
            memberToast('Appointment Booked Successfully!');
            fetchAvailableSlots();
        } else {
            memberToast('Failed to book appointment', 'error');
        }
    } catch (err) {
        memberToast('Server error', 'error');
    }
};

// Add to DOMContentLoaded to initialize
window.addEventListener('DOMContentLoaded', () => {
    fetchAvailableSlots();
});
