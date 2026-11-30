# Sintetiza a espada cortando o ar em camadas com ffmpeg (receita das referências de sound design):
#   swoosh principal (ruído em faixas que sobem e descem = varredura), ar por baixo (massa),
#   brilho metálico no pico do golpe e assovio (tom que sobe e desce, efeito Doppler). Sem impacto.
# Uso (da raiz do jogo): python3 .claude/skills/gerar-audio/kit/sintetizar-espada.py
import datetime, hashlib, json, os, re, subprocess

SKILL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SR = 44100
EFEITO = "espada-corta-ar-sintetizado"


def src(expr, dur, filtros, atraso_ms=0):
    f = f"aevalsrc='{expr}':s={SR}:d={dur},{filtros}"
    return f + (f",adelay={atraso_ms}" if atraso_ms else "")


def faixa(centro, dur, pico, amp):
    # ruído numa faixa de frequência com envelope que cresce até `pico` (0–1 do tempo) e some
    env = f"if(lt(t,{pico * dur}),t/{pico * dur},({dur}-t)/{(1 - pico) * dur})"
    return src(f"(random(0)*2-1)*{amp}*pow({env},2)", dur, f"bandpass=f={centro}:w={centro * 0.5}")


def swoosh(base, dur):
    # varredura: faixas mais agudas chegam ao pico no meio, as graves nas pontas
    return [faixa(base, dur, 0.35, 1.0), faixa(base * 2, dur, 0.5, 0.9), faixa(base * 4, dur, 0.55, 0.7), faixa(base * 1.4, dur, 0.7, 0.8)]


def ar(dur, amp):
    return src(f"(random(0)*2-1)*{amp}*sin(PI*t/{dur})", dur, "lowpass=f=500")


def brilho(freq, dur, amp, pico):
    # tom metálico curto no pico do golpe (parciais inarmônicas de lâmina)
    env = f"exp(-pow((t-{pico * dur})/{dur * 0.08},2))"
    return src(f"{amp}*{env}*(sin(2*PI*{freq}*t)+0.5*sin(2*PI*{freq * 1.47}*t)+0.3*sin(2*PI*{freq * 2.09}*t))", dur, "highpass=f=2000")


def assovio(f0, f1, dur, amp):
    # tom que sobe até f1 no meio do golpe e volta (Doppler da lâmina passando)
    fase = f"2*PI*({f0}*t+({f1}-{f0})*({dur}/PI)*(1-cos(PI*t/{dur}))/2)"
    return src(f"{amp}*pow(sin(PI*t/{dur}),3)*sin({fase})", dur, "bandpass=f={0}:w={0}".format((f0 + f1) / 2))


R = [
    ("lâmina leve: swoosh agudo e limpo + assovio", 0.32, swoosh(1200, 0.32) + [assovio(1800, 3200, 0.32, 0.35)]),
    ("swoosh médio + brilho metálico no pico", 0.38, swoosh(900, 0.38) + [ar(0.38, 0.3), brilho(5200, 0.38, 0.25, 0.5)]),
    ("assovio forte, quase um silvo", 0.30, swoosh(1500, 0.30) + [assovio(2200, 4200, 0.30, 0.6)]),
    ("golpe mais pesado: ar grave + swoosh", 0.45, swoosh(700, 0.45) + [ar(0.45, 0.6), assovio(1200, 2000, 0.45, 0.2)]),
    ("rápido e fino, assovio + brilho", 0.26, swoosh(1400, 0.26) + [assovio(2000, 3600, 0.26, 0.45), brilho(6500, 0.26, 0.2, 0.55)]),
]

pasta = os.path.join(SKILL, "biblioteca/socos-impactos", EFEITO, "originais")
os.makedirs(pasta, exist_ok=True)
for i, (desc, dur, camadas) in enumerate(R, 1):
    saida = os.path.join(pasta, f"{EFEITO}-v{i}.wav")
    if os.path.exists(saida):
        print("já existe, mantido:", saida)
        continue
    grafo = ";".join(f"{c}[a{k}]" for k, c in enumerate(camadas))
    grafo += ";" + "".join(f"[a{k}]" for k in range(len(camadas))) + f"amix=inputs={len(camadas)}:normalize=0:duration=longest[cru]"
    bruto = saida + ".bruto.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-filter_complex", grafo, "-map", "[cru]", "-ac", "1", "-c:a", "pcm_s16le", bruto], check=True)
    pico = float(re.search(r"max_volume: (-?[\d.]+) dB", subprocess.run(["ffmpeg", "-i", bruto, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr).group(1))
    subprocess.run(["ffmpeg", "-v", "error", "-n", "-i", bruto, "-af", f"volume={-6 - pico}dB", "-c:a", "pcm_s16le", saida], check=True)
    os.remove(bruto)
    meta = {
        "categoria": "socos-impactos", "efeito": EFEITO, "variacao": i,
        "prompt": f"síntese ffmpeg em camadas: {desc}", "seed": None,
        "modelo": "ffmpeg (síntese própria)", "licenca": "próprio (gerado no projeto)", "uso_comercial": "yes",
        "duracao_s": dur, "sample_rate": SR, "canais": 1,
        "sha256": hashlib.sha256(open(saida, "rb").read()).hexdigest(),
        "copiado_em": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    json.dump(meta, open(saida[:-4] + ".json", "w"), indent=2, ensure_ascii=False)
    print(f"✔ {EFEITO}-v{i} ({dur:.2f} s): {desc}")
