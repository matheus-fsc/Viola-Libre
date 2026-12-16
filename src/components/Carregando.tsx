import { useEffect, useState } from 'react';
import { useT } from '../i18n';

/** Uma carga normal leva menos de um segundo; a partir daqui o silêncio parece travamento. */
const DEMORA_MS = 5_000;

/** "Carregando", que depois de alguns segundos admite a demora em vez de ficar mudo. */
export function Carregando({ texto, className = 'h-full text-sm text-gray-600 vidro:text-[var(--va)]' }: {
  texto: string;
  className?: string;
}) {
  const t = useT();
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setDemorou(true), DEMORA_MS);
    return () => clearTimeout(id);
  }, []);
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-1 text-center ${className}`}>
      <span>{texto}</span>
      {demorou && <span>{t('falha.demorando')}</span>}
    </div>
  );
}
