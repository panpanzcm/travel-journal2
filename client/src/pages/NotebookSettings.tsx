import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { notebookApi, authApi, uploadApi } from '../api/routes';
import { useAuth } from '../App';

interface Collaborator {
  id: number;
  user_id: number;
  username: string;
  avatar: string;
  role: string;
}

interface SearchUser {
  id: number;
  username: string;
  avatar: string;
}

export default function NotebookSettings() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [notebook, setNotebook] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    const searchUsers = async () => {
      if (searchQuery.length < 1) { setSearchResults([]); return; }
      try {
        const res = await authApi.search(searchQuery);
        setSearchResults(res.data.users || []);
      } catch {}
    };
    const timer = setTimeout(searchUsers, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [nbRes, colRes] = await Promise.all([
        notebookApi.get(Number(id)),
        notebookApi.getCollaborators(Number(id)),
      ]);
      const nb = nbRes.data.notebook;
      setNotebook(nb);
      setTitle(nb.title);
      setDescription(nb.description || '');
      setCoverImage(nb.cover_image || '');
      setCollaborators(colRes.data.collaborators || []);
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveInfo = async () => {
    setSaving(true);
    try {
      await notebookApi.update(Number(id), {
        title,
        description,
        cover_image: coverImage,
      });
      loadData();
    } catch {} finally {
      setSaving(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadApi.upload(file, 'photo');
      setCoverImage(res.data.file.path);
    } catch {} finally {
      setUploading(false);
    }
  };

  const handleInvite = async (userId: number) => {
    try {
      await notebookApi.addCollaborator(Number(id), userId);
      setSearchQuery('');
      setSearchResults([]);
      loadData();
    } catch {}
  };

  const handleRemove = async (userId: number) => {
    if (!confirm('确定移除？')) return;
    try {
      await notebookApi.removeCollaborator(Number(id), userId);
      loadData();
    } catch {}
  };

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!notebook || notebook.owner_id !== user?.id) {
    return <div className="flex items-center justify-center h-screen">无权访问</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <Link to="/" className="text-xl font-bold text-blue-600">Travel Journal</Link>
        <span className="text-gray-400">/</span>
        <Link to={`/notebooks/${id}`} className="text-gray-600 hover:text-blue-600">{notebook.title}</Link>
        <span className="text-gray-400">/</span>
        <span className="font-medium">设置</span>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Cover + Basic Info */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-bold mb-4">基本信息</h2>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">封面</label>
            <div
              className="w-full h-40 rounded-lg bg-gray-100 overflow-hidden mb-2 cursor-pointer relative"
              onClick={() => fileInputRef.current?.click()}
            >
              {coverImage ? (
                <img src={coverImage} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">
                  <div className="text-center">
                    <div className="text-3xl mb-2">📷</div>
                    <div className="text-sm">点击上传封面</div>
                  </div>
                </div>
              )}
              {uploading && (
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <div className="text-white">上传中...</div>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              className="hidden"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">名称</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={handleSaveInfo}
            disabled={saving}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {saving ? '保存中...' : '保存'}
          </button>
        </div>

        {/* Collaborators */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-bold mb-4">共享管理</h2>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">邀请协作者</label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索用户名..."
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {searchResults.length > 0 && (
                <div className="absolute z-10 w-full bg-white border rounded-lg mt-1 max-h-48 overflow-y-auto shadow-lg">
                  {searchResults.map((u) => (
                    <div
                      key={u.id}
                      onClick={() => handleInvite(u.id)}
                      className="p-3 hover:bg-gray-50 cursor-pointer flex items-center gap-3 border-b"
                    >
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-medium">
                        {u.avatar ? (
                          <img src={u.avatar} alt="" className="w-8 h-8 rounded-full" />
                        ) : (
                          u.username[0].toUpperCase()
                        )}
                      </div>
                      <span className="font-medium">{u.username}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">当前协作者</label>
            {collaborators.length === 0 ? (
              <p className="text-gray-400 text-sm">暂无协作者</p>
            ) : (
              <div className="space-y-2">
                {collaborators.map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 font-medium">
                        {c.avatar ? (
                          <img src={c.avatar} alt="" className="w-8 h-8 rounded-full" />
                        ) : (
                          c.username[0].toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-sm">{c.username}</div>
                        <div className="text-xs text-gray-400">{c.role}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemove(c.user_id)}
                      className="text-red-500 hover:underline text-sm"
                    >
                      移除
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-4">
          <Link
            to={`/notebooks/${id}`}
            className="flex-1 text-center py-3 border rounded-lg hover:bg-gray-50"
          >
            返回日记本
          </Link>
          <button
            onClick={async () => {
              if (!confirm('确定删除这个日记本？此操作不可撤销。')) return;
              try {
                await notebookApi.delete(Number(id));
                navigate('/');
              } catch {}
            }}
            className="flex-1 text-center py-3 border border-red-300 text-red-500 rounded-lg hover:bg-red-50"
          >
            删除日记本
          </button>
        </div>
      </div>
    </div>
  );
}
