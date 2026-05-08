// service-vehicules/server.js
const express = require('express');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const PORT = 3002;
const SECRET = "super_secret_pour_jwt_2024";

// ========== CONNEXION MYSQL ==========
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'vehicules_db',
    waitForConnections: true,
    connectionLimit: 10
});

// ========== CREER LES TABLES ==========
async function initDB() {
    try {
        // Table des vehicules
        await pool.query(`
            CREATE TABLE IF NOT EXISTS vehicules (
                id INT PRIMARY KEY AUTO_INCREMENT,
                immatriculation VARCHAR(20) UNIQUE NOT NULL,
                marque VARCHAR(50) NOT NULL,
                modele VARCHAR(50) NOT NULL,
                annee INT,
                proprietaire VARCHAR(100),
                statut VARCHAR(20) DEFAULT 'ACTIF',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Table des positions GPS
        await pool.query(`
            CREATE TABLE IF NOT EXISTS positions_gps (
                id INT PRIMARY KEY AUTO_INCREMENT,
                vehicule_id INT,
                latitude DECIMAL(10,8) NOT NULL,
                longitude DECIMAL(11,8) NOT NULL,
                vitesse DECIMAL(5,2),
                direction INT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (vehicule_id) REFERENCES vehicules(id) ON DELETE CASCADE
            )
        `);
        
        console.log('✅ Tables vehicules pretes');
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

// ========== 1. AJOUTER UN VEHICULE ==========
app.post('/vehicules', verifierToken, async (req, res) => {
    const { immatriculation, marque, modele, annee, proprietaire } = req.body;
    
    if (!immatriculation || !marque || !modele) {
        return res.status(400).json({ success: false, message: "Immatriculation, marque, modele requis" });
    }
    
    try {
        // Verifier si deja existant
        const [existant] = await pool.query('SELECT * FROM vehicules WHERE immatriculation = ?', [immatriculation]);
        if (existant.length > 0) {
            return res.status(400).json({ success: false, message: "Ce vehicule existe deja" });
        }
        
        const [result] = await pool.query(
            'INSERT INTO vehicules (immatriculation, marque, modele, annee, proprietaire) VALUES (?, ?, ?, ?, ?)',
            [immatriculation, marque, modele, annee, proprietaire]
        );
        
        res.status(201).json({
            success: true,
            message: "Vehicule ajoute",
            vehicule: { id: result.insertId, immatriculation, marque, modele, annee, proprietaire }
        });
        
    } catch(err) {
        console.log("Erreur ajout vehicule:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 2. LISTER TOUS LES VEHICULES ==========
app.get('/vehicules', verifierToken, async (req, res) => {
    try {
        const [vehicules] = await pool.query('SELECT * FROM vehicules ORDER BY id');
        res.json({ success: true, vehicules: vehicules });
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 3. VOIR UN VEHICULE ==========
app.get('/vehicules/:id', verifierToken, async (req, res) => {
    try {
        const [vehicules] = await pool.query('SELECT * FROM vehicules WHERE id = ?', [req.params.id]);
        
        if (vehicules.length === 0) {
            return res.status(404).json({ success: false, message: "Vehicule non trouve" });
        }
        
        // Recuperer les dernieres positions
        const [positions] = await pool.query(
            'SELECT * FROM positions_gps WHERE vehicule_id = ? ORDER BY timestamp DESC LIMIT 5',
            [req.params.id]
        );
        
        const vehicule = vehicules[0];
        vehicule.dernieres_positions = positions;
        
        res.json({ success: true, vehicule: vehicule });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 4. ENREGISTRER POSITION GPS ==========
app.post('/vehicules/:id/position', verifierToken, async (req, res) => {
    const { latitude, longitude, vitesse, direction } = req.body;
    
    if (!latitude || !longitude) {
        return res.status(400).json({ success: false, message: "Latitude et longitude requises" });
    }
    
    try {
        // Verifier si le vehicule existe
        const [vehicule] = await pool.query('SELECT * FROM vehicules WHERE id = ?', [req.params.id]);
        if (vehicule.length === 0) {
            return res.status(404).json({ success: false, message: "Vehicule non trouve" });
        }
        
        await pool.query(
            'INSERT INTO positions_gps (vehicule_id, latitude, longitude, vitesse, direction) VALUES (?, ?, ?, ?, ?)',
            [req.params.id, latitude, longitude, vitesse, direction]
        );
        
        res.json({ success: true, message: "Position enregistree" });
        
    } catch(err) {
        console.log("Erreur position:", err.message);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 5. HISTORIQUE DES POSITIONS ==========
app.get('/vehicules/:id/historique', verifierToken, async (req, res) => {
    try {
        const [positions] = await pool.query(
            'SELECT * FROM positions_gps WHERE vehicule_id = ? ORDER BY timestamp DESC',
            [req.params.id]
        );
        
        res.json({ success: true, historique: positions });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});

// ========== 6. SUPPRIMER VEHICULE ==========
app.delete('/vehicules/:id', verifierToken, async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM vehicules WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Vehicule non trouve" });
        }
        
        res.json({ success: true, message: "Vehicule supprime" });
        
    } catch(err) {
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
});



// ========== DEMARRAGE ==========


if (require.main === module) {

app.listen(PORT, () => {
    console.log('');
    console.log('=== SERVICE VEHICULES ===');
    console.log('Port: 3002');
    console.log('GET    /vehicules');
    console.log('POST   /vehicules');
    console.log('GET    /vehicules/:id');
    console.log('POST   /vehicules/:id/position');
    console.log('GET    /vehicules/:id/historique');
    console.log('DELETE /vehicules/:id');
    console.log('========================');
});

}
module.exports = app;