// ============================================
// FICHIER: gateway/schema.js
// RÔLE: Définition du schéma GraphQL (le CONTRAT)
//       C'est comme un WSDL pour GraphQL
//       Il décrit:
//         - Les TYPES de données (User, Vehicule, etc.)
//         - Les QUERIES (pour LIRE des données)
//         - Les MUTATIONS (pour ÉCRIRE/MODIFIER des données)
// ============================================

const { gql } = require('apollo-server-express');

const typeDefs = gql`
    # ========== 1. TYPES DE BASE ==========
    # Ces types décrivent la structure des données
    
    type User {
        id: ID!
        username: String!
        role: String!
        created_at: String
    }
    
    type AuthPayload {
        success: Boolean!
        token: String!
        user: User!
    }
    
    type Vehicule {
        id: ID!
        immatriculation: String!
        marque: String!
        modele: String!
        annee: Int
        proprietaire: String
        statut: String
    }
    
    type Position {
        id: ID!
        latitude: Float!
        longitude: Float!
        vitesse: Float
        direction: Int
        timestamp: String
    }
    
    type Zone {
        id: ID!
        nom: String!
        description: String
        latitude: Float!
        longitude: Float!
        rayon_km: Float!
    }
    
    type Mesure {
        id: ID!
        zone_id: ID!
        densite: Float!
        niveau: String!
        nombre_vehicules: Int
        timestamp: String
    }
    
    type Incident {
        id: ID!
        type: String!
        description: String
        latitude: Float!
        longitude: Float!
        statut: String!
        declare_par: String
        created_at: String
    }
    
    type Notification {
        id: ID!
        titre: String!
        message: String!
        type: String!
        destinataire: String
        lu: Boolean!
        created_at: String
    }
    
    type NonLuesResult {
        non_lues: Int!
    }
    
    # ========== 2. REQUETES (QUERIES) ==========
    # Pour LIRE les données (GET)
    
    type Query {
        # Service Auth
        me: User                    # Récupérer mon profil
        users: [User]               # Liste des utilisateurs (admin)
        
        # Service Vehicules
        vehicules: [Vehicule]       # Liste des véhicules
        vehicule(id: ID!): Vehicule # Détail d'un véhicule
        historiqueVehicule(id: ID!): [Position]  # Historique GPS
        
        # Service Trafic
        zones: [Zone]               # Liste des zones
        mesuresZone(zone_id: ID!): [Mesure]  # Mesures d'une zone
        
        # Service Incidents
        incidents: [Incident]       # Liste des incidents
        incident(id: ID!): Incident # Détail d'un incident
        
        # Service Notifications
        notifications: [Notification]     # Mes notifications
        notification(id: ID!): Notification  # Une notification
        nonLues: NonLuesResult      # Nombre de non lues
    }
    
    # ========== 3. MUTATIONS ==========
    # Pour ÉCRIRE/MODIFIER des données (POST, PUT, DELETE)
    
    type Mutation {
        # Service Auth
        register(username: String!, password: String!, role: String): AuthPayload!
        login(username: String!, password: String!): AuthPayload!
        
        # Service Vehicules
        ajouterVehicule(immatriculation: String!, marque: String!, modele: String!, annee: Int, proprietaire: String): Vehicule!
        ajouterPosition(vehicule_id: ID!, latitude: Float!, longitude: Float!, vitesse: Float, direction: Int): Position!
        supprimerVehicule(id: ID!): Boolean!
        
        # Service Trafic
        creerZone(nom: String!, description: String, latitude: Float!, longitude: Float!, rayon_km: Float!): Zone!
        ajouterMesure(zone_id: ID!, densite: Float!, nombre_vehicules: Int): Mesure!
        
        # Service Incidents
        declarerIncident(type: String!, description: String, latitude: Float!, longitude: Float!): Incident!
        modifierStatutIncident(id: ID!, statut: String!): Incident!
        supprimerIncident(id: ID!): Boolean!
        
        # Service Notifications
        envoyerNotification(titre: String!, message: String!, type: String, destinataire: String): Notification!
        marquerLue(id: ID!): Notification!
    }
`;

module.exports = typeDefs;