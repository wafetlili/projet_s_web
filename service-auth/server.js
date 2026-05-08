// service-auth/server.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const PORT = 3001;
const SECRET = "super_secret_pour_jwt_2024";

// ========== CONNEXION MYSQL ==========
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'auth_db',
    waitForConnections: true,
    connectionLimit: 10
});

// ========== CREER LA TABLE AU DEMARRAGE ==========
async function initDB() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                username VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(20) DEFAULT 'OPERATOR',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Table users prete');
        
        // Creer un admin par defaut
        const [existing] = await pool.query('SELECT * FROM users WHERE username = ?', ['admin']);
        if (existing.length === 0) {
            const hash = await bcrypt.hash('admin123', 10);
            await pool.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', 
                ['admin', hash, 'ADMIN']);
            console.log('✅ Compte admin: admin/admin123');
        }
    } catch(err) {
        console.log('❌ Erreur DB:', err.message);
    }
}
initDB();

// ========== MIDDLEWARE POUR VERIFIER LE TOKEN ==========
function verifierToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ success: false, message: "Token manquant" });
    }
    
    jwt.verify(token, SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).json({ success: false, message: "Token invalide" });
        }
        req.user = decoded;
        next();
    });
}

// ========== ROUTE INSCRIPTION ==========
app.post('/register', async (req, res) => {
    const { username, password, role } = req.body;
    
    // Verification simple
    if (!username || !password) {
        return res.status(400).json({ success: false, message: "Username et password requis" });
    }
    
    try {
        // Verifier si deja present
        const [existant] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
        if (existant.length > 0) {
            return res.status(400).json({ success: false, message: "Utilisateur existe deja" });
        }
        
        // Hasher le mot de passe
        const hashedPassword = await bcrypt.hash(password, 10);
        const userRole = role === 'ADMIN' ? 'ADMIN' : 'OPERATOR';
        
        // Insertion
        const [result] = await pool.query(
            'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
            [username, hashedPassword, userRole]
        );
        
        res.status(201).json({
            success: true,
            message: "Inscription reussie",
            user: { id: result.insertId, username, role: userRole }
        });
        
    } catch(err) {
        console.log("Erreur inscription:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== ROUTE CONNEXION ==========
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
        
        if (users.length === 0) {
            return res.status(401).json({ success: false, message: "Identifiants invalides" });
        }
        
        const user = users[0];
        const passwordOk = await bcrypt.compare(password, user.password);
        
        if (!passwordOk) {
            return res.status(401).json({ success: false, message: "Identifiants invalides" });
        }
        
        const token = jwt.sign(
            { userId: user.id, username: user.username, role: user.role },
            SECRET,
            { expiresIn: '2h' }
        );
        
        res.json({
            success: true,
            token: token,
            user: { id: user.id, username: user.username, role: user.role }
        });
        
    } catch(err) {
        console.log("Erreur login:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== ROUTE PROFIL PROTEGEE ==========
app.get('/profile', verifierToken, (req, res) => {
    res.json({ success: true, user: req.user });
});

// ========== ROUTE LISTE USERS (ADMIN SEULEMENT) ==========
app.get('/users', verifierToken, async (req, res) => {
    // Verifier si admin
    if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ success: false, message: "Acces refuse, admin requis" });
    }
    
    try {
        const [users] = await pool.query('SELECT id, username, role, created_at FROM users');
        res.json({ success: true, users: users });
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== DEMARRAGE ==========

if (require.main === module) {
app.listen(PORT, () => {
    console.log('');
    console.log('=== SERVICE AUTHENTIFICATION ===');
    console.log('Port: 3001');
    console.log('POST   /login');
    console.log('POST   /register');
    console.log('GET    /profile');
    console.log('GET    /users (admin)');
    console.log('================================');
});

}
module.exports = app;
