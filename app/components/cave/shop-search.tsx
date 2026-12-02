type Props = { value: string; onChange: (value: string) => void };

// Barra de busca da loja: filtra pelo nome, dentro da categoria aberta.
export function ShopSearch({ value, onChange }: Props) {
  return (
    <label className="flex items-center gap-2 border-4 border-cave-stone-dark bg-cave-ink px-3 py-2 focus-within:border-cave-gold">
      <span aria-hidden="true" className="text-lg leading-none">
        🔍
      </span>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Buscar item pelo nome…"
        aria-label="Buscar item pelo nome"
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-violet-400 focus:outline-none"
      />
      {value && (
        <button type="button" aria-label="Limpar a busca" onClick={() => onChange("")} className="px-1 text-sm font-bold text-violet-300 hover:text-white">
          ✕
        </button>
      )}
    </label>
  );
}
