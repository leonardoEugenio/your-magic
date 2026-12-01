"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { viewBoxOf, type ViewBox } from "@/app/lib/view-box";

const NONE: ViewBox = { cell: 0, widthCells: 0, heightCells: 0 };

// A caixa visível (view-box.ts) da área onde o elemento está: refeita quando a janela muda de tamanho.
export function useViewBox(): { ref: RefObject<HTMLDivElement | null>; box: ViewBox } {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<ViewBox>(NONE);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setBox(viewBoxOf(element.clientWidth, element.clientHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, box };
}
