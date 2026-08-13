import { Loader2 } from 'lucide-react';

export default function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24">
      <Loader2 size={22} className="animate-spin text-accent" />
      {label && <p className="text-sm text-mut">{label}</p>}
    </div>
  );
}
