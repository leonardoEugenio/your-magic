"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ForgeProgress } from "@/app/components/cave/forge-progress";
import { PROMPT_MAX_LENGTH, PROMPT_MIN_LENGTH } from "@/app/lib/weapon-schema";
import type { SlotView } from "@/app/types/weapon";

type WeaponForgeProps = {
  forging: boolean;
  error: string | null;
  // Mensagem pronta de sucesso, com o nome e o custo da arma.
  success?: string | null;
  onForge: (prompt: string) => void;
  // Arma em construção (be08): a forja mostra a barra dela no lugar do campo.
  pending?: SlotView | null;
};

// Forja: o jogador descreve a arma e o servidor pede à IA. Enquanto as teclas
// vão para o campo de texto, o boneco não anda nem bate (use-move-keys).
export function WeaponForge({ forging, error, success = null, onForge, pending = null }: WeaponForgeProps) {
  const [prompt, setPrompt] = useState("");
  // Último pedido enviado: rótulo da barra "Criando…" e o que volta ao campo se a IA falhar.
  const [sent, setSent] = useState("");
  const [wasForging, setWasForging] = useState(forging);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const ready = prompt.trim().length >= PROMPT_MIN_LENGTH && !forging;

  // Quando a IA responde com erro, o pedido volta ao campo para tentar de novo (be10).
  if (forging !== wasForging) {
    setWasForging(forging);
    if (!forging && error) setPrompt(sent);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const request = prompt.trim();
    onForge(request);
    // O campo fica limpo para o próximo pedido (be10).
    setSent(request);
    setPrompt("");
    // Sem foco no campo, as teclas voltam a controlar o boneco.
    fieldRef.current?.blur();
  }

  // Enter cria a arma e Esc sai do campo; Shift+Enter quebra a linha.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") event.currentTarget.blur();
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    handleSubmit(event);
  }

  // Enquanto a IA cria (be08) ou há arma em construção, só a barra aparece,
  // centralizada no lugar do campo e do botão (be10).
  const busy = forging || pending !== null;
  const progress = forging ? <ForgeProgress creating={sent} /> : <ForgeProgress pending={pending ?? undefined} />;

  return (
    <form onSubmit={handleSubmit} aria-label="Forja" className="flex w-full flex-col items-center gap-1">
      <div data-testid="forge-row" className="mx-auto flex h-8 w-full max-w-xl items-stretch gap-2">
        {busy ? (
          progress
        ) : (
          <>
            <label className="flex flex-1 flex-col text-xs">
              <span className="sr-only">Descreva sua arma</span>
              <textarea
                ref={fieldRef}
                value={prompt}
                onKeyDown={handleKeyDown}
                onChange={(event) => setPrompt(event.target.value)}
                maxLength={PROMPT_MAX_LENGTH}
                rows={1}
                placeholder="Descreva sua arma (ex.: espada de fogo que explode)"
                className="h-full w-full resize-none rounded border border-neutral-500 bg-transparent px-2 py-1 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={!ready}
              className="flex min-w-32 items-center justify-center rounded bg-purple-700 px-3 text-sm font-semibold text-white transition hover:bg-purple-500 active:translate-y-px active:bg-purple-900 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-purple-700"
            >
              Criar arma
            </button>
          </>
        )}
      </div>
      {/* Linha de mensagem de altura fixa, abaixo do campo: o erro não empurra nada
          e, enquanto carrega, fica vazia (só a barra aparece). */}
      <div data-testid="forge-message" className="h-5 w-full max-w-xl overflow-hidden text-center text-sm">
        {!busy &&
          (error ? (
            <p role="alert" className="text-red-400">
              {error}
            </p>
          ) : (
            success && (
              <p role="status" className="text-green-500">
                {success}
              </p>
            )
          ))}
      </div>
    </form>
  );
}
