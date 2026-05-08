// service-incidents/server.js
const express = require('express');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const PORT = 3004;
const SECRET = "super_secret_pour_jwt_2024";

// ========== CONNEXION MYSQL ==========
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'incidents_db',
    waitForConnections: true,
    connectionLimit: 10
});

// ========== CREER LA TABLE ==========
async function initDB() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS incidents (
                id INT PRIMARY KEY AUTO_INCREMENT,
                type VARCHAR(50) NOT NULL,
                description TEXT,
                latitude DECIMAL(10,8) NOT NULL,
                longitude DECIMAL(11,8) NOT NULL,
                statut VARCHAR(20) DEFAULT 'SIGNALE',
                declare_par VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Table incidents prete');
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

// ========== 1. DECLARER UN INCIDENT ==========
app.post('/incidents', verifierToken, async (req, res) => {
    const { type, description, latitude, longitude } = req.body;
    
    // Types acceptes
    const typesValides = ['ACCIDENT', 'TRAVAUX', 'ROUTE_FERMEE', 'EMBOUTEILLAGE'];
    
    if (!type || !latitude || !longitude) {
        return res.status(400).json({ success: false, message: "Type, latitude, longitude requis" });
    }
    
    if (!typesValides.includes(type)) {
        return res.status(400).json({ 
            success: false, 
            message: "Type invalide. Utilisez: ACCIDENT, TRAVAUX, ROUTE_FERMEE, EMBOUTEILLAGE" 
        });
    }
    
    try {
        const [result] = await pool.query(
            `INSERT INTO incidents (type, description, latitude, longitude, declare_par) 
             VALUES (?, ?, ?, ?, ?)`,
            [type, description, latitude, longitude, req.user.username]
        );
        
        res.status(201).json({
            success: true,
            message: "Incident declare",
            incident: {
                id: result.insertId,
                type: type,
                description: description,
                latitude: latitude,
                longitude: longitude,
                statut: 'SIGNALE'
            }
        });
        
    } catch(err) {
        console.log("Erreur declaration:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 2. LISTER TOUS LES INCIDENTS ==========
app.get('/incidents', verifierToken, async (req, res) => {
    try {
        const [incidents] = await pool.query('SELECT * FROM incidents ORDER BY created_at DESC');
        res.json({ success: true, incidents: incidents });
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 3. VOIR UN INCIDENT ==========
app.get('/incidents/:id', verifierToken, async (req, res) => {
    try {
        const [incidents] = await pool.query('SELECT * FROM incidents WHERE id = ?', [req.params.id]);
        
        if (incidents.length === 0) {
            return res.status(404).json({ success: false, message: "Incident non trouve" });
        }
        
        res.json({ success: true, incident: incidents[0] });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 4. MODIFIER LE STATUT ==========
app.put('/incidents/:id/statut', verifierToken, async (req, res) => {
    const { statut } = req.body;
    const statutsValides = ['SIGNALE', 'EN_COURS', 'RESOLU'];
    
    if (!statut || !statutsValides.includes(statut)) {
        return res.status(400).json({ 
            success: false, 
            message: "Statut invalide. Utilisez: SIGNALE, EN_COURS, RESOLU" 
        });
    }
    
    try {
        // Verifier si l'incident existe
        const [incident] = await pool.query('SELECT * FROM incidents WHERE id = ?', [req.params.id]);
        if (incident.length === 0) {
            return res.status(404).json({ success: false, message: "Incident non trouve" });
        }
        
        await pool.query('UPDATE incidents SET statut = ? WHERE id = ?', [statut, req.params.id]);
        
        res.json({ success: true, message: "Statut mis a jour" });
        
    } catch(err) {
        console.log("Erreur mise a jour statut:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 5. SUPPRIMER UN INCIDENT ==========
app.delete('/incidents/:id', verifierToken, async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM incidents WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Incident non trouve" });
        }
        
        res.json({ success: true, message: "Incident supprime" });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== DEMARRAGE ==========

if (require.main === module) {

app.listen(PORT, () => {
    console.log('');
    console.log('=== SERVICE INCIDENTS ===');
    console.log('Port: 3004');
    console.log('POST   /incidents');
    console.log('GET    /incidents');
    console.log('GET    /incidents/:id');
    console.log('PUT    /incidents/:id/statut');
    console.log('DELETE /incidents/:id');
    console.log('========================');
});
}

module.exports = app;
