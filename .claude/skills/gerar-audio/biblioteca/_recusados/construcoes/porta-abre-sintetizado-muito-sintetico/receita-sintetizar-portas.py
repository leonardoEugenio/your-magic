# Sintetiza sons de porta em camadas com ffmpeg (trinco, rangido, baque, arrasto).
# Uso: python3 sintetizar_portas.py <pasta da skill gerar-audio>
import datetime, hashlib, json, os, re, subprocess, sys

SKILL = sys.argv[1]
SR = 44100


def src(expr, dur, filtros="", atraso_ms=0):
    f = f"aevalsrc='{expr}':s={SR}:d={dur}"
    if filtros:
        f += "," + filtros
    if atraso_ms:
        f += f",adelay={atraso_ms}"
    return f


def trinco(freq, decai=0.004):
    # estalo curto de metal: ruído com queda rápida, filtrado em banda
    return src(f"(random(0)*2-1)*exp(-t/{decai})", 0.05, f"bandpass=f={freq}:w={freq/2}")


def rangido(f0, sobe, tremor, dur, centro):
    # stick-slip: pulsos estreitos com taxa que sobe e treme (madeira/dobradiça)
    fase = f"2*PI*({f0}*t+{sobe}*t*t/2-{tremor}/(2*PI*6)*cos(2*PI*6*t))"
    env = f"sin(PI*t/{dur})"
    return src(f"gt(sin({fase}),0.93)*{env}", dur, f"bandpass=f={centro}:w={centro*0.6},bandpass=f={centro}:w={centro*0.8}")


def baque(freq, decai):
    # baque grave da folha no batente: seno grave + ruído abafado
    return src(f"(sin(2*PI*{freq}*t)*0.8+(random(0)*2-1)*0.5*exp(-t/0.015))*exp(-t/{decai})", 0.4, "lowpass=f=500")


def sopro(dur, amp=0.25):
    # balanço da porta: ar abafado que cresce e some
    return src(f"(random(0)*2-1)*{amp}*sin(PI*t/{dur})", dur, "lowpass=f=600")


def arrasto(dur, amp=0.2):
    return src(f"(random(0)*2-1)*{amp}*sin(PI*t/{dur})", dur, "bandpass=f=1800:w=1200,lowpass=f=3000")


# --- camadas mais naturais (v6 em diante): irregulares e com tons de madeira ---

def rangido_vivo(f0, sobe, dur, centro, jitter=0.35):
    # stick-slip irregular: a taxa de pulsos treme ao acaso a cada amostra (fase acumulada em ld(0))
    # e a força de cada pulso varia devagar, como madeira de verdade raspando
    taxa = f"{f0}+{sobe}*t"
    expr = (f"st(0,ld(0)+2*PI*({taxa})*(1+{jitter}*(random(1)*2-1))/{SR});"
            f"gt(sin(ld(0)),0.9)*(0.6+0.4*sin(2*PI*3.1*t+sin(2*PI*1.3*t)))*sin(PI*t/{dur})")
    return src(expr, dur, f"bandpass=f={centro}:w={centro*0.7},equalizer=f={centro*1.9}:t=q:w=4:g=6")


def toc_madeira(freq, amp=0.8):
    # trinco/maçaneta: estalo de ruído + "toc" de madeira e metal que some rápido
    return src(f"((random(0)*2-1)*exp(-t/0.002)*0.6+{amp}*exp(-t/0.018)*(sin(2*PI*{freq}*t)+0.5*sin(2*PI*{freq*2.7}*t)))", 0.12,
               f"highpass=f=300")


def baque_madeira(f, amp=1.0):
    # folha batendo no batente: modos de madeira com quedas diferentes + golpe de ruído abafado
    expr = (f"{amp}*(sin(2*PI*{f}*t)*exp(-t/0.09)+0.6*sin(2*PI*{f*2.3}*t)*exp(-t/0.05)"
            f"+0.35*sin(2*PI*{f*4.1}*t)*exp(-t/0.025)+(random(0)*2-1)*0.7*exp(-t/0.012))")
    return src(expr, 0.45, "lowpass=f=1800")


CORPO = "equalizer=f=190:t=q:w=3:g=5,equalizer=f=430:t=q:w=4:g=4,equalizer=f=900:t=q:w=5:g=3,highpass=f=60"

ABRE = [
    ("trinco claro + rangido médio subindo", [(trinco(3200), 0), (rangido(35, 40, 8, 0.7, 1100), 90), (arrasto(0.2), 750)]),
    ("rangido mais grave e lento", [(trinco(2500), 0), (rangido(25, 20, 6, 0.9, 800), 100), (arrasto(0.25, 0.15), 950)]),
    ("rangido curto e agudo, porta leve", [(trinco(3800, 0.003), 0), (rangido(50, 80, 12, 0.5, 1500), 70)]),
    ("sem trinco, só dobradiça suave", [(rangido(30, 30, 10, 0.8, 950), 0), (arrasto(0.3, 0.12), 750)]),
    ("trinco duplo (maçaneta) + rangido", [(trinco(3000), 0), (trinco(2200), 60), (rangido(40, 50, 9, 0.6, 1200), 140)]),
    ("natural: maçaneta + rangido irregular médio", [(toc_madeira(1400), 0), (rangido_vivo(30, 35, 0.75, 1000), 80), (arrasto(0.2, 0.1), 780)]),
    ("natural: rangido grave e lento de porta velha", [(toc_madeira(1100), 0), (rangido_vivo(18, 15, 1.0, 700, 0.5), 90)]),
    ("natural: porta leve, rangido curto", [(toc_madeira(1700, 0.6), 0), (rangido_vivo(45, 60, 0.45, 1300), 60)]),
    ("natural: só dobradiça, bem suave", [(rangido_vivo(25, 25, 0.8, 900, 0.45), 0), (arrasto(0.3, 0.08), 760)]),
    ("natural: maçaneta dupla + rangido irregular", [(toc_madeira(1500), 0), (toc_madeira(1200, 0.5), 70), (rangido_vivo(35, 40, 0.6, 1100), 130)]),
]
FECHA = [
    ("balanço + baque grave + trinco", [(sopro(0.25), 0), (baque(70, 0.07), 230), (trinco(3000), 260)]),
    ("baque mais abafado e macio", [(sopro(0.3, 0.2), 0), (baque(55, 0.09), 280), (trinco(2400, 0.003), 320)]),
    ("rangido curto + baque + trinco", [(rangido(45, -30, 8, 0.25, 1100), 0), (baque(75, 0.06), 230), (trinco(3200), 255)]),
    ("baque seco sem trinco", [(sopro(0.2), 0), (baque(85, 0.05), 180)]),
    ("trinco ecoando duplo", [(sopro(0.25), 0), (baque(65, 0.08), 230), (trinco(3200), 255), (trinco(2600, 0.003), 300)]),
    ("natural: balanço + baque de madeira + trinco", [(sopro(0.25, 0.15), 0), (baque_madeira(95), 230), (toc_madeira(1500, 0.6), 250)]),
    ("natural: baque macio e abafado", [(sopro(0.3, 0.12), 0), (baque_madeira(75, 0.9), 270), (toc_madeira(1200, 0.4), 300)]),
    ("natural: rangido curto + baque + trinco", [(rangido_vivo(40, -20, 0.25, 1000), 0), (baque_madeira(100), 220), (toc_madeira(1600, 0.6), 240)]),
    ("natural: baque de madeira sem trinco", [(sopro(0.2, 0.12), 0), (baque_madeira(110), 180)]),
    ("natural: baque + trinco que assenta duas vezes", [(sopro(0.25, 0.15), 0), (baque_madeira(90), 230), (toc_madeira(1500, 0.6), 250), (toc_madeira(1300, 0.35), 310)]),
]


def gerar(efeito, receitas):
    pasta = os.path.join(SKILL, "biblioteca/construcoes", efeito, "originais")
    os.makedirs(pasta, exist_ok=True)
    for i, (desc, camadas) in enumerate(receitas, 1):
        saida = os.path.join(pasta, f"{efeito}-v{i}.wav")
        if os.path.exists(saida):
            print("já existe, mantido:", saida)
            continue
        grafo = ";".join(f"{f}{',adelay=' + str(d) if d else ''}[a{k}]" for k, (f, d) in enumerate(camadas))
        grafo += ";" + "".join(f"[a{k}]" for k in range(len(camadas))) + f"amix=inputs={len(camadas)}:normalize=0:duration=longest" + ("," + CORPO if desc.startswith("natural") else "") + "[cru]"
        bruto = saida + ".bruto.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-filter_complex", grafo, "-map", "[cru]", "-ac", "1", "-c:a", "pcm_s16le", bruto], check=True)
        pico = float(re.search(r"max_volume: (-?[\d.]+) dB", subprocess.run(["ffmpeg", "-i", bruto, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr).group(1))
        # pico em -6 dB e corta o silêncio do fim
        subprocess.run(["ffmpeg", "-v", "error", "-n", "-i", bruto, "-af", f"volume={-6 - pico}dB,areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse", "-c:a", "pcm_s16le", saida], check=True)
        os.remove(bruto)
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", saida], capture_output=True, text=True).stdout)
        meta = {
            "categoria": "construcoes", "efeito": efeito, "variacao": i,
            "prompt": f"síntese ffmpeg em camadas: {desc}", "seed": None,
            "modelo": "ffmpeg (síntese própria)", "licenca": "próprio (gerado no projeto)", "uso_comercial": "yes",
            "duracao_s": round(dur, 3), "sample_rate": SR, "canais": 1,
            "sha256": hashlib.sha256(open(saida, "rb").read()).hexdigest(),
            "copiado_em": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        }
        json.dump(meta, open(saida[:-4] + ".json", "w"), indent=2, ensure_ascii=False)
        print(f"✔ {efeito}-v{i} ({dur:.2f} s): {desc}")


gerar("porta-abre-sintetizado", ABRE)
gerar("porta-fecha-sintetizado", FECHA)
