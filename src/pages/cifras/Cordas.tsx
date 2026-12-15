/** Seis cordas atravessando um fundo colorido, da mais fina à mais grossa. Só enfeite. */
export function Cordas({ className = 'w-2/5' }: { className?: string }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute inset-y-0 right-0 block opacity-20 [mask-image:linear-gradient(to_right,transparent,#000)] ${className}`}>
      {[1, 1.5, 2, 2.5, 3, 4].map((h, i) => (
        <span key={h} className="absolute inset-x-0 bg-white" style={{ height: h, top: `${14 + i * 14.5}%` }} />
      ))}
    </span>
  );
}
