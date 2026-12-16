import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Sem terminar nesse tempo, o pedido travou: numa miniatura de 5 KB, nem rede ruim leva tanto. */
const LIMITE_MS = 8000;
const TENTATIVAS = 3;
/** Respiro depois de um erro, para uma queda curta da rede não gastar as três de uma vez. */
const PAUSA_MS = 1500;

/**
 * A miniatura do artista, que só aparece quando chegou inteira. Um JPEG é pintado de cima para
 * baixo: com a rede caindo no meio, ficava uma faixa da foto sobre a cor do artista. Até lá, e
 * se nada der certo, quem aparece é `children` (as iniciais).
 */
export function FotoDoArtista({ src, title, className = '', children }: {
  src: string | undefined;
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden ${className}`}>
      <span aria-hidden="true">{children}</span>
      {src && <Miniatura key={src} src={src} title={title} />}
    </span>
  );
}

function Miniatura({ src, title }: { src: string; title?: string }) {
  const img = useRef<HTMLImageElement>(null);
  const [tentativa, setTentativa] = useState(0);
  const [visivel, setVisivel] = useState(() => typeof IntersectionObserver === 'undefined');
  const [pronta, setPronta] = useState(false);
  const [erroNa, setErroNa] = useState(-1);
  const falhou = erroNa === tentativa;

  // Só pede perto da tela; assim o limite de tempo conta o download, e não a espera pela rolagem.
  useEffect(() => {
    const alvo = img.current;
    if (!alvo || typeof IntersectionObserver === 'undefined') return;
    const olho = new IntersectionObserver(vistos => {
      if (vistos.some(v => v.isIntersecting)) { setVisivel(true); olho.disconnect(); }
    }, { rootMargin: '300px' });
    olho.observe(alvo);
    return () => olho.disconnect();
  }, []);

  useEffect(() => {
    if (!visivel || pronta || tentativa >= TENTATIVAS) return;
    const relogio = setTimeout(() => {
      // Tirar o elemento da página não cancela o download: sem isto, o pedido travado segura a conexão.
      img.current?.removeAttribute('src');
      setTentativa(n => n + 1);
    }, falhou ? PAUSA_MS * (tentativa + 1) : LIMITE_MS);
    return () => clearTimeout(relogio);
  }, [visivel, pronta, falhou, tentativa]);

  if (tentativa >= TENTATIVAS) return null;
  return (
    <img
      key={tentativa}
      ref={img}
      // O endereço muda na nova tentativa, senão o navegador devolve a resposta cortada que guardou.
      src={visivel ? (tentativa ? `${src}?t=${tentativa}` : src) : undefined}
      alt=""
      title={title}
      width={64}
      height={64}
      onLoad={() => setPronta(true)}
      onError={() => setErroNa(tentativa)}
      className={`absolute inset-0 h-full w-full object-cover object-top ${pronta ? '' : 'opacity-0'}`}
    />
  );
}
