import sqlite3 from 'sqlite3';
import path from 'path';

// Connect to SQLite DB (creates file if it doesn't exist)
const dbPath = path.resolve('database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Error opening database " + err.message);
    }
});

db.serialize(() => {
    // Users Table (Admin + Members)
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        role TEXT,
        email TEXT UNIQUE,
        password TEXT,
        name TEXT,
        mobile TEXT,
        aadhar TEXT,
        dob TEXT,
        address TEXT,
        town TEXT,
        pincode TEXT,
        photo TEXT
    )`);

    // Events Table
    db.run(`CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        name TEXT,
        category TEXT,
        date TEXT,
        time TEXT,
        place TEXT,
        deadline TEXT,
        seats TEXT,
        paymentType TEXT,
        amount REAL,
        upiId TEXT,
        qrCode TEXT,
        createdAt TEXT
    )`);

    // Requests Table
    db.run(`CREATE TABLE IF NOT EXISTS requests (
        id TEXT PRIMARY KEY,
        memberId TEXT,
        memberName TEXT,
        changeType TEXT,
        proofType TEXT,
        newValue TEXT,
        status TEXT,
        remark TEXT,
        date TEXT
    )`);

    // Bookings Table
    db.run(`CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        eventId TEXT,
        eventName TEXT,
        memberId TEXT,
        memberName TEXT,
        bookingDate TEXT,
        tickets INTEGER,
        amount REAL,
        paymentMethod TEXT,
        paymentStatus TEXT,
        pnr TEXT
    )`);

    // Vehicles Table
    db.run(`CREATE TABLE IF NOT EXISTS vehicles (
        id TEXT PRIMARY KEY,
        memberId TEXT,
        memberName TEXT,
        pnr TEXT,
        eventName TEXT,
        passengers INTEGER,
        passengerNames TEXT,
        status TEXT
    )`);

    // Insert default admin if not exists
    db.get("SELECT * FROM users WHERE email = 'tilakrajbhargava4@gmail.com'", (err, row) => {
        if (!row) {
            db.run(`INSERT INTO users (id, role, email, password, name) 
                    VALUES ('ADMIN_1', 'admin', 'tilakrajbhargava4@gmail.com', 'Admintilak12@', 'Admin')`);
            console.log("Default Admin created in DB.");
        }
    });
});

export default db;

