import { useState } from 'react';
import { SKINS } from '../game/constants';
import type { Skin } from '../game/types';
import { SkinSelector } from './SkinSelector';

interface StartScreenProps {
  onStart: (name: string, skin: Skin) => void;
}

export function StartScreen({ onStart }: StartScreenProps) {
  const [name, setName] = useState('Player');
  const [skin, setSkin] = useState<Skin>(SKINS[0]);

  const handleStart = () => {
    const trimmed = name.trim() || 'Player';
    onStart(trimmed, skin);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleStart();
  };

  return (
    <div className="overlay start-screen">
      <div className="start-panel">
        <h1 className="start-title">
          <span className="title-paper">PAPER</span>
          <span className="title-dot">.</span>
          <span className="title-io">IO</span>
        </h1>
        <p className="start-subtitle">Capture territory. Eliminate opponents.</p>

        <div className="start-form">
          <input
            type="text"
            className="name-input"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 16))}
            onKeyDown={handleKeyDown}
            maxLength={16}
            autoFocus
          />

          <SkinSelector selected={skin} onSelect={setSkin} />

          <button className="start-button" onClick={handleStart}>
            PLAY
          </button>
        </div>

        <div className="start-controls">
          <p>WASD or Arrow Keys to move</p>
          <p>Swipe on mobile</p>
        </div>
      </div>
    </div>
  );
}
