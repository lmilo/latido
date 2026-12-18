import { ArrowLeft, Camera, ChevronRight, Loader2, Search, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { useFoodSearch } from './api'
import { PortionSheet } from './PortionSheet'
import type { Food } from './types'

export function RegisterMealPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Food | null>(null)
  const debounced = useDebouncedValue(query, 350)
  const { foods, isLoading, isFetchingOff } = useFoodSearch(debounced)
  const busy = isLoading || isFetchingOff

  const showHint = debounced.trim().length < 2

  return (
    <div className="mx-auto max-w-xl px-4 pb-24 pt-5">
      <header className="mb-5 flex items-center gap-2">
        <button
          onClick={() => navigate('/')}
          aria-label="Volver"
          className="grid h-10 w-10 place-items-center rounded-full text-muted transition duration-200 ease-out-expo hover:bg-surface-2 hover:text-ink active:scale-[0.92]"
        >
          <ArrowLeft size={20} strokeWidth={2.25} />
        </button>
        <h1 className="display text-2xl font-semibold text-ink">Registrar comida</h1>
      </header>

      <div className="relative mb-4">
        <Search
          size={18}
          strokeWidth={2}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busca un alimento o plato…"
          className="w-full rounded-2xl border border-line bg-surface py-3 pl-11 pr-10 text-ink shadow-soft outline-none transition duration-200 ease-out-expo placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/15"
        />
        {busy && (
          <Loader2
            size={18}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-brand"
          />
        )}
      </div>

      <Link
        to="/registrar/foto"
        className="mb-4 flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-soft transition duration-200 ease-out-expo hover:border-brand/40 active:scale-[0.99]"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
          <Camera size={20} strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-ink">Registrar con una foto</span>
          <span className="block text-sm text-muted">Sugerimos alimentos y porciones; tú confirmas</span>
        </span>
        <ChevronRight size={18} strokeWidth={2} className="shrink-0 text-muted" />
      </Link>

      {showHint ? (
        <EmptyHint />
      ) : foods.length > 0 ? (
        <ul className="space-y-2">
          {foods.map((food, i) => (
            <li key={food.id}>
              <button
                onClick={() => setSelected(food)}
                style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}
                className="animate-rise flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left shadow-soft transition duration-200 ease-out-expo hover:border-brand/40 active:scale-[0.99]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{food.name}</p>
                  <p className="truncate text-sm text-muted">
                    {food.brand ? `${food.brand} · ` : ''}
                    {Math.round(Number(food.energy_kcal_100g))} kcal /100g
                  </p>
                </div>
                {food.is_curated && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand-strong">
                    <Sparkles size={11} strokeWidth={2.5} /> Latino
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : busy ? (
        <p className="mt-10 text-center text-sm text-muted">Buscando…</p>
      ) : (
        <p className="mt-10 text-center text-sm text-muted">
          Sin resultados para “{debounced}”. Prueba con otro nombre.
        </p>
      )}

      {selected && (
        <PortionSheet
          food={selected}
          onClose={() => setSelected(null)}
          onLogged={() => navigate('/')}
        />
      )}
    </div>
  )
}

function EmptyHint() {
  return (
    <div className="mt-16 text-center">
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
        <Search size={22} strokeWidth={2} />
      </div>
      <p className="text-sm text-muted">
        Escribe al menos 2 letras.
        <br />
        Encontrarás platos latinos y productos de Open Food Facts.
      </p>
    </div>
  )
}
