const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/user_schema');
const routes = require('../routes/user_routes');

test('signup and login through the user routes', async t => {
    const originalSecret = process.env.JWT_SECRET;
    t.after(() => {
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    });
    const users = [];
    t.mock.method(User, 'findOne', ({email}) => ({
        collation: async () => users.find(u => u.email === email)
    }));
    t.mock.method(User.prototype, 'save', async function () {
        await this.validate();
        users.push(this);
    });

    const app = express();
    app.use(express.json());
    app.use('/api/v1/user', routes);
    const server = app.listen(0, '127.0.0.1');
    await require('node:events').once(server, 'listening');
    t.after(() => server.close());
    const base = 'http://127.0.0.1:' + server.address().port + '/api/v1/user/';
    const credentials = { name:'Test', email:' User@Example.com ', password:'Test-only-password1' };
    async function post(path, changes, status) {
        const response = await fetch(base + path, {
            method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({...credentials, ...changes})
        });
        assert.equal(response.status, status);
        const data = await response.json();
        assert.equal(data.success, status === 200);
        return data;
    }

    delete process.env.JWT_SECRET;
    await post('signup', {}, 500);
    assert.equal(users.length, 0);
    process.env.JWT_SECRET = 'isolated-test-key';
    for (const password of ['Aa1!', 'lowercase1!', 'UPPERCASE1!', 'NoNumber!', 'NoSymbol1']) {
        await post('signup', {password}, 400);
    }
    assert.equal(users.length, 0);
    const created = await post('signup', {}, 200);
    assert.equal(users[0].email, 'user@example.com');
    assert.notEqual(users[0].password, credentials.password);
    await post('signup', {email:'USER@example.com'}, 400);
    assert.equal(users.length, 1);
    await post('login', {password:'wrong'}, 400);
    const loggedIn = await post('login', {email:'user@example.com'}, 200);
    for (const result of [created, loggedIn]) {
        assert.equal(jwt.verify(result.token, process.env.JWT_SECRET).id, users[0].id);
    }
});
