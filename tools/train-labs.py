"""Train small CNN and recurrent models from first principles with NumPy."""
from pathlib import Path
import json
import os
import sys
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
import numpy as np

root = Path(__file__).resolve().parent


def save(folder, name, data):
    target = root.parent / 'lab' / folder / 'model.js'
    target.write_text('const ' + name + '=' + json.dumps(data, separators=(',', ':')) + ';\n')


def adam(params, rate):
    moments = [(np.zeros_like(p), np.zeros_like(p)) for p in params]
    t = 0

    def step(grads):
        nonlocal t
        t += 1
        for p, (m, v), g in zip(params, moments, grads):
            m[:] = .9*m + .1*g
            v[:] = .999*v + .001*g*g
            p -= rate * (m/(1-.9**t)) / (np.sqrt(v/(1-.999**t)) + 1e-8)
    return step


def cnn():
    rng = np.random.default_rng(23)
    from fashion import load, subset
    x, y, xt, yt = load()
    kernel = rng.normal(0, .24, (26, 6)).astype('f')
    head = rng.normal(0, .08, (217, 10)).astype('f')
    step = adam([kernel, head], .004)

    def forward(images, labels=None):
        n = len(images)
        patches = np.lib.stride_tricks.sliding_window_view(images, (5, 5), axis=(1, 2))
        a = np.ones((n*144, 26), 'f')
        a[:, :25] = patches[:, ::2, ::2].reshape(-1, 25) / np.float32(255)
        # Group four neighboring activations per 2 x 2 pooling window.
        z = (a @ kernel).reshape(n, 6, 2, 6, 2, 6).transpose(0, 5, 1, 3, 2, 4).reshape(-1, 4)
        h = np.ones((n, 217), 'f')
        h[:, :-1] = np.maximum(0, z.max(1)).reshape(n, 216)
        s = h @ head
        if labels is None:
            return s.argmax(1)
        ds = np.exp(s-s.max(1, keepdims=True))
        ds /= ds.sum(1, keepdims=True)
        ds[np.arange(n), labels] -= 1
        ds /= n
        dz = np.zeros_like(z)
        dz[np.arange(len(z)), z.argmax(1)] = (ds @ head[:-1].T * (h[:, :-1] > 0)).ravel()
        dz = dz.reshape(n, 6, 6, 6, 2, 2).transpose(0, 2, 4, 3, 5, 1).reshape(-1, 6)
        step([a.T @ dz, h.T @ ds])

    for epoch in range(8):
        order = rng.permutation(len(x))
        for i in range(0, len(x), 128):
            idx = order[i:i+128]
            forward(x[idx], y[idx])
        print('CNN epoch', epoch+1, flush=True)
    correct = int(sum((forward(xt[i:i+100]) == yt[i:i+100]).sum() for i in range(0,len(yt),100)))
    print('CNN correct', correct, flush=True)
    save('digit-cnn', 'CNN', dict(kernel=kernel.T.tolist(), head=head.T.flatten().tolist(), correct=correct, train=subset(x,y,100), test=subset(xt,yt,20)))


def recurrent(kind):
    rng = np.random.default_rng(71)
    lstm = kind == 'LSTM'
    d, n, steps = 10, 64, 32
    w = rng.normal(0, .28, (d+2, (4 if lstm else 3)*d))
    v = rng.normal(0, .2, (d+1, 1))
    step = adam([w, v], .006)
    for iteration in range(1800):
        t = np.arange(steps+1)[:, None, None]
        phase = rng.uniform(-np.pi, np.pi, (1,n,1))
        freq = rng.uniform(.14, .7, (1,n,1))
        wave = np.sin(phase + t*freq)
        tri = np.arcsin(wave)*2/np.pi
        x = np.where(rng.random((1,n,1)) < .25, tri, wave)
        x *= rng.uniform(.4, 1, (1,n,1))*np.exp(-t*rng.uniform(0, .03, (1,n,1)))
        h = c = np.zeros((n,d))
        cache = []
        ones = np.ones((n,1))
        for a, target in zip(x, x[1:]):
            u = np.hstack((a,h,ones))
            gates = 1/(1+np.exp(-u @ w[:, :-d]))
            if lstm:
                f, i, o = np.split(gates, 3, axis=1)
                g = np.tanh(u @ w[:, -d:])
                cell = f*c+i*g
                new = o*np.tanh(cell)
                state = (f,i,o,g,c,cell)
                c = cell
            else:
                z, r = np.split(gates, 2, axis=1)
                q = np.hstack((a,r*h,ones))
                g = np.tanh(q @ w[:, -d:])
                new = z*h+(1-z)*g
                state = (z,r,g,q,h)
            h = new
            b = np.hstack((h,ones))
            cache.append((u,state,b,(b@v-target)/(n*steps)))
        # Backpropagation through every observation in the sequence.
        dw, dv = np.zeros_like(w), np.zeros_like(v)
        dh = dc = 0
        for u, state, b, dy in reversed(cache):
            dv += b.T @ dy
            dh = dh + dy @ v[:-1].T
            if lstm:
                f,i,o,g,prev,cell = state
                tan = np.tanh(cell)
                dc = dc + dh*o*(1-tan**2)
                ds = np.hstack((dc*prev*f*(1-f),dc*g*i*(1-i),dh*tan*o*(1-o),dc*i*(1-g*g)))
                dw += u.T @ ds
                dc, dh = dc*f, ds @ w[1:-1].T
            else:
                z,r,g,q,prev = state
                dg = dh*(1-z)*(1-g*g)
                dq = dg @ w[1:-1, -d:].T
                ds = np.hstack((dh*(prev-g)*z*(1-z),dq*prev*r*(1-r)))
                dw[:, -d:] += q.T @ dg
                dw[:, :-d] += u.T @ ds
                dh = dh*z + dq*r + ds @ w[1:-1, :-d].T
        step([np.clip(dw,-1,1),dv])
    print(kind, 'trained', flush=True)
    return dict(w=w.T.tolist(), v=v.ravel().tolist())


if __name__ == '__main__':
    if len(sys.argv)==1 or 'sequence' in sys.argv:
        save('signal-forecast', 'MODELS', {k: recurrent(k) for k in ['LSTM','GRU']})
    if len(sys.argv)==1 or 'cnn' in sys.argv:
        cnn()
