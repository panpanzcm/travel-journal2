interface BlockData {
  id: number;
  type: string;
  content: string;
  file_path: string;
  thumbnail_path: string;
  style: string;
}

const frameStyles: Record<string, React.CSSProperties> = {
  none: {},
  polaroid: {
    padding: '16px 12px 40px 12px',
    background: '#fff',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    borderRadius: '2px',
  },
  wooden: {
    padding: '10px',
    background: 'linear-gradient(135deg, #d4a574 0%, #c9956b 50%, #b8845c 100%)',
    boxShadow: 'inset 0 0 0 2px #a0714b, 0 2px 8px rgba(0,0,0,0.2)',
    borderRadius: '4px',
  },
  shadow: {
    padding: '8px',
    background: '#fff',
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    borderRadius: '12px',
  },
  vintage: {
    padding: '14px',
    background: '#faf3e0',
    boxShadow: 'inset 0 0 0 3px #d4a574, 0 2px 8px rgba(0,0,0,0.15)',
    borderRadius: '6px',
    border: '2px solid #d4a574',
  },
};

function parseStyle(style: string): Record<string, string> {
  try { return JSON.parse(style); } catch { return {}; }
}

function parseContent(content: string): any {
  try { return JSON.parse(content); } catch { return {}; }
}

export default function BlockRenderer({ block }: { block: BlockData }) {
  const styleObj = parseStyle(block.style);
  const frame = styleObj.frame || 'none';

  if (block.type === 'text') {
    return (
      <div className="w-full h-full p-3 overflow-auto">
        <div className="text-sm whitespace-pre-wrap text-gray-800 leading-relaxed">
          {block.content || ' '}
        </div>
      </div>
    );
  }

  if (block.type === 'image' && block.file_path) {
    const containerStyle = frameStyles[frame] || frameStyles.none;
    return (
      <div className="w-full h-full p-2 flex items-center justify-center">
        <div style={containerStyle} className="max-w-full max-h-full">
          <img
            src={block.file_path}
            alt=""
            className="max-w-full max-h-full object-contain"
            style={{ maxHeight: frame === 'polaroid' ? 'calc(100% - 24px)' : '100%' }}
          />
        </div>
      </div>
    );
  }

  if (block.type === 'video' && block.file_path) {
    return (
      <div className="w-full h-full p-2 flex items-center justify-center bg-black">
        <video src={block.file_path} controls className="max-w-full max-h-full" />
      </div>
    );
  }

  if (block.type === 'audio' && block.file_path) {
    return (
      <div className="w-full h-full p-3 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-2xl mb-2">🎵</div>
          <audio src={block.file_path} controls className="w-full max-w-[250px]" />
        </div>
      </div>
    );
  }

  if (block.type === 'decoration') {
    const content = parseContent(block.content);
    return <DecorationSVG content={content} color={styleObj.color} />;
  }

  if (block.type === 'location') {
    const content = parseContent(block.content);
    return (
      <div className="w-full h-full p-3 flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white">
        <div className="text-3xl mb-1">📍</div>
        <div className="text-sm font-medium text-gray-800 text-center">{content.name || '未知地点'}</div>
        {content.lat && (
          <div className="text-xs text-gray-400 mt-1">{parseFloat(content.lat).toFixed(4)}, {parseFloat(content.lon).toFixed(4)}</div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
      空内容
    </div>
  );
}

function DecorationSVG({ content, color }: { content: any; color?: string }) {
  const c = color || content?.defaultColor || '#e91e63';
  const type = content?.type || content?.decorType || 'star';

  switch (type) {
    case 'star':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <polygon
            points="50,5 61,35 95,35 68,55 79,90 50,70 21,90 32,55 5,35 39,35"
            fill={c} opacity="0.8"
          />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <path
            d="M50,85 L15,50 Q0,35 10,20 Q20,5 35,15 Q42,20 50,35 Q58,20 65,15 Q80,5 90,20 Q100,35 85,50 Z"
            fill={c} opacity="0.8"
          />
        </svg>
      );
    case 'flower':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {[0, 72, 144, 216, 288].map((angle, i) => (
            <ellipse
              key={i}
              cx="50" cy="50"
              rx="12" ry="28"
              fill={c} opacity="0.7"
              transform={`rotate(${angle} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="10" fill="#ffc107" />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="40" fill={c} opacity="0.6" />
          <circle cx="50" cy="50" r="30" fill={c} opacity="0.3" />
          <circle cx="50" cy="50" r="20" fill={c} opacity="0.6" />
        </svg>
      );
    case 'music':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <text x="50" y="65" textAnchor="middle" fontSize="60" opacity="0.8">🎵</text>
        </svg>
      );
    case 'tag':
      return (
        <svg viewBox="0 0 100 40" className="w-full h-full">
          <path d="M0,0 L70,0 L100,20 L70,40 L0,40 Z" fill={c} opacity="0.7" />
          <circle cx="15" cy="20" r="5" fill="white" opacity="0.5" />
        </svg>
      );
    case 'ribbon':
      return (
        <svg viewBox="0 0 100 50" className="w-full h-full">
          <path d="M50,5 L80,15 L80,35 L50,25 L20,35 L20,15 Z" fill={c} opacity="0.7" />
        </svg>
      );
    case 'leaf':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <ellipse cx="40" cy="45" rx="30" ry="18" fill={c} opacity="0.7" transform="rotate(-30 40 45)" />
          <line x1="40" y1="45" x2="85" y2="15" stroke="#666" strokeWidth="2" />
        </svg>
      );
    case 'wavy':
      return (
        <svg viewBox="0 0 200 30" className="w-full h-full">
          <path d="M0,15 Q25,0 50,15 Q75,30 100,15 Q125,0 150,15 Q175,30 200,15"
            fill="none" stroke={c} strokeWidth="2" opacity="0.8" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="35" fill={c} opacity="0.5" />
        </svg>
      );
  }
}
