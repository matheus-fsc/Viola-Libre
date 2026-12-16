import { Music, Guitar, BookOpen, Ear, Blend, ScrollText, ShieldCheck, HeartHandshake, Settings, Sparkles, AudioLines } from 'lucide-react';
import { StarIcon } from '../../components/Icons';
import { IconNotepad } from '../../components/FretboardDiagram';
import { useCifraFavorites } from '../../hooks/useCifraFavorites';
import { useT } from '../../i18n';
import { CORES as PALETA, type CorDoGenero } from '../../utils/corDoGenero';

export interface Shortcut {
  to: string;
  label: string;
  /** Versão curta pro tile do celular, onde a largura é apertada. */
  shortLabel: string;
  icon: React.ReactNode;
  badge?: number;
  /** Cor do ícone nos temas novos do telefone. */
  cor?: CorDoGenero;
  /** Abre, mas avisa que ainda não está pronto. É a mesma lista do aviso em App.tsx. */
  emObras?: boolean;
  /**
   * No telefone, sai da grade de apps e vai para o rodapé: são páginas de consulta, e a grade
   * só fecha linhas completas se elas não disputarem lugar com o que a pessoa veio usar.
   */
  rodape?: boolean;
  /** Só na área de trabalho do computador: no telefone a janela própria já faz o papel. */
  soNoComputador?: boolean;
}

export function useShortcuts(): Shortcut[] {
  const favorites = useCifraFavorites();
  const t = useT();
  // O atalho de cifras é o único com rótulo próprio: na área de trabalho ele é um VERBO
  // ("Explorar Cifras"), porque ali se está escolhendo o que abrir, e não lendo o nome de
  // uma aba já aberta.
  return [
    { to: '/cifras', label: t('desktop.explorarCifras'), shortLabel: t('abasCurtas.cifras'), icon: <Music />, cor: PALETA.azul },
    { to: '/cifras/gerar', label: t('gerar.atalho'), shortLabel: t('gerar.atalhoCurto'), icon: <Sparkles />, soNoComputador: true },
    { to: '/favoritos', label: t('abas.favorites'), shortLabel: t('abasCurtas.favorites'), icon: <StarIcon />, badge: favorites.entries.length, cor: PALETA.ouro },
    { to: '/minhascifras', label: t('abas.minhascifras'), shortLabel: t('abasCurtas.minhascifras'), icon: <IconNotepad className="w-full h-full" />, emObras: true },
    { to: '/chords', label: t('abas.chords'), shortLabel: t('abasCurtas.chords'), icon: <Guitar />, cor: PALETA.terra },
    { to: '/treinos', label: t('abas.train'), shortLabel: t('abasCurtas.train'), icon: <BookOpen />, emObras: true },
    { to: '/afinador', label: t('abas.afinador'), shortLabel: t('abas.afinador'), icon: <AudioLines />, cor: PALETA.turquesa },
    { to: '/ouvido', label: t('abas.ear'), shortLabel: t('abasCurtas.ear'), icon: <Ear />, emObras: true },
    { to: '/cifras/mashup/todos', label: t('desktop.mashups'), shortLabel: t('desktop.mashups'), icon: <Blend />, cor: PALETA.rosa },
    { to: '/preferencias', label: t('abas.preferencias'), shortLabel: t('abasCurtas.preferencias'), icon: <Settings />, rodape: true },
    { to: '/termos', label: t('abas.termos'), shortLabel: t('abasCurtas.termos'), icon: <ScrollText />, rodape: true },
    { to: '/privacidade', label: t('abasCurtas.privacidade'), shortLabel: t('abasCurtas.privacidade'), icon: <ShieldCheck />, rodape: true },
    { to: '/agradecimentos', label: t('abas.agradecimentos'), shortLabel: t('abasCurtas.agradecimentos'), icon: <HeartHandshake />, rodape: true },
  ];
}
