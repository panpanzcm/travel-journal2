import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(__dirname, '..', 'data.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    avatar TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notebooks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    cover_image TEXT DEFAULT '',
    latitude REAL,
    longitude REAL,
    location_name TEXT DEFAULT '',
    is_public INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notebook_collaborators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    notebook_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role TEXT DEFAULT 'editor',
    invited_at TEXT NOT NULL,
    FOREIGN KEY (notebook_id) REFERENCES notebooks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    notebook_id INTEGER NOT NULL,
    author_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    content TEXT DEFAULT '',
    file_path TEXT DEFAULT '',
    thumbnail_path TEXT DEFAULT '',
    latitude REAL,
    longitude REAL,
    route_data TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (notebook_id) REFERENCES notebooks(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    notebook_id INTEGER NOT NULL,
    author_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    location_name TEXT DEFAULT '',
    latitude REAL,
    longitude REAL,
    order_index INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (notebook_id) REFERENCES notebooks(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    page_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    content TEXT DEFAULT '',
    file_path TEXT DEFAULT '',
    thumbnail_path TEXT DEFAULT '',
    position_x REAL DEFAULT 0,
    position_y REAL DEFAULT 0,
    width REAL DEFAULT 200,
    height REAL DEFAULT 200,
    style TEXT DEFAULT '{}',
    order_index INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );
`);

function getUsers(): any[] {
  return db.prepare('SELECT * FROM users').all();
}

function getNotebooks(): any[] {
  return db.prepare('SELECT * FROM notebooks').all();
}

function getCollaborators(): any[] {
  return db.prepare('SELECT * FROM notebook_collaborators').all();
}

function getEntries(): any[] {
  return db.prepare('SELECT * FROM entries').all();
}

function getPages(): any[] {
  return db.prepare('SELECT * FROM pages').all();
}

function getBlocks(): any[] {
  return db.prepare('SELECT * FROM blocks').all();
}

function addUser(user: any): any {
  const stmt = db.prepare(
    'INSERT INTO users (username, email, password, avatar, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const result = stmt.run(user.username, user.email, user.password, user.avatar || '', new Date().toISOString());
  return db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as any;
}

function addNotebook(notebook: any): any {
  const now = new Date().toISOString();
  const stmt = db.prepare(
    'INSERT INTO notebooks (owner_id, title, description, cover_image, latitude, longitude, location_name, is_public, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const result = stmt.run(
    notebook.owner_id, notebook.title, notebook.description || '', notebook.cover_image || '',
    notebook.latitude || null, notebook.longitude || null, notebook.location_name || '',
    notebook.is_public ? 1 : 0, now, now
  );
  return db.prepare('SELECT * FROM notebooks WHERE id = ?').get(result.lastInsertRowid) as any;
}

function addCollaborator(collab: any): any {
  const stmt = db.prepare(
    'INSERT INTO notebook_collaborators (notebook_id, user_id, role, invited_at) VALUES (?, ?, ?, ?)'
  );
  const result = stmt.run(collab.notebook_id, collab.user_id, collab.role || 'editor', new Date().toISOString());
  return db.prepare('SELECT * FROM notebook_collaborators WHERE id = ?').get(result.lastInsertRowid) as any;
}

function addEntry(entry: any): any {
  const stmt = db.prepare(
    'INSERT INTO entries (notebook_id, author_id, type, content, file_path, thumbnail_path, latitude, longitude, route_data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const result = stmt.run(
    entry.notebook_id, entry.author_id, entry.type, entry.content || '', entry.file_path || '',
    entry.thumbnail_path || '', entry.latitude || null, entry.longitude || null,
    entry.route_data || '', new Date().toISOString()
  );
  return db.prepare('SELECT * FROM entries WHERE id = ?').get(result.lastInsertRowid) as any;
}

function addPage(page: any): any {
  const now = new Date().toISOString();
  const stmt = db.prepare(
    'INSERT INTO pages (notebook_id, author_id, title, location_name, latitude, longitude, order_index, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const result = stmt.run(
    page.notebook_id, page.author_id, page.title, page.location_name || '',
    page.latitude || null, page.longitude || null, page.order_index || 0, now, now
  );
  return db.prepare('SELECT * FROM pages WHERE id = ?').get(result.lastInsertRowid) as any;
}

function addBlock(block: any): any {
  const stmt = db.prepare(
    'INSERT INTO blocks (page_id, type, content, file_path, thumbnail_path, position_x, position_y, width, height, style, order_index, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const result = stmt.run(
    block.page_id, block.type, block.content || '', block.file_path || '', block.thumbnail_path || '',
    block.position_x ?? 0, block.position_y ?? 0, block.width ?? 200, block.height ?? 200,
    block.style || '{}', block.order_index || 0, new Date().toISOString()
  );
  return db.prepare('SELECT * FROM blocks WHERE id = ?').get(result.lastInsertRowid) as any;
}

function updateNotebook(id: number, data: any): any {
  const sets: string[] = ['updated_at = ?'];
  const values: any[] = [new Date().toISOString()];
  const fields = ['title', 'description', 'cover_image', 'latitude', 'longitude', 'location_name', 'is_public'];
  for (const f of fields) {
    if (data[f] !== undefined) {
      sets.push(`${f} = ?`);
      values.push(data[f]);
    }
  }
  values.push(id);
  db.prepare(`UPDATE notebooks SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  return db.prepare('SELECT * FROM notebooks WHERE id = ?').get(id) as any;
}

function updateEntry(id: number, data: any): any {
  const sets: string[] = [];
  const values: any[] = [];
  const fields = ['content', 'file_path', 'thumbnail_path', 'latitude', 'longitude', 'route_data'];
  for (const f of fields) {
    if (data[f] !== undefined) {
      sets.push(`${f} = ?`);
      values.push(data[f]);
    }
  }
  if (sets.length === 0) return db.prepare('SELECT * FROM entries WHERE id = ?').get(id) as any;
  values.push(id);
  db.prepare(`UPDATE entries SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  return db.prepare('SELECT * FROM entries WHERE id = ?').get(id) as any;
}

function updatePage(id: number, data: any): any {
  const sets: string[] = ['updated_at = ?'];
  const values: any[] = [new Date().toISOString()];
  const fields = ['title', 'location_name', 'latitude', 'longitude', 'order_index'];
  for (const f of fields) {
    if (data[f] !== undefined) {
      sets.push(`${f} = ?`);
      values.push(data[f]);
    }
  }
  values.push(id);
  db.prepare(`UPDATE pages SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  return db.prepare('SELECT * FROM pages WHERE id = ?').get(id) as any;
}

function updateBlock(id: number, data: any): any {
  const sets: string[] = [];
  const values: any[] = [];
  const fields = ['content', 'file_path', 'thumbnail_path', 'position_x', 'position_y', 'width', 'height', 'style', 'order_index'];
  for (const f of fields) {
    if (data[f] !== undefined) {
      sets.push(`${f} = ?`);
      values.push(data[f]);
    }
  }
  if (sets.length === 0) return db.prepare('SELECT * FROM blocks WHERE id = ?').get(id) as any;
  values.push(id);
  db.prepare(`UPDATE blocks SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  return db.prepare('SELECT * FROM blocks WHERE id = ?').get(id) as any;
}

function deleteNotebook(id: number) {
  const pageIds = (db.prepare('SELECT id FROM pages WHERE notebook_id = ?').all(id) as any[]).map(p => p.id);
  for (const pid of pageIds) {
    db.prepare('DELETE FROM blocks WHERE page_id = ?').run(pid);
  }
  db.prepare('DELETE FROM pages WHERE notebook_id = ?').run(id);
  db.prepare('DELETE FROM entries WHERE notebook_id = ?').run(id);
  db.prepare('DELETE FROM notebook_collaborators WHERE notebook_id = ?').run(id);
  db.prepare('DELETE FROM notebooks WHERE id = ?').run(id);
}

function deletePage(id: number) {
  db.prepare('DELETE FROM blocks WHERE page_id = ?').run(id);
  db.prepare('DELETE FROM pages WHERE id = ?').run(id);
}

function deleteBlock(id: number) {
  db.prepare('DELETE FROM blocks WHERE id = ?').run(id);
}

function deleteEntry(id: number) {
  db.prepare('DELETE FROM entries WHERE id = ?').run(id);
}

function removeCollaborator(notebookId: number, userId: number) {
  db.prepare('DELETE FROM notebook_collaborators WHERE notebook_id = ? AND user_id = ?').run(notebookId, userId);
}

function saveDb() {}

function migrateFromJSON() {
  const jsonPath = path.join(__dirname, '..', 'data.json');
  if (!fs.existsSync(jsonPath)) return;

  const userCount = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as any).cnt;
  if (userCount > 0) return;

  try {
    const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

    const insertUser = db.prepare('INSERT INTO users (username, email, password, avatar, created_at) VALUES (?, ?, ?, ?, ?)');
    for (const u of (data.users || [])) {
      insertUser.run(u.username, u.email, u.password, u.avatar || '', u.created_at || new Date().toISOString());
    }

    const insertNotebook = db.prepare('INSERT INTO notebooks (owner_id, title, description, cover_image, latitude, longitude, location_name, is_public, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    for (const n of (data.notebooks || [])) {
      insertNotebook.run(n.owner_id, n.title, n.description || '', n.cover_image || '', n.latitude, n.longitude, n.location_name || '', n.is_public ? 1 : 0, n.created_at, n.updated_at || n.created_at);
    }

    const insertCollab = db.prepare('INSERT INTO notebook_collaborators (notebook_id, user_id, role, invited_at) VALUES (?, ?, ?, ?)');
    for (const c of (data.notebook_collaborators || [])) {
      insertCollab.run(c.notebook_id, c.user_id, c.role || 'editor', c.invited_at || new Date().toISOString());
    }

    const insertEntry = db.prepare('INSERT INTO entries (notebook_id, author_id, type, content, file_path, thumbnail_path, latitude, longitude, route_data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    for (const e of (data.entries || [])) {
      insertEntry.run(e.notebook_id, e.author_id, e.type, e.content || '', e.file_path || '', e.thumbnail_path || '', e.latitude, e.longitude, e.route_data || '', e.created_at);
    }

    db.exec('UPDATE SQLITE_SEQUENCE SET seq = (SELECT MAX(id) FROM users) WHERE name = \'users\'');
    db.exec('UPDATE SQLITE_SEQUENCE SET seq = (SELECT MAX(id) FROM notebooks) WHERE name = \'notebooks\'');
    db.exec('UPDATE SQLITE_SEQUENCE SET seq = (SELECT MAX(id) FROM notebook_collaborators) WHERE name = \'notebook_collaborators\'');
    db.exec('UPDATE SQLITE_SEQUENCE SET seq = (SELECT MAX(id) FROM entries) WHERE name = \'entries\'');

    fs.renameSync(jsonPath, jsonPath + '.backup');
    console.log('Migrated from JSON to SQLite');
  } catch (err) {
    console.error('Migration failed:', err);
  }
}

migrateFromJSON();

export {
  getUsers, getNotebooks, getCollaborators, getEntries, getPages, getBlocks,
  addUser, addNotebook, addCollaborator, addEntry, addPage, addBlock,
  updateNotebook, updateEntry, updatePage, updateBlock,
  deleteNotebook, deletePage, deleteBlock, deleteEntry, removeCollaborator,
  saveDb
};
