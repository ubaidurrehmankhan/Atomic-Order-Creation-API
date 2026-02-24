import { OrderForm } from '@/features/orders/components/OrderForm';
import { OrderList } from '@/features/orders/components/OrderList';

// GOOD: Complete app with form and list components
function App() {
  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50 text-slate-900">
      <div className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-primary-200/70 blur-3xl animate-[float_18s_ease-in-out_infinite]" />
      <div className="pointer-events-none absolute top-28 -left-24 h-80 w-80 rounded-full bg-emerald-200/60 blur-3xl animate-[float_22s_ease-in-out_infinite]" />

      <div className="relative">
        <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                Orders Platform
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900">
                Atomic Orders
              </h1>
              <p className="text-sm text-slate-600 mt-2 max-w-xl">
                Create orders with server-side totals, SERIALIZABLE isolation, and
                idempotent retries.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-primary-100 text-primary-900 px-3 py-1 text-xs font-semibold">
                Lime Accents
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                /v1/orders
              </span>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
          {/* Order Creation Form */}
          <section className="animate-[fade-in_600ms_ease-out_forwards]">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display text-2xl text-slate-900">
                Create Order
              </h2>
              <p className="text-sm text-slate-500">
                Validate and persist in a single transaction.
              </p>
            </div>
            <div className="mt-6">
              <OrderForm />
            </div>
          </section>

          {/* Orders List */}
          <section className="animate-[fade-in_700ms_ease-out_forwards]">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display text-2xl text-slate-900">
                Recent Orders
              </h2>
              <p className="text-sm text-slate-500">
                Cursor pagination keeps results consistent.
              </p>
            </div>
            <div className="mt-6">
              <OrderList />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;

// BAD: No structure, inline styles
// function App() {
//   return <div style={{ margin: 20 }}>Orders</div>;
// }
