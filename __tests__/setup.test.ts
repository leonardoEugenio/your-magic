describe("ambiente de testes", () => {
  it("roda o Jest com jsdom", () => {
    expect(typeof window).toBe("object");
  });
});
