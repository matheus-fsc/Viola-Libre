import { useEffect, useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { useT } from '../../i18n';
import { useListScrollRestoration, useRestoredItemCount } from '../../hooks/useListScrollRestoration';
import { getArtistsByGenre, getGeneros, type Artist } from '../../services/api';
import { corDoGenero, semAcento } from '../../utils/corDoGenero';
import { agruparGeneros, generosParecidos } from '../../utils/familiasDeGenero';
import { CartaoArtista } from './CartaoArtista';
import { Cordas } from './Cordas';

const enderecoDoGenero = (genero: string) => `/cifras?modo=generos&genero=${encodeURIComponent(genero)}`;

/** Carrega uma vez por `tentativa`; `null` é "ainda não chegou". */
function useCarga<T>(buscar: () => Promise<T[]>) {
  const [itens, setItens] = useState<T[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vivo = true;
    buscar()
      .then(dados => { if (vivo) { setItens(Array.isArray(dados) ? dados : []); setFalhou(false); } })
      .catch(() => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
    // `buscar` é fixo pela vida do componente: quem troca de gênero remonta pela `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tentativa]);
  return { itens, falhou, repetir: () => { setFalhou(false); setTentativa(n => n + 1); } };
}

function CampoBusca({ rotulo, valor, onMudar }: { rotulo: string; valor: string; onMudar: (v: string) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 rounded-[4px] border border-[#b8bfca] bg-white px-3 text-black vidro:rounded-[14px] focus-within:border-[#316ac5] focus-within:ring-1 focus-within:ring-[#316ac5] sm:w-80">
      <Search size={16} className="shrink-0 text-gray-500" aria-hidden />
      <input
        type="text"
        aria-label={rotulo}
        placeholder={rotulo}
        value={valor}
        onChange={e => onMudar(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-gray-500 sm:text-sm"
      />
    </label>
  );
}

function Falha({ onRepetir }: { onRepetir: () => void }) {
  const t = useT();
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-[4px] bg-[#ffe9c9] p-3 text-sm">
      <span className="font-bold text-[#a32900]">{t('explorador.erroDeRede')}</span>
      <button type="button" onClick={onRepetir} className="min-h-[36px] cursor-pointer rounded-[4px] bg-[#316ac5] px-3 font-bold text-white">
        {t('explorador.tentarDeNovo')}
      </button>
    </div>
  );
}

/** Todos os gêneros, por família. */
function GradeDeGeneros() {
  const t = useT();
  const { itens, falhou, repetir } = useCarga(getGeneros);
  const [busca, setBusca] = useState('');
  useListScrollRestoration(itens?.length ?? 0, itens !== null);

  if (falhou) return <Falha onRepetir={repetir} />;
  if (!itens) return <p className="py-8 text-center text-sm text-gray-600 vidro:text-[#e3e9f3]">{t('explorador.carregandoGeneros')}</p>;
  if (itens.length === 0) return <p className="py-8 text-center text-sm text-gray-600 vidro:text-[#e3e9f3]">{t('explorador.nenhumGenero')}</p>;

  const termo = semAcento(busca.trim());
  const grupos = agruparGeneros(itens.filter(g => semAcento(g).includes(termo)));

  return (
    <div className="flex flex-col gap-6">
      <CampoBusca rotulo={t('explorador.buscarGenero')} valor={busca} onMudar={setBusca} />
      {grupos.length === 0 && (
        <p className="py-8 text-center text-sm text-gray-600 vidro:text-[#e3e9f3]">{t('explorador.nenhumGeneroCom', { termo: busca.trim() })}</p>
      )}
      {grupos.map(({ familia, generos }) => (
        <section key={familia}>
          <h2 className="m-0 mb-2 text-base font-bold text-black vidro:text-white">{t(`explorador.familias.${familia}`)}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
            {generos.map(g => {
              const cor = corDoGenero(g);
              return (
                <Link
                  key={g}
                  to={enderecoDoGenero(g)}
                  className="relative flex min-h-[64px] items-center overflow-hidden rounded-[4px] vidro:rounded-[14px] px-3 py-2 text-white no-underline select-none hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                  style={{ background: `linear-gradient(115deg, ${cor.escura}, ${cor.base})` }}
                >
                  <Cordas className="w-3/5" />
                  <span className="relative text-sm font-bold leading-tight break-words sm:text-[15px]">{g}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Os artistas de um gênero. */
function ArtistasDoGenero({ genero }: { genero: string }) {
  const t = useT();
  const { itens, falhou, repetir } = useCarga<Artist>(() => getArtistsByGenre(genero));
  const { itens: generos } = useCarga(getGeneros);
  const [busca, setBusca] = useState('');
  const cor = corDoGenero(genero);

  // Vindo da grade, a página continua rolada onde estava o gênero: começa do topo, a não ser
  // que seja uma volta, e aí quem posiciona é a restauração.
  const ehVolta = useRestoredItemCount() !== null;
  useLayoutEffect(() => { if (!ehVolta) window.scrollTo(0, 0); }, [ehVolta]);
  useListScrollRestoration(itens?.length ?? 0, itens !== null);

  const termo = semAcento(busca.trim());
  const visiveis = (itens ?? []).filter(a => semAcento(a.name).includes(termo));
  const parecidos = generosParecidos(genero, generos ?? []);

  return (
    <div className="flex flex-col gap-5">
      <section
        className="relative overflow-hidden rounded-[4px] vidro:rounded-[14px] p-4 text-white sm:p-6"
        style={{ background: `linear-gradient(115deg, ${cor.escura}, ${cor.base})` }}
      >
        <Cordas />
        <div className="relative flex flex-col items-start gap-1">
          <Link to="/cifras?modo=generos" className="inline-flex min-h-10 items-center gap-1 text-[13px] text-white underline decoration-white/60 underline-offset-2 hover:decoration-white">
            <ArrowLeft size={14} aria-hidden /> {t('explorador.todosGeneros')}
          </Link>
          <h2 className="m-0 text-2xl font-bold leading-tight break-words sm:text-[32px]">{genero}</h2>
          {itens && itens.length > 0 && (
            <p className="m-0 text-sm text-white/90">
              {t(itens.length === 1 ? 'explorador.umArtista' : 'explorador.nArtistas', { n: itens.length })}
            </p>
          )}
        </div>
      </section>

      {falhou && <Falha onRepetir={repetir} />}
      {!falhou && !itens && <p className="py-8 text-center text-sm text-gray-600 vidro:text-[#e3e9f3]">{t('explorador.carregandoArtistasDe', { genero })}</p>}
      {itens && itens.length > 12 && (
        <CampoBusca rotulo={t('explorador.buscarArtistaPlaceholder')} valor={busca} onMudar={setBusca} />
      )}
      {itens && visiveis.length === 0 && (
        <p className="py-8 text-center text-sm text-gray-600 vidro:text-[#e3e9f3]">
          {termo ? t('explorador.nenhumArtista', { termo: busca.trim() }) : t('explorador.generoVazio')}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {visiveis.map((a, i) => <CartaoArtista key={a.id} artista={a} indice={i} semGenero />)}
      </div>

      {parecidos.length > 0 && itens && (
        <nav aria-label={t('explorador.generosParecidos')} className="flex flex-wrap items-center gap-2 border-t border-gray-200 vidro:border-white/20 pt-4">
          <span className="w-full text-sm font-bold text-black vidro:text-white">{t('explorador.generosParecidos')}</span>
          {parecidos.map(g => {
            const c = corDoGenero(g);
            return (
              <Link key={g} to={enderecoDoGenero(g)} className="inline-flex min-h-10 items-center rounded-[4px] vidro:rounded-xl px-3 text-[13px] font-bold no-underline hover:underline" style={{ background: c.clara, color: c.base }}>
                {g}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

/** A aba Gêneros do explorador. O gênero aberto vem da URL: tem link próprio e o voltar funciona. */
export function AbaGeneros({ genero }: { genero: string | null }) {
  return genero ? <ArtistasDoGenero key={genero} genero={genero} /> : <GradeDeGeneros />;
}
