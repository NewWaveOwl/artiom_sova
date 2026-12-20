import { useLayoutEffect, useRef } from 'react';
import owl from '../../assets/game/ControlsOwlSignature.svg?url';
import './Loading.css';

export const entryDurationMs = 1200;

// The motion study scrubs the same six pieces that animate at entry.
export function HexAssembly({ progress }) {
  return (
    <span className="assembly" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => {
        const style = {
          '--angle': i * 60 - 90 + 'deg',
          '--delay': (i * entryDurationMs) / 15 + 'ms',
        };
        if (progress !== undefined) {
          const ease = (n) => 1 - (1 - Math.max(0, Math.min(1, n))) ** 3;
          const f = ease((progress - i * 0.095) / 0.34);
          const radius =
            (1 - f) * 55 + 59 - 26 * ease((progress - 0.84) / 0.16);
          style.opacity = f;
          style.transform =
            'rotate(var(--angle)) translateX(' +
            radius +
            'px) rotate(calc(-1 * var(--angle))) scale(' +
            f +
            ')';
        }
        return <i key={i} style={style} />;
      })}
    </span>
  );
}

export default function Loading({ enter, assembling, reveal, finish }) {
  const mark = useRef(null);
  useLayoutEffect(() => {
    if (!assembling) return;
    const node = mark.current;
    const center = () => {
      const shift =
        (node.parentElement.clientHeight - node.offsetHeight) / 2 -
        node.offsetTop;
      node.style.setProperty('--owl-lift', shift + 'px');
    };
    center();
    window.addEventListener('resize', center);
    return () => window.removeEventListener('resize', center);
  }, [assembling]);
  return (
    <section
      className="landing"
      style={{ '--entry-duration': entryDurationMs + 'ms' }}
      data-assemble={assembling || undefined}
      data-reveal={reveal || undefined}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && reveal) finish();
      }}
    >
      <div className="landing-owl" ref={mark}>
        <img src={owl} alt="" />
        {assembling && <HexAssembly />}
      </div>
      <h1>Artiom Sova</h1>
      <button
        onClick={enter}
        disabled={assembling}
        aria-label={assembling ? 'Loading map' : undefined}
      >
        <span className="key-prompt">
          Press <kbd>SPACE</kbd> to enter
        </span>
        <span className="tap-prompt">Tap to enter</span>
      </button>
    </section>
  );
}
