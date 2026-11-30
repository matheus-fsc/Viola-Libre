import { create } from 'zustand';

export type StringOrder = 'standard' | 'inverted';

/**
 * Cada lugar que desenha cordas tem a sua própria ordem, e trocar uma não mexe nas outras:
 * - acordes: diagramas da cifra e do dicionário (a chave antiga, para manter quem já escolheu);
 * - braco: o braço inteiro do treino de escala;
 * - editor: o editor de acorde aberto pelo lápis.
 */
export type StringOrderArea = 'acordes' | 'braco' | 'editor';

const CHAVES: Record<StringOrderArea, string> = {
  acordes: 'viola_libre_string_order',
  braco: 'viola_libre_string_order_braco',
  editor: 'viola_libre_string_order_editor',
};

// Mesmo cuidado do useNotationStore: ler o storage na carga do módulo não pode derrubar o app
// quando o navegador o bloqueia. Sem storage, vale o padrão e a troca dura só a sessão.
function lerGuardado(area: StringOrderArea): StringOrder {
  try {
    return localStorage.getItem(CHAVES[area]) === 'inverted' ? 'inverted' : 'standard';
  } catch {
    return 'standard';
  }
}

function guardar(area: StringOrderArea, order: StringOrder) {
  try { localStorage.setItem(CHAVES[area], order); } catch { /* segue só na memória */ }
}

interface VisualizationState {
  stringOrder: StringOrder;
  bracoOrder: StringOrder;
  editorOrder: StringOrder;
  setStringOrder: (order: StringOrder) => void;
  setBracoOrder: (order: StringOrder) => void;
  setEditorOrder: (order: StringOrder) => void;
}

export const useVisualizationStore = create<VisualizationState>((set) => ({
  stringOrder: lerGuardado('acordes'),
  bracoOrder: lerGuardado('braco'),
  editorOrder: lerGuardado('editor'),
  setStringOrder: (order) => { guardar('acordes', order); set({ stringOrder: order }); },
  setBracoOrder: (order) => { guardar('braco', order); set({ bracoOrder: order }); },
  setEditorOrder: (order) => { guardar('editor', order); set({ editorOrder: order }); },
}));
