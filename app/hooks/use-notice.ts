"use client";

import { useCallback, useState } from "react";
import { playNoticeSound } from "@/app/lib/alarm-sound";
import { NOTICE_INFO } from "@/app/lib/notice-info";
import type { NoticeCode } from "@/app/types/notice";

// Aviso da mineradora/bateria para o toast; `id` muda a cada aviso (reinicia o tempo).
export function useNotice() {
  const [notice, setNotice] = useState<{ id: number; code: NoticeCode } | null>(null);
  const showNotice = useCallback((code: NoticeCode) => {
    const sound = NOTICE_INFO[code].sound;
    if (sound) playNoticeSound(sound);
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, code }));
  }, []);
  const dismissNotice = useCallback(() => setNotice(null), []);
  return { notice, showNotice, dismissNotice };
}
