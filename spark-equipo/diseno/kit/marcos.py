# Every app screen drawn on the canvas, by frame name: f_ is the approved Final round, e_ the stage 0 round that completes
# it (an e_ frame replaces the f_ frame of the same screen). _p_ frames are the phone, _d_ frames the computer.
import fl, fk, fp2, fd2, fd, fe, fq, fc, ff, fs, fv, fw, fx, fy, fz, fr, fa, fg, fh, fi, fj

PHONES = {
    'f_p_inicio': lambda: fp2.inicio(), 'f_p_inicio_ok': lambda: fp2.inicio(clear=True), 'f_p_menu': lambda: fp2.menu(),
    'f_p_tareas': lambda: fv.tareas_tel(), 'f_p_tarea': lambda: fv.tarea_tel(),
    'f_p_seg': lambda: fv.seguimiento_tel(), 'f_p_ficha': lambda: fv.ficha_tel(), 'f_p_ficha_ok': lambda: fv.ficha_tel(fv.FICHA_TEL_OK),
    'f_p_regmenu': lambda: fv.registrar_menu_tel(), 'f_p_reg': lambda: fv.contacto_tel(), 'f_p_reg_err': lambda: fv.contacto_tel(fv.CONTACTO_TEL_ERR),
    'f_p_comova': lambda: fp2.como_va(), 'f_p_directorio': lambda: fw.directorio_tel(), 'f_p_ventas': lambda: fp2.ventas(), 'f_p_kpis': lambda: fp2.kpis(),
    'f_p_recursos': lambda: fr.recursos_tel(), 'f_p_buzon': lambda: fv.buzon_tel(),
    'f_p_dir_inicio': lambda: fp2.dir_inicio(), 'f_p_dir_menu': lambda: fp2.menu('dir'), 'f_p_lead': lambda: fp2.lead_nuevo(),
    'f_p_viene': lambda: fx.viene_tel(), 'f_p_dir_regmenu': lambda: fv.registrar_menu_tel(fv.REGMENU_TEL_DIR),
    # stage 0 (e_): new versions wait on the canvas page 'Etapa 0' until Eric approves them
    'e_p_inicio': lambda: fv.inicio_tel(), 'e_p_inicio_ok': lambda: fv.inicio_tel(fv.INICIO_TEL_OK), 'e_p_comova': lambda: fw.comova_tel(),
    'e_p_ventas': lambda: fx.ventas_tel(), 'e_p_kpis': lambda: fx.kpis_tel(), 'e_p_efect': lambda: fx.efect_tel(),
    'e_p_dir_inicio': lambda: fv.inicio_dir_tel(), 'e_p_dir_inicio_anio': lambda: fv.inicio_dir_tel(fv.INICIO_DIR_TEL_ANIO), 'e_p_menu': lambda: fp2.menu(e0=True),
    'e_p_cobranza': lambda: fw.cobranza_tel(), 'e_p_semanas': lambda: fx.semanas_tel(), 'e_p_confirmar': lambda: fx.confirmar_tel(),
    'e_p_dir_leads': lambda: fy.leads_tel(), 'e_p_lead_ficha': lambda: fy.lead_ficha_tel(), 'e_p_zonas': lambda: fy.zonas_tel(), 'e_p_dir_zonas': lambda: fy.zonas_dir_tel(), 'e_p_dir_usa': lambda: fy.usa_tel(),
    'e_p_distrib': lambda: fy.distrib_tel(), 'e_p_prosp_ficha': lambda: fy.prospecto_ficha_tel(),
    'e_p_eventos': lambda: fz.eventos_tel(), 'e_p_estrategia': lambda: fz.estrategia_tel(), 'e_p_dir_lunes': lambda: fz.lunes_tel(), 'e_p_dir_plan': lambda: fz.plan_tel(), 'e_p_dir_viene': lambda: fx.viene_tel(fx.VIENE_TEL_DIR),
    'e_p_f_reasignar': ff.reasignar, 'e_p_f_tiempo': ff.tiempo, 'e_p_f_confirmar': ff.confirmar, 'e_p_f_verificar': ff.verificar, 'e_p_f_cuenta_nueva': ff.cuenta_nueva, 'e_p_f_cuenta_editar': ff.cuenta_editar, 'e_p_f_cobro': ff.cobro, 'e_p_f_valor': ff.valor, 'e_p_f_encuesta': ff.encuesta, 'e_p_f_lead_tarea': ff.lead_tarea, 'e_p_f_lead_noaplica': ff.lead_noaplica, 'e_p_f_lead_contacte': ff.lead_contacte, 'e_p_f_tarea': ff.tarea, 'e_p_f_compromiso': ff.compromiso, 'e_p_f_compromiso_hecho': ff.compromiso_hecho, 'e_p_f_lunes_numero': ff.lunes_numero, 'e_p_f_meta': ff.meta, 'e_p_f_promo': ff.promo, 'e_p_f_promo_doc': ff.promo_doc, 'e_p_f_evento_pedir': ff.evento_pedir, 'e_p_f_evento_autorizar': ff.evento_autorizar, 'e_p_f_evento_no': ff.evento_no, 'e_p_f_evento_cerrar': ff.evento_cerrar, 'e_p_f_pregunta': ff.pregunta, 'e_p_f_material': ff.material, 'e_p_f_registrar_mas': lambda: fv.contacto_tel(fv.CONTACTO_TEL_MAS),
    'e_p_cobro_ficha': lambda: fw.cobro_ficha_tel(), 'e_p_dir_evento': fs.dir_evento, 'e_p_dir_ajustes': lambda: fa.ajustes_tel(),
    'e_p_st_cargando': fs.st_cargando, 'e_p_st_vacio': fs.st_vacio, 'e_p_st_error': fs.st_error, 'e_p_st_sinsenal': fs.st_sinsenal, 'e_p_st_largo': fs.st_largo,
    # round of 16 Dec (g_): Lo que pide Dirección
    'g_p_inicio': lambda: fg.inicio_pide_tel(fg.INICIO_PIDE_TEL), 'g_p_pedido': lambda: fg.pedido_hoja(fg.PEDIDO_HOJA), 'g_p_orden': lambda: fg.orden_hoja(fg.ORDEN_HOJA),
    'g_p_dir_inicio': fg.g_p_dir_inicio, 'g_p_tarea_dir': fg.g_p_tarea_dir, 'g_p_buzon': fg.g_p_buzon,
    'h_p_plan': fh.h_p_plan, 'h_p_ini': fh.h_p_ini, 'i_p_embudo': fi.i_p_embudo,
    'j_p_mandar': fj.j_p_mandar, 'j_p_vinos': fj.j_p_vinos, 'j_p_vino': fj.j_p_vino,
}
DESKS = {
    'f_d_inicio': fd2.inicio, 'f_d_tareas': lambda: fv.tareas_comp(), 'f_d_seg': lambda: fv.seguimiento_comp(), 'f_d_comova': fd2.como_va, 'f_d_directorio': lambda: fw.directorio_comp(),
    'f_d_cobranza': lambda: fw.cobranza_comp(), 'f_d_leads': lambda: fy.leads_comp(), 'f_d_zonas': lambda: fy.zonas_comp(), 'f_d_prospectos': lambda: fy.prospectos_comp(), 'f_d_usa': lambda: fy.usa_comp(), 'f_d_distrib': lambda: fy.distrib_comp(),
    'f_d_ventas': lambda: fx.ventas_comp(), 'f_d_semanas': lambda: fx.semanas_comp(), 'f_d_kpis': lambda: fx.kpis_comp(), 'f_d_efect': fd2.efectividad, 'f_d_confirmar': fd2.confirmar,
    'e_d_inicio': lambda: fv.inicio_comp(), 'e_d_inicio_anio': lambda: fv.inicio_comp(fv.INICIO_COMP_ANIO), 'e_d_comova': lambda: fw.comova_comp(),
    'e_d_lunes': lambda: fz.lunes_comp(), 'e_d_efect': lambda: fx.efect_comp(),
    'e_d_confirmar': lambda: fx.confirmar_comp(), 'e_d_recursos': lambda: fr.recursos_comp(), 'e_d_donde': lambda: fr.donde_comp(), 'e_d_premios': lambda: fr.premios_comp(), 'e_d_buzon': lambda: fv.buzon_comp(), 'e_d_ajustes': lambda: fa.ajustes_comp(),
    'e_d_regmenu': lambda: fv.regmenu_marco(), 'e_d_regpanel': lambda: fv.seguimiento_comp(fv.SEG_COMP_REG),
    'e_d_st_cargando': fs.d_st_cargando, 'e_d_st_vacio': fs.d_st_vacio, 'e_d_st_error': fs.d_st_error,
    'f_d_viene_emb': lambda: fx.viene_comp(fx.VIENE_EMB_COMP), 'f_d_viene': lambda: fx.viene_comp(), 'f_d_lunes': fd2.lunes, 'f_d_plan': lambda: fz.plan_comp(), 'f_d_eventos': lambda: fz.eventos_comp(), 'f_d_estrategia': lambda: fz.estrategia_comp(),
    # round of 16 Dec (g_): Lo que pide Dirección
    'g_d_inicio': fg.g_d_inicio, 'g_d_tarea': fg.g_d_tarea, 'g_d_tarea_rep': fg.g_d_tarea_rep, 'g_d_buzon': fg.g_d_buzon,
    'h_d_plan': fh.h_d_plan, 'i_d_embudo': fi.i_d_embudo, 'i_d_embudo_nuevos': fi.i_d_embudo_nuevos,
    'j_d_mandar': fj.j_d_mandar, 'j_d_vinos': fj.j_d_vinos,
}

# What the live app calls and no frame draws: kept, like the frames, when the kit becomes JavaScript.
VIVOS = {'seg_bloque': fg.seg_bloque, 'logros_bloque': fl.logros_bloque, 'forma_comp': fv.forma_comp, 'ficha_tel': fz.ficha_tel, 'premios_tel': fr.premios_tel, 'premio_vino': fr.premio_vino, 'premios_familias': fr.premios_familias, 'rec_mandar': fk.rec_mandar, 'rec_vinos': fk.rec_vinos, 'rec_materiales': fk.rec_materiales, 'rec_fotos': fk.rec_fotos, 'rec_foto': fk.rec_foto, 'rec_premios': fk.rec_premios, 'rec_donde': fk.rec_donde}

# Run by convierte.py and never drawn: the data-driven screens fed what no frame of the canvas holds (lists with nothing in
# them, a person without a goal), so every branch a live screen can take has been seen when the kit becomes JavaScript.
ENSAYOS = [lambda: fk.ensayo(), lambda: fv.ensayo(), lambda: fw.ensayo(), lambda: fx.ensayo(), lambda: fy.ensayo(), lambda: fz.ensayo(), lambda: fr.ensayo(), lambda: fa.ensayo(), lambda: ff.select('a', 'b', False, '', ['a', 'b']), lambda: ff.date('a', 'b') + ff.text('a', 'b', 'c', True, 'd', 'email') + ff.area('a', 'b', 'c', True, 'd', 4, False) + ff.money('a', '1', '0', True, 'd')
           + ff.num('a', '1', 'u', 'p', True, 'd') + ff.file('a', 'n', True, 'd') + ff.search('a', 'p', 'v', True, 'd') + ff.seg('a', ['x', 'y'], 'x', True, 'h', 'e') + ff.box('a', 'r')
           + ff.form('a', 'b', 'c', 'd', ['e'], 'f', 'g', 'check', 'h', 10, 'i')[1],
           lambda: fg.orden_hoja({**fg.ORDEN_HOJA, 'titulo_ini': 'Persona'}),
           lambda: fg.pediste_tel({**fg.PEDISTE_TEL, 'titulo': 'x', 'sin_pedir': True}),
           lambda: fz.lunes_comp({**fz.LUNES_COMP, 'arriba': 'x', 'acuerdos': {**fz.LUNES_COMP['acuerdos'], 'titulo': 'x'}}),
           lambda: fz.lunes_tel({**fz.LUNES_TEL, 'arriba': 'x', 'acuerdos': {**fz.LUNES_TEL['acuerdos'], 'titulo': 'x'}}),
           lambda: fg.seg_bloque({**fg.SEG, 'tel': False, 'abierto': False}), lambda: fl.mezcla_bloque({**fl.MEZCLA, 'tel': False, 'filas': [{'quien': 'a', 'n': 'b', 'p': 0, 's': 0, 'pn': 0, 'sn': 0}, {'quien': 'a', 'n': 'b', 'p': 100, 's': 0, 'pn': 1, 'sn': 0}, {'quien': 'a', 'n': 'b', 'p': 0, 's': 100, 'pn': 0, 'sn': 1}]}), lambda: fv.seguimiento_tel({**fv.SEG_TEL, 'mezcla': fl.MEZCLA}), lambda: fl.logros_bloque({**fl.LOGROS, 'tel': False, 'mas': 'x'}), lambda: fg.inicio_pide_tel({**fg.INICIO_PIDE_TEL, 'logros': 'x'}), lambda: fl.clientes_bloque({**fl.CLIENTES, 'tel': False, 'filas': [{**fl.CLIENTES['filas'][0], 'rec': None, 'tono': 'g'}, {**fl.CLIENTES['filas'][1], 'tono': 'n'}]}), lambda: fv.seguimiento_tel({**fv.SEG_TEL, 'clientes': fl.CLIENTES}), lambda: fv.seguimiento_comp({**fv.SEG_COMP, 'clientes': {**fl.CLIENTES, 'tel': False}}), lambda: fv.seguimiento_comp({**fv.SEG_COMP, 'mezcla': {**fl.MEZCLA, 'tel': False}}), lambda: fg.inicio_pide_tel({**fg.INICIO_PIDE_TEL, 'seg': 'x'}), lambda: fl.notas_bloque({**fl.NOTAS, 'filas': [], 'error': 'x', 'vacio': 'y', 'tel': False}), lambda: fl.notas_bloque({**fl.NOTAS, 'segs': [{'k': '2', 'titulo': 'a', 'sub': 'b'}]}), lambda: fl.notas_bloque({**fl.NOTAS, 'hallado': [{'k': '1', 'campo': 'a', 'valor': 'b', 'fuente': 'c'}, {'k': '2', 'campo': 'a', 'valor': 'b', 'fuente': 'c'}]}), lambda: fl.notas_bloque({**fl.NOTAS, 'info': {'vinos': [{'vino': 'a', 'cuanto': 'b', 'cuando': 'c'}], 'vinosVacio': 'x', 'carta': '', 'cartaVacio': 'y', 'bodega': 'z', 'bodegaTono': 'g'}}),
           lambda: fv.tareas_comp({**fv.TAREAS_COMP, 'ficha': {**fv.TAREAS_COMP['ficha'], 'hilo': fl.NOTAS}}), lambda: fv.tarea_tel({**fv.TAREA_TEL, 'hilo': fl.NOTAS}), lambda: fv.ficha_tel({**fv.FICHA_TEL, 'hilo': fl.NOTAS}),
           lambda: fw.cobro_ficha_tel({**fw.COBRO_FICHA_TEL, 'hilo': fl.NOTAS}),
           lambda: fy.prospecto_ficha_tel({**fy.PROSPECTO_FICHA_TEL, 'hilo': fl.NOTAS}), lambda: fg.pedido_hoja({**fg.PEDIDO_HOJA, 'hilo': fl.NOTAS})]
