import express from 'express';
import cors from 'cors';
import db from './database.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Allow large image payloads (Base64)

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// ================= AUTH =================
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.get(`SELECT * FROM users WHERE email = ? AND password = ?`, [email, password], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(401).json({ error: 'Invalid credentials' });
        res.json({ success: true, user: row });
    });
});

// ================= MEMBERS (USERS) =================
app.get('/api/members', (req, res) => {
    db.all(`SELECT * FROM users WHERE role = 'member'`, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/members', (req, res) => {
    const { id, email, password, name, mobile, aadhar, dob, address, town, pincode, photo } = req.body;
    db.run(`INSERT INTO users (id, role, email, password, name, mobile, aadhar, dob, address, town, pincode, photo)
            VALUES (?, 'member', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, email, password, name, mobile, aadhar, dob, address, town, pincode, photo], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id });
    });
});

app.delete('/api/members/:id', (req, res) => {
    db.run(`DELETE FROM users WHERE id = ?`, [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ================= EVENTS =================
app.get('/api/events', (req, res) => {
    db.all(`SELECT * FROM events`, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/events', (req, res) => {
    const { id, name, category, date, time, place, deadline, seats, paymentType, amount, upiId, qrCode, createdAt } = req.body;
    db.run(`INSERT INTO events (id, name, category, date, time, place, deadline, seats, paymentType, amount, upiId, qrCode, createdAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, name, category, date, time, place, deadline, seats, paymentType, amount, upiId, qrCode, createdAt], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id });
    });
});

app.delete('/api/events/:id', (req, res) => {
    db.run(`DELETE FROM events WHERE id = ?`, [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ================= REQUESTS =================
app.get('/api/requests', (req, res) => {
    db.all(`SELECT * FROM requests`, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/requests', (req, res) => {
    const { id, memberId, memberName, changeType, proofType, newValue, status, remark, date } = req.body;
    db.run(`INSERT INTO requests (id, memberId, memberName, changeType, proofType, newValue, status, remark, date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, memberId, memberName, changeType, proofType, newValue, status, remark, date], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id });
    });
});

app.put('/api/requests/:id', (req, res) => {
    const { status, remark } = req.body;
    db.run(`UPDATE requests SET status = ?, remark = ? WHERE id = ?`, [status, remark, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ================= BOOKINGS =================
app.get('/api/bookings', (req, res) => {
    db.all(`SELECT * FROM bookings`, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/bookings', (req, res) => {
    const { id, eventId, eventName, memberId, memberName, bookingDate, tickets, amount, paymentMethod, paymentStatus, pnr, transactionId, paymentProof } = req.body;
    db.run(`INSERT INTO bookings (id, eventId, eventName, memberId, memberName, bookingDate, tickets, amount, paymentMethod, paymentStatus, pnr, transactionId, paymentProof)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, eventId, eventName, memberId, memberName, bookingDate, tickets, amount, paymentMethod, paymentStatus, pnr, transactionId, paymentProof], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id });
    });
});

app.put('/api/bookings/:id', (req, res) => {
    const { paymentStatus } = req.body;
    db.run(`UPDATE bookings SET paymentStatus = ? WHERE id = ?`, [paymentStatus, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.delete('/api/bookings/:id', (req, res) => {
    db.run(`DELETE FROM bookings WHERE id = ?`, [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ================= VEHICLES =================
app.get('/api/vehicles', (req, res) => {
    db.all(`SELECT * FROM vehicles`, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/vehicles', (req, res) => {
    const { id, memberId, memberName, pnr, eventName, passengers, passengerNames, status } = req.body;
    db.run(`INSERT INTO vehicles (id, memberId, memberName, pnr, eventName, passengers, passengerNames, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, memberId, memberName, pnr, eventName, passengers, passengerNames, status], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id });
    });
});

// ================= PASSWORD MANAGEMENT =================
app.post('/api/forgot-password', (req, res) => {
    const { email, verification } = req.body;
    db.get(`SELECT * FROM users WHERE email = ? AND (aadhar = ? OR dob = ?) AND role = 'member'`, [email, verification, verification], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'No matching user found' });
        res.json({ success: true, password: row.password });
    });
});

app.put('/api/reset-password', (req, res) => {
    const { id, oldPassword, newPassword } = req.body;
    db.get(`SELECT password FROM users WHERE id = ?`, [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'User not found' });
        if (row.password !== oldPassword) return res.status(401).json({ error: 'Incorrect old password' });
        
        db.run(`UPDATE users SET password = ? WHERE id = ?`, [newPassword, id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true });
        });
    });
});

// ================= EDIT MEMBERS & VEHICLES =================
app.put('/api/members/:id', (req, res) => {
    const { name, mobile, aadhar, email, dob, address, town, pincode } = req.body;
    db.run(`UPDATE users SET name=?, mobile=?, aadhar=?, email=?, dob=?, address=?, town=?, pincode=? WHERE id=?`, 
    [name, mobile, aadhar, email, dob, address, town, pincode, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.put('/api/vehicles/:id', (req, res) => {
    const { status } = req.body;
    db.run(`UPDATE vehicles SET status = ? WHERE id = ?`, [status, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// ================= SLOTS & APPOINTMENTS =================
app.get('/api/slots', (req, res) => {
    db.all(`SELECT * FROM slots WHERE isBooked = 0 OR isBooked = 'false' OR isBooked IS NULL`, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/slots', (req, res) => {
    const { id, date, time } = req.body;
    db.run(`INSERT INTO slots (id, date, time, isBooked) VALUES (?, ?, ?, 0)`, [id, date, time], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, id });
    });
});

app.delete('/api/slots/:id', (req, res) => {
    db.run(`DELETE FROM slots WHERE id = ?`, [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.get('/api/appointments', (req, res) => {
    db.all(`SELECT * FROM appointments`, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/appointments', (req, res) => {
    const { id, memberId, memberName, slotId, date, time } = req.body;
    db.serialize(() => {
        db.run(`INSERT INTO appointments (id, memberId, memberName, slotId, date, time, status) VALUES (?, ?, ?, ?, ?, ?, 'Confirmed')`, 
        [id, memberId, memberName, slotId, date, time]);
        db.run(`UPDATE slots SET isBooked = 1 WHERE id = ?`, [slotId], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, id });
        });
    });
});

// START SERVER
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Backend API Server running on http://localhost:${PORT}`);
});

