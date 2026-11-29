import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Check, Clock, Loader2, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/cart/CartDrawer';
import { useCart } from '@/context/CartContext';

const API_URL = 'http://localhost:3000';
const MAX_ATTEMPTS = 5;
const RETRY_DELAY_MS = 3000;

type Variant = 'success' | 'failure' | 'pending';
type View = 'checking' | 'approved' | 'pending' | 'error' | 'failure';
type Confirmation = 'idle' | 'checking' | 'approved' | 'waiting' | 'error';

interface ViewContent {
  icon: LucideIcon;
  spin?: boolean;
  tone: string;
  title: string;
  message: string;
  primary: { label: string; to: string };
  secondary: { label: string; to: string };
}

const CONTENT: Record<View, ViewContent> = {
  checking: {
    icon: Loader2,
    spin: true,
    tone: 'bg-muted text-muted-foreground',
    title: 'Confirmando tu pago...',
    message: 'Estamos verificando el pago con Mercado Pago. Tarda solo unos segundos.',
    primary: { label: 'Seguir comprando', to: '/tienda' },
    secondary: { label: 'Volver al inicio', to: '/' },
  },
  approved: {
    icon: Check,
    tone: 'bg-accent/10 text-accent',
    title: '¡Pago confirmado!',
    message: 'Recibimos tu pago y tu pedido ya está en preparación. ¡Gracias por tu compra!',
    primary: { label: 'Seguir comprando', to: '/tienda' },
    secondary: { label: 'Volver al inicio', to: '/' },
  },
  pending: {
    icon: Clock,
    tone: 'bg-muted text-muted-foreground',
    title: 'Estamos esperando tu pago',
    message:
      'Algunos medios de pago tardan en acreditarse. Tu pedido quedó registrado y se procesará cuando el pago se confirme.',
    primary: { label: 'Seguir comprando', to: '/tienda' },
    secondary: { label: 'Volver al inicio', to: '/' },
  },
  error: {
    icon: AlertCircle,
    tone: 'bg-muted text-muted-foreground',
    title: 'No pudimos verificar tu pago ahora',
    message:
      'Si ya pagaste, tu pedido quedó registrado y se actualizará cuando se confirme el pago. Podés recargar esta página para volver a intentar la verificación.',
    primary: { label: 'Seguir comprando', to: '/tienda' },
    secondary: { label: 'Volver al inicio', to: '/' },
  },
  failure: {
    icon: X,
    tone: 'bg-destructive/10 text-destructive',
    title: 'No pudimos procesar tu pago',
    message:
      'El pago fue rechazado o cancelado. Tus productos siguen en el carrito: podés volver al checkout e intentarlo de nuevo o elegir otro método de pago.',
    primary: { label: 'Volver al checkout', to: '/checkout' },
    secondary: { label: 'Seguir comprando', to: '/tienda' },
  },
};

const CheckoutResult = ({ variant }: { variant: Variant }) => {
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();
  const [confirmation, setConfirmation] = useState<Confirmation>('idle');

  // Guardamos clearCart en una ref para que el efecto de abajo no se repita
  // cada vez que cambie la referencia de la función.
  const clearCartRef = useRef(clearCart);
  useEffect(() => {
    clearCartRef.current = clearCart;
  }, [clearCart]);

  const reference = searchParams.get('external_reference');

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, []);

    useEffect(() => {
    if (!reference) return;

    if (variant === 'failure') {
      // Sincroniza el estado real en segundo plano; la pantalla no cambia.
      fetch(`${API_URL}/api/payments/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: reference }),
      }).catch(() => {});
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setConfirmation('checking');

    const check = async (attempt: number) => {
      try {
        const res = await fetch(`${API_URL}/api/payments/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: reference }),
        });
        const data = await res.json();

        if (cancelled) return;

        if (!res.ok) {
          setConfirmation('error');
          return;
        }

        if (data.paymentStatus === 'APPROVED') {
          setConfirmation('approved');
          clearCartRef.current();
          return;
        }

        if (attempt < MAX_ATTEMPTS) {
          timer = setTimeout(() => check(attempt + 1), RETRY_DELAY_MS);
        } else {
          setConfirmation('waiting');
        }
      } catch {
        if (!cancelled) setConfirmation('error');
      }
    };

    check(1);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [variant, reference]);

  const view: View = (() => {
    if (variant === 'failure') return 'failure';
    if (confirmation === 'approved') return 'approved';
    if (confirmation === 'error' || !reference) return 'error';
    if (confirmation === 'waiting' || variant === 'pending') return 'pending';
    return 'checking';
  })();

  const content = CONTENT[view];
  const Icon = content.icon;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <CartDrawer />

      <main className="pt-20 md:pt-24 pb-16">
        <div className="container px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-16 flex flex-col items-center justify-center text-center"
          >
            <motion.div
              className={`w-24 h-24 mb-8 rounded-full flex items-center justify-center ${content.tone}`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 100, damping: 15 }}
            >
              <Icon size={48} className={content.spin ? 'animate-spin' : ''} />
            </motion.div>

            <h1 className="font-heading text-3xl md:text-4xl font-semibold mb-4">
              {content.title}
            </h1>
            <p className="text-muted-foreground max-w-md mb-8">{content.message}</p>

            {reference && (
              <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 mb-8">
                <p className="text-sm text-muted-foreground mb-2">Número de pedido</p>
                <p className="font-mono text-xl font-semibold text-accent">
                  {reference.slice(0, 8).toUpperCase()}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3 w-full max-w-xs">
              <Link
                to={content.primary.to}
                className="inline-block px-6 py-3 bg-primary text-primary-foreground font-medium uppercase tracking-wider hover:bg-primary/90 rounded-sm"
              >
                {content.primary.label}
              </Link>
              <Link
                to={content.secondary.to}
                className="inline-block px-6 py-3 border border-border text-foreground font-medium uppercase tracking-wider hover:bg-muted rounded-sm"
              >
                {content.secondary.label}
              </Link>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CheckoutResult;