import { Router, Response } from 'express';
import * as db from '../database';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

function canEditNotebook(notebookId: number, userId: number | undefined): boolean {
  const notebooks = db.getNotebooks();
  const notebook = notebooks.find(n => n.id === notebookId);
  if (!notebook) return false;
  if (notebook.owner_id === userId) return true;
  const collabs = db.getCollaborators();
  return collabs.some(c => c.notebook_id === notebookId && c.user_id === userId);
}

function getPageNotebookId(pageId: number): number | null {
  const pages = db.getPages();
  const page = pages.find(p => p.id === pageId);
  return page ? page.notebook_id : null;
}

router.post('/:pageId/blocks', authMiddleware, (req: AuthRequest, res: Response): void => {
  const { pageId } = req.params;
  const pid = parseInt(pageId);
  const { type, content, file_path, thumbnail_path, position_x, position_y, width, height, style } = req.body;

  const notebookId = getPageNotebookId(pid);
  if (!notebookId || !canEditNotebook(notebookId, req.userId)) {
    res.status(403).json({ error: '无权编辑' });
    return;
  }

  const validTypes = ['text', 'image', 'video', 'audio', 'decoration', 'location'];
  if (!validTypes.includes(type)) {
    res.status(400).json({ error: '无效的 Block 类型' });
    return;
  }

  const blocks = db.getBlocks().filter(b => b.page_id === pid);
  const orderIndex = blocks.length > 0 ? Math.max(...blocks.map(b => b.order_index)) + 1 : 0;

  const block = db.addBlock({
    page_id: pid,
    type: type || 'text',
    content: content || '',
    file_path: file_path || '',
    thumbnail_path: thumbnail_path || '',
    position_x: position_x ?? 0,
    position_y: position_y ?? 0,
    width: width ?? (type === 'text' ? 300 : 200),
    height: height ?? (type === 'text' ? 200 : 200),
    style: style || '{}',
    order_index: orderIndex,
  });

  res.status(201).json({ block });
});

router.put('/:blockId', authMiddleware, (req: AuthRequest, res: Response): void => {
  const { blockId } = req.params;
  const bid = parseInt(blockId);
  const { content, file_path, thumbnail_path, position_x, position_y, width, height, style, order_index } = req.body;

  const blocks = db.getBlocks();
  const block = blocks.find(b => b.id === bid);

  if (!block) {
    res.status(404).json({ error: 'Block 不存在' });
    return;
  }

  const notebookId = getPageNotebookId(block.page_id);
  if (!notebookId || !canEditNotebook(notebookId, req.userId)) {
    res.status(403).json({ error: '无权编辑' });
    return;
  }

  const updated = db.updateBlock(bid, {
    content: content ?? block.content,
    file_path: file_path ?? block.file_path,
    thumbnail_path: thumbnail_path ?? block.thumbnail_path,
    position_x: position_x ?? block.position_x,
    position_y: position_y ?? block.position_y,
    width: width ?? block.width,
    height: height ?? block.height,
    style: style ?? block.style,
    order_index: order_index ?? block.order_index,
  });

  res.json({ block: updated });
});

router.delete('/:blockId', authMiddleware, (req: AuthRequest, res: Response): void => {
  const { blockId } = req.params;
  const bid = parseInt(blockId);

  const blocks = db.getBlocks();
  const block = blocks.find(b => b.id === bid);

  if (!block) {
    res.status(404).json({ error: 'Block 不存在' });
    return;
  }

  const notebookId = getPageNotebookId(block.page_id);
  if (!notebookId || !canEditNotebook(notebookId, req.userId)) {
    res.status(403).json({ error: '无权删除' });
    return;
  }

  db.deleteBlock(bid);
  res.json({ success: true });
});

export default router;
