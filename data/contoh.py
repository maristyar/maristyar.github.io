"""Python 3.9+. Jalankan python contoh.py untuk menghasilkan empat CSV di folder ini."""
from csv import writer
from math import cos, hypot, pi, sin
from pathlib import Path


def simpan(nama, kolom, baris):
    with Path(__file__).with_name(nama + ".csv").open("w", newline="", encoding="utf-8") as f:
        tabel = writer(f, lineterminator="\n")
        tabel.writerow(kolom.split())
        tabel.writerows(baris)


def termal():
    # Koefisien pada tabel artikel. Radiasi 800 W/m², serapan 0,9 dan efisiensi 0,2.
    for lokasi, uc, uv in [("Orlando", 22.299, 2.183), ("Altamonte", 20.743, 2.194),
                           ("Cocoa", 22.754, 1.237)]:
        for i in range(31):
            v = i / 10
            u = uc + uv * v
            yield lokasi, uc, uv, v, round(u, 5), round(0.72 * 800 / u, 5)


def spektrum():
    # Satu detik, 64 sampel, dua sinus pada 2 dan 5 Hz.
    n = 64
    y = [sin(4*pi*j/n) + 0.5*sin(10*pi*j/n) for j in range(n)]
    for k in range(n//2 + 1):
        a = sum(v*cos(2*pi*k*j/n) for j, v in enumerate(y))
        b = sum(v*sin(2*pi*k*j/n) for j, v in enumerate(y))
        faktor = 1 if k in (0, n//2) else 2
        yield k, round(faktor * hypot(a, b) / n, 10)


def belajar():
    for eta in (0.05, 0.3, 1, 1.5, 2, 2.2):
        w = 0
        for langkah in range(13):
            yield eta, langkah, round(w, 10), round((w - 3)**2 / 2, 10)
            w -= eta * (w - 3)


if __name__ == "__main__":
    simpan("suhu-pv", "lokasi Uc_W_m2K Uv_Ws_m3K angin_m_s U_W_m2K delta_T_K", termal())
    simpan("spektrum", "frekuensi_Hz amplitudo", spektrum())
    simpan("optimasi", "laju_belajar langkah bobot galat", belajar())
    # Jumlah perkalian kompleks, termasuk perkalian dengan satu.
    simpan("operasi-fft", "sampel DFT FFT_radix_2",
           ((2**k, 4**k, k * 2**(k-1)) for k in range(3, 16)))
