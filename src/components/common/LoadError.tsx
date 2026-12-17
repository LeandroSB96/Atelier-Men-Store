import { AlertCircle } from 'lucide-react';

interface LoadErrorProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

const LoadError = ({
  title = 'No pudimos cargar los productos',
  message = 'Revisá tu conexión e intentá de nuevo en unos segundos.',
  onRetry,
}: LoadErrorProps) => (
  <div role="alert" className="text-center py-16">
    <AlertCircle className="mx-auto mb-4 text-muted-foreground" size={32} />
    <p className="font-medium mb-1">{title}</p>
    <p className="text-sm text-muted-foreground mb-4">{message}</p>
    {onRetry && (
      <button onClick={onRetry} className="text-sm text-accent hover:underline">
        Reintentar
      </button>
    )}
  </div>
);

export default LoadError;