import { useState } from 'react';
import { PixelTheatre, type SceneArt } from './PixelTheatre';
import impAtlas from './preview/imp-faces.png?url';
import impFaces from './preview/imp-faces.json';
import './pixelTheatrePreview.css';

const scenes = [
  { id: 'rpg_1', label: 'Classroom' },
  { id: 'rpg_2', label: 'Living room' },
  { id: 'rpg_3', label: 'Award stage' },
] as const;

const states = [
  { id: 'idle', label: 'Reset' },
  { id: 'accept', label: 'Accept' },
  { id: 'refuse', label: 'Refuse' },
  { id: 'collapse', label: 'Collapse' },
] as const;

const impPoses = ['base', ...Object.keys(impFaces.poses)];
const impFrames = (clip: keyof typeof impFaces.clips) => impFaces.clips[clip].map((pose) => impPoses.indexOf(pose));

const impPreview: SceneArt = {
  actors: [{
    sheet: impAtlas, frameWidth: 64, frameHeight: 64, x: 240, y: 230, scale: 2,
    idle: impFrames('idle'), blink: impFrames('blink'), talk: impFrames('talk'),
    react: impFrames('react'), refuse: impFrames('refuse'),
  }],
};

export default function PixelTheatrePreview() {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<(typeof states)[number]['id']>('idle');
  const [revision, setRevision] = useState(0);
  const [atlasPreview, setAtlasPreview] = useState(true);
  const [speaking, setSpeaking] = useState(false);

  return (
    <main className="theatre-preview" aria-label="Branch B animation preview">
      <header><h1>Branch B animation preview</h1></header>
      <div className="theatre-preview-controls" aria-label="Scenes">
        <button aria-pressed={atlasPreview} onClick={() => {
          setAtlasPreview(true);
          setState('idle');
        }}>Imp expression atlas</button>
        {scenes.map((scene, index) => (
          <button key={scene.id} aria-pressed={!atlasPreview && step === index} onClick={() => {
            setAtlasPreview(false);
            setStep(index);
            setState('idle');
          }}>{scene.label}</button>
        ))}
      </div>
      <div className="theatre-preview-stage" role="img" aria-label={atlasPreview ? 'Imp expression atlas' : scenes[step].label}>
        <PixelTheatre key={revision} sceneId={atlasPreview ? scenes[0].id : scenes[step].id}
          step={atlasPreview ? 0 : step} backdrop="" state={state} speaking={speaking}
          previewArt={atlasPreview ? impPreview : undefined} />
      </div>
      <div className="theatre-preview-controls" aria-label="Reactions">
        <button aria-pressed={speaking} onClick={() => {
          setState('idle');
          setSpeaking((value) => !value);
        }}>Speaking</button>
        {states.map((reaction) => (
          <button key={reaction.id} aria-pressed={state === reaction.id} onClick={() => {
            setSpeaking(false);
            if (state === reaction.id || reaction.id === 'idle') setRevision((value) => value + 1);
            setState(reaction.id);
          }}>{reaction.label}</button>
        ))}
      </div>
    </main>
  );
}
