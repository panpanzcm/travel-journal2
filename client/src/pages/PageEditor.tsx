import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DndContext, useDraggable, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { pageApi, blockApi, uploadApi } from '../api/routes';
import { useAuth } from '../App';
import BlockRenderer from '../components/BlockRenderer';
import DecorationPicker from '../components/DecorationPicker';

interface PageData {
  id: number;
  notebook_id: number;
  author_id: number;
  title: string;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  order_index: number;
  author_username: string;
}

interface BlockData {
  id: number;
  page_id: number;
  type: string;
  content: string;
  file_path: string;
  thumbnail_path: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  style: string;
  order_index: number;
}

interface LocationPlace {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

const blockDefaults: Record<string, { w: number; h: number }> = {
  text: { w: 360, h: 200 },
  image: { w: 280, h: 220 },
  video: { w: 320, h: 240 },
  audio: { w: 320, h: 80 },
  decoration: { w: 120, h: 120 },
  location: { w: 280, h: 100 },
};

export default function PageEditor() {
  const { id: notebookId, pageId } = useParams<{ id: string; pageId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [page, setPage] = useState<PageData | null>(null);
  const [blocks, setBlocks] = useState<BlockData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBlock, setSelectedBlock] = useState<BlockData | null>(null);
  const [showDecorPicker, setShowDecorPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [locSearch, setLocSearch] = useState('');
  const [locResults, setLocResults] = useState<LocationPlace[]>([]);
  const [uploading, setUploading] = useState(false);
  const [editingText, setEditingText] = useState<{ id: number; content: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  useEffect(() => { loadPage(); }, [pageId]);

  useEffect(() => {
    const search = async () => {
      if (locSearch.length < 2) { setLocResults([]); return; }
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locSearch)}&limit=5`);
        setLocResults(await res.json());
      } catch {}
    };
    const t = setTimeout(search, 300);
    return () => clearTimeout(t);
  }, [locSearch]);

  const loadPage = async () => {
    setLoading(true);
    try {
      const res = await pageApi.get(Number(pageId));
      setPage(res.data.page);
      setBlocks(res.data.blocks || []);
    } catch { navigate(`/notebooks/${notebookId}`); } finally { setLoading(false); }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      for (const block of blocks) {
        await blockApi.update(block.id, {
          position_x: block.position_x,
          position_y: block.position_y,
          width: block.width,
          height: block.height,
          content: block.content,
          style: block.style,
          order_index: block.order_index,
        });
      }
    } catch {} finally { setIsSaving(false); }
  };

  const addBlock = async (type: string, extra: any = {}) => {
    const def = blockDefaults[type] || { w: 200, h: 200 };
    try {
      const res = await blockApi.create(Number(pageId), {
        type,
        content: extra.content || '',
        file_path: extra.file_path || '',
        thumbnail_path: extra.thumbnail_path || '',
        position_x: 40,
        position_y: 40 + blocks.length * 30,
        width: def.w,
        height: def.h,
        style: extra.style || '{}',
      });
      setBlocks([...blocks, res.data.block]);
    } catch {}
  };

  const handleDecorSelect = async (decoration: any) => {
    setShowDecorPicker(false);
    await addBlock('decoration', {
      content: JSON.stringify(decoration),
      style: JSON.stringify({ decorType: decoration.type, color: decoration.defaultColor }),
    });
  };

  const handleLocationSelect = async (place: LocationPlace) => {
    setShowLocationPicker(false);
    setLocSearch('');
    setLocResults([]);
    await addBlock('location', {
      content: JSON.stringify({
        name: place.display_name.split(',').slice(0, 2).join(','),
        lat: place.lat,
        lon: place.lon,
      }),
    });
  };

  const handleFileUpload = async (type: string, accept: string, uploadType: string) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setUploading(true);
      try {
        const res = await uploadApi.upload(file, uploadType);
        await addBlock(type, {
          file_path: res.data.file.path,
          thumbnail_path: res.data.file.thumbnail_path,
        });
      } catch {} finally { setUploading(false); }
    };
    input.click();
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, delta } = event;
    const blockId = Number(active.id);
    setBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== blockId) return b;
        return {
          ...b,
          position_x: Math.max(0, b.position_x + delta.x),
          position_y: Math.max(0, b.position_y + delta.y),
        };
      })
    );
  };

  const updateBlockProp = useCallback(
    (blockId: number, key: string, value: any) => {
      setBlocks((prev) =>
        prev.map((b) => (b.id === blockId ? { ...b, [key]: value } : b))
      );
      setSelectedBlock((prev) => (prev?.id === blockId ? { ...prev, [key]: value } : prev));
    },
    []
  );

  const removeBlock = useCallback(
    async (blockId: number) => {
      try {
        await blockApi.delete(blockId);
        setBlocks((prev) => prev.filter((b) => b.id !== blockId));
        setSelectedBlock(null);
      } catch {}
    },
    []
  );

  const saveTextEdit = () => {
    if (!editingText) return;
    setBlocks((prev) =>
      prev.map((b) => (b.id === editingText.id ? { ...b, content: editingText.content } : b))
    );
    setEditingText(null);
  };

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!page) return <div className="flex items-center justify-center h-screen">页面不存在</div>;

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm px-4 py-2 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(`/notebooks/${notebookId}`)} className="text-gray-500 hover:text-gray-700">← 返回</button>
          <span className="text-gray-300">|</span>
          <input
            type="text"
            value={page.title}
            onChange={(e) => setPage({ ...page, title: e.target.value })}
            className="font-bold text-lg bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none px-1"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">{blocks.length} 个内容块</span>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="bg-blue-500 text-white px-4 py-1.5 rounded-lg hover:bg-blue-600 disabled:opacity-50 text-sm font-medium"
          >
            {isSaving ? '保存中...' : '💾 保存'}
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Toolbar */}
        <div className="w-16 bg-white shadow-sm flex flex-col items-center py-3 gap-1 shrink-0 z-10">
          <ToolBtn icon="T" label="文本" onClick={() => addBlock('text', { content: '在此输入文字...' })} />
          <ToolBtn icon="🖼" label="图片" onClick={() => handleFileUpload('image', 'image/*', 'photo')} />
          <ToolBtn icon="🎬" label="视频" onClick={() => handleFileUpload('video', 'video/*', 'video')} />
          <ToolBtn icon="🎵" label="音频" onClick={() => handleFileUpload('audio', 'audio/*', 'audio')} />
          <div className="w-10 h-px bg-gray-200 my-1" />
          <ToolBtn icon="🎀" label="装饰" onClick={() => setShowDecorPicker(true)} />
          <ToolBtn icon="📍" label="地点" onClick={() => setShowLocationPicker(true)} />
        </div>

        {/* Canvas */}
        <DndContext onDragEnd={handleDragEnd} sensors={sensors}>
          <div className="flex-1 overflow-auto p-4">
            <div
              className="relative bg-white rounded-xl shadow-inner mx-auto min-h-[600px]"
              style={{ width: 900, minHeight: 800 }}
            >
              {blocks.map((block) => (
                <DraggableBlock
                  key={block.id}
                  block={block}
                  isSelected={selectedBlock?.id === block.id}
                  onSelect={() => setSelectedBlock(block)}
                  onDblClick={() => {
                    if (block.type === 'text') {
                      setEditingText({ id: block.id, content: block.content });
                    }
                  }}
                />
              ))}
              {blocks.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-300 select-none">
                  <div className="text-center">
                    <div className="text-4xl mb-2">✨</div>
                    <div>从左侧工具栏添加内容</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </DndContext>

        {/* Right Properties Panel */}
        {selectedBlock && (
          <div className="w-56 bg-white shadow-sm p-4 overflow-y-auto shrink-0 z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm">属性</h3>
              <button
                onClick={() => setSelectedBlock(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">类型</label>
                <span className="text-sm font-medium">
                  {{ text: '📝 文本', image: '🖼 图片', video: '🎬 视频', audio: '🎵 音频', decoration: '🎀 装饰', location: '📍 地点' }[selectedBlock.type]}
                </span>
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">宽度</label>
                <input
                  type="number"
                  value={selectedBlock.width}
                  onChange={(e) => updateBlockProp(selectedBlock.id, 'width', Number(e.target.value))}
                  className="w-full px-2 py-1 border rounded text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">高度</label>
                <input
                  type="number"
                  value={selectedBlock.height}
                  onChange={(e) => updateBlockProp(selectedBlock.id, 'height', Number(e.target.value))}
                  className="w-full px-2 py-1 border rounded text-sm"
                />
              </div>

              {(selectedBlock.type === 'image' || selectedBlock.type === 'decoration') && (
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    {selectedBlock.type === 'image' ? '相框样式' : '样式'}
                  </label>
                  <select
                    value={(() => { try { return JSON.parse(selectedBlock.style).frame || 'none'; } catch { return 'none'; } })()}
                    onChange={(e) => {
                      try {
                        const s = JSON.parse(selectedBlock.style);
                        s.frame = e.target.value;
                        updateBlockProp(selectedBlock.id, 'style', JSON.stringify(s));
                      } catch {}
                    }}
                    className="w-full px-2 py-1 border rounded text-sm"
                  >
                    <option value="none">无边框</option>
                    <option value="polaroid">拍立得</option>
                    <option value="wooden">木纹框</option>
                    <option value="shadow">圆角阴影</option>
                    <option value="vintage">复古花框</option>
                  </select>
                </div>
              )}

              <div className="pt-3 border-t">
                <button
                  onClick={() => removeBlock(selectedBlock.id)}
                  className="w-full py-2 text-red-500 border border-red-300 rounded-lg hover:bg-red-50 text-sm"
                >
                  🗑 删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Decoration Picker Modal */}
      {showDecorPicker && (
        <DecorationPicker
          onSelect={handleDecorSelect}
          onClose={() => setShowDecorPicker(false)}
        />
      )}

      {/* Location Picker Modal */}
      {showLocationPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowLocationPicker(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-96 p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-3">搜索地点</h3>
            <input
              type="text"
              value={locSearch}
              onChange={(e) => setLocSearch(e.target.value)}
              placeholder="输入地名..."
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3"
              autoFocus
            />
            {locResults.length > 0 && (
              <div className="max-h-60 overflow-y-auto border rounded-lg">
                {locResults.map((r) => (
                  <div
                    key={r.place_id}
                    onClick={() => handleLocationSelect(r)}
                    className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                  >
                    <div className="text-sm font-medium">{r.display_name.split(',').slice(0, 2).join(',')}</div>
                    <div className="text-xs text-gray-400">{r.display_name.split(',').slice(2).join(',')}</div>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowLocationPicker(false)}
              className="w-full mt-3 py-2 border rounded-lg hover:bg-gray-50 text-sm"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Text Edit Modal */}
      {editingText && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={saveTextEdit}>
          <div className="bg-white rounded-xl shadow-2xl w-[600px] p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-3">编辑文本</h3>
            <textarea
              value={editingText.content}
              onChange={(e) => setEditingText({ ...editingText, content: e.target.value })}
              rows={10}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              autoFocus
            />
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => setEditingText(null)}
                className="flex-1 py-2 border rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={saveTextEdit}
                className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Uploading overlay */}
      {uploading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="bg-white rounded-xl px-8 py-4 shadow-xl text-sm">上传中...</div>
        </div>
      )}
    </div>
  );
}

function ToolBtn({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-10 h-10 flex flex-col items-center justify-center rounded-lg hover:bg-blue-50 hover:text-blue-600 text-gray-600 transition-colors"
      title={label}
    >
      <span className="text-lg leading-none">{icon}</span>
    </button>
  );
}

function DraggableBlock({
  block,
  isSelected,
  onSelect,
  onDblClick,
}: {
  block: BlockData;
  isSelected: boolean;
  onSelect: () => void;
  onDblClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: String(block.id) });
  const dragStyle = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      onClick={onSelect}
      onDoubleClick={onDblClick}
      className={`absolute cursor-move group ${isSelected ? 'ring-2 ring-blue-400 ring-offset-1' : 'hover:ring-1 hover:ring-gray-300'}`}
      style={{
        left: block.position_x,
        top: block.position_y,
        width: block.width,
        height: block.height,
        touchAction: 'none',
        ...dragStyle,
      }}
    >
      <div
        {...listeners}
        {...attributes}
        className="absolute top-0 left-0 right-0 h-6 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-t cursor-move z-10 flex items-center justify-center"
      >
        <span className="text-xs text-gray-500">拖拽移动</span>
      </div>
      <div className="w-full h-full overflow-hidden border border-gray-200 rounded">
        <BlockRenderer block={block} />
      </div>
    </div>
  );
}
