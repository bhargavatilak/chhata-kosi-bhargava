/* ===================================================
   Chhata Kosi Bhargava - JavaScript
   =================================================== */

// ===== NAVBAR SCROLL EFFECT =====
window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (navbar && !navbar.classList.contains('navbar-solid')) {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }
});

// ===== MOBILE MENU TOGGLE =====
function toggleMenu() {
    const navLinks = document.getElementById('navLinks');
    const hamburger = document.getElementById('hamburger');
    navLinks.classList.toggle('active');
    hamburger.classList.toggle('active');
}

// Close mobile menu on link click
document.addEventListener('DOMContentLoaded', () => {
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            const navMenu = document.getElementById('navLinks');
            const hamburger = document.getElementById('hamburger');
            navMenu.classList.remove('active');
            hamburger.classList.remove('active');
        });
    });
});

// ===== TOGGLE PASSWORD VISIBILITY =====
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const eyeIcon = document.getElementById('eyeIcon');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.classList.remove('fa-eye');
        eyeIcon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        eyeIcon.classList.remove('fa-eye-slash');
        eyeIcon.classList.add('fa-eye');
    }
}

// ===== SHOW TOAST NOTIFICATION =====
function showToast(message, type = 'success') {
    // Remove existing toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    toast.innerHTML = `
        <i class="fas ${icon}"></i>
        <span class="toast-message">${message}</span>
    `;

    document.body.appendChild(toast);

    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);

    // Auto remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}

// ===== DEFAULT ADMIN CREDENTIALS =====
const DEFAULT_ADMIN = {
    email: 'tilakrajbhargava4@gmail.com',
    password: 'Admintilak12@'
};

// ===== LOGIN FORM HANDLER =====
async function handleLogin(event) {
    event.preventDefault();

    const role = document.querySelector('input[name="role"]:checked');
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!role) {
        showToast('Please select a role (Admin or Member)', 'error');
        return;
    }
    if (!email) {
        showToast('Please enter your email address', 'error');
        return;
    }
    if (!password) {
        showToast('Please enter your password', 'error');
        return;
    }

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            if (role.value !== data.user.role) {
                showToast(`You are registered as ${data.user.role}. Please select correct role.`, 'error');
                return;
            }

            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('userRole', data.user.role);
            sessionStorage.setItem('userEmail', email);

            if (data.user.role === 'member') {
                sessionStorage.setItem('currentMember', JSON.stringify({
                    memberId: data.user.id,
                    name: data.user.name,
                    email: data.user.email,
                    mobile: data.user.mobile,
                    aadhar: data.user.aadhar,
                    photo: data.user.photo
                }));
            }

            const overlay = document.getElementById('loginLoadingOverlay');
            if (overlay) {
                overlay.classList.remove('hidden');
                if (data.user.role === 'member') {
                    const h2 = overlay.querySelector('h2');
                    if (h2) h2.textContent = `Welcome, ${data.user.name.split(' ')[0]}`;
                }
                const bar = document.getElementById('loginLoadingBar');
                if (bar) {
                    bar.style.animation = 'none';
                    bar.offsetHeight;
                    bar.style.animation = 'loadProgress 2s ease-in-out forwards';
                }
            }

            setTimeout(() => {
                window.location.href = data.user.role === 'admin' ? 'admin.html' : 'member.html';
            }, 2000);
        } else {
            showToast(data.error || 'Invalid email or password!', 'error');
        }
    } catch (err) {
        showToast('Cannot connect to server. Ensure backend is running.', 'error');
        console.error(err);
    }
}

// ===== FORGOT PASSWORD MODAL =====
function showForgotPassword(event) {
    event.preventDefault();
    const modal = document.getElementById('forgotModal');
    modal.classList.add('active');
}

function closeForgotPassword() {
    const modal = document.getElementById('forgotModal');
    modal.classList.remove('active');
}

// Close modal on outside click
document.addEventListener('click', (e) => {
    const modal = document.getElementById('forgotModal');
    if (modal && e.target === modal) {
        closeForgotPassword();
    }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeForgotPassword();
    }
});

// ===== FORGOT PASSWORD FORM HANDLER =====
async function handleForgotPassword(event) {
    event.preventDefault();
    const resetEmail = document.getElementById('resetEmail').value.trim();
    const resetVerification = document.getElementById('resetVerification').value.trim();

    if (!resetEmail || !resetVerification) {
        showToast('Please enter both email and verification detail', 'error');
        return;
    }

    try {
        const response = await fetch('/api/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: resetEmail, verification: resetVerification })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            document.getElementById('recoveredPasswordDisplay').style.display = 'block';
            document.getElementById('recoveredPasswordText').textContent = data.password;
            showToast('Password recovered successfully!', 'success');
        } else {
            showToast(data.error || 'Details do not match our records.', 'error');
        }
    } catch (err) {
        showToast('Cannot connect to server.', 'error');
    }
}

// ===== CONTACT FORM HANDLER =====
function handleContact(event) {
    event.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const subject = document.getElementById('subject').value.trim();
    const message = document.getElementById('message').value.trim();

    if (!name || !email || !subject || !message) {
        showToast('Please fill all fields', 'error');
        return;
    }

    showToast('Message sent successfully! We will contact you soon.', 'success');
    document.getElementById('contactForm').reset();
    console.log('Contact form:', { name, email, subject, message });
}

// ===== SMOOTH SCROLL FOR ANCHOR LINKS =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href !== '#') {
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    });
});

