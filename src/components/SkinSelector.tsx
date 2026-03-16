import { SKINS } from '../game/constants';
import type { Skin } from '../game/types';

interface SkinSelectorProps {
  selected: Skin;
  onSelect: (skin: Skin) => void;
}

export function SkinSelector({ selected, onSelect }: SkinSelectorProps) {
  return (
    <div className="skin-selector">
      <div className="skin-grid">
        {SKINS.map((skin) => (
          <button
            key={skin.id}
            className={`skin-option ${selected.id === skin.id ? 'skin-selected' : ''}`}
            onClick={() => onSelect(skin)}
            title={skin.name}
          >
            <div
              className="skin-preview"
              style={{
                background: `linear-gradient(135deg, ${skin.primary}, ${skin.secondary})`,
                boxShadow: selected.id === skin.id ? `0 0 12px ${skin.primary}` : 'none',
              }}
            />
            <span className="skin-name">{skin.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
