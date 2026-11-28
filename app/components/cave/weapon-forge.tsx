"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ForgeProgress } from "@/app/components/cave/forge-progress";
import { PROMPT_MAX_LENGTH, PROMPT_MIN_LENGTH } from "@/app/lib/weapon-schema";
import type { SlotView } from "@/app/types/weapon";

type WeaponForgeProps = {
  forging: boolean;
  error: string | null;
  // Mensagem pronta de sucesso ("<nome> criada — custa <preço> pontos de matéria").
  success?: string | null;
  onForge: (prompt: string) => void;
  // Arma em construção (be08): a forja mostra a barra dela no lugar do campo.
  pending?: SlotView | null;
};

// Forja: o jogador descreve a arma e o servidor pede à IA. Enquanto as teclas
// vão para o campo de texto, o boneco não anda nem bate (use-move-keys).
export function WeaponForge({ forging, error, success = null, onForge, pending = null }: WeaponForgeProps) {
  const [prompt, setPrompt] = useState("");
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const ready = prompt.trim().length >= PROMPT_MIN_LENGTH && !forging;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    onForge(prompt.trim());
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

  // Enquanto a IA cria (be08) ou há arma em construção, a barra ocupa o lugar do
  // campo; o botão e a área de mensagem não saem do lugar (be09).
  const busy = forging || pending !== null;
  const buttonLabel = forging ? "Criando…" : pending ? "Construindo…" : "Criar arma";

  return (
    <form onSubmit={handleSubmit} aria-label="Forja" className="flex w-full max-w-3xl flex-col gap-1 sm:flex-row sm:items-start">
      {busy ? (
        forging ? <ForgeProgress creating={prompt.trim()} /> : <ForgeProgress pending={pending ?? undefined} />
      ) : (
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
            className="w-full resize-none rounded border border-neutral-500 bg-transparent px-2 py-1 text-sm"
          />
        </label>
      )}
      <button
        type="submit"
        disabled={!ready || busy}
        className="flex min-w-32 items-center justify-center gap-2 rounded bg-purple-700 px-3 py-1 text-sm font-semibold text-white transition hover:bg-purple-500 active:translate-y-px active:bg-purple-900 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-purple-700"
      >
        {forging && (
          <span
            data-testid="forge-spinner"
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
          />
        )}
        {buttonLabel}
      </button>
      {/* Área de mensagem de tamanho fixo: erro e sucesso não empurram nada. */}
      <div data-testid="forge-message" className="h-10 w-full overflow-hidden text-sm sm:w-64 sm:shrink-0">
        {error ? (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        ) : (
          success && (
            <p role="status" className="text-green-500">
              {success}
            </p>
          )
        )}
      </div>
    </form>
  );
}
