"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { PROMPT_MAX_LENGTH, PROMPT_MIN_LENGTH } from "@/app/lib/weapon-schema";

type WeaponForgeProps = {
  forging: boolean;
  error: string | null;
  onForge: (prompt: string) => void;
};

// Forja: o jogador descreve a arma e o servidor pede à IA. Enquanto as teclas
// vão para o campo de texto, o boneco não anda nem bate (use-move-keys).
export function WeaponForge({ forging, error, onForge }: WeaponForgeProps) {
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

  return (
    <form onSubmit={handleSubmit} aria-label="Forja" className="flex w-full max-w-3xl flex-col gap-1 sm:flex-row sm:items-start">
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
      <button
        type="submit"
        disabled={!ready}
        className="rounded bg-purple-700 px-3 py-1 text-sm font-semibold text-white disabled:opacity-50"
      >
        {forging ? "Criando…" : "Criar arma"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600 sm:self-center">
          {error}
        </p>
      )}
    </form>
  );
}
