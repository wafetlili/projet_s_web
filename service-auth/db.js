// service-auth/db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,  // Vide sous XAMPP
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Créer la table users
const initDB = async () => {
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS users (
            id INT PRIMARY KEY AUTO_INCREMENT,
            username VARCHAR(100) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role ENUM('ADMIN', 'OPERATOR') DEFAULT 'OPERATOR',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `;
    
    try {
        await pool.query(createTableQuery);
        console.log('✅ Table users créée');
        
        // Créer un admin par défaut
        const [existing] = await pool.query('SELECT * FROM users WHERE username = ?', ['admin']);
        if (existing.length === 0) {
            const bcrypt = require('bcryptjs');
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await pool.query(
                'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
                ['admin', hashedPassword, 'ADMIN']
            );
            console.log('✅ Utilisateur admin créé (admin/admin123)');
        }
    } catch (error) {
        console.error('❌ Erreur:', error.message);
    }
};

initDB();

module.exports = pool;