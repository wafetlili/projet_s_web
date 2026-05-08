// ============================================
// FICHIER: gateway/server.js
// RÔLE: Point d'entrée principal de la Gateway GraphQL
//       Ce fichier démarre le serveur Apollo GraphQL
//       et le connecte à Express
// ============================================

const express = require('express');
const { ApolloServer } = require('apollo-server-express');
const cors = require('cors');
require('dotenv').config();

// J'importe les définitions GraphQL et les résolveurs
const typeDefs = require('./schema');      // La structure des données
const resolvers = require('./resolvers');  // La logique métier

const PORT = process.env.PORT || 4000;

// Fonction asynchrone pour démarrer le serveur
async function startServer() {
    // Je crée une application Express
    const app = express();
    
    // J'active CORS pour permettre les requêtes depuis n'importe quelle origine
    app.use(cors());
    
    // Middleware pour parser le JSON (utile pour certaines routes)
    app.use(express.json());
    
    // Je crée le serveur Apollo GraphQL
    const server = new ApolloServer({
        typeDefs,      // La structure (schéma)
        resolvers,     // La logique
        context: ({ req }) => ({ req })  // Je passe la requête HTTP au contexte
    });
    
    // Je démarre le serveur Apollo
    await server.start();
    
    // Je connecte GraphQL à Express sur le chemin /graphql
    server.applyMiddleware({ app, path: '/graphql' });
    
    // Je démarre le serveur HTTP
    app.listen(PORT, () => {
        console.log('');
        console.log('=== GATEWAY GRAPHQL ===');
        console.log(`📡 Serveur démarré sur http://localhost:${PORT}`);
        console.log(`🔗 Playground GraphQL: http://localhost:${PORT}${server.graphqlPath}`);
        console.log('======================');
        console.log('');
    });
}

// J'exécute la fonction
startServer();