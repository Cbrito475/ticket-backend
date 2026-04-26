const http = require('http');

const post = (path, data, token) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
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

async function test() {
  // Login
  const login = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost', port: 3000, path: '/api/auth/login', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, (res) => {
      let body = ''; res.on('data', c => body += c); res.on('end', () => resolve(JSON.parse(body)));
    });
    req.on('error', reject);
    req.write(JSON.stringify({ email: 'admin@ticket.com', password: 'admin123' }));
    req.end();
  });
  
  const token = login.token;
  
  // Get categories
  const cats = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost', port: 3000, path: '/api/categories', method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    }, (res) => {
      let body = ''; res.on('data', c => body += c); res.on('end', () => resolve(JSON.parse(body)));
    });
    req.on('error', reject);
    req.end();
  });
  
  // Crear ticket
  const ticket = await post('/api/tickets', {
    title: 'No puedo imprimir',
    description: 'La impresora no responde desde hace 2 días',
    priority: 'MEDIA',
    categoryId: cats[0].id
  }, token);
  
  console.log('Ticket creado:', ticket);
}

test().catch(console.error);