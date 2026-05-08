// ============================================
// FICHIER: gateway/auth.js
// RÔLE: Gestion de l'authentification JWT
//       Ce fichier vérifie les tokens et extrait
//       les informations de l'utilisateur
// ============================================

const jwt = require('jsonwebtoken');

// Clé secrète (doit être la MÊME que dans service-auth)
const SECRET = process.env.JWT_SECRET || 'super_secret_pour_jwt_2024';

// Fonction pour récupérer l'utilisateur à partir du token
// Utilisée dans le contexte GraphQL
function getUserFromToken(token) {
    if (!token) return null;
    
    try {
        // Supprime le préfixe "Bearer " si présent
        const cleanToken = token.replace('Bearer ', '');
        const decoded = jwt.verify(cleanToken, SECRET);
        return decoded;
    } catch (err) {
        // Token invalide ou expiré
        return null;
    }
}

// Fonction pour vérifier un token (retourne l'utilisateur ou null)
function verifyToken(token) {
    if (!token) return null;
    
    try {
        const cleanToken = token.replace('Bearer ', '');
        return jwt.verify(cleanToken, SECRET);
    } catch (err) {
        return null;
    }
}

module.exports = { getUserFromToken, verifyToken };