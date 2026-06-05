const decorations = [
  { type: 'star', name: '星星', defaultColor: '#f59e0b', icon: '★' },
  { type: 'heart', name: '爱心', defaultColor: '#e91e63', icon: '♥' },
  { type: 'flower', name: '花朵', defaultColor: '#ec4899', icon: '✿' },
  { type: 'circle', name: '圆环', defaultColor: '#3b82f6', icon: '◉' },
  { type: 'music', name: '音符', defaultColor: '#8b5cf6', icon: '♪' },
  { type: 'tag', name: '标签', defaultColor: '#10b981', icon: '▷' },
  { type: 'ribbon', name: '蝴蝶结', defaultColor: '#ef4444', icon: '♒' },
  { type: 'leaf', name: '叶子', defaultColor: '#22c55e', icon: '🍃' },
  { type: 'wavy', name: '波浪线', defaultColor: '#06b6d4', icon: '～' },
  { type: 'triangle', name: '三角', defaultColor: '#f97316', icon: '▲' },
  { type: 'diamond', name: '菱形', defaultColor: '#a855f7', icon: '◆' },
  { type: 'sparkle', name: '闪光', defaultColor: '#eab308', icon: '✦' },
];

const colors = [
  '#e91e63', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6',
  '#ec4899', '#ef4444', '#10b981', '#06b6d4', '#6366f1',
  '#f97316', '#14b8a6', '#a855f7', '#78716c', '#475569',
];

interface Props {
  onSelect: (decoration: any) => void;
  onClose: () => void;
}

export default function DecorationPicker({ onSelect, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl p-5 w-[420px] max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">装饰素材库</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">
            ✕
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {decorations.map((d) => (
            <button
              key={d.type}
              onClick={() => onSelect({ type: d.type, name: d.name, defaultColor: d.defaultColor })}
              className="p-3 rounded-xl border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-colors flex flex-col items-center gap-1 group"
            >
              <span
                className="text-2xl w-10 h-10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform"
                style={{ backgroundColor: d.defaultColor + '20', color: d.defaultColor }}
              >
                {d.icon}
              </span>
              <span className="text-xs text-gray-500">{d.name}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t">
          <h4 className="text-sm font-medium text-gray-700 mb-2">颜色选择</h4>
          <div className="grid grid-cols-8 gap-2">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => {
                  const dec = decorations[0];
                  onSelect({ type: dec.type, name: dec.name, defaultColor: c });
                }}
                className="w-8 h-8 rounded-full border-2 border-gray-200 hover:border-gray-400 hover:scale-110 transition-transform"
                style={{ backgroundColor: c }}
                title={c}
              />
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2">点击颜色将创建一个默认形状，你可以在画布中自由调整</p>
        </div>
      </div>
    </div>
  );
}
