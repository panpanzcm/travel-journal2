import { Router, Response } from 'express';
import * as db from '../database';
import { authMiddleware, optionalAuth, AuthRequest } from '../middleware/auth';

const router = Router();

function canAccessNotebook(notebookId: number, userId: number | undefined): boolean {
  const notebooks = db.getNotebooks();
  const notebook = notebooks.find(n => n.id === notebookId);
  if (!notebook) return false;
  if (notebook.is_public) return true;
  if (notebook.owner_id === userId) return true;
  const collabs = db.getCollaborators();
  return collabs.some(c => c.notebook_id === notebookId && c.user_id === userId);
}

function canEditNotebook(notebookId: number, userId: number | undefined): boolean {
  const notebooks = db.getNotebooks();
  const notebook = notebooks.find(n => n.id === notebookId);
  if (!notebook) return false;
  if (notebook.owner_id === userId) return true;
  const collabs = db.getCollaborators();
  return collabs.some(c => c.notebook_id === notebookId && c.user_id === userId);
}

router.get('/:id', optionalAuth, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const pid = parseInt(id);

  const pages = db.getPages();
  const page = pages.find(p => p.id === pid);

  if (!page) {
    res.status(404).json({ error: '页面不存在' });
    return;
  }

  if (!canAccessNotebook(page.notebook_id, req.userId)) {
    res.status(403).json({ error: '无权访问' });
    return;
  }

  const users = db.getUsers();
  const author = users.find(u => u.id === page.author_id);
  const blocks = db.getBlocks()
    .filter(b => b.page_id === pid)
    .sort((a, b) => a.order_index - b.order_index);

  res.json({
    page: {
      ...page,
      author_username: author?.username || '',
      author_avatar: author?.avatar || '',
    },
    blocks,
  });
});

router.put('/:id', authMiddleware, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const pid = parseInt(id);
  const { title, location_name, latitude, longitude, order_index } = req.body;

  const pages = db.getPages();
  const page = pages.find(p => p.id === pid);

  if (!page) {
    res.status(404).json({ error: '页面不存在' });
    return;
  }

  if (!canEditNotebook(page.notebook_id, req.userId)) {
    res.status(403).json({ error: '无权编辑' });
    return;
  }

  const updated = db.updatePage(pid, {
    title: title ?? page.title,
    location_name: location_name ?? page.location_name,
    latitude: latitude ?? page.latitude,
    longitude: longitude ?? page.longitude,
    order_index: order_index ?? page.order_index,
  });

  db.updateNotebook(page.notebook_id, {});
  res.json({ page: updated });
});

router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const pid = parseInt(id);

  const pages = db.getPages();
  const page = pages.find(p => p.id === pid);

  if (!page) {
    res.status(404).json({ error: '页面不存在' });
    return;
  }

  if (!canEditNotebook(page.notebook_id, req.userId)) {
    res.status(403).json({ error: '无权删除' });
    return;
  }

  db.deletePage(pid);
  res.json({ success: true });
});

export default router;
