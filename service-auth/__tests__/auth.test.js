// service-auth/__tests__/auth.test.js
const request = require('supertest');
const app = require('../server'); // Votre app express

describe('🧪 TESTS SERVICE AUTH', () => {
    
    let testToken = '';
    let testUserId = '';
    
    // ========== TEST 1 : INSCRIPTION ==========
    describe('POST /register', () => {
        
        test('devrait créer un nouvel utilisateur', async () => {
            const response = await request(app)
                .post('/register')
                .send({
                    username: 'testeur_' + Date.now(),
                    password: 'test123',
                    role: 'OPERATOR'
                });
            
            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.user.username).toBeDefined();
            testUserId = response.body.user.id;
        });
        
        test('devrait refuser sans username', async () => {
            const response = await request(app)
                .post('/register')
                .send({ password: 'test123' });
            
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('requis');
        });
        
        test('devrait refuser sans password', async () => {
            const response = await request(app)
                .post('/register')
                .send({ username: 'testuser' });
            
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
        
        test('devrait refuser si username existe déjà', async () => {
            // D'abord créer un user
            await request(app)
                .post('/register')
                .send({ username: 'duplicate_test', password: 'pass123' });
            
            // Essayer de créer le même
            const response = await request(app)
                .post('/register')
                .send({ username: 'duplicate_test', password: 'pass456' });
            
            expect(response.status).toBe(400);
            expect(response.body.message).toContain('existe deja');
        });
    });
    
    // ========== TEST 2 : CONNEXION ==========
    describe('POST /login', () => {
        
        test('devrait connecter admin avec bons identifiants', async () => {
            const response = await request(app)
                .post('/login')
                .send({ username: 'admin', password: 'admin123' });
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.token).toBeDefined();
            expect(response.body.user.role).toBe('ADMIN');
            testToken = response.body.token;
        });
        
        test('devrait refuser avec mauvais mot de passe', async () => {
            const response = await request(app)
                .post('/login')
                .send({ username: 'admin', password: 'wrongpass' });
            
            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });
        
        test('devrait refuser avec username inexistant', async () => {
            const response = await request(app)
                .post('/login')
                .send({ username: 'inexistant', password: 'pass123' });
            
            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });
    });
    
    // ========== TEST 3 : PROFIL PROTEGE ==========
    describe('GET /profile', () => {
        
        test('devrait accéder avec token valide', async () => {
            const response = await request(app)
                .get('/profile')
                .set('Authorization', `Bearer ${testToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.user.username).toBe('admin');
        });
        
        test('devrait refuser sans token', async () => {
            const response = await request(app)
                .get('/profile');
            
            expect(response.status).toBe(401);
            expect(response.body.message).toBe('Token manquant');
        });
        
        test('devrait refuser avec token invalide', async () => {
            const response = await request(app)
                .get('/profile')
                .set('Authorization', 'Bearer token_invalide_123');
            
            expect(response.status).toBe(403);
        });
    });
    
    // ========== TEST 4 : LISTE USERS (ADMIN ONLY) ==========
    describe('GET /users', () => {
        
        test('devrait lister users pour admin', async () => {
            const response = await request(app)
                .get('/users')
                .set('Authorization', `Bearer ${testToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(Array.isArray(response.body.users)).toBe(true);
        });
        
        test('devrait refuser pour non-admin', async () => {
            // D'abord créer un compte non-admin
            const registerRes = await request(app)
                .post('/register')
                .send({ username: 'simple_user', password: 'pass123' });
            
            // Se connecter
            const loginRes = await request(app)
                .post('/login')
                .send({ username: 'simple_user', password: 'pass123' });
            
            const simpleToken = loginRes.body.token;
            
            // Essayer d'accéder à /users
            const response = await request(app)
                .get('/users')
                .set('Authorization', `Bearer ${simpleToken}`);
            
            expect(response.status).toBe(403);
            expect(response.body.message).toContain('admin requis');
        });
    });
});

console.log('✅ Tests Auth chargés');