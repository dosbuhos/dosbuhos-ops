/* Atalaya's front end. Two views over the same rows: Pipeline (leads by state) and KPIs (how each unit and each
   person is doing). A row opens in place; opening one fetches that unit's leads.
   Lead names and notes come from inbound web chat and email, so every value is escaped before it reaches the DOM. */
(function () {
  'use strict';

  var ETAPAS = [];
  var estado = { vista: 'pipeline', modo: 'unidad', rango: 'mes', abiertos: {}, leads: {}, datos: null, kpis: null };

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var mx = function (n) { return '$' + Math.round(Number(n) || 0).toLocaleString('es-MX'); };
  // A unit whose income source has no money attached says what it does have instead of showing $0.
  var ingresoTexto = function (ing, conEtiqueta) {
    if (!ing) return 'sin ingreso ligado';
    if (ing.modo === 'actividad') return ing.detalle || '—';
    return (conEtiqueta ? ing.etiqueta + ': ' : '') + corto(ing.total);
  };
  var ingresoCifra = function (ing) {
    if (!ing) return '—';
    return ing.modo === 'actividad' ? String(ing.n || 0) : corto(ing.total);
  };
  var corto = function (n) {
    n = Number(n) || 0;
    if (Math.abs(n) >= 1000000) return '$' + (n / 1000000).toFixed(n >= 10000000 ? 0 : 1).replace('.0', '') + 'M';
    if (Math.abs(n) >= 1000) return '$' + Math.round(n / 1000) + 'K';
    return mx(n);
  };
  var ene = function (n) { return (Number(n) || 0).toLocaleString('es-MX'); };
  var iniciales = function (nombre) {
    var p = String(nombre || '').trim().split(/\s+/);
    return ((p[0] || '').charAt(0) + (p[1] || '').charAt(0)).toUpperCase() || '··';
  };

  /* ---- period ---------------------------------------------------------- */
  var RANGOS = [
    { id: 'mes', nombre: 'Este mes' },
    { id: 'pasado', nombre: 'El mes pasado' },
    { id: '30', nombre: 'Los últimos 30 días' },
    { id: 'ano', nombre: 'Este año' },
    { id: 'todo', nombre: 'Todo lo que hay' },
  ];
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  function rangoFechas(id) {
    // The browser may sit in another time zone; the Worker anchors everything to San Miguel, so these are only
    // the bounds the person asked for and the day itself is resolved server side.
    var hoy = new Date();
    var y = hoy.getFullYear(), m = hoy.getMonth();
    if (id === 'pasado') {
      return { desde: iso(new Date(Date.UTC(y, m - 1, 1))), hasta: iso(new Date(Date.UTC(y, m, 0))) };
    }
    if (id === '30') {
      return { desde: iso(new Date(Date.now() - 29 * 86400000)), hasta: iso(hoy) };
    }
    if (id === 'ano') return { desde: y + '-01-01', hasta: iso(hoy) };
    if (id === 'todo') return { desde: '2024-01-01', hasta: iso(hoy) };
    return { desde: iso(new Date(Date.UTC(y, m, 1))), hasta: iso(hoy) };
  }
  var nombreRango = function (id) {
    for (var i = 0; i < RANGOS.length; i++) if (RANGOS[i].id === id) return RANGOS[i].nombre;
    return 'Este mes';
  };

  /* ---- data ------------------------------------------------------------ */
  function qs() {
    var r = rangoFechas(estado.rango);
    return '?desde=' + r.desde + '&hasta=' + r.hasta;
  }
  function pedir(ruta) {
    return fetch(ruta, { headers: { accept: 'application/json' } }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error(j && j.error ? j.error : 'Error ' + r.status);
        return j;
      });
    });
  }
  function cargar() {
    $('main').innerHTML = '<div class="cargando">Leyendo Pulso, Spark, Growth, el club y Rumbo…</div>';
    var ruta = estado.vista === 'kpis' ? 'api/kpis' : 'api/tablero';
    pedir(ruta + qs())
      .then(function (d) {
        if (estado.vista === 'kpis') { estado.kpis = d; } else { estado.datos = d; ETAPAS = d.etapas || []; }
        pinta();
      })
      .catch(function (e) {
        $('main').innerHTML = '<div class="error"><b>No se pudo cargar.</b><p style="margin:6px 0 0;font-size:13px">' +
          esc(e.message) + '</p></div>';
      });
  }

  /* ---- shared pieces --------------------------------------------------- */
  function tira(etiqueta, cifra, pie, barra, color) {
    return '<div class="tira"><div class="et">' + esc(etiqueta) + '</div>' +
      '<div class="cifra">' + esc(cifra) + '</div>' +
      (pie ? '<div class="pie">' + esc(pie) + '</div>' : '') +
      (barra != null ? '<div class="trk"><i style="width:' + Math.max(0, Math.min(100, barra)) + '%;background:' +
        (color || 'var(--azul)') + '"></i></div>' : '') + '</div>';
  }

  function pintaSalud(salud) {
    if (!salud || !salud.avisos || !salud.avisos.length) return '';
    var h = '<section class="salud"><h2>Salud de los datos · ' + salud.avisos.length + '</h2>';
    salud.avisos.forEach(function (a) {
      var c = a.nivel === 'rojo' ? 'var(--rojo)' : 'var(--ambar)';
      h += '<div class="aviso"><span class="punto" style="background:' + c + '"></span><div style="min-width:0">' +
        '<h3>' + esc(a.titulo) + '</h3><p>' + esc(a.detalle) + '</p>' +
        (a.accion ? '<a href="' + esc(a.liga || '#') + '">' + esc(a.accion) + ' →</a>' : '') +
        '</div></div>';
    });
    return h + '</section>';
  }

  var ICONO_CHEV = '<svg class="chev" width="11" height="11" viewBox="0 0 10 10" aria-hidden="true">' +
    '<path d="M3 1.5 L7 5 L3 8.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---- pipeline view --------------------------------------------------- */
  function pintaPipeline() {
    var d = estado.datos, r = d.resumen;
    var h = '<div class="tiras">' +
      tira('Leads del periodo', ene(r.leads),
        r.sin_movimiento + ' abiertos sin mover 7 d, de cualquier fecha', null) +
      tira('Valor estimado', corto(r.valor), 'Lo estima Pulso, se puede ajustar', null) +
      tira('Ingreso del periodo', corto(r.ingreso), 'Zoho y Parrot; las visitas no traen monto', null) +
      tira('Círculo, al mes', corto(r.club.mensual),
        ene(r.club.activos) + ' suscripciones · ' + corto(r.club.anual) + ' al año', null) +
      '</div>';

    h += pintaSalud(d.salud);

    h += '<div class="tabla"><div class="cab"><div>Unidad de negocio</div>' +
      ETAPAS.map(function (e) { return '<div>' + esc(e.nombre) + '</div>'; }).join('') +
      '<div>Valor e ingreso</div></div>';

    d.unidades.forEach(function (u) {
      var abierto = !!estado.abiertos[u.slug];
      h += '<div class="fila rej" data-slug="' + esc(u.slug) + '">';
      h += '<button class="fila-top" type="button" data-toggle="' + esc(u.slug) + '" aria-expanded="' + abierto + '">' +
        '<span class="tile" style="background:' + esc(u.color) + '">' + esc(u.codigo) + '</span>' +
        '<span class="nom"><b>' + esc(u.nombre) + '</b><span>' + ene(u.total) + ' leads · ' +
        (u.total ? Math.round((u.con_dueno / u.total) * 100) : 0) + '% con dueño</span></span>' +
        '<span class="dinero"><b>' + corto(u.valor) + '</b><span>' +
        esc(ingresoTexto(u.ingreso, true)) + '</span></span>' +
        '<span style="transform:rotate(' + (abierto ? 90 : 0) + 'deg);display:flex" aria-hidden="true">' + ICONO_CHEV + '</span>' +
        '</button>';

      ETAPAS.forEach(function (e) {
        var c = u.etapas[e.id] || { n: 0, valor: 0 };
        h += '<div class="celda"><b>' + ene(c.n) + '</b>' +
          (c.valor ? '<span>' + corto(c.valor) + '</span>' : '<span>—</span>') + '</div>';
      });

      h += '<div class="dinero-col"><b style="font-size:15px;color:var(--ink)">' + corto(u.valor) + '</b>' +
        '<span style="font-size:11px;color:var(--mut);margin-top:3px">' +
        esc(ingresoTexto(u.ingreso, true)) + '</span>' +
        (u.sin_movimiento ? '<span class="quieto-col"><i style="width:6px;height:6px;border-radius:50%;background:var(--rojo);display:block;flex:none"></i>' +
          '<span>' + u.sin_movimiento + ' sin mover 7 d, de cualquier fecha</span></span>' : '') + '</div>';

      h += '<div class="chips">' + ETAPAS.map(function (e) {
        var c = u.etapas[e.id] || { n: 0 };
        return '<span class="chip"><b>' + ene(c.n) + '</b><span>' + esc(e.nombre.toLowerCase()) + '</span></span>';
      }).join('') + '</div>';

      if (u.sin_movimiento) {
        h += '<div class="quieto"><i style="width:6px;height:6px;border-radius:50%;background:var(--rojo);display:block;flex:none"></i>' +
          '<span>' + u.sin_movimiento + ' abiertos sin mover 7 d, de cualquier fecha</span></div>';
      }

      if (abierto) h += '<div class="cuerpo">' + pintaLeads(u) + '</div>';
      h += '</div>';
    });

    return h + '</div>' + notaFuentes();
  }

  function pintaLeads(u) {
    var paquete = estado.leads[u.slug];
    if (!paquete) return '<div class="vacio">Abriendo…</div>';
    var h = '<div class="leads-rej">';
    ETAPAS.forEach(function (e) {
      var deEtapa = paquete.filter(function (l) { return l.etapa === e.id; });
      h += '<div class="grupo"><h4>' + esc(e.nombre) + ' <em>' + deEtapa.length + '</em></h4>';
      if (!deEtapa.length) {
        h += '<div class="vacio">Nada aquí.</div>';
      } else {
        deEtapa.slice(0, 12).forEach(function (l) {
          h += '<div class="lead"><b>' + esc(l.nombre) + '</b>' +
            (l.resumen ? '<p>' + esc(l.resumen) + '</p>' : '') +
            '<div class="meta">' +
            (l.valor ? '<span><b>' + mx(l.valor) + '</b>' + (l.valor_estimado ? ' estimado' : '') + '</span>' : '') +
            '<span>' + esc(l.canal || 'sin canal') + '</span>' +
            '<span>' + (l.sin_dueno ? 'sin dueño' : esc(l.dueno)) + '</span>' +
            (l.dias_quieto >= 7 ? '<span class="mal">' + l.dias_quieto + ' días quieto</span>' : '') +
            '</div></div>';
        });
        if (deEtapa.length > 12) h += '<div class="vacio">y ' + (deEtapa.length - 12) + ' más</div>';
      }
      h += '</div>';
    });
    h += '</div><p style="margin:10px 0 0"><a href="' + esc(u.liga || '#') +
      '" style="font-size:13px;font-weight:600;color:var(--ink)">Trabajarlos en su app →</a></p>';
    return h;
  }

  /* ---- KPI view -------------------------------------------------------- */
  var COLS_UNIDAD = ['Leads', 'Con estado', 'Con dueño', 'Cerrados', 'Valor', 'Ingreso'];
  var COLS_PERSONA = ['Leads', 'Con estado', 'Cerrados', 'Quietos', 'Valor', 'Vendido'];

  function pintaKpis() {
    var d = estado.kpis;
    var h = '<div class="seg" style="margin-bottom:16px" role="tablist" aria-label="Agrupar por">' +
      '<button type="button" role="tab" data-modo="unidad" aria-selected="' + (estado.modo === 'unidad') + '">Por unidad</button>' +
      '<button type="button" role="tab" data-modo="persona" aria-selected="' + (estado.modo === 'persona') + '">Por persona</button>' +
      '</div>';

    h += pintaSalud(d.salud);
    h += '<div class="tabla">';

    if (estado.modo === 'unidad') {
      h += '<div class="kpi-cab"><div>Unidad</div>' + COLS_UNIDAD.map(function (c) { return '<div>' + c + '</div>'; }).join('') + '</div>';
      d.unidades.forEach(function (u) {
        var abierto = !!estado.abiertos['k-' + u.slug];
        h += '<div class="kpi-fila">';
        h += '<button class="fila-top" type="button" data-toggle="k-' + esc(u.slug) + '" aria-expanded="' + abierto + '">' +
          '<span class="tile" style="background:' + esc(u.color) + '">' + esc(u.codigo) + '</span>' +
          '<span class="nom"><b>' + esc(u.nombre) + '</b><span>' + (u.personas.length ? u.personas.length + ' personas' : 'nadie asignado') + '</span></span>' +
          '<span class="dinero"><b>' + esc(ingresoCifra(u.ingreso)) + '</b><span>' +
          (u.ingreso && u.ingreso.modo === 'actividad' ? 'visitas' : 'ingreso') + '</span></span>' +
          '<span style="transform:rotate(' + (abierto ? 90 : 0) + 'deg);display:flex" aria-hidden="true">' + ICONO_CHEV + '</span>' +
          '</button>';
        h += celda(ene(u.leads)) +
          celdaPct(u.pct_con_estado, u.leads - u.sin_estado + ' de ' + u.leads) +
          celdaPct(u.pct_con_dueno, u.con_dueno + ' de ' + u.leads) +
          celda(ene(u.cerrados), u.ganadas ? u.ganadas + ' ganada' + (u.ganadas === 1 ? '' : 's') : '') +
          celda(corto(u.valor), 'estimado') +
          celda(ingresoCifra(u.ingreso), u.ingreso ? u.ingreso.etiqueta : 'sin fuente');
        h += '<div class="kpi-mov">' +
          movil('Leads', ene(u.leads)) +
          movil('Con estado', u.pct_con_estado == null ? '—' : u.pct_con_estado + '%') +
          movil('Con dueño', u.pct_con_dueno == null ? '—' : u.pct_con_dueno + '%') +
          movil('Cerrados', ene(u.cerrados)) +
          movil('Valor', corto(u.valor)) +
          movil(u.ingreso ? u.ingreso.etiqueta : 'Ingreso', ingresoCifra(u.ingreso)) +
          '</div>';
        if (abierto) {
          h += '<div class="cuerpo" style="grid-column:1/-1">';
          if (!u.personas.length) {
            h += '<div class="vacio">Nadie tiene leads asignados en esta unidad todavía.</div>';
          } else {
            u.personas.forEach(function (x) { h += filaPersona(x, false); });
          }
          h += '</div>';
        }
        h += '</div>';
      });
    } else {
      h += '<div class="kpi-cab"><div>Persona</div>' + COLS_PERSONA.map(function (c) { return '<div>' + c + '</div>'; }).join('') + '</div>';
      var gente = d.personas.filter(function (x) { return !x.inactiva; });
      if (!gente.length) h += '<div class="aviso"><div><h3>Nadie tiene números todavía</h3><p>Los leads necesitan dueño en Pulso y las órdenes necesitan vendedor en Zoho.</p></div></div>';
      gente.forEach(function (x) { h += filaPersona(x, true); });
    }

    return h + '</div>' + notaFuentes();
  }

  function celda(valor, pie) {
    return '<div class="celda"><b>' + esc(valor) + '</b>' + (pie ? '<span>' + esc(pie) + '</span>' : '') + '</div>';
  }
  function celdaPct(pct, pie) {
    if (pct == null) return celda('—', pie);
    var clase = pct >= 80 ? 'bien' : pct >= 50 ? 'ojo' : 'mal';
    return '<div class="celda"><b class="' + clase + '">' + pct + '%</b>' +
      '<div class="trk"><i style="width:' + pct + '%;background:currentColor;color:var(--' +
      (pct >= 80 ? 'verde' : pct >= 50 ? 'ambar' : 'rojo') + ')"></i></div>' +
      (pie ? '<span>' + esc(pie) + '</span>' : '') + '</div>';
  }
  function movil(etiqueta, valor) {
    return '<div><span>' + esc(etiqueta) + '</span><b>' + esc(valor) + '</b></div>';
  }
  function filaPersona(x, suelta) {
    var h = '<div class="kpi-fila"' + (suelta ? '' : ' style="background:var(--card)"') + '>';
    h += '<div class="persona"><span class="ini">' + esc(iniciales(x.nombre)) + '</span>' +
      '<span class="nom"><b>' + esc(x.nombre) + '</b><span>' + esc(x.puesto || '') + '</span></span></div>';
    h += celda(ene(x.leads)) +
      celdaPct(x.pct_con_estado, x.con_estado + ' de ' + x.leads) +
      celda(ene(x.cerrados), x.pct_cerrados == null ? '' : x.pct_cerrados + '%') +
      celda(ene(x.quietos), x.quietos ? 'sin tocar 7 d' : '') +
      celda(corto(x.valor), 'estimado') +
      celda(corto(x.ventas), x.ordenes ? x.ordenes + ' órdenes' : 'sin órdenes');
    h += '<div class="kpi-mov">' +
      movil('Leads', ene(x.leads)) +
      movil('Con estado', x.pct_con_estado == null ? '—' : x.pct_con_estado + '%') +
      movil('Cerrados', ene(x.cerrados)) +
      movil('Quietos', ene(x.quietos)) +
      movil('Valor', corto(x.valor)) +
      movil('Vendido', corto(x.ventas)) +
      '</div></div>';
    return h;
  }

  function notaFuentes() {
    var d = estado.datos || estado.kpis;
    var ini = d && d.resumen ? d.resumen.iniciativas : null;
    return '<p class="nota-pie">Atalaya sólo lee: los leads viven en Pulso, las órdenes en Zoho vía Spark, ' +
      'el restaurante y las visitas en Growth, los socios en el club y las iniciativas en Rumbo. ' +
      'Nada se captura aquí.' +
      (ini ? ' Rumbo: ' + ini.activas + ' iniciativas activas de ' + ini.total +
        (ini.sin_lectura ? ', ' + ini.sin_lectura + ' sin una sola lectura.' : '.') : '') + '</p>';
  }

  /* ---- paint and events ------------------------------------------------ */
  function pinta() {
    var d = estado.datos || estado.kpis;
    if (d && d.periodo) {
      $('sub').textContent = nombreRango(estado.rango) + ' · ' + d.periodo.desde + ' a ' + d.periodo.hasta;
    }
    $('tab-pipeline').setAttribute('aria-selected', String(estado.vista === 'pipeline'));
    $('tab-kpis').setAttribute('aria-selected', String(estado.vista === 'kpis'));
    $('main').innerHTML = estado.vista === 'kpis' ? pintaKpis() : pintaPipeline();
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-toggle],[data-modo],[data-rango]') : null;

    if (t && t.hasAttribute('data-rango')) {
      estado.rango = t.getAttribute('data-rango');
      estado.leads = {};
      cerrarHoja();
      cargar();
      return;
    }
    if (t && t.hasAttribute('data-modo')) {
      estado.modo = t.getAttribute('data-modo');
      pinta();
      return;
    }
    if (t && t.hasAttribute('data-toggle')) {
      var clave = t.getAttribute('data-toggle');
      estado.abiertos[clave] = !estado.abiertos[clave];
      var slug = clave.indexOf('k-') === 0 ? null : clave;
      if (estado.abiertos[clave] && slug && !estado.leads[slug]) {
        pinta();
        pedir('api/unidad/' + encodeURIComponent(slug) + qs())
          .then(function (j) { estado.leads[slug] = j.leads || []; pinta(); })
          .catch(function () { estado.leads[slug] = []; pinta(); });
        return;
      }
      pinta();
      return;
    }
  });

  $('tab-pipeline').addEventListener('click', function () {
    if (estado.vista === 'pipeline') return;
    estado.vista = 'pipeline';
    if (estado.datos) pinta(); else cargar();
  });
  $('tab-kpis').addEventListener('click', function () {
    if (estado.vista === 'kpis') return;
    estado.vista = 'kpis';
    if (estado.kpis) pinta(); else cargar();
  });

  /* ---- filter sheet ---------------------------------------------------- */
  function cerrarHoja() {
    var v = document.querySelector('.velo');
    if (v) v.remove();
  }
  $('btn-filtrar').addEventListener('click', function () {
    var h = '<div class="velo"><div class="hoja" role="dialog" aria-modal="true" aria-label="Filtrar">' +
      '<header><h2>Periodo</h2><button class="btn" type="button" data-cerrar>Cerrar</button></header>' +
      '<div class="cuerpo-hoja">' +
      RANGOS.map(function (r) {
        return '<button class="opcion" type="button" data-rango="' + r.id + '" aria-pressed="' +
          (estado.rango === r.id) + '">' + esc(r.nombre) + '</button>';
      }).join('') +
      '<p style="font-size:12px;color:var(--mut);margin:12px 0 0">El periodo filtra los leads por su fecha de ' +
      'entrada y el ingreso por su fecha de venta.</p>' +
      '</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', h);
    var velo = document.querySelector('.velo');
    velo.addEventListener('click', function (e) {
      if (e.target === velo || (e.target.closest && e.target.closest('[data-cerrar]'))) cerrarHoja();
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarHoja(); });

  cargar();
})();
