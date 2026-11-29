import React, { useState } from 'react';
import { ActStage, Language } from '../../../types';
import { soundEngine } from '../../../utils/soundEngine';

interface PicturesAppProps {
  lang: Language;
  actStage: ActStage;
  onDiscoverAnomaly: (key: string, subtitle?: string) => void;
}

type AlbumPhotoId = 'birthday_1981' | 'family_1983' | 'coast_1982' | 'autumn_1980';

export const PicturesApp: React.FC<PicturesAppProps> = ({
  lang,
  onDiscoverAnomaly,
}) => {
  const [selected, setSelected] = useState<AlbumPhotoId>('birthday_1981');

  const items: Array<{
    id: AlbumPhotoId;
    nameZh: string;
    nameEn: string;
    date: string;
  }> = [
    {
      id: 'birthday_1981',
      nameZh: '生日留念（1981）',
      nameEn: 'Birthday 1981',
      date: '1981-06-14',
    },
    {
      id: 'family_1983',
      nameZh: '家庭合影（1983）',
      nameEn: 'Family 1983',
      date: '1983-09-20',
    },
    {
      id: 'coast_1982',
      nameZh: '海边休假（1982）',
      nameEn: 'Coast Trip 1982',
      date: '1982-08-09',
    },
    {
      id: 'autumn_1980',
      nameZh: '秋日公园（1980）',
      nameEn: 'Park Bench 1980',
      date: '1980-10-03',
    },
  ];

  const handleSelect = (id: AlbumPhotoId) => {
    soundEngine.playKeyClick();
    setSelected(id);
    if (id === 'family_1983') {
      onDiscoverAnomaly('album_family_1983');
    }
  };

  return (
    <div className="os-split-explorer" data-testid="photo-album-app">
      <aside className="os-file-sidebar">
        <div className="os-sidebar-head">
          {lang === 'zh' ? '个人相册' : 'PHOTO ALBUM'}
        </div>
        <div className="os-file-list">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`album-item-${item.id}`}
              className={`os-file-item ${
                item.id === selected ? 'selected' : ''
              }`}
              onClick={() => handleSelect(item.id)}
            >
              <span className="os-file-name">
                {lang === 'zh' ? item.nameZh : item.nameEn}
              </span>
              <span className="os-file-meta">{item.date}</span>
            </button>
          ))}
        </div>
      </aside>

      <div className="os-pic-viewer" data-testid="album-viewer">
        {selected === 'birthday_1981' && <Birthday1981Svg lang={lang} />}
        {selected === 'family_1983' && <FamilyDigital1983Svg lang={lang} />}
        {selected === 'coast_1982' && <Coast1982Svg lang={lang} />}
        {selected === 'autumn_1980' && <Autumn1980Svg lang={lang} />}
      </div>
    </div>
  );
};

const Birthday1981Svg: React.FC<{ lang: Language }> = ({ lang }) => (
  <svg viewBox="0 0 360 240" className="os-pixel-svg" role="img">
    <rect width="360" height="240" fill="#1e1b18" />
    <rect x="20" y="14" width="320" height="176" fill="#3a2f26" stroke="#8a7c68" strokeWidth="2" />
    <path d="M 40 34 Q 180 54 320 34" fill="none" stroke="#d49b4b" strokeWidth="3" strokeDasharray="8 4" />
    <rect x="148" y="88" width="64" height="82" fill="#6b5145" />
    <ellipse cx="180" cy="68" rx="18" ry="22" fill="#8f7d6c" />
    <rect x="166" y="54" width="28" height="26" fill="#68584b" opacity="0.88" />
    <rect x="170" y="58" width="20" height="18" fill="#4f4339" opacity="0.82" />
    <rect x="144" y="142" width="72" height="32" fill="#dfd5c3" stroke="#5a4534" strokeWidth="2" />
    <rect x="144" y="142" width="72" height="10" fill="#c97a7e" />
    <rect x="170" y="124" width="4" height="18" fill="#f0c850" />
    <rect x="186" y="124" width="4" height="18" fill="#f0c850" />
    <circle cx="172" cy="121" r="3" fill="#ff9933" />
    <circle cx="188" cy="121" r="3" fill="#ff9933" />
    <text x="180" y="167" textAnchor="middle" fill="#4a1f24" fontSize="14" fontFamily="monospace" fontWeight="bold">
      25
    </text>
    <text x="22" y="210" fill="#dfd7c8" fontSize="10" fontFamily="monospace" fontWeight="bold">
      {lang === 'zh'
        ? '1981年6月14日 · 25岁生日留念（餐桌旁）'
        : 'June 14, 1981 · 25th Birthday at Home'}
    </text>
    <text x="22" y="226" fill="#a89f90" fontSize="8.5" fontFamily="monospace">
      {lang === 'zh'
        ? '拍摄人：████████ · 地点：西街寓所'
        : 'Taken by: ████████ · Location: West St.'}
    </text>
  </svg>
);

const FamilyDigital1983Svg: React.FC<{ lang: Language }> = ({ lang }) => (
  <svg viewBox="0 0 360 240" className="os-pixel-svg" role="img">
    <rect width="360" height="240" fill="#141618" />
    <rect x="20" y="14" width="320" height="176" fill="#2c2620" stroke="#78828a" strokeWidth="2" />
    <rect x="66" y="102" width="56" height="86" fill="#24272a" />
    <rect x="76" y="54" width="36" height="44" fill="#9a8d7d" />
    {/* Digital black pixel-block corruption over protagonist's face */}
    <rect x="70" y="48" width="48" height="48" fill="#050506" />
    <rect x="64" y="60" width="12" height="12" fill="#050506" />
    <rect x="114" y="54" width="10" height="16" fill="#050506" />
    <rect x="78" y="44" width="16" height="8" fill="#182024" />
    <rect x="86" y="88" width="24" height="10" fill="#050506" />
    <rect x="150" y="96" width="58" height="92" fill="#4f463d" />
    <rect x="163" y="52" width="32" height="40" fill="#8b7d6e" />
    <rect x="165" y="56" width="12" height="12" fill="#5e5449" />
    <rect x="179" y="58" width="12" height="14" fill="#494139" />
    <rect x="169" y="72" width="18" height="12" fill="#52483e" />
    <rect x="234" y="118" width="46" height="70" fill="#5e5348" />
    <rect x="244" y="80" width="26" height="34" fill="#948678" />
    <rect x="247" y="84" width="10" height="10" fill="#5a5046" />
    <rect x="257" y="88" width="10" height="12" fill="#463e36" />
    <text x="22" y="210" fill="#dfd7c8" fontSize="10" fontFamily="monospace" fontWeight="bold">
      {lang === 'zh'
        ? '1983年9月20日 · 家庭合影（数字扫描件）'
        : 'Sept 20, 1983 · Family Portrait (Digital Scan)'}
    </text>
    <text x="22" y="226" fill="#a89f90" fontSize="8.5" fontFamily="monospace">
      {lang === 'zh'
        ? '归属人：████████ · 图像扇区异常'
        : 'Owner: ████████ · Image Sector Fault'}
    </text>
  </svg>
);

const Coast1982Svg: React.FC<{ lang: Language }> = ({ lang }) => (
  <svg viewBox="0 0 360 240" className="os-pixel-svg" role="img">
    <rect width="360" height="240" fill="#181b1e" />
    <rect x="20" y="14" width="320" height="176" fill="#4e6372" stroke="#8a969e" strokeWidth="2" />
    <rect x="20" y="96" width="320" height="44" fill="#2d4758" />
    <rect x="20" y="140" width="320" height="50" fill="#9c8e74" />
    <rect x="128" y="96" width="34" height="68" fill="#3b3630" />
    <rect x="134" y="68" width="22" height="24" fill="#48423b" />
    <rect x="192" y="114" width="26" height="50" fill="#4a4239" />
    <rect x="196" y="92" width="18" height="20" fill="#524a42" />
    <text x="22" y="210" fill="#dfd7c8" fontSize="10" fontFamily="monospace" fontWeight="bold">
      {lang === 'zh'
        ? '1982年8月9日 · 东海岸夏季休假'
        : 'Aug 9, 1982 · East Coast Vacation'}
    </text>
    <text x="22" y="226" fill="#a89f90" fontSize="8.5" fontFamily="monospace">
      {lang === 'zh'
        ? '登记人：████████ · 胶片编号 14'
        : 'Filed by: ████████ · Roll 14'}
    </text>
  </svg>
);

const Autumn1980Svg: React.FC<{ lang: Language }> = ({ lang }) => (
  <svg viewBox="0 0 360 240" className="os-pixel-svg" role="img">
    <rect width="360" height="240" fill="#1b1815" />
    <rect x="20" y="14" width="320" height="176" fill="#4f4538" stroke="#8a7e6d" strokeWidth="2" />
    <rect x="20" y="128" width="320" height="62" fill="#3a3228" />
    <rect x="52" y="42" width="18" height="90" fill="#2c241b" />
    <circle cx="61" cy="44" r="24" fill="#6f4d32" />
    <rect x="130" y="118" width="100" height="22" fill="#6e5a44" />
    <rect x="166" y="76" width="28" height="44" fill="#2e2a26" />
    <rect x="170" y="54" width="20" height="20" fill="#181412" />
    <text x="22" y="210" fill="#dfd7c8" fontSize="10" fontFamily="monospace" fontWeight="bold">
      {lang === 'zh'
        ? '1980年10月3日 · 市政公园长椅'
        : 'Oct 3, 1980 · Municipal Park Bench'}
    </text>
    <text x="22" y="226" fill="#a89f90" fontSize="8.5" fontFamily="monospace">
      {lang === 'zh'
        ? '备注：底片轻微褪色'
        : 'Note: Minor emulsion fade'}
    </text>
  </svg>
);
