import "@testing-library/jest-dom";

// jsdom não implementa matchMedia. Default = desktop (matches: false) —
// testes que precisam simular mobile (ex.: useIsMobile, fe14-sidebar-colapsavel)
// sobrescrevem window.matchMedia no próprio arquivo.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
