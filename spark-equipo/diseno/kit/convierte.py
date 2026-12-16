# Turns the kit (the Python that draws the canvas frames) into the JavaScript the app runs, one module per module, in
# ../../public/n/kit/. The app then paints its screens with the very code that drew the approved frames.
#   python3 convierte.py          writes the modules and out/salida.json (what every frame function returns, for the test)
# How: the kit is first run once with every expression watched, so the types each one really takes are known (a list or
# a string under a "+", a dict or a list under a "for"); the JavaScript is then written from the syntax tree with that
# knowledge. Only what the frames in marcos.py reach is written. ../comparar/kit.mjs proves both give the same HTML.
import ast, builtins, collections, importlib.machinery, importlib.util, json, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
SALE = os.path.normpath(os.path.join(AQUI, '..', '..', 'public', 'n', 'kit'))
STD = {'json', 'math', 're', 'os', 'sys', 'collections'}
RAIZ = 'marcos'
FUERA = {'datos'}      # modules the app has in its own hand-written version
TIPOS = collections.defaultdict(set)
AVISOS = []
RES = set('default new class function var let const delete typeof void switch case this with export import super enum await '
          'yield static package interface private protected public implements instanceof arguments eval do of catch try'.split())
PRIM = {'str', 'int', 'float', 'bool', 'NoneType', 'floatint'}
P_TERN, P_OR, P_AND, P_CMP, P_ADD, P_MUL, P_UN, P_POST = 1, 2, 3, 5, 7, 8, 9, 10


def clave(mod, n):
    return f'{mod}:{n.lineno}:{n.col_offset}:{n.end_lineno}:{n.end_col_offset}'


def _rec(k, v):
    t = TIPOS[k]; t.add(type(v).__name__)
    if isinstance(v, float) and v.is_integer():
        t.add('floatint')
    return v


builtins._rec = _rec


class Vigia(ast.NodeTransformer):
    """Wraps every expression that is read in _rec(key, value), so a run of the kit records its types."""
    def __init__(s, mod):
        s.mod = mod

    def visit(s, n):
        if isinstance(n, ast.JoinedStr):
            for v in n.values:
                if isinstance(v, ast.FormattedValue):
                    v.value = s.visit(v.value)
            return n
        if isinstance(n, ast.Starred):
            n.value = s.visit(n.value); return n
        k = clave(s.mod, n) if isinstance(n, ast.expr) else None
        n = s.generic_visit(n)
        if k and not isinstance(n, (ast.Constant, ast.Slice, ast.FormattedValue)) and isinstance(getattr(n, 'ctx', None) or ast.Load(), ast.Load):
            return ast.copy_location(ast.Call(ast.Name('_rec', ast.Load()), [ast.Constant(k), n], []), n)
        return n


class Cargador(importlib.machinery.SourceFileLoader):
    def get_code(s, fullname):
        tree = Vigia(fullname).visit(ast.parse(open(s.path, encoding='utf-8').read(), s.path))
        return compile(ast.fix_missing_locations(tree), s.path, 'exec')


class Buscador:
    @staticmethod
    def find_spec(name, path=None, target=None):
        f = os.path.join(AQUI, name + '.py')
        if '.' not in name and name != 'convierte' and os.path.exists(f):
            return importlib.util.spec_from_file_location(name, f, loader=Cargador(name, f))


def jn(n):
    return n + '_' if n in RES else n


def jstr(v):
    return "'" + v.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n').replace('\r', '\\r').replace('\t', '\\t') + "'"


def nombres(t):
    if isinstance(t, ast.Name):
        return [t.id]
    if isinstance(t, (ast.Tuple, ast.List)):
        return [x for e in t.elts for x in nombres(e)]
    if isinstance(t, ast.Starred):
        return nombres(t.value)
    return []


def asignados(body):
    """Names a function body binds (not those of nested functions, lambdas or comprehensions) -> times bound."""
    out = collections.Counter()
    for st in body:
        if isinstance(st, ast.Assign):
            for t in st.targets:
                out.update(nombres(t))
        elif isinstance(st, ast.AugAssign):
            out.update(nombres(st.target) * 2)
        elif isinstance(st, ast.For):
            out.update(nombres(st.target)); out.update(asignados(st.body)); out.update(asignados(st.orelse))
        elif isinstance(st, ast.If):
            out.update(asignados(st.body)); out.update(asignados(st.orelse))
        elif isinstance(st, ast.FunctionDef):
            out[st.name] += 1
    return out


class Modulo:
    def __init__(s, kit, name):
        s.kit, s.name = kit, name
        s.tree = ast.parse(open(os.path.join(AQUI, name + '.py'), encoding='utf-8').read())
        s.ns, s.liga, s.firma, s.efectos = {}, collections.defaultdict(list), {}, []
        s.usa, s.usa_ns, s.usa_py, s.hecho, s.declarado = set(), set(), False, {}, set()
        for st in s.tree.body:
            if isinstance(st, ast.ImportFrom):
                if st.module in STD:
                    for a in st.names:
                        s.ns[a.asname or a.name] = ('std', st.module, a.name)
                    continue
                m = kit.mod(st.module)
                for a in st.names:
                    if a.name == '*':
                        s.ns.update({n: v for n, v in m.ns.items() if not n.startswith('_')})
                    else:
                        s.ns[a.asname or a.name] = m.ns[a.name]
            elif isinstance(st, ast.Import):
                for a in st.names:
                    s.ns[a.asname or a.name] = ('std', a.name) if a.name in STD else ('fuera', a.name) if a.name in FUERA else ('mod', a.name)
                    if a.name not in STD and a.name not in FUERA:
                        kit.mod(a.name)
            elif isinstance(st, ast.FunctionDef):
                s.ata(st.name, st); s.firma[st.name] = st
            elif isinstance(st, (ast.Assign, ast.AugAssign)):
                for t in (st.targets if isinstance(st, ast.Assign) else [st.target]):
                    for n in nombres(t):
                        s.ata(n, st)
                    if not nombres(t):
                        s.efectos.append(st)
                if isinstance(st, ast.Assign) and isinstance(st.value, ast.Lambda) and isinstance(st.targets[0], ast.Name):
                    s.firma[st.targets[0].id] = st.value
            elif isinstance(st, ast.If) and 'main' in ast.unparse(st.test):
                pass
            elif isinstance(st, ast.Expr) and isinstance(st.value, ast.Constant):
                pass
            else:
                s.efectos.append(st)

    def ata(s, n, st):
        s.ns[n] = ('def', s.name, n); s.liga[n].append(st)


class Kit:
    def __init__(s):
        s.mods, s.cola = {}, []

    def mod(s, name):
        if name not in s.mods:
            s.mods[name] = Modulo(s, name)
        return s.mods[name]

    def pide(s, mod, name):
        s.cola.append((mod, name))

    def corre(s):
        s.mod(RAIZ)
        # fd.py hands its d_stat and d_top to the older modules ("for _m in (desk, r2, r3): _m.stat = d_stat"): from then
        # on those names mean fd's in those modules. A module cannot be patched from outside in JavaScript, so the names
        # are simply bound there from the start.
        for m in list(s.mods.values()):
            for st in list(m.efectos):
                if isinstance(st, ast.For) and isinstance(st.iter, ast.Tuple) and all(isinstance(e, ast.Name) and m.ns.get(e.id, ('',))[0] == 'mod' for e in st.iter.elts):
                    for e in st.iter.elts:
                        for a in st.body:
                            s.mod(m.ns[e.id][1]).ns[a.targets[0].attr] = m.ns[a.value.id]
                    m.efectos.remove(st)
        s.pide(RAIZ, 'PHONES'); s.pide(RAIZ, 'DESKS')
        if 'VIVOS' in s.mod(RAIZ).liga: s.pide(RAIZ, 'VIVOS')      # what only the live app calls (see marcos.py)
        vivos = set()
        while s.cola:
            mod, name = s.cola.pop()
            m = s.mod(mod)
            if mod not in vivos:
                vivos.add(mod)
                for st in m.efectos:
                    m.hecho[id(st)] = (st.lineno, Emisor(m).top(st))
            for st in m.liga[name]:
                if id(st) not in m.hecho:
                    m.hecho[id(st)] = None
                    m.hecho[id(st)] = (st.lineno, Emisor(m).top(st))
        return vivos


class Ambito:
    def __init__(s, nombres_=(), const=()):
        s.n, s.fn, s.const, s.alias = set(nombres_), {}, set(const), {}


class Emisor:
    def __init__(s, m):
        s.m, s.kit, s.amb = m, m.kit, []

    # ---- names
    def local(s, n):
        return any(n in a.n for a in s.amb)

    def liga(s, name):
        for a in reversed(s.amb):
            if name in a.alias:
                return a.alias[name]
        return s.m.ns.get(name)

    def ty(s, n):
        if isinstance(n, ast.Constant):
            return {type(n.value).__name__}
        if isinstance(n, ast.JoinedStr):
            return {'str'}
        if isinstance(n, (ast.List, ast.ListComp, ast.GeneratorExp)):
            return {'list'}
        if isinstance(n, ast.Tuple):
            return {'tuple'}
        if isinstance(n, (ast.Dict, ast.DictComp)):
            return {'dict'}
        if isinstance(n, ast.Compare):
            return {'bool'}
        return TIPOS.get(clave(s.m.name, n))

    def es(s, n, *tipos):
        t = s.ty(n)
        return bool(t) and t <= set(tipos)

    def aviso(s, n, txt):
        AVISOS.append(f'{s.m.name}:{n.lineno}: {txt}: {ast.unparse(n)[:90]}')

    def falla(s, n, txt='no se sabe convertir'):
        raise NotImplementedError(f'{s.m.name}.py:{getattr(n, "lineno", "?")}: {txt}: {ast.unparse(n)[:160]}')

    def ref(s, liga, n):
        """JavaScript for a module-level binding ('def', module, name) seen from this module."""
        _, mod, name = liga
        s.kit.pide(mod, name)
        if mod != s.m.name:
            s.m.usa.add((mod, name))
        return jn(name)

    def py(s, f):
        s.m.usa_py = True
        return 'py.' + f

    # ---- expressions
    def ex(s, n, need=0):
        t, p = s._ex(n)
        return f'({t})' if p < need else t

    def tst(s, n):
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.Not):
            return '!' + s.tstp(n.operand, P_UN)
        if isinstance(n, ast.BoolOp):
            op, p = (' || ', P_OR) if isinstance(n.op, ast.Or) else (' && ', P_AND)
            return op.join(s.tstp(v, p + 1) for v in n.values)
        if isinstance(n, ast.Compare) or s.es(n, *PRIM):
            return s.ex(n)
        if s.es(n, 'list', 'tuple'):
            return s.ex(n, P_POST) + '.length'
        if s.ty(n) is None:
            s.aviso(n, 'verdad sin tipo visto')
        return f'{s.py("t")}({s.ex(n)})'

    def tstp(s, n, need):
        t = s.tst(n)
        simple = not isinstance(n, (ast.BoolOp, ast.Compare, ast.IfExp, ast.BinOp, ast.Lambda)) or t.startswith('py.t(')
        return t if simple else f'({t})'

    def it(s, n):
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in ('enumerate', 'zip', 'range', 'sorted', 'list', 'reversed'):
            return s.ex(n, P_POST)
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr in ('items', 'keys', 'values', 'split'):
            return s.ex(n, P_POST)
        if isinstance(n, (ast.ListComp, ast.GeneratorExp, ast.List, ast.Tuple)) or s.es(n, 'list', 'tuple', 'generator'):
            return s.ex(n, P_POST)
        if s.es(n, 'dict'):
            return f'Object.keys({s.ex(n)})'
        if s.es(n, 'str') or s.es(n, 'set'):
            return f'[...{s.ex(n, P_UN)}]'
        s.aviso(n, 'recorrido sin tipo visto')
        return f'{s.py("iter")}({s.ex(n)})'

    def pat(s, t):
        if isinstance(t, ast.Name):
            return jn(t.id)
        el = ['' if isinstance(e, ast.Name) and e.id == '_' else s.pat(e) for e in t.elts]      # "_" is a hole: [a, , c]
        while el and not el[-1]:
            el.pop()
        return '[' + ', '.join(el) + ']'

    def params(s, a):
        pos = a.posonlyargs + a.args; d = [None] * (len(pos) - len(a.defaults)) + list(a.defaults); out = []
        for x, dv in zip(pos, d):
            out.append(jn(x.arg) + (f' = {s.ex(dv)}' if dv is not None else ''))
        if a.vararg:
            out.append(jn(a.vararg.arg) + ' = []')
        for x, dv in zip(a.kwonlyargs, a.kw_defaults):
            out.append(jn(x.arg) + (f' = {s.ex(dv)}' if dv is not None else ''))
        return ', '.join(out)

    def anames(s, a):
        return [x.arg for x in a.posonlyargs + a.args + a.kwonlyargs] + ([a.vararg.arg] if a.vararg else [])

    def args(s, n, firma):
        if firma is None:
            if n.keywords:
                s.falla(n, 'llamada con nombres a algo sin firma conocida')
            return ', '.join(('...' + s.ex(x.value, P_UN)) if isinstance(x, ast.Starred) else s.ex(x) for x in n.args)
        a = firma.args; pos = [x.arg for x in a.posonlyargs + a.args]; kwo = [x.arg for x in a.kwonlyargs]
        if not a.vararg and not n.keywords and any(isinstance(x, ast.Starred) for x in n.args):
            return s.args(n, None)      # f(*c) on a plain function is f(...c)
        hueco = [None] * len(pos); extra = []; i = 0; kw = {}
        for x in n.args:
            if isinstance(x, ast.Starred):
                if not (a.vararg and i >= len(pos)):
                    s.falla(n, 'estrella fuera de *args')
                extra.append('...' + s.ex(x.value, P_UN))
            elif i < len(pos):
                hueco[i] = s.ex(x); i += 1
            else:
                if not a.vararg:
                    s.falla(n, 'sobran argumentos')
                extra.append(s.ex(x))
        for k in n.keywords:
            if k.arg in pos:
                hueco[pos.index(k.arg)] = s.ex(k.value)
            elif k.arg in kwo:
                kw[k.arg] = s.ex(k.value)
            else:
                s.falla(n, f'no existe el argumento {k.arg}')
        out = hueco + (['[' + ', '.join(extra) + ']'] if a.vararg else []) + [kw.get(k) for k in kwo]
        while out and out[-1] is None:
            out.pop()
        return ', '.join('undefined' if x is None else x for x in out)

    def firma_de(s, nombre):
        for a in reversed(s.amb):
            if nombre in a.fn:
                return a.fn[nombre]
            if nombre in a.n:
                return None
        liga = s.liga(nombre)
        return s.kit.mod(liga[1]).firma.get(liga[2]) if liga and liga[0] == 'def' else None

    def plantilla(s, n):
        partes = []
        for v in n.values:
            if isinstance(v, ast.Constant):
                partes.append(v.value.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${').replace('\n', '\\n'))
                continue
            x = v.value; spec = ast.unparse(v.format_spec)[2:-1] if v.format_spec is not None else ''
            if spec == ',':
                e = f'{s.py("comma")}({s.ex(x)})'
            elif spec in ('.1f', '.2f'):
                e = f'{s.py("fixed")}({s.ex(x)}, {spec[1]})'
            elif spec:
                s.falla(n, 'formato ' + spec)
            else:
                t = s.ty(x)
                if t is None:
                    s.aviso(x, 'texto sin tipo visto'); e = f'{s.py("str")}({s.ex(x)})'
                elif t <= {'str', 'int'} or (t <= {'str', 'int', 'float'}):
                    e = s.ex(x)
                elif t <= {'float', 'floatint'}:
                    e = f'{s.py("fstr")}({s.ex(x)})'
                else:
                    if 'floatint' in t:
                        s.aviso(x, f'entero y decimal en el mismo texto {sorted(t)}')
                    e = f'{s.py("str")}({s.ex(x)})'
            partes.append('${' + e + '}')
        trozos, cur = [], ''
        for p in partes:      # long templates are cut between parts so the lines stay readable
            if len(cur) + len(p) > 150 and cur:
                trozos.append(cur); cur = ''
            cur += p
        trozos.append(cur)
        if len(trozos) == 1:
            return '`' + trozos[0] + '`', P_POST
        return '\n    + '.join('`' + t + '`' for t in trozos), P_ADD

    def comp(s, cuerpo, gens):
        g = gens[0]; s.amb.append(Ambito(nombres(g.target)))
        try:
            if (isinstance(g.iter, ast.Call) and isinstance(g.iter.func, ast.Name) and g.iter.func.id == 'enumerate' and len(g.iter.args) == 1
                    and not g.iter.keywords and isinstance(g.target, ast.Tuple) and len(g.target.elts) == 2 and not g.ifs):
                arr = s.it(g.iter.args[0]); par = f'({s.pat(g.target.elts[1])}, {s.pat(g.target.elts[0])})'
            else:
                arr = s.it(g.iter); par = f'({s.pat(g.target)})'
                for c in g.ifs:
                    arr += f'.filter({par} => {s.tst(c)})'
            if gens[1:]:
                return f'{arr}.flatMap({par} => {s.comp(cuerpo, gens[1:])})'
            c = cuerpo()
            return f'{arr}.map({par} => {"(" + c + ")" if c.startswith("{") else c})'
        finally:
            s.amb.pop()

    def _ex(s, n):
        if isinstance(n, ast.Constant):
            v = n.value
            if v is None or isinstance(v, bool):
                return {None: 'null', True: 'true', False: 'false'}[v], P_POST
            if isinstance(v, str):
                return jstr(v), P_POST
            return repr(v), P_POST if v >= 0 else P_UN
        if isinstance(n, ast.JoinedStr):
            return s.plantilla(n)
        if isinstance(n, ast.Name):
            if s.local(n.id):
                return jn(n.id), P_POST
            liga = s.liga(n.id)
            if liga and liga[0] == 'def':
                return s.ref(liga, n), P_POST
            s.falla(n, 'nombre sin dueño')
        if isinstance(n, ast.Attribute):
            b = n.value
            if isinstance(b, ast.Name) and not s.local(b.id) and s.m.ns.get(b.id, ('',))[0] in ('std', 'mod', 'fuera'):
                liga = s.m.ns[b.id]
                if liga[0] == 'fuera':
                    s.m.usa_ns.add(liga[1])
                    return f'{liga[1]}.{n.attr}', P_POST
                if liga[0] == 'std':
                    k = (liga[1], n.attr)
                    if k in (('re', 'S'), ('re', 'DOTALL')):
                        return "'s'", P_POST
                    if k == ('math', 'pi'):
                        return 'Math.PI', P_POST
                    s.falla(n, 'atributo de biblioteca')
                dest = s.kit.mod(liga[1]).ns.get(n.attr)
                if not dest or dest[0] != 'def':
                    s.falla(n, 'atributo de módulo')
                s.kit.pide(dest[1], dest[2])
                if dest[1] == s.m.name:
                    return jn(dest[2]), P_POST
                s.m.usa_ns.add(dest[1])
                return f'{dest[1]}.{jn(dest[2])}', P_POST
            return f'{s.ex(b, P_POST)}.{n.attr}', P_POST
        if isinstance(n, ast.Subscript):
            sl = n.slice
            if isinstance(sl, ast.Slice):
                if sl.step is not None:
                    s.falla(n, 'corte con paso')
                a = s.ex(sl.lower) if sl.lower else '0'
                return f'{s.ex(n.value, P_POST)}.slice({a}{", " + s.ex(sl.upper) if sl.upper else ""})', P_POST
            if isinstance(sl, ast.UnaryOp) and isinstance(sl.op, ast.USub) or (isinstance(sl, ast.Constant) and isinstance(sl.value, int) and sl.value < 0):
                return f'{s.ex(n.value, P_POST)}.at({s.ex(sl)})', P_POST
            return f'{s.ex(n.value, P_POST)}[{s.ex(sl)}]', P_POST
        if isinstance(n, ast.Call):
            return s.llamada(n), P_POST
        if isinstance(n, ast.BinOp):
            op = type(n.op).__name__; L, R = n.left, n.right
            if op == 'Add':
                if s.es(L, 'list', 'tuple') or s.es(R, 'list', 'tuple'):
                    return f'[...{s.ex(L, P_UN)}, ...{s.ex(R, P_UN)}]', P_POST
                if s.ty(L) is None and s.ty(R) is None:
                    s.aviso(n, 'suma sin tipo visto')
                return f'{s.ex(L, P_ADD)} + {s.ex(R, P_ADD + 1)}', P_ADD
            if op == 'Sub':
                return f'{s.ex(L, P_ADD)} - {s.ex(R, P_ADD + 1)}', P_ADD
            if op == 'Mult':
                if s.es(L, 'str'):
                    return f'{s.ex(L, P_POST)}.repeat({s.ex(R)})', P_POST
                if not (s.es(L, 'int', 'float', 'floatint') and s.es(R, 'int', 'float', 'floatint')):
                    return f'{s.py("mul")}({s.ex(L)}, {s.ex(R)})', P_POST
                return f'{s.ex(L, P_MUL)} * {s.ex(R, P_MUL + 1)}', P_MUL
            if op == 'Div':
                return f'{s.ex(L, P_MUL)} / {s.ex(R, P_MUL + 1)}', P_MUL
            if op == 'Mod':
                if s.es(L, 'str'):
                    return f'{s.py("mod")}({s.ex(L)}, {s.ex(R)})', P_POST
                return f'{s.ex(L, P_MUL)} % {s.ex(R, P_MUL + 1)}', P_MUL
            s.falla(n, 'operador')
        if isinstance(n, ast.UnaryOp):
            if isinstance(n.op, ast.Not):
                return s.tst(n), P_UN
            if isinstance(n.op, ast.USub):
                return '-' + s.ex(n.operand, P_UN), P_UN
            s.falla(n, 'operador')
        if isinstance(n, ast.BoolOp):
            o = isinstance(n.op, ast.Or); op, p = (' || ', P_OR) if o else (' && ', P_AND)
            if all(s.es(v, *PRIM) for v in n.values[:-1]):
                return op.join(s.ex(v, p + 1) for v in n.values), p
            out = s.ex(n.values[0])
            for v in n.values[1:]:
                out = f'{s.py("o" if o else "a")}({out}, {s.ex(v)})'
            return out, P_POST
        if isinstance(n, ast.Compare):
            partes, L = [], n.left
            for op, R in zip(n.ops, n.comparators):
                o = type(op).__name__
                if o in ('Is', 'IsNot'):
                    partes.append(f'{s.ex(L, P_CMP + 1)} {"==" if o == "Is" else "!="} {s.ex(R, P_CMP + 1)}')
                elif o in ('Eq', 'NotEq'):
                    if (s.es(L, *PRIM) or s.es(R, *PRIM)):
                        partes.append(f'{s.ex(L, P_CMP + 1)} {"===" if o == "Eq" else "!=="} {s.ex(R, P_CMP + 1)}')
                    else:
                        partes.append(f'{"" if o == "Eq" else "!"}{s.py("eq")}({s.ex(L)}, {s.ex(R)})')
                elif o in ('Lt', 'LtE', 'Gt', 'GtE'):
                    partes.append(f'{s.ex(L, P_CMP + 1)} {dict(Lt="<", LtE="<=", Gt=">", GtE=">=")[o]} {s.ex(R, P_CMP + 1)}')
                elif o in ('In', 'NotIn'):
                    neg = '!' if o == 'NotIn' else ''
                    if s.es(R, 'str') or s.es(R, 'list', 'tuple'):
                        partes.append(f'{neg}{s.ex(R, P_POST)}.includes({s.ex(L)})')
                    elif s.es(R, 'set'):
                        partes.append(f'{neg}{s.ex(R, P_POST)}.has({s.ex(L)})')
                    elif s.es(R, 'dict'):
                        partes.append(f'{neg}({s.ex(L, P_CMP + 1)} in {s.ex(R, P_CMP + 1)})')
                    else:
                        partes.append(f'{neg}{s.py("in_")}({s.ex(L)}, {s.ex(R)})')
                else:
                    s.falla(n, 'comparación')
                L = R
            return (partes[0], P_CMP) if len(partes) == 1 else (' && '.join(partes), P_AND)
        if isinstance(n, ast.IfExp):
            return f'{s.tstp(n.test, P_OR)} ? {s.ex(n.body, P_TERN + 1)} : {s.ex(n.orelse, P_TERN)}', P_TERN
        if isinstance(n, (ast.List, ast.Tuple)):
            return '[' + ', '.join(('...' + s.ex(e.value, P_UN)) if isinstance(e, ast.Starred) else s.ex(e) for e in n.elts) + ']', P_POST
        if isinstance(n, ast.Dict):
            out = []
            for k, v in zip(n.keys, n.values):
                if k is None:
                    out.append('...' + s.ex(v, P_UN))
                elif isinstance(k, ast.Constant) and isinstance(k.value, str):
                    kk = k.value if k.value.isidentifier() else jstr(k.value)
                    out.append(f'{kk}: {s.ex(v)}')
                elif isinstance(k, ast.Constant) and (k.value is None or isinstance(k.value, int)):
                    out.append(f'{"null" if k.value is None else k.value}: {s.ex(v)}')
                else:
                    out.append(f'[{s.ex(k)}]: {s.ex(v)}')
            return '{ ' + ', '.join(out) + ' }' if out else '{}', P_POST
        if isinstance(n, ast.Set):
            return 'new Set([' + ', '.join(s.ex(e) for e in n.elts) + '])', P_POST
        if isinstance(n, (ast.ListComp, ast.GeneratorExp)):
            return s.comp(lambda: s.ex(n.elt), n.generators), P_POST
        if isinstance(n, ast.SetComp):
            return f'new Set({s.comp(lambda: s.ex(n.elt), n.generators)})', P_POST
        if isinstance(n, ast.DictComp):
            return f'Object.fromEntries({s.comp(lambda: f"[{s.ex(n.key)}, {s.ex(n.value)}]", n.generators)})', P_POST
        if isinstance(n, ast.Lambda):
            s.amb.append(Ambito(s.anames(n.args)))
            try:
                b = s.ex(n.body, P_TERN)
                return f'({s.params(n.args)}) => {"(" + b + ")" if b.startswith("{") else b}', 0
            finally:
                s.amb.pop()
        s.falla(n)

    def llamada(s, n):
        f, A = n.func, n.args
        if isinstance(f, ast.Name) and not s.local(f.id) and not s.liga(f.id):
            return s.nativa(f.id, n)
        if isinstance(f, ast.Attribute):
            b = f.value
            liga = s.m.ns.get(b.id) if isinstance(b, ast.Name) and not s.local(b.id) else None
            if liga and liga[0] == 'std':
                k = (liga[1], f.attr)
                if liga[1] == 'math' and f.attr in ('cos', 'sin', 'sqrt', 'floor', 'ceil'):
                    return f'Math.{f.attr}({s.args(n, None)})'
                if k == ('math', 'radians'):
                    return f'{s.py("radians")}({s.ex(A[0])})'
                if k == ('json', 'loads'):
                    return f'JSON.parse({s.ex(A[0])})'
                if k in (('re', 'sub'), ('re', 'search')):
                    return f'{s.py("re_" + f.attr)}({s.args(n, None)})'
                s.falla(n, 'función de biblioteca')
            if liga and liga[0] == 'fuera':
                return f'{s.ex(f, P_POST)}({s.args(n, None)})'
            if liga and liga[0] == 'mod':
                dest = s.kit.mod(liga[1]).ns.get(f.attr)
                if not dest or dest[0] != 'def':
                    s.falla(n, 'función de módulo')
                return f'{s.ex(f, P_POST)}({s.args(n, s.kit.mod(dest[1]).firma.get(dest[2]))})'
            return s.metodo(n)
        if isinstance(f, ast.Name):
            return f'{s.ex(f, P_POST)}({s.args(n, s.firma_de(f.id))})'
        return f'{s.ex(f, P_POST)}({s.args(n, None)})'

    def nativa(s, name, n):
        A = n.args; kw = {k.arg: k.value for k in n.keywords}
        if name == 'len':
            if s.es(A[0], 'dict'):
                return f'Object.keys({s.ex(A[0])}).length'
            return f'{s.ex(A[0], P_POST)}.{"size" if s.es(A[0], "set") else "length"}'
        if name == 'str':
            return f'String({s.ex(A[0])})' if s.es(A[0], 'str', 'int') else f'{s.py("str")}({s.ex(A[0])})'
        if name in ('int', 'round', 'range'):
            return f'{s.py(name)}({s.args(n, None)})'
        if name == 'abs':
            return f'Math.abs({s.ex(A[0])})'
        if name in ('min', 'max'):
            if kw:
                return f'{s.py(name + "_por")}({s.it(A[0])}, {s.ex(kw["key"])})'
            return f'Math.{name}({"..." + s.it(A[0]) if len(A) == 1 else s.args(n, None)})'
        if name == 'sum':
            return f'{s.py("sum")}({s.it(A[0])})'
        if name == 'sorted':
            extra = [s.ex(kw['key']) if 'key' in kw else 'undefined'] + ([s.ex(kw['reverse'])] if 'reverse' in kw else [])
            if extra == ['undefined']:
                extra = []
            return f'{s.py("sorted")}({", ".join([s.it(A[0])] + extra)})'
        if name == 'enumerate':
            return f'{s.py("enumerate")}({", ".join([s.it(A[0])] + [s.ex(x) for x in A[1:]])})'
        if name == 'zip':
            return f'{s.py("zip")}({", ".join(s.it(x) for x in A)})'
        if name == 'next':
            return f'{s.py("next")}({", ".join([s.it(A[0])] + [s.ex(x) for x in A[1:]])})'
        if name in ('list', 'tuple'):
            return f'[...{s.it(A[0])}]'
        if name == 'print':
            return 'undefined'
        s.falla(n, 'función nativa')

    def metodo(s, n):
        f, A = n.func, n.args; o = f.value; a = f.attr; O = lambda: s.ex(o, P_POST)
        if a == 'join':
            return f'{s.it(A[0])}.join({s.ex(o)})'
        if a in ('append', 'extend'):
            return f'{O()}.push({"..." + s.it(A[0]) if a == "extend" else s.ex(A[0])})'
        if a in ('items', 'keys', 'values') and not A:
            return f'Object.{dict(items="entries", keys="keys", values="values")[a]}({s.ex(o)})'
        if a == 'get':
            return f'({O()}[{s.ex(A[0])}] ?? {s.ex(A[1]) if len(A) > 1 else "null"})'
        if a == 'update':
            return f'Object.assign({s.ex(o)}, {s.ex(A[0])})'
        if a == 'setdefault':
            return f'({O()}[{s.ex(A[0])}] ??= {s.ex(A[1])})'
        if a == 'replace' and len(A) == 3 and isinstance(A[2], ast.Constant) and A[2].value == 1:
            return f'{O()}.replace({s.ex(A[0])}, () => {s.ex(A[1], P_TERN)})'
        if a == 'replace' and len(A) == 2:
            return f'{O()}.replaceAll({s.ex(A[0])}, () => {s.ex(A[1], P_TERN)})'
        if a in ('index', 'startswith', 'endswith', 'upper', 'lower', 'strip', 'split'):
            js = dict(index='indexOf', startswith='startsWith', endswith='endsWith', upper='toUpperCase', lower='toLowerCase', strip='trim', split='split')[a]
            if a == 'split' and not A:
                s.falla(n, 'split sin separador')
            return f'{O()}.{js}({s.args(n, None)})'
        if a == 'format':
            return f'{s.py("format")}({", ".join([s.ex(o)] + [s.ex(x) for x in A])})'
        if a in ('group', 'start', 'end'):
            return f'{O()}.{a}({s.args(n, None)})'
        s.falla(n, 'método')

    # ---- statements
    def funcion(s, st, ind, export=False):
        cuenta = asignados(st.body); par = set(s.anames(st.args)); anid = {x.name for x in st.body if isinstance(x, ast.FunctionDef)}
        una = {t for x in st.body if isinstance(x, ast.Assign) and len(x.targets) == 1 for t in [x.targets[0]]
               if nombres(t) and all(cuenta[k] == 1 and k not in par for k in nombres(t)) for t in nombres(t)}
        amb = Ambito(par | set(cuenta), una); s.amb.append(amb)
        try:
            cab = f'{ind}{"export " if export else ""}function {jn(st.name)}({s.params(st.args)}) {{'
            cuerpo = []
            # a loop variable is declared by its loop when nothing else binds it and nothing outside the loop reads it
            lee = collections.Counter(x.id for x in ast.walk(st) if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load))
            for f_ in [x for x in ast.walk(st) if isinstance(x, ast.For)]:
                dentro = collections.Counter(x.id for x in ast.walk(f_) if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load))
                if all(cuenta[k] == 1 and k not in par and lee[k] == dentro[k] for k in nombres(f_.target)):
                    amb.const |= set(nombres(f_.target))
            izar = sorted(k for k in cuenta if k not in par and k not in amb.const and k not in anid)
            if izar:
                cuerpo.append(f'{ind}  let {", ".join(jn(k) for k in izar)};')
            for x in st.body:
                cuerpo += s.stmt(x, ind + '  ')
            return [cab] + cuerpo + [ind + '}']
        finally:
            s.amb.pop()

    def asigna(s, t, valor, ind, decl=''):
        if isinstance(t, ast.Name):
            return f'{ind}{decl}{jn(t.id)} = {valor};'
        if isinstance(t, (ast.Tuple, ast.List)):
            return f'{ind}{decl}{s.pat(t)} = {valor};'
        return f'{ind}{s.ex(t, P_POST)} = {valor};'

    def stmt(s, st, ind):
        amb = s.amb[-1] if s.amb else None
        if isinstance(st, ast.Expr):
            if isinstance(st.value, ast.Constant):
                return []
            v = s.ex(st.value)
            return [] if v == 'undefined' else [f'{ind}{v};']
        if isinstance(st, ast.Return):
            return [f'{ind}return{" " + s.ex(st.value) if st.value is not None else ""};']
        if isinstance(st, ast.Assign):
            v = s.ex(st.value)
            if amb and isinstance(st.value, ast.Lambda) and isinstance(st.targets[0], ast.Name):
                amb.fn[st.targets[0].id] = st.value
            out = []
            for i, t in enumerate(st.targets):
                ns = nombres(t)
                decl = 'const ' if amb and ns and all(k in amb.const for k in ns) else ''
                out.append(s.asigna(t, v if i == 0 else s.ex(st.targets[0]), ind, decl))
            return out
        if isinstance(st, ast.AugAssign):
            op = {'Add': '+=', 'Sub': '-=', 'Mult': '*=', 'Div': '/='}[type(st.op).__name__]
            if op == '+=' and s.es(st.value, 'list', 'tuple'):
                return [f'{ind}{s.ex(st.target, P_POST)}.push(...{s.ex(st.value, P_UN)});']
            return [f'{ind}{s.ex(st.target, P_POST)} {op} {s.ex(st.value)};']
        if isinstance(st, ast.If):
            out = [f'{ind}if ({s.tst(st.test)}) {{'] + [l for x in st.body for l in s.stmt(x, ind + '  ')]
            if st.orelse:
                out += [f'{ind}}} else {{'] + [l for x in st.orelse for l in s.stmt(x, ind + '  ')]
            return out + [ind + '}']
        if isinstance(st, ast.For):
            ns = nombres(st.target)
            decl = 'const ' if (amb is None or all(k in amb.const for k in ns)) else ''
            out = [f'{ind}for ({decl}{s.pat(st.target)} of {s.it(st.iter)}) {{'] + [l for x in st.body for l in s.stmt(x, ind + '  ')]
            return out + [ind + '}']
        if isinstance(st, ast.FunctionDef):
            if amb:
                amb.fn[st.name] = st
            return s.funcion(st, ind)
        if isinstance(st, ast.ImportFrom) and amb:      # an import inside a function: the names mean that module's
            for a in st.names:
                amb.alias[a.asname or a.name] = s.kit.mod(st.module).ns[a.name]
            return []
        if isinstance(st, ast.Continue):
            return [ind + 'continue;']
        if isinstance(st, ast.Break):
            return [ind + 'break;']
        if isinstance(st, ast.Pass):
            return []
        if isinstance(st, ast.Assert):
            return [f'{ind}if (!({s.tst(st.test)})) throw new Error({jstr("no se cumple: " + ast.unparse(st.test))});']
        s.falla(st)

    def top(s, st):
        m = s.m
        if isinstance(st, ast.FunctionDef):
            return '\n'.join(s.funcion(st, '', True))
        if isinstance(st, ast.Assign) and all(nombres(t) for t in st.targets):
            v = s.ex(st.value); out = []
            for i, t in enumerate(st.targets):
                ns = nombres(t); nuevo = [k for k in ns if k not in m.declarado]
                decl = ''
                if nuevo:
                    if len(nuevo) != len(ns):
                        s.falla(st, 'reasignación parcial')
                    decl = 'export const ' if all(len(m.liga[k]) == 1 for k in ns) else 'export let '
                    m.declarado |= set(ns)
                out.append(s.asigna(t, v if i == 0 else s.ex(st.targets[0]), '', decl))
            return '\n'.join(out)
        return '\n'.join(s.stmt(st, ''))


def main():
    sys.dont_write_bytecode = True
    sys.path.insert(0, AQUI); sys.meta_path.insert(0, Buscador)
    marcos = __import__(RAIZ)
    salida = {}
    for grupo in (marcos.PHONES, marcos.DESKS):
        for k, fn in grupo.items():
            salida[k] = fn()
    for fn in getattr(marcos, 'ENSAYOS', []): fn()      # the branches no frame takes (see marcos.py); nothing of theirs is kept
    os.makedirs(os.path.join(AQUI, 'out'), exist_ok=True)
    json.dump(salida, open(os.path.join(AQUI, 'out', 'salida.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    kit = Kit(); vivos = kit.corre()
    os.makedirs(SALE, exist_ok=True)
    parches = json.load(open(os.path.join(AQUI, 'parches.json'), encoding='utf-8')) if os.path.exists(os.path.join(AQUI, 'parches.json')) else {}
    total = 0
    for name in sorted(vivos):
        m = kit.mods[name]
        cuerpo = '\n\n'.join(t for _, t in sorted((v for v in m.hecho.values() if v and v[1]), key=lambda v: v[0]))
        imp = ["import * as py from './py.js';"] if m.usa_py else []
        imp += [f"import * as {o} from './{o}.js';" for o in sorted(m.usa_ns)]
        por = collections.defaultdict(list)
        for o, n in sorted(m.usa):
            por[o].append(jn(n))
        imp += [f"import {{ {', '.join(ns)} }} from './{o}.js';" for o, ns in sorted(por.items())]
        js = (f'// Written by diseno/kit/convierte.py from diseno/kit/{name}.py: the code that drew the approved frames. Do not edit\n'
              f'// by hand; change the kit and convert again.\n' + '\n'.join(imp) + '\n\n' + cuerpo + '\n')
        for viejo, nuevo in parches.get(name, []):
            if js.count(viejo) != 1:
                raise SystemExit(f'parche de {name}: se esperaba una vez, hay {js.count(viejo)}: {viejo[:80]}')
            js = js.replace(viejo, nuevo)
        open(os.path.join(SALE, name + '.js'), 'w', encoding='utf-8').write(js); total += len(js)
    print(f'{len(vivos)} módulos, {total // 1024} KB, {len(salida)} marcos')
    vistos = collections.Counter(a.split(': ')[1] for a in AVISOS)
    print('avisos:', dict(vistos))
    for a in AVISOS[:int(os.environ.get('AVISOS', '12'))]:
        print('  ', a)


if __name__ == '__main__':
    main()
