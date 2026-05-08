// service-notifications/server.js
const express = require('express');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const PORT = 3005;
const SECRET = "super_secret_pour_jwt_2024";

// ========== CONNEXION MYSQL ==========
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'notifications_db',
    waitForConnections: true,
    connectionLimit: 10
});

// ========== CREER LA TABLE ==========
async function initDB() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS notifications (
                id INT PRIMARY KEY AUTO_INCREMENT,
                titre VARCHAR(100) NOT NULL,
                message TEXT NOT NULL,
                type VARCHAR(30) DEFAULT 'INFO',
                destinataire VARCHAR(100) DEFAULT 'TOUS',
                lu BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Table notifications prete');
    } catch(err) {
        console.log('❌ Erreur DB:', err.message);
    }
}
initDB();

// ========== MIDDLEWARE VERIFIER TOKEN ==========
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

// ========== 1. ENVOYER UNE NOTIFICATION ==========
app.post('/notifications', verifierToken, async (req, res) => {
    const { titre, message, type, destinataire } = req.body;
    
    if (!titre || !message) {
        return res.status(400).json({ success: false, message: "Titre et message requis" });
    }
    
    const typeNotif = type || 'INFO';
    const destinataireNotif = destinataire || 'TOUS';
    
    try {
        const [result] = await pool.query(
            'INSERT INTO notifications (titre, message, type, destinataire) VALUES (?, ?, ?, ?)',
            [titre, message, typeNotif, destinataireNotif]
        );
        
        res.status(201).json({
            success: true,
            message: "Notification envoyee",
            notification: {
                id: result.insertId,
                titre: titre,
                message: message,
                type: typeNotif,
                destinataire: destinataireNotif
            }
        });
        
    } catch(err) {
        console.log("Erreur envoi notification:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 2. LISTER MES NOTIFICATIONS ==========
app.get('/notifications', verifierToken, async (req, res) => {
    try {
        // Afficher les notifs pour moi (mon username) ou pour TOUS
        const [notifications] = await pool.query(
            `SELECT * FROM notifications 
             WHERE destinataire = ? OR destinataire = 'TOUS' 
             ORDER BY created_at DESC`,
            [req.user.username]
        );
        
        res.json({ success: true, notifications: notifications });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 3. VOIR UNE NOTIFICATION ==========
app.get('/notifications/:id', verifierToken, async (req, res) => {
    try {
        const [notifications] = await pool.query(
            `SELECT * FROM notifications 
             WHERE id = ? AND (destinataire = ? OR destinataire = 'TOUS')`,
            [req.params.id, req.user.username]
        );
        
        if (notifications.length === 0) {
            return res.status(404).json({ success: false, message: "Notification non trouvee" });
        }
        
        res.json({ success: true, notification: notifications[0] });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 4. MARQUER COMME LUE ==========
app.put('/notifications/:id/lire', verifierToken, async (req, res) => {
    try {
        // Verifier que la notification m'appartient
        const [notif] = await pool.query(
            `SELECT * FROM notifications WHERE id = ? AND (destinataire = ? OR destinataire = 'TOUS')`,
            [req.params.id, req.user.username]
        );
        
        if (notif.length === 0) {
            return res.status(404).json({ success: false, message: "Notification non trouvee" });
        }
        
        await pool.query('UPDATE notifications SET lu = TRUE WHERE id = ?', [req.params.id]);
        
        res.json({ success: true, message: "Notification marquee comme lue" });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 5. COMPTER LES NOTIFICATIONS NON LUES ==========
app.get('/notifications/non-lues', verifierToken, async (req, res) => {
    try {
        const [result] = await pool.query(
            `SELECT COUNT(*) as count FROM notifications 
             WHERE (destinataire = ? OR destinataire = 'TOUS') AND lu = FALSE`,
            [req.user.username]
        );
        
        res.json({ success: true, non_lues: result[0].count });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== DEMARRAGE ==========


if (require.main === module) {

app.listen(PORT, () => {
    console.log('');
    console.log('=== SERVICE NOTIFICATIONS ===');
    console.log('Port: 3005');
    console.log('POST   /notifications');
    console.log('GET    /notifications');
    console.log('GET    /notifications/:id');
    console.log('PUT    /notifications/:id/lire');
    console.log('GET    /notifications/non-lues');
    console.log('=============================');
});

}

module.exports = app;