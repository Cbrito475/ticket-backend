const http = require('http');

const post = (path, data) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    };
    
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
    });
    
    req.on('error', reject);
    req.write(JSON.stringify(data));
    req.end();
  });
};

const get = (path, token) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    };
    
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
    });
    
    req.on('error', reject);
    req.end();
  });
};

async function test() {
  console.log('1. Login admin...');
  const login = await post('/api/auth/login', { email: 'admin@ticket.com', password: 'admin123' });
  console.log('Status:', login.status, login.body);
  
  const token = login.body.token;
  console.log('\n2. Get categories...');
  const cats = await get('/api/categories', token);
  console.log('Status:', cats.status, cats.body);
  
  console.log('\n3. Get tickets...');
  const tickets = await get('/api/tickets', token);
  console.log('Status:', tickets.status, tickets.body);
}

test().catch(console.error);