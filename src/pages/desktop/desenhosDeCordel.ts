/* Endereços dos desenhos de scripts/cordel.py: cenários por hora e instrumentos por hora. */
const ARQUIVOS = import.meta.glob<string>('../../assets/cordel/*.svg', { query: '?url&no-inline', import: 'default', eager: true });

export const desenho = (nome: string): string | undefined => ARQUIVOS[`../../assets/cordel/${nome}.svg`];
