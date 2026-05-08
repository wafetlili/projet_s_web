// service-trafic/__tests__/trafic.test.js
const request = require('supertest');
const app = require('../server');

describe('🧪 TESTS SERVICE TRAFIC', () => {
    
    let authToken = '';
    let zoneId = '';
    
    beforeAll(async () => {
        const loginRes = await request('http://localhost:3001')
            .post('/login')
            .send({ username: 'admin', password: 'admin123' })
            .catch(() => ({ body: { token: null } }));
        
        authToken = loginRes.body.token;
    });
    
    // ========== TEST 1 : CREER ZONE ==========
    describe('POST /zones', () => {
        
        test('devrait créer une zone', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/zones')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    nom: 'Zone Test Centre',
                    description: 'Zone de test',
                    latitude: 48.8566,
                    longitude: 2.3522,
                    rayon_km: 2.5
                });
            
            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            zoneId = response.body.id;
        });
        
        test('devrait refuser sans nom', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/zones')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ latitude: 48.85, longitude: 2.35, rayon_km: 1 });
            
            expect(response.status).toBe(400);
        });
    });
    
    // ========== TEST 2 : CLASSIFICATION DENSITE ==========
    describe('POST /mesures - Classification', () => {
        
        test('devrait classer FAIBLE (densité < 30)', async () => {
            if (!authToken || !zoneId) return;
            
            const response = await request(app)
                .post('/mesures')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ zone_id: zoneId, densite: 15, nombre_vehicules: 45 });
            
            expect(response.status).toBe(200);
            expect(response.body.niveau).toBe('FAIBLE');
        });
        
        test('devrait classer MOYEN (30 <= densité < 70)', async () => {
            if (!authToken || !zoneId) return;
            
            const response = await request(app)
                .post('/mesures')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ zone_id: zoneId, densite: 55, nombre_vehicules: 180 });
            
            expect(response.status).toBe(200);
            expect(response.body.niveau).toBe('MOYEN');
        });
        
        test('devrait classer ELEVE (densité >= 70)', async () => {
            if (!authToken || !zoneId) return;
            
            const response = await request(app)
                .post('/mesures')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ zone_id: zoneId, densite: 85, nombre_vehicules: 320 });
            
            expect(response.status).toBe(200);
            expect(response.body.niveau).toBe('ELEVE');
        });
    });
    
    // ========== TEST 3 : LISTER ZONES ==========
    describe('GET /zones', () => {
        
        test('devrait lister toutes les zones', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .get('/zones')
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(Array.isArray(response.body.zones)).toBe(true);
        });
    });
});

console.log('✅ Tests Trafic chargés');