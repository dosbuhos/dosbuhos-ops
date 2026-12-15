# What the kit reads from the app itself, so a frame and the app can never disagree: the outline of every state with its
# sales zone, and the public list of awards. In the app the same two functions live in public/n/kit/datos.js, written by
# hand (convierte.py does not convert this module).
import json, os, re
_PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public')


def estados():
    return json.load(open(os.path.join(_PUB, 'estados.json'), encoding='utf-8'))


def premios():
    s = open(os.path.join(_PUB, 'marca.js'), encoding='utf-8').read()
    return json.loads(re.search(r'export const PREMIOS = (\[.*?\]);\n', s, re.S).group(1))
