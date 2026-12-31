import React, { useState } from "react";
import { readAudioSettings, unlockAudio, updateAudioSettings } from "./audio";

export default function AudioControls() {
  const [settings, setSettings] = useState(readAudioSettings);
  const update = (patch: Parameters<typeof updateAudioSettings>[0]) => setSettings(updateAudioSettings(patch));

  return (
    <section className="pol-audio" aria-label="Настройки звука" data-testid="panel-audio">
      <div className="pol-audio-heading">
        <strong>ЗВУК</strong>
        <label className="pol-audio-toggle">
          <input
            type="checkbox"
            data-testid="audio-muted"
            checked={settings.muted}
            onPointerDown={unlockAudio}
            onChange={(event) => update({ muted: event.target.checked })}
          />
          <span>Без звука</span>
        </label>
      </div>
      <label className="pol-audio-range">
        <span>Музыка <b>{Math.round(settings.musicVolume * 100)}%</b></span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={settings.musicVolume}
          aria-label="Громкость музыки"
          data-testid="audio-music-volume"
          disabled={settings.muted}
          onPointerDown={unlockAudio}
          onChange={(event) => update({ musicVolume: Number(event.target.value) })}
        />
      </label>
      <label className="pol-audio-range">
        <span>Эффекты <b>{Math.round(settings.effectsVolume * 100)}%</b></span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={settings.effectsVolume}
          aria-label="Громкость эффектов"
          data-testid="audio-effects-volume"
          disabled={settings.muted}
          onPointerDown={unlockAudio}
          onChange={(event) => update({ effectsVolume: Number(event.target.value) })}
        />
      </label>
      <p>Музыка включается после первого действия.</p>
    </section>
  );
}
