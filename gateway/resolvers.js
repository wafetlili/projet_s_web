// ============================================
// FICHIER: gateway/resolvers.js
// RÔLE: Implémente la LOGIQUE de chaque requête GraphQL
//       Ce fichier fait le pont entre GraphQL et vos services REST
//       Il appelle les vraies API REST et formate les réponses
// ============================================
// gateway/resolvers.js
const axios = require('axios');
const { verifyToken } = require('./auth');

const AUTH_URL = process.env.AUTH_URL || 'http://localhost:3001';
const VEHICULES_URL = process.env.VEHICULES_URL || 'http://localhost:3002';
const TRAFIC_URL = process.env.TRAFIC_URL || 'http://localhost:3003';
const INCIDENTS_URL = process.env.INCIDENTS_URL || 'http://localhost:3004';
const NOTIFICATIONS_URL = process.env.NOTIFICATIONS_URL || 'http://localhost:3005';

function getHeaders(context) {
    const token = context.req.headers.authorization || '';
    return { headers: { 'Authorization': token } };
}

const resolvers = {
    Query: {
        // Auth
        me: async (_, __, context) => {
            const token = context.req.headers.authorization;
            const user = verifyToken(token);
            return user;
        },
        users: async (_, __, context) => {
            try {
                const res = await axios.get(`${AUTH_URL}/users`, getHeaders(context));
                return res.data.users;
            } catch (err) {
                return [];
            }
        },
        
        // Vehicules
        vehicules: async (_, __, context) => {
            try {
                const res = await axios.get(`${VEHICULES_URL}/vehicules`, getHeaders(context));
                return res.data.vehicules;
            } catch (err) {
                return [];
            }
        },
        vehicule: async (_, { id }, context) => {
            try {
                const res = await axios.get(`${VEHICULES_URL}/vehicules/${id}`, getHeaders(context));
                return res.data.vehicule;
            } catch (err) {
                return null;
            }
        },
        historiqueVehicule: async (_, { id }, context) => {
            try {
                const res = await axios.get(`${VEHICULES_URL}/vehicules/${id}/historique`, getHeaders(context));
                return res.data.historique;
            } catch (err) {
                return [];
            }
        },
        
        // Trafic
        zones: async (_, __, context) => {
            try {
                const res = await axios.get(`${TRAFIC_URL}/zones`, getHeaders(context));
                return res.data.zones;
            } catch (err) {
                return [];
            }
        },
        mesuresZone: async (_, { zone_id }, context) => {
            try {
                const res = await axios.get(`${TRAFIC_URL}/zones/${zone_id}/mesures`, getHeaders(context));
                return res.data.mesures;
            } catch (err) {
                return [];
            }
        },
        
        // Incidents
        incidents: async (_, __, context) => {
            try {
                const res = await axios.get(`${INCIDENTS_URL}/incidents`, getHeaders(context));
                return res.data.incidents;
            } catch (err) {
                return [];
            }
        },
        incident: async (_, { id }, context) => {
            try {
                const res = await axios.get(`${INCIDENTS_URL}/incidents/${id}`, getHeaders(context));
                return res.data.incident;
            } catch (err) {
                return null;
            }
        },
        
        // Notifications
        notifications: async (_, __, context) => {
            try {
                const res = await axios.get(`${NOTIFICATIONS_URL}/notifications`, getHeaders(context));
                return res.data.notifications;
            } catch (err) {
                return [];
            }
        },
        notification: async (_, { id }, context) => {
            try {
                const res = await axios.get(`${NOTIFICATIONS_URL}/notifications/${id}`, getHeaders(context));
                return res.data.notification;
            } catch (err) {
                return null;
            }
        },
        nonLues: async (_, __, context) => {
            try {
                const res = await axios.get(`${NOTIFICATIONS_URL}/notifications/non-lues`, getHeaders(context));
                return { non_lues: res.data.non_lues };
            } catch (err) {
                return { non_lues: 0 };
            }
        }
    },
    
    Mutation: {
        // Auth
        register: async (_, { username, password, role }) => {
            try {
                const res = await axios.post(`${AUTH_URL}/register`, { username, password, role });
                return res.data;
            } catch (err) {
                throw new Error(err.response?.data?.message || 'Erreur inscription');
            }
        },
        login: async (_, { username, password }) => {
            try {
                const res = await axios.post(`${AUTH_URL}/login`, { username, password });
                return res.data;
            } catch (err) {
                throw new Error(err.response?.data?.message || 'Erreur connexion');
            }
        },
        
        // Vehicules
        ajouterVehicule: async (_, args, context) => {
            try {
                const res = await axios.post(`${VEHICULES_URL}/vehicules`, args, getHeaders(context));
                return res.data.vehicule;
            } catch (err) {
                throw new Error(err.response?.data?.message || 'Erreur ajout vehicule');
            }
        },
        
        ajouterPosition: async (_, { vehicule_id, latitude, longitude, vitesse, direction }, context) => {
            try {
                const token = context.req.headers.authorization;
                if (!token) {
                    throw new Error('Token manquant');
                }
                
                await axios.post(
                    `${VEHICULES_URL}/vehicules/${vehicule_id}/position`,
                    { latitude, longitude, vitesse, direction },
                    { headers: { 'Authorization': token } }
                );
                
                return {
                    id: Date.now(),
                    vehicule_id,
                    latitude,
                    longitude,
                    vitesse: vitesse || null,
                    direction: direction || null,
                    timestamp: new Date().toISOString()
                };
            } catch (err) {
                console.log('Erreur ajouterPosition:', err.response?.data || err.message);
                throw new Error(err.response?.data?.message || 'Erreur lors de l\'ajout de la position');
            }
        },
        
        supprimerVehicule: async (_, { id }, context) => {
            try {
                await axios.delete(`${VEHICULES_URL}/vehicules/${id}`, getHeaders(context));
                return true;
            } catch (err) {
                return false;
            }
        },
        
        // Trafic
        creerZone: async (_, args, context) => {
            try {
                const res = await axios.post(`${TRAFIC_URL}/zones`, args, getHeaders(context));
                return { id: res.data.id, ...args };
            } catch (err) {
                throw new Error('Erreur creation zone');
            }
        },
        ajouterMesure: async (_, args, context) => {
            try {
                const res = await axios.post(`${TRAFIC_URL}/mesures`, args, getHeaders(context));
                return { id: Date.now(), ...args, niveau: res.data.niveau };
            } catch (err) {
                throw new Error('Erreur ajout mesure');
            }
        },
        
        // Incidents
        declarerIncident: async (_, args, context) => {
            try {
                const res = await axios.post(`${INCIDENTS_URL}/incidents`, args, getHeaders(context));
                return res.data.incident;
            } catch (err) {
                throw new Error('Erreur declaration incident');
            }
        },
        modifierStatutIncident: async (_, { id, statut }, context) => {
            try {
                await axios.put(`${INCIDENTS_URL}/incidents/${id}/statut`, { statut }, getHeaders(context));
                return { id, statut };
            } catch (err) {
                throw new Error('Erreur modification statut');
            }
        },
        supprimerIncident: async (_, { id }, context) => {
            try {
                await axios.delete(`${INCIDENTS_URL}/incidents/${id}`, getHeaders(context));
                return true;
            } catch (err) {
                return false;
            }
        },
        
        // Notifications
        envoyerNotification: async (_, args, context) => {
            try {
                const res = await axios.post(`${NOTIFICATIONS_URL}/notifications`, args, getHeaders(context));
                return res.data.notification;
            } catch (err) {
                throw new Error('Erreur envoi notification');
            }
        },
        marquerLue: async (_, { id }, context) => {
            try {
                await axios.put(`${NOTIFICATIONS_URL}/notifications/${id}/lire`, {}, getHeaders(context));
                return { id, lu: true };
            } catch (err) {
                throw new Error('Erreur marquage lu');
            }
        }
    }
};

module.exports = resolvers;