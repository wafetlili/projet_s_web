// service-trafic/server.js
const express = require('express');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const PORT = 3003;
const SECRET = "super_secret_pour_jwt_2024";

// ========== CONNEXION MYSQL ==========
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'trafic_db',
    waitForConnections: true,
    connectionLimit: 10
});

// ========== CREER LES TABLES ==========
async function initDB() {
    try {
        // Table des zones
        await pool.query(`
            CREATE TABLE IF NOT EXISTS zones (
                id INT PRIMARY KEY AUTO_INCREMENT,
                nom VARCHAR(100) NOT NULL,
                description TEXT,
                latitude DECIMAL(10,8) NOT NULL,
                longitude DECIMAL(11,8) NOT NULL,
                rayon_km DECIMAL(5,2) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Table des mesures de trafic
        await pool.query(`
            CREATE TABLE IF NOT EXISTS mesures_trafic (
                id INT PRIMARY KEY AUTO_INCREMENT,
                zone_id INT,
                densite DECIMAL(5,2) NOT NULL,
                niveau VARCHAR(20),
                nombre_vehicules INT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE CASCADE
            )
        `);
        
        console.log('✅ Tables trafic pretes');
    } catch(err) {
        console.log('❌ Erreur DB:', err.message);
    }
}
initDB();

// ========== FONCTION POUR CLASSER LA DENSITE ==========
function classerDensite(densite) {
    if (densite < 30) return 'FAIBLE';
    if (densite < 70) return 'MOYEN';
    return 'ELEVE';
}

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

// ========== 1. CREER UNE ZONE ==========
app.post('/zones', verifierToken, async (req, res) => {
    const { nom, description, latitude, longitude, rayon_km } = req.body;
    
    if (!nom || !latitude || !longitude || !rayon_km) {
        return res.status(400).json({ success: false, message: "Nom, latitude, longitude, rayon_km requis" });
    }
    
    try {
        const [result] = await pool.query(
            'INSERT INTO zones (nom, description, latitude, longitude, rayon_km) VALUES (?, ?, ?, ?, ?)',
            [nom, description, latitude, longitude, rayon_km]
        );
        
        res.status(201).json({
            success: true,
            message: "Zone creee",
            id: result.insertId
        });
        
    } catch(err) {
        console.log("Erreur creation zone:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 2. LISTER TOUTES LES ZONES ==========
app.get('/zones', verifierToken, async (req, res) => {
    try {
        const [zones] = await pool.query('SELECT * FROM zones');
        
        // Pour chaque zone, ajouter la derniere mesure
        for (let zone of zones) {
            const [derniereMesure] = await pool.query(
                'SELECT densite, niveau FROM mesures_trafic WHERE zone_id = ? ORDER BY timestamp DESC LIMIT 1',
                [zone.id]
            );
            zone.derniere_densite = derniereMesure[0] || null;
        }
        
        res.json({ success: true, zones: zones });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 3. ENREGISTRER UNE MESURE ==========
app.post('/mesures', verifierToken, async (req, res) => {
    const { zone_id, densite, nombre_vehicules } = req.body;
    
    if (!zone_id || densite === undefined) {
        return res.status(400).json({ success: false, message: "zone_id et densite requis" });
    }
    
    const niveau = classerDensite(densite);
    
    try {
        // Verifier si la zone existe
        const [zone] = await pool.query('SELECT * FROM zones WHERE id = ?', [zone_id]);
        if (zone.length === 0) {
            return res.status(404).json({ success: false, message: "Zone non trouvee" });
        }
        
        await pool.query(
            'INSERT INTO mesures_trafic (zone_id, densite, niveau, nombre_vehicules) VALUES (?, ?, ?, ?)',
            [zone_id, densite, niveau, nombre_vehicules]
        );
        
        res.json({
            success: true,
            message: "Mesure enregistree",
            niveau: niveau
        });
        
    } catch(err) {
        console.log("Erreur mesure:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 4. VOIR LES MESURES D'UNE ZONE ==========
app.get('/zones/:id/mesures', verifierToken, async (req, res) => {
    try {
        const [mesures] = await pool.query(
            'SELECT * FROM mesures_trafic WHERE zone_id = ? ORDER BY timestamp DESC LIMIT 20',
            [req.params.id]
        );
        
        res.json({ success: true, mesures: mesures });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== DEMARRAGE ==========

if (require.main === module) {

app.listen(PORT, () => {
    console.log('');
    console.log('=== SERVICE TRAFIC ===');
    console.log('Port: 3003');
    console.log('POST   /zones');
    console.log('GET    /zones');
    console.log('POST   /mesures');
    console.log('GET    /zones/:id/mesures');
    console.log('=====================');
});


}
module.exports = app;