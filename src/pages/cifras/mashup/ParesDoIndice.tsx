/**
 * Peças da lista de pares do índice: a passagem em graus e a linha de um par.
 *
 * Usadas na página com todos os mashups e nas sugestões da página de comparar duas músicas.
 */
import { Link } from 'react-router-dom';
import { Play, Users } from 'lucide-react';
import { useT } from '../../../i18n';
import type { FamiliaDoIndice, ParDoIndice } from '../../../services/mashupIndice';
import { COR_DA_MUSICA } from './cores';

/** A partir de quanto de diferença de andamento vale avisar. */
const AVISO_DE_ANDAMENTO = 8;

function linkDoPar(par: ParDoIndice): string {
  return `/cifras/mashup?a=${encodeURIComponent(par.base.cifra)}&b=${encodeURIComponent(par.convidada.cifra)}`;
}

function corDaNota(nota: number): string {
  if (nota >= 0.8) return '#157a3d';
  if (nota >= 0.7) return '#5a7a00';
  return '#8a5a00';
}

/** A passagem em graus: "I → II → IV", com os trechos desconectados separados por um ponto. */
export function Passagem({ trechos, pequena = false }: { trechos: string[][]; pequena?: boolean }) {
  const t = useT();
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 font-mono ${pequena ? 'text-[11px]' : 'text-sm'}`} title={t('mashups.passagem')}>
      {trechos.map((trecho, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && <span className="text-gray-400">·</span>}
          {trecho.map((grau, j) => (
            <span key={j} className="inline-flex items-center gap-1">
              {j > 0 && <span className="text-gray-400" aria-hidden>→</span>}
              <strong className="text-[#6b21a8]">{grau}</strong>
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
/** Uma metade do cartão: título e artista de uma música, encostados no meio. */
function Metade({ musica, lado }: { musica: ParDoIndice['base']; lado: 'a' | 'b' }) {
  const cor = COR_DA_MUSICA[lado];
  return (
    <span
      className={`flex min-w-0 flex-col justify-center gap-0.5 px-2 py-1.5 ${lado === 'a' ? 'items-end border-l-4 pr-7 text-right' : 'items-start border-r-4 pl-7 text-left'}`}
      style={{ borderColor: cor, background: lado === 'a' ? '#f1f4fb' : '#f0f7f2' }}
    >
      <strong className="line-clamp-2 text-sm leading-tight break-words" style={{ color: cor }}>{musica.titulo}</strong>
      <span className="line-clamp-1 text-[11px] leading-tight text-gray-600">{musica.artista}</span>
    </span>
  );
}

/**
 * O cartão de um par: metade para cada música, a base à esquerda em azul e a convidada à
 * direita em verde (as cores do player), e a nota no selo entre as duas. Embaixo, a passagem
 * que elas dividem e os avisos.
 */
export function LinhaDoPar({ par, familia, para }: {
  par: ParDoIndice;
  familia?: FamiliaDoIndice;
  /** Para onde o cartão leva. Sem ele, ao mashup na ordem do índice (base e convidada). */
  para?: string;
}) {
  const t = useT();
  const pct = Math.round(par.nota * 100);
  const cor = corDaNota(par.nota);
  const votos = par.votos && par.votos.votos > 0 ? par.votos : null;
  const ajuste = par.ajuste !== null && Math.abs(par.ajuste) >= AVISO_DE_ANDAMENTO ? Math.round(Math.abs(par.ajuste)) : null;
  return (
    <li>
      <Link
        to={para ?? linkDoPar(par)}
        className="group flex flex-col border-b border-gray-300 text-black no-underline hover:bg-[#eef3ff]"
        aria-label={t('mashups.ouvir', { a: par.base.titulo, b: par.convidada.titulo })}
      >
        <span className="relative grid grid-cols-2">
          <Metade musica={par.base} lado="a" />
          <Metade musica={par.convidada} lado="b" />
          <span
            className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-white text-xs font-bold tabular-nums shadow"
            style={{ color: cor, borderColor: cor }}
          >
            {pct}%
          </span>
        </span>
        {/* Sem passagem, votos nem aviso (na visão por família a passagem já está no topo),
            o rodapé seria uma faixa vazia com um ícone: o cartão inteiro já é o link. */}
        {(familia || votos || ajuste !== null) && <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-2 py-1 text-[11px] text-gray-600">
          {familia && <Passagem trechos={familia.trechos} pequena />}
          {votos && (
            <span className="inline-flex items-center gap-1"><Users size={11} /> {t('mashups.votos', { casa: votos.casa, votos: votos.votos })}</span>
          )}
          {ajuste !== null && <span className="text-[#8a5a00]">{t('mashups.andamentoDiferente', { pct: ajuste })}</span>}
          <Play size={14} className="ml-auto shrink-0 text-gray-400 group-hover:text-[#002fa7]" aria-hidden />
        </span>}
      </Link>
    </li>
  );
}
