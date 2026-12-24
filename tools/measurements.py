"""Read numerical sources only. Never execute code stored in the notebook."""
from pathlib import Path
import json
import re
import numpy as np
from openpyxl import load_workbook

root = Path(__file__).resolve().parents[1] / 'artikel'
opt = root / 'diplexer-directional-coupler'
pv = root / 'floating-pv'
wb = load_workbook(opt / 'Ringkasan_Hasil_S1_S5.xlsx', read_only=True, data_only=True)
s1, s2, s3, s4, s5 = [list(w.values) for w in wb.worksheets[:5]]
wb.close()
sweep = [row[:3] for row in s1[44:57]]
assert np.allclose(sweep, np.loadtxt(root.parent/'data/kopling.csv', delimiter=',', skiprows=1))
result = dict(sweep=sweep, target=s3[16][1], gap=s3[40][1],
              spectrum=[row[8] for row in s4[13:27]],
              tolerance=[row[1:3] for row in s5[30:35]],
              power=[], er=[], loss=[], sections=[], xz=[])
for stage in (2, 3, 6):
    for i, nm in enumerate((1310, 1550)):
        if stage == 6:
            name = opt / 'S6' / f'final3d_{nm}_g4p12.mon'
            raw = np.loadtxt(name, skiprows=3)
            assert np.allclose(raw, np.loadtxt(name.with_suffix('.csv'), delimiter=',', skiprows=1), atol=6e-7)
        else:
            sheet = s2 if stage == 2 else s3
            col = 25 + 5*i
            raw = np.array([row[col:col+3] for row in sheet[3:]])
        assert np.all(np.diff(raw[:,0]) > 0)
        power = raw[:,1:] / raw[1:11,1].mean()
        end = power[-20:].mean(axis=0)
        er = 10*np.log10(end[i]/end[1-i])
        if stage != 6:
            report = sheet[(23 if stage == 2 else 64) + i]
            assert np.allclose(end, report[6:8]) and np.isclose(er, report[8])
        result['power'].append(np.column_stack((raw[:,0],power)).tolist())
        result['er'].append(er)
        result['loss'].append(-10*np.log10(end.sum()))

def amplitude(name, shape, bounds):
    with (opt/'S6'/name).open() as f:
        assert f.readline().strip() == 'BCF3DPC'
        assert tuple(map(int, f.readline().split())) == shape
        for pair in bounds:
            assert np.allclose(list(map(float, f.readline().split())), pair)
        f.readline()
        return np.loadtxt(f).reshape(shape[::-1])

def grid(values):
    # Store the measured intensity on its native mesh, without rounding before squaring.
    return values.round(7).tolist()

for nm in (1310, 1550):
    xz = amplitude(f'xz_{nm}.amp', (801,401), [(0,7109),(-40,40)])**2
    assert np.argmax(xz[:,0]) == 125  # input x = -15 micrometres
    result['xz'].append(grid(xz[320:79:-1,:]/xz[:,0].max()))
    sections = []
    for z in (0,500,1250,2000,3554,5109,5859,6609,7109):
        xy = amplitude(f'zcut_{nm}_{z if z else "0000"}.amp',(401,151),[(-40,40),(-15,15)])**2
        if z == 0:
            ref = xy.max()
        bar = 100*(xy[:,:200].sum()+0.5*xy[:,200].sum())/xy.sum()
        sections.append(dict(z=z,bar=bar,field=grid(xy[120:54:-1,75:326]/ref)))
    result['sections'].append(sections)

cells = json.loads((pv/'Analisis_Uvalue_PLTS_Terapung.ipynb').read_text(encoding='utf8'))['cells']
def output(index):
    return '\n'.join(''.join(o.get('text', [])) for o in cells[index]['outputs'])
thermal = output(13)
result['wind'] = [[float(x) for x in row.split()[8:11]] for row in thermal.splitlines()
                  if re.match(r'^\s*\d+\s+(FPV_|LAND_)',row)]
result['temperature'] = [[float(x) for x in re.findall(r'=([-+]?\d+\.\d+) K',row)]
                         for row in thermal.splitlines() if 'vs LAND_FSEC:' in row]
result['rose'] = [[float(row.split()[3])*100 for row in output(16).splitlines()
                   if re.match(r'^\s*\d+\s+'+site+r'\s',row)] for site in ('Cirata','Sutami')]
result['energy'] = [[float(row.split()[-3]) for row in output(17).splitlines()
                     if re.match(r'^\s*\d+\s+'+site+r'\s',row)] for site in ('Cirata','Sutami')]
assert list(map(len,result['rose'])) == [8,8] and list(map(len,result['energy'])) == [10,10]
assert len(result['wind']) == 3 and list(map(len,result['temperature'])) == [3,3]

# Green model, same equations and constants as notebook cell 12.
t = np.arange(15,76)+273.15
qk = 1.602176634e-19 / 1.380649e-23
ref = 298.15
c = .040 / np.expm1(qk*.690/ref) / (ref**3*np.exp(-qk*1.206/ref))
jl = .040*(1+.0005*(t-ref))
j0 = c*t**3*np.exp(-qk*1.206/t)
v = np.log1p(jl/j0)
voc = t/qk*v
ff = (v-np.log(v+.72))/(v+1)
power = jl*voc*ff
assert np.isclose(voc[10],.690) and round(100*np.gradient(power)[10]/power[10],3) == -.321
result['diode'] = [(f/f[10]).tolist() for f in (power,voc,ff)]
print(json.dumps(result,separators=(',',':'),allow_nan=False))
