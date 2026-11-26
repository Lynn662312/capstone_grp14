import os
import tempfile
import unittest
from pathlib import Path

# Run this suite in its own process, before the shared backend is imported.
_runtime = tempfile.TemporaryDirectory()
os.environ['SCHOOL_DATABASE_URL'] = 'sqlite:///' + (Path(_runtime.name) / 'test.db').as_posix()
os.environ['DATABASE_URL'] = 'invalid-main-database://must-not-be-used'
os.environ['SCHOOL_SESSION_SECRET'] = 'school-tests-only-secret-with-at-least-32-characters'
os.environ['SCHOOL_DEMO_SEED'] = 'true'
os.environ['SCHOOL_LLM_API_KEY'] = ''
from fastapi.testclient import TestClient
from school_demo.app import app
from backend.app import DATABASE_URL, engine

class SchoolTests(unittest.TestCase):
    @classmethod
    def tearDownClass(cls):
        engine.dispose()
        _runtime.cleanup()

    def test_isolated_database_and_routes(self):
        self.assertIn('test.db', DATABASE_URL)
        with TestClient(app) as client:
            self.assertEqual(client.get('/api/health').status_code, 200)
            self.assertEqual(client.get('/api/admin/overview').status_code, 404)
            for path in ('/', '/school-assets/js/app.js', '/school-assets/js/api.js', '/school-assets/mocks/data.js', '/school-assets/styles.css', '/school-assets/assets/map.webp'):
                self.assertEqual(client.get(path).status_code, 200, path)

    def test_real_registration_login_and_restart(self):
        account = {'name':'School Tester', 'email':'school-test@example.com', 'password':'Test12345!'}
        with TestClient(app) as client:
            registration = client.post('/api/auth/register', json=account)
            self.assertEqual(registration.status_code, 200, registration.text)
            self.assertGreaterEqual(client.post('/api/auth/register', json=account).status_code, 400)
            self.assertEqual(client.post('/api/auth/login', json={**account, 'password':'incorrect'}).status_code, 401)
        with TestClient(app) as restarted:
            login = restarted.post('/api/auth/login', json=account)
            self.assertEqual(login.status_code, 200)
            headers = {'Authorization':'Bearer ' + login.json()['token']}
            self.assertEqual(restarted.get('/api/auth/me', headers=headers).json()['email'], account['email'])
            self.assertEqual(restarted.get('/api/auth/me').status_code, 401)

    def test_cloud_workspace_isolation_conflicts_and_persistence(self):
        with TestClient(app) as client:
            def account(email):
                result = client.post('/api/auth/register', json={'name':'Cloud Tester', 'email':email, 'password':'Test12345!'})
                self.assertEqual(result.status_code, 200, result.text)
                return {'Authorization': 'Bearer ' + result.json()['token']}
            alice = account('alice-cloud@example.com')
            bob = account('bob-cloud@example.com')
            self.assertEqual(client.get('/api/school/workspace').status_code, 401)
            self.assertEqual(client.put('/api/school/workspace', json={'revision':0}).status_code, 401)
            document = {'revision':0, 'profile':{'city':'Kuala Lumpur'}, 'saved':{'care':['deluxe']}, 'searches':['day care'], 'chats':[{'id':'chat-1','title':'My question','turns':[{'question':'Bathing?', 'response':{'answer':'Test response','citations':[]}}]}]}
            self.assertEqual(client.put('/api/school/workspace', headers=alice, json=document).status_code, 200)
            self.assertEqual(client.put('/api/school/workspace', headers=alice, json=document).status_code, 409)
            self.assertNotIn('profile', client.get('/api/school/workspace', headers=bob).json())
        with TestClient(app) as restarted:
            stored = restarted.get('/api/school/workspace', headers=alice)
            self.assertEqual(stored.headers['cache-control'], 'no-store')
            self.assertEqual(stored.json()['profile'], document['profile'])
            self.assertEqual(stored.json()['chats'], document['chats'])
            self.assertEqual(stored.json()['revision'], 1)
            bad = {**document, 'revision':1, 'chats':[{'id':'broken'}]}
            self.assertEqual(restarted.put('/api/school/workspace', headers=alice, json=bad).status_code, 422)

    def test_shared_knowledge_without_external_ai(self):
        with TestClient(app) as client:
            response = client.post('/api/knowledge/ask', json={'question':'How can I help with bathing?', 'use_llm':client.get('/api/school/config').json()['external_ai']})
            self.assertEqual(response.status_code, 200, response.text)
            self.assertTrue(response.json()['answer'])
            self.assertIn('citations', response.json())

if __name__ == '__main__':
    unittest.main()
