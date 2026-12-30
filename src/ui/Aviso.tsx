import { useEffect, useRef } from 'react';
import { tomDe, type Tom } from '../core/aviso';

const ICONES: Record<Tom, string> = { bom: '✓', quase: '!', ruim: '✗', neutro: '' };

/** Retorno da resposta: grande, colorido e sempre à vista. */
export function Aviso({ texto, tom }: { texto?: string | null; tom?: Tom }) {
  const caixa = useRef<HTMLParagraphElement>(null);
  const usado = tom ?? tomDe(texto ?? '');

  useEffect(() => {
    if (texto && usado !== 'neutro') caixa.current?.scrollIntoView({ block: 'nearest' });
  }, [texto, usado]);

  return (
    <p ref={caixa} role="status" className={`aviso ${usado}`}>
      {texto && ICONES[usado] && (
        <span className="aviso-icone" aria-hidden="true">
          {ICONES[usado]}
        </span>
      )}
      {texto}
    </p>
  );
}
