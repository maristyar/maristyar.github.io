"""Fashion-MNIST by Zalando Research. https://github.com/zalandoresearch/fashion-mnist"""
import base64
import gzip
import hashlib
from pathlib import Path
from urllib.request import urlopen
import numpy as np

folder = Path(__file__).resolve().parent / "datasets/fashion-mnist"
checks = ["8d4fb7e6c68d591d4c3dfef9ec88bf0d","25c81989df183df01b3e8a0aad5dffbe",
          "bef4ecab320f06d8554ea6380940ec79","bb300cfdad3c16e7a12a480ee83cd310"]


def load():
    folder.mkdir(parents=True, exist_ok=True)
    data = []
    for i, checksum in enumerate(checks):
        name = ("train" if i < 2 else "t10k") + ("-labels-idx1" if i%2 else "-images-idx3") + "-ubyte.gz"
        path = folder / name
        if not path.exists():
            with urlopen("https://storage.googleapis.com/tensorflow/tf-keras-datasets/" + name, timeout=90) as response:
                blob = response.read()
            if hashlib.md5(blob).hexdigest() != checksum:
                raise ValueError(name)
            path.write_bytes(blob)
        blob = path.read_bytes()
        if hashlib.md5(blob).hexdigest() != checksum:
            raise ValueError(name)
        a = np.frombuffer(gzip.decompress(blob), np.uint8, offset=8 if i%2 else 16)
        data.append(a if i%2 else a.reshape(-1,28,28))
    return data


def subset(images, labels, count):
    indices = np.stack([np.flatnonzero(labels==i)[:count] for i in range(10)],axis=1)
    return base64.b64encode(images[indices.ravel()].tobytes()).decode('ascii')


if __name__ == '__main__':
    print([a.shape for a in load()])
