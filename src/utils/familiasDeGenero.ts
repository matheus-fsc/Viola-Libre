/*
 * Os gêneros do acervo em famílias, para a aba Gêneros não ser uma parede de 88 nomes.
 *
 * A ordem dentro de cada família é a de quantos artistas o gênero tinha no acervo em
 * dezembro de 2026: o que mais gente procura fica em cima. Gênero novo que a API mandar e
 * não estiver aqui aparece em "outros", nunca some.
 */
export type FamiliaDeGenero = 'brasil' | 'rock' | 'metal' | 'pop' | 'latina' | 'raizes' | 'outros';

const FAMILIAS: [FamiliaDeGenero, string[]][] = [
  ['brasil', ['Sertanejo', 'MPB', 'Samba', 'Forró', 'Axé', 'Pagode', 'Bossa Nova', 'Regional', 'Brega', 'Arrocha',
    'Jovem Guarda', 'Nativista', 'Velha Guarda', 'Funk', 'Piseiro', 'Guarânia', 'Samba Enredo']],
  ['rock', ['Rock and Roll', 'Alternativo / Indie', 'Pop Rock', 'Rock Alternativo', 'Hard Rock', 'Rock',
    'New Wave', 'Rock Progressivo', 'Surf Music', 'Rockabilly', 'Psicodelia', 'Grunge', 'Power-Pop', 'Post-Rock', 'Soft Rock']],
  ['metal', ['Punk Rock', 'Heavy Metal', 'Metal', 'Hardcore', 'Emocore', 'Gótico', 'Industrial']],
  ['pop', ['Pop', 'Hip Hop/Rap', 'Eletrônica', 'J-Pop/J-Rock', 'Romântico', 'R&B', 'Soul', 'Dance', 'K-Pop', 'Trap',
    'House', 'Disco', 'Tecnopop', 'Funk Internacional']],
  ['latina', ['Cumbia', 'Reggaeton', 'Trova', 'Ranchera', 'Salsa', 'Bolero', 'Música andina', 'Flamenco/Bulerías',
    'Corridos', 'Tango', 'Bachata', 'Vallenato', 'Cuarteto', 'Zamba', 'Música de Banda', 'Merengue', 'Mariachi', 'Mambo']],
  ['raizes', ['Folk', 'Country', 'Reggae', 'Jazz', 'Blues', 'World Music', 'Ska', 'Fado', 'Afrobeats', 'Dancehall']],
  ['outros', ['Gospel/Religioso', 'Infantil', 'Clássico', 'Instrumental', 'Experimental', 'New Age', 'Marchas/Hinos']],
];

/** Só as famílias que têm algum dos gêneros dados, na ordem de exibição. */
export function agruparGeneros(generos: readonly string[]): { familia: FamiliaDeGenero; generos: string[] }[] {
  const restantes = new Set(generos);
  const grupos = FAMILIAS.map(([familia, nomes]) => ({
    familia,
    generos: nomes.filter(nome => restantes.delete(nome)),
  }));
  grupos[grupos.length - 1].generos.push(...restantes);
  return grupos.filter(g => g.generos.length > 0);
}

/** Os vizinhos de família, sem o próprio. */
export function generosParecidos(genero: string, generos: readonly string[]): string[] {
  const grupo = agruparGeneros(generos).find(g => g.familia !== 'outros' && g.generos.includes(genero));
  return grupo ? grupo.generos.filter(g => g !== genero) : [];
}
