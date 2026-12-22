import type { CSSProperties } from 'react';
import { SUPRA_BY_ID, type SupraDishId } from '../data/supraCatalog';

interface SupraIllustrationProps {
  id: SupraDishId;
  size?: number;
  className?: string;
}

function parsePositionValue(raw: string): string {
  if (raw.startsWith('[') && raw.endsWith(']')) {
    return raw.slice(1, -1).replace(/_/g, ' ');
  }
  const frac = raw.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    return `${(Number(frac[1]) / Number(frac[2])) * 100}%`;
  }
  if (raw === '0') return '0';
  return raw;
}

function parseLayerStyle(cls: string): CSSProperties {
  const style: CSSProperties = { position: 'absolute' };
  for (const token of cls.trim().split(/\s+/)) {
    if (token.startsWith('inset-')) {
      style.inset = parsePositionValue(token.slice(6));
    } else if (token.startsWith('top-')) {
      style.top = parsePositionValue(token.slice(4));
    } else if (token.startsWith('right-')) {
      style.right = parsePositionValue(token.slice(6));
    } else if (token.startsWith('bottom-')) {
      style.bottom = parsePositionValue(token.slice(7));
    } else if (token.startsWith('left-')) {
      style.left = parsePositionValue(token.slice(5));
    }
  }
  return style;
}

export function SupraIllustration({ id, size = 72, className = '' }: SupraIllustrationProps) {
  const dish = SUPRA_BY_ID[id];
  if (!dish) return null;

  return (
    <div
      className={`relative overflow-hidden shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-label={dish.name}
    >
      {dish.layers.map((layer) => (
        <div key={layer.src} style={parseLayerStyle(layer.outerClass)}>
          {layer.innerClass ? (
            <div style={parseLayerStyle(layer.innerClass)}>
              <img
                src={layer.src}
                alt=""
                draggable={false}
                style={{ display: 'block', width: '100%', height: '100%', maxWidth: 'none' }}
              />
            </div>
          ) : (
            <img
              src={layer.src}
              alt=""
              draggable={false}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'block',
                width: '100%',
                height: '100%',
                maxWidth: 'none',
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
