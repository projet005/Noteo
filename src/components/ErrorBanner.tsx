import { RefreshCw } from 'lucide-react';
import { useI18n } from '../lib/i18n';

interface ErrorBannerProps {
  message: string;
  onRetry: () => void;
}

export default function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
      <span>{message}</span>
      <button type="button" className="btn btn-danger px-3 py-1.5 text-xs" onClick={onRetry}>
        <RefreshCw size={14} />
        {t('common.retry')}
      </button>
    </div>
  );
}
