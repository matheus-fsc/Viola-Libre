import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Flame, Music2, Search, Sparkles } from 'lucide-react';
import { FotoDoArtista } from '../../components/FotoDoArtista';
import { useFotosDeArtistas } from '../../hooks/useFotosDeArtistas';
import { useMaisBuscadas } from '../../hooks/useMaisBuscadas';
import { useRelogio } from '../../hooks/useRelogio';
import { useIdioma, useT } from '../../i18n';
import { registrarEscolhaNaBusca } from '../../services/api';
import { iniciaisDoArtista, miniaturaDaFoto } from '../../services/artistaWiki';
import { artistasEmAlta, type ArtistaEmAlta } from '../../utils/artistasEmAlta';
import { CORES, corDoGenero } from '../../utils/corDoGenero';
import { useTema } from '../../stores/useTemaStore';
import type { Shortcut } from './atalhos';
import { QuadroDeCordel } from './QuadroDeCordel';
import { Carregando } from '../../components/Carregando';
import { useBuscaInicial, useTopSongs, type TopMode } from './dadosDoInicio';

/*
 * A tela inicial do telefone nos temas novos: painéis de vidro sobre um papel de parede vivo.
 * O tema clássico tem a sua própria tela, em Desktop.tsx.
 */

const chapado = (cor: { base: string }) => ({ background: cor.base });

const TINTAS = ['#b5432c', '#8a5a12', '#4d6630', '#1f5566', '#7a2e3a'];

/** Duas ou três opções lado a lado, uma marcada. */
function Seletor<T extends string>({ opcoes, valor, trocar }: { opcoes: [T, string][]; valor: T; trocar: (v: T) => void }) {
  return (
    <div className="vl-trilho flex rounded-xl bg-black/25 p-[3px]">
      {opcoes.map(([chave, rotulo]) => (
        <button
          key={chave}
          type="button"
          onClick={() => trocar(chave)}
          aria-pressed={valor === chave}
          className={`flex-1 min-h-9 px-1 rounded-[10px] text-[13px] leading-tight cursor-pointer ${valor === chave ? 'bg-white text-[#14326f] font-bold' : 'text-white font-semibold'}`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  );
}

const Busca: React.FC<{ busca: ReturnType<typeof useBuscaInicial> }> = ({ busca }) => {
  const t = useT();
  const { q, setQ, modo, setModo, sugestoes, carregando, falhou, buscadas, mostrarBuscadas, submit, foco } = busca;
  const item = 'flex flex-col justify-center min-h-11 px-3 py-1.5 active:bg-[#e3ebfa]';
  const linkGerar = `/cifras/gerar?q=${encodeURIComponent(q.trim())}`;

  return (
    <form onSubmit={submit} {...foco} className="vl-vidro p-2.5 flex flex-col gap-2">
      <Seletor opcoes={[['musicas', t('desktop.abaMusicas')], ['artistas', t('desktop.abaArtistas')]]} valor={modo} trocar={setModo} />
      <div className="flex items-center gap-2.5 bg-white rounded-[14px] p-[5px] pl-3.5 focus-within:ring-2 focus-within:ring-[#ffd479]">
        <Search size={18} className="shrink-0 text-[#55606e]" aria-hidden />
        {/* 16px: abaixo disso o Safari do iPhone dá zoom na página ao focar o campo. */}
        <input
          type="search"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder={modo === 'artistas' ? t('desktop.placeholderArtista') : t('desktop.placeholderMusica')}
          aria-label={modo === 'artistas' ? t('desktop.ariaBuscarArtista') : t('desktop.ariaBuscarMusica')}
          className="flex-1 min-w-0 bg-transparent text-base text-black placeholder:text-[#55606e] outline-none"
        />
        <button type="submit" aria-label={t('desktop.buscarDica')} style={chapado(CORES.azul)} className="w-11 h-10 shrink-0 rounded-[11px] flex items-center justify-center text-white cursor-pointer">
          <ArrowRight size={18} aria-hidden />
        </button>
      </div>

      {mostrarBuscadas && (
        <div className="bg-white text-black rounded-[14px] overflow-hidden">
          <p className="px-3 pt-2 text-xs font-bold text-[#55606e]">{t('desktop.maisBuscadas')}</p>
          <ul>
            {buscadas.slice(0, 6).map(s => (
              <li key={s.id}>
                <Link to={`/cifras/${s.artist_slug}/${s.slug}`} className={item}>
                  <span className="text-sm font-bold truncate">{s.title}</span>
                  <span className="text-xs text-[#55606e] truncate">{s.artist_name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {carregando && sugestoes.length === 0 && <p className="px-2 text-sm">{t('comum.buscando')}</p>}
      {falhou && !carregando && <p role="status" className="px-2 text-sm">{t('falha.busca')}. {t('falha.enterTenta')}</p>}
      {modo === 'musicas' && !carregando && !falhou && q.trim().length >= 2 && sugestoes.length === 0 && (
        <Link to={linkGerar} className="flex items-center gap-2 min-h-11 px-3 py-2 rounded-[14px] bg-white text-[#14326f] text-sm font-semibold">
          <Sparkles size={16} className="shrink-0" aria-hidden />
          {t('gerar.foraDoAcervo', { termo: q.trim() })}
        </Link>
      )}
      {sugestoes.length > 0 && (
        <ul className={`bg-white text-black rounded-[14px] overflow-hidden transition-opacity ${carregando ? 'opacity-50' : ''}`}>
          {sugestoes.map(s => (
            <li key={s.to}>
              <Link to={s.to} onClick={() => s.songId && registrarEscolhaNaBusca(q, s.songId)} className={item}>
                <span className="text-sm font-bold truncate">{s.titulo}</span>
                {s.sub && <span className="text-xs text-[#55606e] truncate">{s.sub}</span>}
              </Link>
            </li>
          ))}
          {modo === 'musicas' && (
            <li className="border-t border-gray-200">
              <Link to={linkGerar} className="flex items-center gap-2 min-h-11 px-3 py-1.5 text-sm font-semibold text-[#14326f]">
                <Sparkles size={16} className="shrink-0" aria-hidden />{t('gerar.nenhumaDestas')}
              </Link>
            </li>
          )}
        </ul>
      )}
    </form>
  );
};

const Apps: React.FC<{ atalhos: Shortcut[]; cordel: boolean }> = ({ atalhos, cordel }) => {
  const t = useT();
  return (
    <ul className="vl-vidro grid grid-cols-4 gap-y-4 px-1.5 py-3.5">
      {atalhos.map((s, i) => (
        <li key={s.to} className="min-w-0">
          <Link to={s.to} className="group flex flex-col items-center gap-1.5 text-center">
            <span
              style={s.cor && (cordel ? { background: TINTAS[i % TINTAS.length] } : chapado(s.cor))}
              className={`${s.emObras ? 'vl-obras' : 'vl-icone'} relative w-[60px] h-[60px] rounded-[18px] flex items-center justify-center transition-transform group-active:scale-90 [&>svg]:w-7 [&>svg]:h-7 ${
                s.emObras
                  ? 'border-[1.5px] border-dashed border-[#c3ccd8] bg-white/10 text-[#dbe2ec] [&>svg]:grayscale'
                  : ''
              }`}
            >
              {s.icon}
              {s.badge !== undefined && s.badge > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-white text-[#14326f] text-xs font-bold leading-5">{s.badge}</span>
              )}
            </span>
            <span className="text-[13px] font-bold leading-tight">
              {s.shortLabel}
              {s.emObras && <span className="block text-xs font-normal">{t('desktop.emObras')}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
};

const ArtistasEmAlta: React.FC<{ artistas: ArtistaEmAlta[] }> = ({ artistas }) => {
  const t = useT();
  const fotos = useFotosDeArtistas(artistas.map(a => a.slug));
  const temFoto = artistas.some(a => fotos[a.slug]);
  return (
    <>
      <ul className="grid grid-cols-4 gap-y-3 pt-1 pb-2.5">
        {artistas.map(a => {
          const foto = fotos[a.slug];
          return (
            <li key={a.slug} className="min-w-0">
              <Link to={`/cifras/${a.slug}`} className="group flex flex-col items-center gap-1.5 text-center">
                <span style={chapado(corDoGenero(null, a.slug))} aria-hidden
                  className="vl-retrato text-white w-16 h-16 rounded-full overflow-hidden flex text-xl font-bold transition-transform group-active:scale-90">
                  <FotoDoArtista src={foto && miniaturaDaFoto(foto.url)} className="h-full w-full">{iniciaisDoArtista(a.nome)}</FotoDoArtista>
                </span>
                <span className="w-full px-0.5 text-xs font-semibold leading-tight line-clamp-2">{a.nome}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {temFoto && <p className="px-1 pb-2 text-xs text-[var(--vl-apoio,#e3e9f3)]">{t('desktop.creditoDasFotos')}</p>}
    </>
  );
};

/** O painel segue o seletor da busca: músicas ou artistas. */
const EmAlta: React.FC<{ tipo: 'musicas' | 'artistas' }> = ({ tipo }) => {
  const t = useT();
  const [mode, setMode] = useState<TopMode>('vistas');
  const { songs, lists, falhou, tentar } = useTopSongs(mode);
  const temBuscadas = useMaisBuscadas().length > 0 || (lists.buscadas?.length ?? 0) > 0;
  const artistas = useMemo(() => artistasEmAlta(Object.values(lists), 12), [lists]);

  const opcoes: [TopMode, string][] = [['vistas', t('desktop.maisVistas')], ['curtidas', t('desktop.maisCurtidas')]];
  if (temBuscadas) opcoes.push(['buscadas', t('desktop.maisBuscadas')]);
  const vazio = tipo === 'artistas' ? artistas.length === 0 : songs.length === 0;

  return (
    <section className="vl-vidro p-2.5 pb-1">
      <h2 className="flex items-center gap-2 px-1 pb-2 text-[15px] font-bold">
        <Flame size={17} aria-hidden />{t(tipo === 'artistas' ? 'desktop.artistasEmAlta' : 'desktop.emAltaTitulo')}
      </h2>
      {tipo === 'musicas' && <Seletor opcoes={opcoes} valor={mode} trocar={setMode} />}
      {vazio && (falhou ? (
        <div role="status" className="flex items-center justify-between gap-3 px-1 py-3 text-sm">
          {t('desktop.emAltaFalhou')}
          <button type="button" onClick={tentar} className="shrink-0 min-h-11 px-4 rounded-xl bg-white text-[#14326f] font-bold cursor-pointer">{t('explorador.tentarDeNovo')}</button>
        </div>
      ) : <Carregando texto={t('comum.carregando')} className="px-2 py-4 text-sm" />)}
      {tipo === 'artistas' ? (
        <ArtistasEmAlta artistas={artistas} />
      ) : (
        /* Cinco, sem rolagem própria: lista que rola dentro de página que rola prende o dedo. */
        <ol className="divide-y divide-[var(--vl-fio,rgb(255_255_255/0.15))]">
          {songs.slice(0, 5).map((s, i) => (
            <li key={s.id}>
              <Link to={`/cifras/${s.artist_slug}/${s.slug}`} className="flex items-center gap-3 min-h-[52px] px-1">
                <span className="w-5 shrink-0 text-right text-base font-bold">{i + 1}</span>
                <span className="min-w-0 flex flex-col">
                  <span className="text-sm font-bold truncate">{s.title}</span>
                  <span className="text-xs text-[var(--vl-apoio,#e3e9f3)] truncate">{s.artist_name}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

export const InicioTelefone: React.FC<{ shortcuts: Shortcut[] }> = ({ shortcuts }) => {
  const t = useT();
  const idioma = useIdioma();
  const busca = useBuscaInicial();
  const cordel = useTema() === 'cordel';
  const hora = useRelogio().toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' });
  const apps = shortcuts.filter(s => !s.rodape && !s.soNoComputador);
  // Os que estão em obras fecham a grade, para não abrir buraco no meio dos que já valem.
  const ordenados = [...apps.filter(s => !s.emObras), ...apps.filter(s => s.emObras)];

  return (
    <div className="flex flex-col gap-3 px-3 pb-3 text-white font-sans">
      {cordel ? (
        <QuadroDeCordel trocavel />
      ) : <div className="flex items-center justify-between px-1.5 pt-2 text-xs font-bold [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]">
        <span className="flex items-center gap-1.5"><Music2 size={13} aria-hidden /> Viola Libre</span>
        <span>{hora}</span>
      </div>}
      <Busca busca={busca} />
      <Apps atalhos={ordenados} cordel={cordel} />
      <Link to="/cifras/gerar" className="vl-vidro flex items-center gap-3 px-3 py-2.5">
        <span style={cordel ? { background: TINTAS[0] } : chapado(CORES.roxo)} className="vl-icone text-white w-11 h-11 shrink-0 rounded-[13px] flex items-center justify-center"><Sparkles size={22} aria-hidden /></span>
        <span className="flex-1 min-w-0 text-sm font-bold leading-snug">
          {t('gerar.chamada')}
          <span className="block text-xs font-normal text-[var(--vl-apoio,#e3e9f3)]">{t('gerar.chamadaNota')}</span>
        </span>
        <ChevronRight size={20} className="shrink-0" aria-hidden />
      </Link>
      <EmAlta tipo={busca.modo} />
      <ul className="vl-vidro grid grid-cols-4 py-2">
        {shortcuts.filter(s => s.rodape).map(s => (
          <li key={s.to} className="min-w-0">
            <Link to={s.to} className="flex flex-col items-center justify-center gap-1 min-h-[50px] text-xs tracking-tight font-semibold text-center [&>svg]:w-5 [&>svg]:h-5">
              {s.icon}
              <span className="max-w-full truncate">{s.shortLabel}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};
