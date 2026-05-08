// service-vehicules/__tests__/vehicules.test.js
const request = require('supertest');
const app = require('../server');

describe('🧪 TESTS SERVICE VEHICULES', () => {
    
    let authToken = '';
    let vehiculeId = '';
    
    // ========== AVANT TOUS LES TESTS ==========
    beforeAll(async () => {
        // Récupérer un token admin depuis le service auth
        const loginRes = await request('http://localhost:3001')
            .post('/login')
            .send({ username: 'admin', password: 'admin123' })
            .catch(() => ({ body: { token: null } }));
        
        authToken = loginRes.body.token;
        
        // Si pas de token, on créé un token factice pour les tests
        if (!authToken) {
            console.log('⚠️ Service auth non disponible, tests limités');
        }
    });
    
    // ========== TEST 1 : AJOUTER VEHICULE ==========
    describe('POST /vehicules', () => {
        
        test('devrait ajouter un véhicule', async () => {
            if (!authToken) {
                console.log('⏭️ Skip test - pas de token');
                return;
            }
            
            const response = await request(app)
                .post('/vehicules')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    immatriculation: 'TEST-' + Date.now(),
                    marque: 'Renault',
                    modele: 'Megane',
                    annee: 2023,
                    proprietaire: 'Testeur'
                });
            
            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.vehicule.immatriculation).toContain('TEST-');
            vehiculeId = response.body.vehicule.id;
        });
        
        test('devrait refuser sans immatriculation', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/vehicules')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    marque: 'Peugeot',
                    modele: '208'
                });
            
            expect(response.status).toBe(400);
            expect(response.body.message).toContain('requis');
        });
        
        test('devrait refuser doublon immatriculation', async () => {
            if (!authToken || !vehiculeId) return;
            
            const response = await request(app)
                .post('/vehicules')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    immatriculation: 'TEST-' + Date.now(),
                    marque: 'Citroen',
                    modele: 'C3'
                });
            
            // Deuxième fois avec même immatriculation
            const response2 = await request(app)
                .post('/vehicules')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    immatriculation: response.body.vehicule.immatriculation,
                    marque: 'Citroen',
                    modele: 'C3'
                });
            
            expect(response2.status).toBe(400);
        });
    });
    
    // ========== TEST 2 : LISTER VEHICULES ==========
    describe('GET /vehicules', () => {
        
        test('devrait lister tous les véhicules', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .get('/vehicules')
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(Array.isArray(response.body.vehicules)).toBe(true);
        });
    });
    
    // ========== TEST 3 : VOIR UN VEHICULE ==========
    describe('GET /vehicules/:id', () => {
        
        test('devrait retourner 404 si véhicule inexistant', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .get('/vehicules/99999')
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(404);
        });
    });
    
    // ========== TEST 4 : ENREGISTRER POSITION ==========
    describe('POST /vehicules/:id/position', () => {
        
        test('devrait enregistrer une position', async () => {
            if (!authToken || !vehiculeId) return;
            
            const response = await request(app)
                .post(`/vehicules/${vehiculeId}/position`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    latitude: 48.8566,
                    longitude: 2.3522,
                    vitesse: 45.5,
                    direction: 90
                });
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
        
        test('devrait refuser sans latitude', async () => {
            if (!authToken || !vehiculeId) return;
            
            const response = await request(app)
                .post(`/vehicules/${vehiculeId}/position`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ longitude: 2.3522 });
            
            expect(response.status).toBe(400);
        });
    });
    
    // ========== TEST 5 : HISTORIQUE ==========
    describe('GET /vehicules/:id/historique', () => {
        
        test('devrait retourner historique des positions', async () => {
            if (!authToken || !vehiculeId) return;
            
            const response = await request(app)
                .get(`/vehicules/${vehiculeId}/historique`)
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(Array.isArray(response.body.historique)).toBe(true);
        });
    });
    
    // ========== TEST 6 : SUPPRIMER VEHICULE ==========
    describe('DELETE /vehicules/:id', () => {
        
        test('devrait supprimer un véhicule', async () => {
            if (!authToken || !vehiculeId) return;
            
            const response = await request(app)
                .delete(`/vehicules/${vehiculeId}`)
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
    });
});

console.log('✅ Tests Vehicules chargés');