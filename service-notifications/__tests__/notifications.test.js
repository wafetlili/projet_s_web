// service-notifications/__tests__/notifications.test.js
const request = require('supertest');
const app = require('../server');

describe('🧪 TESTS SERVICE NOTIFICATIONS', () => {
    
    let authToken = '';
    let notifId = '';
    
    beforeAll(async () => {
        const loginRes = await request('http://localhost:3001')
            .post('/login')
            .send({ username: 'admin', password: 'admin123' })
            .catch(() => ({ body: { token: null } }));
        
        authToken = loginRes.body.token;
    });
    
    // ========== TEST 1 : ENVOYER NOTIFICATION ==========
    describe('POST /notifications', () => {
        
        test('devrait envoyer notification INFO', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/notifications')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    titre: 'Info Trafic',
                    message: 'Conditions normales',
                    type: 'INFO'
                });
            
            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            notifId = response.body.notification.id;
        });
        
        test('devrait envoyer notification URGENT', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/notifications')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    titre: 'URGENT',
                    message: 'Accident signalé',
                    type: 'URGENT'
                });
            
            expect(response.status).toBe(201);
        });
        
        test('devrait envoyer notification à un destinataire spécifique', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/notifications')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    titre: 'Personnel',
                    message: 'Message pour operateur1',
                    destinataire: 'operateur1'
                });
            
            expect(response.status).toBe(201);
            expect(response.body.notification.destinataire).toBe('operateur1');
        });
        
        test('devrait refuser sans titre', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .post('/notifications')
                .set('Authorization', `Bearer ${authToken}`)
                .send({ message: 'Message sans titre' });
            
            expect(response.status).toBe(400);
        });
    });
    
    // ========== TEST 2 : LISTER NOTIFICATIONS ==========
    describe('GET /notifications', () => {
        
        test('devrait lister mes notifications', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .get('/notifications')
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(Array.isArray(response.body.notifications)).toBe(true);
        });
    });
    
    // ========== TEST 3 : NOTIFICATIONS NON LUES ==========
    describe('GET /notifications/non-lues', () => {
        
        test('devrait compter les notifications non lues', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .get('/notifications/non-lues')
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(typeof response.body.non_lues).toBe('number');
        });
    });
    
    // ========== TEST 4 : MARQUER COMME LUE ==========
    describe('PUT /notifications/:id/lire', () => {
        
        test('devrait marquer notification comme lue', async () => {
            if (!authToken || !notifId) return;
            
            const response = await request(app)
                .put(`/notifications/${notifId}/lire`)
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
    });
    
    // ========== TEST 5 : VOIR NOTIFICATION ==========
    describe('GET /notifications/:id', () => {
        
        test('devrait voir une notification', async () => {
            if (!authToken || !notifId) return;
            
            const response = await request(app)
                .get(`/notifications/${notifId}`)
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });
        
        test('devrait retourner 404 si notification inexistante', async () => {
            if (!authToken) return;
            
            const response = await request(app)
                .get('/notifications/99999')
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(404);
        });
    });
});

console.log('✅ Tests Notifications chargés');