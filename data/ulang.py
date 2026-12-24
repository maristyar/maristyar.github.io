"""Python 3.9+ tanpa dependensi. Contoh tereduksi, bukan rekonstruksi simulasi OptiBPM atau dataset BRIN."""
from math import sin, cos, pi, hypot
from pathlib import Path
import csv

def belajar(eta, langkah=12):
    w = 0.0
    for _ in range(langkah):
        w -= eta * (w - 3)
    return w, (w - 3) ** 2 / 2

def spektrum(f, n=64):
    y = [sin(4*pi*j/n) + 0.5*sin(2*pi*f*j/n) for j in range(n)]
    for k in range(1, 17):
        a = sum(v*cos(2*pi*k*j/n) for j,v in enumerate(y))
        b = sum(v*sin(2*pi*k*j/n) for j,v in enumerate(y))
        amp = 2*hypot(a,b)/n
        if amp > 1e-8:
            print(k, "Hz", round(amp, 4))

def operasi(log2n):
    n = 2**log2n
    return n*n, n*log2n//2

def suhu(radiasi, angin):
    return 0.9 * (1-0.2) * radiasi / (22.30 + 2.18 * angin)

if __name__ == "__main__":
    print("Bobot dan galat", belajar(0.3))
    spektrum(5)
    print("Perkalian kompleks DFT dan FFT", operasi(3))
    print("Kenaikan suhu Orlando (K)", suhu(800,1.5))
    source = Path(__file__).with_name("daya.csv")
    if source.is_file():
        with source.open(encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                sisa = 100 - float(row["tujuan_pct"]) - float(row["lain_pct"])
                print(row["nm"], row["model"], "sisa (%)", round(sisa, 2))
    else:
        print("Untuk diplexer, simpan daya.csv di samping skrip ini.")
