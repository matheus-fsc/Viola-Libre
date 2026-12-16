import { desenho } from '../pages/desktop/desenhosDeCordel';

/* Onde o instrumento fica dentro do quadro de 400x272: o desenho é o mesmo do início, recortado. */
const [X, Y, LARGURA, ALTURA] = [288, 38, 112, 234];

/** O instrumento em xilogravura, sem o cenário. Decorativo: o nome vai sempre escrito ao lado. */
export function RetratoDoInstrumento({ id, altura }: { id: string; altura: number }) {
  const src = desenho(`${id}-dia`);
  const k = altura / ALTURA;
  if (!src) return null;
  return (
    <span aria-hidden className="relative block shrink-0 overflow-hidden" style={{ width: LARGURA * k, height: altura }}>
      <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className="absolute max-w-none" style={{ width: 400 * k, left: -X * k, top: -Y * k }} />
    </span>
  );
}
