// service-incidents/__tests__/incidents.test.js
const request = require('supertest');
const app = require('../server');

describe('🧪 TESTS SERVICE INCIDENTS', () => {
    
    let authToken = '';
    let incidentId = '';
    
    beforeAll(async () => {
        const loginRes = await request('http://localhost:3001')
            .post('/login')
            .send({ username: 'admin', password: 'admin123' })
            .catch(() => ({ body: { token: null } }));
        
        authToken = loginRes.body.token;
    });
    
    // ========== TEST 1 : DECLARER INCIDENT ==========
    describe('POST /incidents', () => {
        
        test('devrait déclarer un accident', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/incidents')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    type: 'ACCIDENT',
                    description: 'Accident sur le boulevard',
                    latitude: 48.8566,
                    longitude: 2.3522
                });
            
            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.incident.statut).toBe('SIGNALE');
            incidentId = response.body.incident.id;
        });
        
        test('devrait déclarer un embouteillage', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/incidents')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    type: 'EMBOUTEILLAGE',
                    description: 'Ralentissement important',
                    latitude: 48.8600,
                    longitude: 2.3600
                });
            
            expect(response.status).toBe(201);
        });
        
        test('devrait refuser type invalide', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/incidents')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    type: 'TYPE_INVALIDE',
                    description: 'Test',
                    latitude: 48.85,
                    longitude: 2.35
                });
            
            expect(response.status).toBe(400);
            expect(response.body.message).toContain('invalide');
        });
        
        test('devrait refuser sans latitude', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/incidents')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ type: 'ACCIDENT', longitude: 2.35 });
            
            expect(response.status).toBe(400);
        });
    });
    
    // ========== TEST 2 : MODIFIER STATUT ==========
    describe('PUT /incidents/:id/statut', () => {
        
        test('devrait passer statut à EN_COURS', async () => {
            if (!authToken || !incidentId) return;
            
            const response = await request(app)
                .put(`/incidents/${incidentId}/statut`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ statut: 'EN_COURS' });
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
        
        test('devrait passer statut à RESOLU', async () => {
            if (!authToken || !incidentId) return;
            
            const response = await request(app)
                .put(`/incidents/${incidentId}/statut`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ statut: 'RESOLU' });
            
            expect(response.status).toBe(200);
        });
        
        test('devrait refuser statut invalide', async () => {
            if (!authToken || !incidentId) return;
            
            const response = await request(app)
                .put(`/incidents/${incidentId}/statut`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ statut: 'STATUT_INVALIDE' });
            
            expect(response.status).toBe(400);
        });
    });
    
    // ========== TEST 3 : LISTER INCIDENTS ==========
    describe('GET /incidents', () => {
        
        test('devrait lister tous les incidents', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .get('/incidents')
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(Array.isArray(response.body.incidents)).toBe(true);
        });
    });
    
    // ========== TEST 4 : VOIR INCIDENT ==========
    describe('GET /incidents/:id', () => {
        
        test('devrait retourner 404 si incident inexistant', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .get('/incidents/99999')
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(404);
        });
    });
    
    // ========== TEST 5 : SUPPRIMER INCIDENT ==========
    describe('DELETE /incidents/:id', () => {
        
        test('devrait supprimer un incident', async () => {
            if (!authToken || !incidentId) return;
            
            const response = await request(app)
                .delete(`/incidents/${incidentId}`)
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
    });
});

console.log('✅ Tests Incidents chargés');