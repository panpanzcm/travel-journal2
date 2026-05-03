const data = require('./server/data.json');

export default async function handler(req, res) {
  const path = req.url?.split('?')[0] || '';
  const method = req.method;
  
  try {
    // Auth - register
    if (path === '/api/auth/register' && method === 'POST') {
      const { username, email, password } = req.body || {};
      if (!username || !email || !password) {
        return res.status(400).json({ error: '请填写完整信息' });
      }
      const existing = data.users.find(u => u.email === email || u.username === username);
      if (existing) {
        return res.status(409).json({ error: '用户名或邮箱已存在' });
      }
      const user = { id: data.nextIds.user++, username, email, password, avatar: '' };
      data.users.push(user);
      data.nextIds.user++;
      return res.status(201).json({ token: 'demo-token', user: { id: user.id, username, email, avatar: '' } });
    }
    
    // Auth - login
    if (path === '/api/auth/login' && method === 'POST') {
      const { email, password } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({ error: '请填写邮箱和密码' });
      }
      const user = data.users.find(u => u.email === email && u.password === password);
      if (!user) {
        return res.status(401).json({ error: '邮箱或密码错误' });
      }
      return res.json({ token: 'demo-token', user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar } });
    }
    
    // Auth - me
    if (path === '/api/auth/me' && method === 'GET') {
      return res.json({ user: { id: 1, username: 'panpan', email: '1729104546@qq.com', avatar: '' } });
    }

    // Notebooks - list
    if (path === '/api/notebooks' && method === 'GET') {
      return res.json({ notebooks: data.notebooks });
    }
    
    // Notebooks - public
    if (path === '/api/notebooks/public' && method === 'GET') {
      return res.json({ notebooks: data.notebooks.filter(n => n.is_public).map(n => ({ ...n, owner_username: 'panpan' })) });
    }
    
    // Notebooks - create
    if (path === '/api/notebooks' && method === 'POST') {
      const { title, description, latitude, longitude, location_name, is_public } = req.body || {};
      const notebook = { 
        id: data.nextIds.notebook++, 
        owner_id: 1, 
        title, 
        description: description || '', 
        cover_image: '',
        latitude: latitude || null, 
        longitude: longitude || null, 
        location_name: location_name || '', 
        is_public: is_public ? 1 : 0, 
        created_at: new Date().toISOString(), 
        updated_at: new Date().toISOString() 
      };
      data.notebooks.push(notebook);
      return res.status(201).json({ notebook });
    }
    
    // Notebooks - get single
    const notebookMatch = path.match(/^\/api\/notebooks\/(\d+)$/);
    if (notebookMatch && method === 'GET') {
      const notebook = data.notebooks.find(n => n.id === parseInt(notebookMatch[1]));
      if (!notebook) return res.status(404).json({ error: '记录本不存在' });
      return res.json({ notebook: { ...notebook, owner: { id: 1, username: 'panpan', avatar: '' } } });
    }

    // Entries - list
    const entriesMatch = path.match(/^\/api\/notebooks\/(\d+)\/entries$/);
    if (entriesMatch && method === 'GET') {
      const notebookId = parseInt(entriesMatch[1]);
      return res.json({ entries: data.entries.filter(e => e.notebook_id === notebookId) });
    }
    
    // Entries - create
    if (entriesMatch && method === 'POST') {
      const { type, content, file_path, latitude, longitude } = req.body || {};
      const entry = {
        id: data.nextIds.entry++,
        notebook_id: parseInt(entriesMatch[1]),
        author_id: 1,
        type: type || 'text',
        content: content || '',
        file_path: file_path || '',
        thumbnail_path: '',
        latitude: latitude || null,
        longitude: longitude || null,
        route_data: '',
        created_at: new Date().toISOString()
      };
      data.entries.push(entry);
      return res.status(201).json({ entry });
    }

    // Default response
    res.json({ 
      message: 'Travel Journal API',
      users: data.users.length,
      notebooks: data.notebooks.length,
      entries: data.entries.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
}