import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Server } from 'socket.io';
import { io as ioClient } from '../client/node_modules/socket.io-client/build/esm/index.js';

process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_for_vibe_app_32chars';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_for_vibe_app_32chars';
process.env.NODE_ENV = 'production';

const { default: app } = await import('../src/app.js');
const { initializeSocket } = await import('../src/sockets/index.js');
const { generateTokens } = await import('../src/utils/jwt.js');

let server;
let baseUrl;
let ioServer;

before(async () => {
  server = http.createServer(app);
  ioServer = new Server(server);
  initializeSocket(ioServer);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (ioServer) ioServer.close();
  await new Promise((resolve) => server.close(resolve));
});

describe('Vibe API & Production Server', () => {
  it('GET /health returns 200 ok payload', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'vibe-api');
  });

  it('GET /api/unknown returns 404 JSON error', async () => {
    const res = await fetch(`${baseUrl}/api/unknown-route`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.match(body.error, /not found/i);
  });

  it('serves built React SPA on / and /login in production mode', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /<div id="root"><\/div>/);

    const spaRes = await fetch(`${baseUrl}/login`);
    assert.equal(spaRes.status, 200);
    const spaHtml = await spaRes.text();
    assert.match(spaHtml, /<div id="root"><\/div>/);
  });

  it('POST /api/auth/register rejects invalid payloads with 400 validation details', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'a!',
        email: 'not-an-email',
        password: '123',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.error);
    assert.ok(Array.isArray(body.details));
    assert.ok(body.details.length >= 3);
    const fields = new Set(body.details.map((d) => d.field));
    assert.ok(fields.has('username'));
    assert.ok(fields.has('email'));
    assert.ok(fields.has('password'));
  });

  it('POST /api/auth/login rejects missing credentials with 400', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bad', password: '' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.error);
    assert.ok(Array.isArray(body.details));
  });

  it('protected endpoints reject unauthenticated requests with 401', async () => {
    const endpoints = [
      ['GET', '/api/auth/me'],
      ['GET', '/api/users'],
      ['GET', '/api/channels'],
      ['GET', '/api/friends'],
      ['GET', '/api/messages/00000000-0000-0000-0000-000000000000'],
      ['GET', '/api/pad/channel/00000000-0000-0000-0000-000000000000'],
    ];

    for (const [method, path] of endpoints) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      assert.equal(res.status, 401, `${method} ${path} should return 401`);
    }
  });

  it('rejects invalid JWT tokens with 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    assert.equal(res.status, 401);
  });

  it('generateTokens creates distinct access and refresh tokens', () => {
    const tokens = generateTokens('11111111-1111-1111-1111-111111111111');
    assert.ok(tokens.accessToken);
    assert.ok(tokens.refreshToken);
    assert.notEqual(tokens.accessToken, tokens.refreshToken);
  });

  it('Socket.io rejects connections without a valid JWT token', async () => {
    await new Promise((resolve, reject) => {
      const socket = ioClient(baseUrl, {
        transports: ['websocket'],
        reconnection: false,
      });
      socket.on('connect', () => {
        socket.close();
        reject(new Error('Should not have connected without token'));
      });
      socket.on('connect_error', (err) => {
        assert.match(err.message, /Authentication token required/i);
        socket.close();
        resolve();
      });
    });
  });

  it('PUT /api/pad rejects unknown user token with 401 and validates params when authenticated', async () => {
    const { accessToken } = generateTokens('11111111-1111-1111-1111-111111111111');
    const unauthRes = await fetch(`${baseUrl}/api/pad/invalid/not-a-uuid`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ content: 'hello' }),
    });
    assert.equal(unauthRes.status, 401);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alex@vibe.app', password: 'password123' }),
    });
    if (loginRes.status === 200) {
      const { accessToken: realToken } = await loginRes.json();
      const badRes = await fetch(`${baseUrl}/api/pad/invalid/not-a-uuid`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${realToken}`,
        },
        body: JSON.stringify({ content: 'hello' }),
      });
      assert.equal(badRes.status, 400);
      const badBody = await badRes.json();
      assert.ok(Array.isArray(badBody.details));
      assert.ok(badBody.details.length >= 2);
    }
  });
});
