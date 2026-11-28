import type { Direction } from "@/app/types/cave";

// Rosto do boneco (corpo de 4,4 a 16,16): de frente olhando para baixo, de
// costas olhando para cima e de perfil olhando para os lados — o nariz sai do
// corpo para o lado para onde ele olha.
const INK = "#111827";

function Front() {
  return (
    <>
      <circle data-part="eye" cx={7.5} cy={10.5} r={1.1} fill={INK} />
      <circle data-part="eye" cx={12.5} cy={10.5} r={1.1} fill={INK} />
      <rect data-part="mouth" x={8.5} y={13.2} width={3} height={0.9} fill={INK} />
    </>
  );
}

function Profile({ toRight }: { toRight: boolean }) {
  return (
    <>
      <circle data-part="eye" cx={toRight ? 13 : 7} cy={10.2} r={1.1} fill={INK} />
      <rect data-part="mouth" x={toRight ? 12.5 : 5.5} y={13.2} width={2} height={0.9} fill={INK} />
      <rect data-part="nose" x={toRight ? 16 : 2.5} y={10.5} width={1.5} height={1.8} fill="#fcd34d" stroke={INK} strokeWidth={0.4} />
    </>
  );
}

export function SpriteFace({ facing }: { facing: Direction }) {
  if (facing === "up") return null;
  if (facing === "down") return <Front />;
  return <Profile toRight={facing === "right"} />;
}
