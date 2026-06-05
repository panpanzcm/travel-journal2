import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { notebookApi, pageApi } from '../api/routes';
import { useAuth } from '../App';

interface NotebookData {
  id: number;
  title: string;
  description: string;
  cover_image: string;
  latitude: number | null;
  longitude: number | null;
  location_name: string;
  is_public: number;
  owner_id: number;
  owner: { id: number; username: string; avatar: string };
}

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
  author_avatar: string;
  block_count: number;
  created_at: string;
}

export default function NotebookDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notebook, setNotebook] = useState<NotebookData | null>(null);
  const [pages, setPages] = useState<PageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewPage, setShowNewPage] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [locationResults, setLocationResults] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lon: number; name: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isOwner = notebook?.owner_id === user?.id;

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    const searchLocation = async () => {
      if (locationSearch.length < 2) { setLocationResults([]); return; }
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationSearch)}&limit=5`);
        const data = await res.json();
        setLocationResults(data);
      } catch {}
    };
    const timer = setTimeout(searchLocation, 300);
    return () => clearTimeout(timer);
  }, [locationSearch]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [nbRes, pagesRes] = await Promise.all([
        notebookApi.get(Number(id)),
        pageApi.list(Number(id)),
      ]);
      setNotebook(nbRes.data.notebook);
      setPages(pagesRes.data.pages || []);
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectLocation = (result: any) => {
    setSelectedLocation({
      lat: parseFloat(result.lat),
      lon: parseFloat(result.lon),
      name: result.display_name.split(',').slice(0, 2).join(',')
    });
    setLocationSearch(result.display_name.split(',').slice(0, 2).join(','));
    setLocationResults([]);
  };

  const handleCreatePage = async () => {
    if (!newTitle.trim()) return;
    setSubmitting(true);
    try {
      await pageApi.create(Number(id), {
        title: newTitle.trim(),
        location_name: selectedLocation?.name || '',
        latitude: selectedLocation?.lat || null,
        longitude: selectedLocation?.lon || null,
      });
      setShowNewPage(false);
      setNewTitle('');
      setLocationSearch('');
      setSelectedLocation(null);
      loadData();
    } catch {} finally {
      setSubmitting(false);
    }
  };

  const handleDeletePage = async (pageId: number) => {
    if (!confirm('确定删除这个页面？')) return;
    try {
      await pageApi.delete(pageId);
      loadData();
    } catch {}
  };

  const hasLocations = pages.some(p => p.latitude && p.longitude);

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }
  if (!notebook) {
    return <div className="flex items-center justify-center h-screen">记录本不存在</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-xl font-bold text-blue-600">Travel Journal</Link>
          <span className="text-gray-400">/</span>
          <span className="font-medium text-gray-800">{notebook.title}</span>
        </div>
        <div className="flex items-center gap-3">
          {hasLocations && (
            <Link
              to={`/notebooks/${id}/route`}
              className="text-sm bg-green-50 text-green-700 px-3 py-1.5 rounded-lg hover:bg-green-100 flex items-center gap-1"
            >
              🗺️ 路线图
            </Link>
          )}
          {isOwner && (
            <Link
              to={`/notebooks/${id}/settings`}
              className="text-sm bg-gray-50 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100"
            >
              ⚙️ 设置
            </Link>
          )}
        </div>
      </header>

      <div className="max-w-5xl mx-auto p-4">
        <div className="bg-white rounded-xl shadow overflow-hidden mb-6">
          {notebook.cover_image ? (
            <div className="h-48 overflow-hidden">
              <img src={notebook.cover_image} alt="" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="h-32 bg-gradient-to-r from-blue-400 to-purple-500" />
          )}
          <div className="p-5">
            <h1 className="text-2xl font-bold">{notebook.title}</h1>
            {notebook.description && <p className="text-gray-600 mt-2">{notebook.description}</p>}
            <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
              {notebook.location_name && <span>📍 {notebook.location_name}</span>}
              {notebook.owner && <span>by {notebook.owner.username}</span>}
              <span>{pages.length} 页</span>
            </div>
          </div>
        </div>

        {/* Route Map Preview */}
        {hasLocations && (
          <div className="mb-6">
            <Link
              to={`/notebooks/${id}/route`}
              className="block bg-white rounded-xl shadow p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-lg">🗺️ 旅行路线</h3>
                  <p className="text-gray-500 text-sm mt-1">
                    {pages.filter(p => p.latitude && p.longitude).length} 个地点已标记
                  </p>
                </div>
                <span className="text-blue-500">查看路线图 →</span>
              </div>
              <div className="flex items-center gap-1 mt-3 text-sm text-gray-600 overflow-x-auto">
                {pages
                  .filter(p => p.location_name && p.latitude && p.longitude)
                  .sort((a, b) => a.order_index - b.order_index)
                  .map((p, i) => (
                    <span key={p.id} className="flex items-center gap-1 whitespace-nowrap">
                      {i > 0 && <span className="text-gray-400">→</span>}
                      <span className="bg-gray-100 px-2 py-1 rounded">{p.location_name}</span>
                    </span>
                  ))}
              </div>
            </Link>
          </div>
        )}

        {/* Page Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {showNewPage ? (
            <div className="bg-white rounded-xl shadow p-5 border-2 border-blue-400">
              <h3 className="font-bold text-lg mb-3">新建页面</h3>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="页面标题"
                className="w-full px-3 py-2 border rounded mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <div className="relative mb-3">
                <input
                  type="text"
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  placeholder="地点 (可选)"
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {locationResults.length > 0 && (
                  <div className="absolute z-10 w-full bg-white border rounded mt-1 max-h-40 overflow-y-auto shadow-lg">
                    {locationResults.map((r: any) => (
                      <div
                        key={r.place_id}
                        onClick={() => handleSelectLocation(r)}
                        className="p-2 hover:bg-gray-50 cursor-pointer text-sm border-b"
                      >
                        {r.display_name.split(',').slice(0, 2).join(',')}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setShowNewPage(false); setNewTitle(''); setLocationSearch(''); setSelectedLocation(null); }}
                  className="flex-1 py-2 border rounded hover:bg-gray-50 text-sm"
                >
                  取消
                </button>
                <button
                  onClick={handleCreatePage}
                  disabled={submitting || !newTitle.trim()}
                  className="flex-1 bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:opacity-50 text-sm"
                >
                  {submitting ? '创建中...' : '创建'}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowNewPage(true)}
              className="bg-white rounded-xl shadow border-2 border-dashed border-gray-300 p-5 text-center text-gray-500 hover:border-blue-400 hover:text-blue-500 transition-colors min-h-[120px] flex flex-col items-center justify-center"
            >
              <span className="text-2xl mb-2">+</span>
              <span>添加页面</span>
            </button>
          )}

          {pages.map((page) => (
            <div key={page.id} className="bg-white rounded-xl shadow hover:shadow-md transition-shadow group">
              <Link to={`/notebooks/${id}/page/${page.id}`} className="block p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-bold text-lg truncate flex-1">{page.title}</h3>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500 mt-2">
                  <span>📄 {page.block_count} 个内容块</span>
                  {page.location_name && <span>📍 {page.location_name}</span>}
                </div>
                <div className="text-xs text-gray-400 mt-3">
                  {new Date(page.created_at).toLocaleDateString()}
                </div>
              </Link>
              <div className="px-5 pb-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => { e.preventDefault(); handleDeletePage(page.id); }}
                  className="text-xs text-red-500 hover:underline"
                >
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>

        {pages.length === 0 && !showNewPage && (
          <div className="text-center text-gray-500 py-16">
            <div className="text-4xl mb-4">📖</div>
            <p className="text-lg">还没有页面</p>
            <p className="text-sm">点击上方按钮创建第一页</p>
          </div>
        )}
      </div>
    </div>
  );
}
