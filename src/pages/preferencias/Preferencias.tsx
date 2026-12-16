/*
 * O painel de controle do site.
 *
 * Todas as escolhas de quem visita moravam espalhadas pelo lugar onde por acaso foram
 * criadas: o instrumento na barra lateral do Dicionário de Acordes, a notação dentro do
 * editor de acordes, a ordem das cordas num popup que só aparece uma vez na vida, e a
 * autorização do YouTube no meio da Política de Privacidade. Cada uma dessas telas é um
 * bom lugar para DECIDIR na hora, e um péssimo lugar para REVER a decisão depois: quem
 * quer trocar não lembra por onde entrou.
 *
 * Aqui elas aparecem juntas, e as telas de origem continuam funcionando. Um seletor que
 * escreve na mesma store aparece nos dois lugares e concorda consigo mesmo.
 *
 * Nada nesta página vai para o servidor. Tudo é localStorage, e é por isso que a página
 * não é indexável (ver `src/utils/seoRoutes.ts`): para o rastreador ela é uma casca.
 */
import React from 'react';
import { Eye, Gauge, Palette, PanelsTopLeft, ShieldCheck, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Instrument } from '../../engine/types';
import { PRESET_INSTRUMENTS } from '../../engine/tunings';
import { SeletorDeIdioma } from '../../components/SeletorDeIdioma';
import { SeletorDeNotacao } from '../../components/SeletorDeNotacao';
import { YouTubeJsConsentControl } from '../../components/YouTubeJsGate';
import { useVisualizationStore, type StringOrder } from '../../stores/useVisualizationStore';
import { useNotationStore } from '../../stores/useNotationStore';
import { sistemaPedeMenosMovimento, useDesempenhoStore } from '../../stores/useDesempenhoStore';
import { useInterfaceStore } from '../../stores/useInterfaceStore';
import { TEMAS, useTema, useTemaStore } from '../../stores/useTemaStore';
import { FundoDoTema } from '../desktop/Fundos';
import { QuadroDeCordel } from '../desktop/QuadroDeCordel';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useT } from '../../i18n';

interface Props {
  /** O instrumento em uso agora, para o painel abrir marcando o certo. */
  instrument: Instrument;
  /**
   * Trocar aqui muda o app inteiro E grava a preferência, que é o que separa esta tela
   * do seletor da barra lateral: lá a troca é um experimento e dura a sessão, aqui é uma
   * decisão e sobrevive ao fechar o navegador.
   */
  onInstrumentChange: (inst: Instrument) => void;
}

/**
 * Uma categoria do painel. Título com ícone na barra azul, e as opções em linhas.
 * O `id` é o alvo da navegação lateral.
 */
const Secao: React.FC<{ id: string; titulo: string; Icone: LucideIcon; children: React.ReactNode }> = ({ id, titulo, Icone, children }) => (
  <section id={id} className="scroll-mt-3 bg-[#ece9d8] bevel-out">
    <h2 className="winxp-gradient-blue text-white px-2 py-1 font-bold text-xs select-none flex items-center gap-1.5">
      <Icone size={14} strokeWidth={2.25} aria-hidden />
      {titulo}
    </h2>
    <div className="divide-y divide-[#d4d0c8] bg-white/60">{children}</div>
  </section>
);

/**
 * Uma preferência: o que é e para que serve à esquerda, as escolhas à direita. No
 * telefone as duas partes empilham. Assim cada linha se lê igual, e o olho desce pela
 * coluna dos nomes procurando o que quer trocar.
 */
const Linha: React.FC<{ titulo: string; nota?: string; children: React.ReactNode }> = ({ titulo, nota, children }) => (
  <div className="grid grid-cols-1 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] gap-x-4 gap-y-1.5 px-3 py-2.5">
    <div className="min-w-0">
      <h3 className="text-[12px] font-bold text-[#1d3f7a]">{titulo}</h3>
      {nota && <p className="text-[10px] text-gray-600 leading-snug mt-0.5">{nota}</p>}
    </div>
    <div className="min-w-0 flex flex-col gap-1">{children}</div>
  </div>
);

/** Grupo de botões de escolha. Estreito de propósito: dois botões esticados por 700px não se leem como par. */
const Escolhas: React.FC<{ children: React.ReactNode; largo?: boolean }> = ({ children, largo }) => (
  <div className={`flex flex-wrap gap-px ${largo ? '' : 'max-w-[26rem]'}`}>{children}</div>
);

/**
 * Botão de escolha reutilizado pelo instrumento e pela ordem das cordas.
 *
 * Mesma anatomia dos botões do SeletorDeIdioma e do SeletorDeNotacao (rótulo em cima,
 * legenda pequena embaixo, azul quando escolhido), porque um painel de preferências em
 * que cada linha se comporta de um jeito diferente é um painel que ninguém varre com os
 * olhos.
 */
const Opcao: React.FC<{
  rotulo: string;
  legenda?: string;
  selecionado: boolean;
  onClick: () => void;
}> = ({ rotulo, legenda, selecionado, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={selecionado}
    className={`flex-1 min-w-0 basis-[7rem] flex flex-col items-center justify-center gap-0.5 px-2 py-2 border leading-none cursor-pointer ${
      selecionado
        ? 'bg-[#316ac5] text-white border-[#316ac5]'
        : 'bg-[#ece9d8] border-gray-400 text-black hover:bg-white'
    }`}
    title={rotulo}
  >
    <span className="text-[11px] font-bold truncate max-w-full">{rotulo}</span>
    {legenda && (
      <span className={`text-[8px] font-normal truncate max-w-full ${selecionado ? 'text-white/75' : 'text-gray-500'}`}>
        {legenda}
      </span>
    )}
  </button>
);

export const Preferencias: React.FC<Props> = ({ instrument, onInstrumentChange }) => {
  const t = useT();
  const navigate = useNavigate();
  const visualizacao = useVisualizationStore();
  const ordens: { area: string; rotulo: string; valor: StringOrder; trocar: (o: StringOrder) => void }[] = [
    { area: 'acordes', rotulo: t('preferencias.cordasAcordes'), valor: visualizacao.stringOrder, trocar: visualizacao.setStringOrder },
    { area: 'braco', rotulo: t('preferencias.cordasBraco'), valor: visualizacao.bracoOrder, trocar: visualizacao.setBracoOrder },
    { area: 'editor', rotulo: t('preferencias.cordasEditor'), valor: visualizacao.editorOrder, trocar: visualizacao.setEditorOrder },
  ];
  const desempenho = useDesempenhoStore(s => s.ligado);
  const setDesempenho = useDesempenhoStore(s => s.setLigado);
  const menosMovimento = useDesempenhoStore(s => s.menosMovimento);
  const chordLabel = useNotationStore(s => s.chordLabel);
  const setChordLabel = useNotationStore(s => s.setChordLabel);
  const setMenosMovimento = useDesempenhoStore(s => s.setMenosMovimento);
  const ui = useInterfaceStore();
  const tema = useTema();
  const celular = useIsMobile();
  const escolherTema = useTemaStore(s => s.escolher);
  // Sem escolha guardada, marca o padrão do aparelho (o mesmo da cifra).
  const posicao = ui.posicaoPainel ?? (celular ? 'top' : 'left');
  // Restaurar pede um segundo clique: apaga várias escolhas de uma vez.
  const [restauro, setRestauro] = React.useState<'pronto' | 'confirmar' | 'feito'>('pronto');

  const categorias: { id: string; titulo: string; Icone: LucideIcon }[] = [
    { id: 'geral', titulo: t('preferencias.grupoGeral'), Icone: SlidersHorizontal },
    // Os temas são do telefone: no computador a seção não teria efeito nenhum.
    ...(celular ? [{ id: 'temas', titulo: t('preferencias.temas'), Icone: Palette }] : []),
    { id: 'acordes', titulo: t('preferencias.exibicaoTitulo'), Icone: Eye },
    { id: 'tela-cifra', titulo: t('preferencias.interfaceTitulo'), Icone: PanelsTopLeft },
    { id: 'desempenho', titulo: t('preferencias.grupoDesempenho'), Icone: Gauge },
    { id: 'privacidade', titulo: t('preferencias.terceirosTitulo'), Icone: ShieldCheck },
  ];
  // A categoria marcada acompanha a leitura: é a última cujo topo já passou do alto da tela.
  const [atual, setAtual] = React.useState('geral');
  React.useEffect(() => {
    const ids = ['geral', 'temas', 'acordes', 'tela-cifra', 'desempenho', 'privacidade'];
    const aoRolar = () => {
      let ultima = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 140) ultima = id;
      }
      setAtual(ultima);
    };
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => window.removeEventListener('scroll', aoRolar);
  }, []);

  return (
    <div className="pele-toque p-2 sm:p-4">
      <div className="bg-white border-2 border-[#808080] border-r-white border-bottom-white pele:overflow-hidden pele:rounded-[18px] pele:border-0 flex flex-col font-sans">

        {/* Mesma barra dos documentos (Termos, Privacidade): esta página é irmã deles na
            navegação, alcançada pelo ícone da área de trabalho e não pela faixa de abas. */}
        <div className="winxp-gradient-blue text-white px-3 py-1.5 flex justify-between items-center gap-2 select-none">
          <span className="font-bold text-xs sm:text-sm font-mono truncate">{t('preferencias.titulo')}</span>
          <button
            onClick={() => navigate('/')}
            className="shrink-0 px-2 py-0.5 bg-[#ece9d8] text-black border border-white border-r-[#808080] border-bottom-[#808080] active:border-t-[#808080] active:border-l-[#808080] font-bold text-[10px] sm:text-xs hover:bg-white cursor-pointer"
            title={t('preferencias.voltarDica')}
          >
            {t('preferencias.voltar')}
          </button>
        </div>

        <div className="p-3 sm:p-5 flex flex-col gap-4">
          <p className="text-xs sm:text-sm text-gray-700 leading-relaxed max-w-3xl">{t('preferencias.intro')}</p>

          <div className="flex flex-col md:flex-row gap-4 items-start">
            {/* Categorias: no desktop, coluna que acompanha a rolagem; no telefone, faixa de
                atalhos no alto. Só levam até a seção, não escondem as outras. */}
            <nav
              aria-label={t('preferencias.categorias')}
              className="w-full md:w-48 shrink-0 md:sticky md:top-3 bevel-out bg-[#d6dff7] p-1.5"
            >
              <span className="hidden md:block px-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#1d3f7a]">
                {t('preferencias.categorias')}
              </span>
              <ul className="flex md:flex-col gap-1 overflow-x-auto [scrollbar-width:none]">
                {categorias.map(({ id, titulo, Icone }) => (
                  <li key={id} className="shrink-0">
                    <a
                      href={`#${id}`}
                      onClick={e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); setAtual(id); }}
                      aria-current={atual === id ? 'true' : undefined}
                      className={`flex items-center gap-1.5 whitespace-nowrap px-2 py-1 text-[11px] font-bold border ${atual === id
                        ? 'bg-white border-[#7f9db9] text-[#0b3a8c]'
                        : 'border-transparent text-[#215dc6] hover:bg-white/60 hover:underline'}`}
                    >
                      <Icone size={13} strokeWidth={2.25} className="shrink-0" aria-hidden />
                      {titulo}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex-1 min-w-0 flex flex-col gap-4">

            <Secao id="geral" titulo={t('preferencias.grupoGeral')} Icone={SlidersHorizontal}>
              <Linha titulo={t('preferencias.instrumentoTitulo')} nota={t('preferencias.instrumentoNota')}>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-px">
                  {PRESET_INSTRUMENTS.map(inst => (
                    <Opcao
                      key={inst.id}
                      rotulo={inst.name}
                      legenda={inst.tunings.find(afinacao => afinacao.id === inst.defaultTuningId)?.name}
                      selecionado={inst.id === instrument.id}
                      onClick={() => onInstrumentChange(inst)}
                    />
                  ))}
                </div>
              </Linha>
              {/* Sem `nota` própria: o SeletorDeIdioma já traz a sua. */}
              <Linha titulo={t('preferencias.idiomaTitulo')}>
                <div className="max-w-[26rem]"><SeletorDeIdioma embutido /></div>
              </Linha>
            </Secao>

            {celular && <Secao id="temas" titulo={t('preferencias.temas')} Icone={Palette}>
              <Linha titulo={t('preferencias.temasTitulo')} nota={t('preferencias.temasNota')}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {TEMAS.map(opcao => (
                    <button
                      key={opcao}
                      type="button"
                      onClick={() => escolherTema(opcao)}
                      aria-pressed={tema === opcao}
                      className={`flex sm:flex-col items-stretch text-left border-2 cursor-pointer ${tema === opcao ? 'bg-[#316ac5] text-white border-[#316ac5]' : 'bg-[#ece9d8] text-black border-gray-400 hover:bg-white'}`}
                    >
                      {/* O próprio papel de parede, desenhado quatro vezes maior e reduzido. */}
                      <span className="relative block shrink-0 overflow-hidden w-28 h-20 sm:w-full sm:h-24" aria-hidden>
                        {opcao === 'cordel'
                          ? <QuadroDeCordel />
                          : <span className="absolute left-0 top-0 block w-[400%] h-[400%] origin-top-left scale-25"><FundoDoTema tema={opcao} parado /></span>}
                      </span>
                      <span className="flex flex-col justify-center gap-0.5 px-2 py-1.5 leading-tight">
                        <span className="text-[13px] font-bold">{t(`preferencias.tema_${opcao}`)}</span>
                        <span className="text-xs">{t(`preferencias.tema_${opcao}Nota`)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </Linha>
            </Secao>}

            <Secao id="acordes" titulo={t('preferencias.exibicaoTitulo')} Icone={Eye}>
              <Linha titulo={t('preferencias.notacaoTitulo')}>
                <div className="max-w-[26rem]"><SeletorDeNotacao embutido /></div>
              </Linha>
              <Linha titulo={t('preferencias.rotuloTitulo')} nota={t('preferencias.rotuloNota')}>
                <Escolhas>
                  <Opcao rotulo={t('preferencias.rotuloNome')} legenda="G · C · D7" selecionado={chordLabel === 'nome'} onClick={() => setChordLabel('nome')} />
                  <Opcao rotulo={t('preferencias.rotuloGrau')} legenda="I · IV · V7" selecionado={chordLabel === 'grau'} onClick={() => setChordLabel('grau')} />
                </Escolhas>
              </Linha>
              {/* Cada lugar guarda a sua ordem: trocar uma não mexe nas outras. */}
              <Linha titulo={t('preferencias.cordasTitulo')} nota={t('preferencias.cordasNota')}>
                <div className="flex flex-col gap-1.5">
                  {ordens.map(({ area, rotulo, valor, trocar }) => (
                    <div key={area} className="flex flex-col gap-0.5">
                      <span className="px-0.5 text-[10px] font-bold text-gray-600">{rotulo}</span>
                      <Escolhas>
                        <Opcao rotulo={t('preferencias.cordasPadrao')} legenda={t('preferencias.cordasPadraoNota')} selecionado={valor === 'standard'} onClick={() => trocar('standard')} />
                        <Opcao rotulo={t('preferencias.cordasInvertida')} legenda={t('preferencias.cordasInvertidaNota')} selecionado={valor === 'inverted'} onClick={() => trocar('inverted')} />
                      </Escolhas>
                    </div>
                  ))}
                </div>
              </Linha>
            </Secao>

            <Secao id="tela-cifra" titulo={t('preferencias.interfaceTitulo')} Icone={PanelsTopLeft}>
              {([
                ['interfacePainel', [
                  [t('preferencias.interfaceEsquerda'), posicao === 'left', () => ui.setPosicaoPainel('left')],
                  [t('preferencias.interfaceCima'), posicao === 'top', () => ui.setPosicaoPainel('top')],
                  [t('preferencias.interfaceDireita'), posicao === 'right', () => ui.setPosicaoPainel('right')],
                ]],
                ['interfaceReprodutor', [
                  [t('preferencias.interfaceFlutuante'), !ui.playerFixo, () => ui.setPlayerFixo(false)],
                  [t('preferencias.interfaceFixo'), ui.playerFixo, () => ui.setPlayerFixo(true)],
                ]],
                ['interfaceVideo', [
                  [t('preferencias.interfaceFlutuante'), !ui.videoFixo, () => ui.setVideoFixo(false)],
                  [t('preferencias.interfaceFixo'), ui.videoFixo, () => ui.setVideoFixo(true)],
                ]],
                ['interfaceCardAcorde', [
                  [t('cifra.cardTamanho_p'), ui.tamanhoCardAcorde === 'p', () => ui.setTamanhoCardAcorde('p')],
                  [t('cifra.cardTamanho_m'), ui.tamanhoCardAcorde === 'm', () => ui.setTamanhoCardAcorde('m')],
                  [t('cifra.cardTamanho_g'), ui.tamanhoCardAcorde === 'g', () => ui.setTamanhoCardAcorde('g')],
                ]],
                ['interfaceAcordes', [
                  [t('preferencias.interfaceMostrar'), ui.acordesSincronizados, () => ui.setAcordesSincronizados(true)],
                  [t('preferencias.interfaceOcultar'), !ui.acordesSincronizados, () => ui.setAcordesSincronizados(false)],
                ]],
              ] as const)
                // Painel, pin do reprodutor, pin do vídeo e coluna de acordes só existem na tela
                // larga. No telefone sobra o card, que abre no toque.
                .filter(([chave]) => !celular || chave === 'interfaceCardAcorde')
                .map(([chave, opcoes]) => (
                <Linha
                  key={chave}
                  titulo={t(celular ? 'preferencias.interfaceCardAcordeToque' : `preferencias.${chave}`)}
                  nota={celular ? t('preferencias.interfaceNotaCelular') : chave === 'interfaceReprodutor' ? t('preferencias.interfaceColunaNota') : undefined}
                >
                  <Escolhas>
                    {opcoes.map(([rotulo, selecionado, escolher]) => (
                      <Opcao key={rotulo} rotulo={rotulo} selecionado={selecionado} onClick={() => { escolher(); setRestauro('pronto'); }} />
                    ))}
                  </Escolhas>
                </Linha>
              ))}
              <Linha titulo={t('preferencias.interfaceRestaurar')} nota={celular ? undefined : t('preferencias.interfaceNota')}>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (restauro !== 'confirmar') { setRestauro('confirmar'); return; }
                      ui.restaurar();
                      setRestauro('feito');
                    }}
                    className={`px-3 py-1 text-[11px] font-bold border cursor-pointer ${restauro === 'confirmar'
                      ? 'bg-[#cc3300] text-white border-[#8a2200]'
                      : 'bg-[#ece9d8] text-black border-white border-r-[#808080] border-b-[#808080] hover:bg-white'}`}
                  >
                    {restauro === 'confirmar' ? t('preferencias.interfaceRestaurarConfirmar') : t('preferencias.interfaceRestaurar')}
                  </button>
                  {restauro === 'confirmar' && (
                    <button type="button" onClick={() => setRestauro('pronto')} className="text-[11px] text-[#002fa7] hover:underline cursor-pointer">
                      {t('preferencias.interfaceCancelar')}
                    </button>
                  )}
                  <span role="status" className="text-[10px] text-gray-600">
                    {restauro === 'confirmar' ? t('preferencias.interfaceRestaurarAviso') : restauro === 'feito' ? t('preferencias.interfaceRestaurado') : ''}
                  </span>
                </div>
              </Linha>
            </Secao>

            <Secao id="desempenho" titulo={t('preferencias.grupoDesempenho')} Icone={Gauge}>
              <Linha titulo={t('preferencias.desempenhoTitulo')} nota={t('preferencias.desempenhoNota')}>
                <Escolhas>
                  <Opcao rotulo={t('preferencias.animacoesLigadas')} legenda={t('preferencias.animacoesLigadasNota')} selecionado={!desempenho} onClick={() => setDesempenho(false)} />
                  <Opcao rotulo={t('preferencias.modoDesempenho')} legenda={t('preferencias.modoDesempenhoNota')} selecionado={desempenho} onClick={() => setDesempenho(true)} />
                </Escolhas>
                {/* Sem isto, quem tem "reduzir movimento" ligado no aparelho escolheria
                    "Animações" e não veria animação nenhuma, sem saber por quê. */}
                {sistemaPedeMenosMovimento() && (
                  <p className="px-0.5 text-[9px] text-gray-500 select-none leading-tight">{t('preferencias.desempenhoSistema')}</p>
                )}
              </Linha>
              <Linha titulo={t('preferencias.movimentoTitulo')} nota={t('preferencias.movimentoNota')}>
                <Escolhas>
                  <Opcao rotulo={t('preferencias.movimentoNormal')} legenda={t('preferencias.movimentoNormalNota')} selecionado={!menosMovimento} onClick={() => setMenosMovimento(false)} />
                  <Opcao rotulo={t('preferencias.movimentoReduzido')} legenda={t('preferencias.movimentoReduzidoNota')} selecionado={menosMovimento} onClick={() => setMenosMovimento(true)} />
                </Escolhas>
              </Linha>
            </Secao>

            <Secao id="privacidade" titulo={t('preferencias.terceirosTitulo')} Icone={ShieldCheck}>
              <Linha titulo={t('preferencias.youtubeTitulo')} nota={t('preferencias.terceirosNota')}>
                <YouTubeJsConsentControl />
              </Linha>
            </Secao>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
