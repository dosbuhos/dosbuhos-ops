// The real conversations, as the Mensajes pages need them and without what would tell who wrote them (res-real.mjs does
// the same for reviews). Read from the app's database on 16 Dec 2026 with one query (business facts only): each
// conversation's channel and source, when it started and was last updated, how it was graded (score, resolved, result,
// topic), whether it needs following up, its priority, tag, stage and when it moved, its type and value, who has it, when
// and by whom it was routed, the conversation it was joined into, the kind of person, whether it left a phone or an
// email (not which), and the order of who wrote each message (u the person, b us). No name, contact, question, summary,
// note or message: names are made up, contacts are fake and every text is filler.
// conversacionesReales(dias, ahora) answers as GET /api/conversaciones would: the rows go into Node's SQLite with the
// app's own migrations and through the Worker's own reporte(); detalleReal(id) as GET /api/conversacion.
import { reporte, detalle, EQUIPOS, EQUIPO } from '../../src/conversaciones.js';
import { propia } from '../../test/d1.js';

// k|id prefix|canal|fuente|creada (s)|actualizada (min after)|mensajes|calificada (ms)|puntaje|resuelta|resultado|tema|
// seguimiento|prioridad|area|estado|estado_en (min after)|tipo|valor|valor_fijo|asignado|ruta_en (min after)|ruta_por|
// unida_a (k)|quien|contacto (t phone, c email)|roles|problemas|nota (length)|pregunta (length)|resumen (length)|atendida|intentos
const FILAS = `
1|cb|chat|Widget or Iframe|1788715385|0|1|1796518152598|3|0|informado|reservas|0||enoturismo|||||0|||||huesped||bub|4|0|51|204||0
2|cb|chat|Instagram|1788804526|0|1|1796518152598|3|1|informado|horarios|0||enoturismo|||||0|||||huesped||ub|3|0|17|149||0
3|gm|correo|Correo bodega|1788810011|89369|4|1796530752669|||informado|otro|0||enoturismo|||||0|||||operador|c|ubububu|0|0|116|217||0
4|cb|chat|Instagram|1788817018|19|3|1796518152598|3|1|informado|otro|1|baja|proveedor||||0|0|diana||||proveedor|c|ubbbubub|2|0|85|178||0
5|cb|chat|Instagram|1788883910|101325|4|1796518152598|2|0|a_humano|eventos|1|alta|eventos|resuelto|132588|proveedor|69000|0|luis||||evento|c|ubububub|5|115|39|233|1796839200000|0
6|cb|chat|Instagram|1788886604|48|3|1796518152598|3|1|informado|otro|1|baja|otro|pendiente|128110||0|0|diana||||otro|c|ububub|1|58|88|141|1796573224000|0
7|cb|chat|Instagram|1788898245|0|1|1796518152598|3|0|a_humano|eventos|1|alta|eventos||||105000|0|diana||||evento||ub|3|0|68|192||0
8|cb|chat|Instagram|1789049302|0|1|1796518152598|2|0|fuera_de_tema|otro|0||otro|||||0|||||otro||bub|2|0|49|175||0
9|cb|chat|Instagram|1789070270|6|5|1796518152598|2|0|informado|reservas|0||enoturismo|||||0|||||huesped|t|ububububub|4|0|37|199||0
10|cb|chat|Widget or Iframe|1789077128|0|1|1796518152598|3|1|informado|precios|0||vino|||||0|||||huesped||bub|3|0|32|150||0
11|cb|chat|Instagram|1789103568|0|2|1796518152598|2|0|a_humano|otro|1|baja|prensa|pendiente|124494||0|0|diana||||prensa|c|ubub|3|58|109|184|1796573224000|0
12|cb|chat|Instagram|1789137181|0|1|1796518152598|1|0|fuera_de_tema|eventos|0||otro|||||0|||||otro||ub|1|0|42|153||0
13|cb|chat|Instagram|1789148973|0|1|1796518152598|2|0|informado|precios|1|media|enoturismo||||1400|0|diana||||huesped||ub|4|0|35|168||0
14|cb|chat|Messenger|1789181797|0|1|1796518152598|2|0|fuera_de_tema|otro|0||otro|||||0|||||otro||ub|1|0|40|135||0
15|cb|chat|Instagram|1789343902|0|1|1796518152598|2|0|fuera_de_tema|otro|0||otro|||||0|||||proveedor||ub|1|0|102|156||0
16|cb|chat|Instagram|1789356060|0|1|1796518152598|3|1|informado|horarios|0||enoturismo|||||0|||||huesped||ub|3|0|26|147||0
17|cb|chat|Instagram|1789380989|0|1|1796517252603|3|1|a_humano|otro|1|baja|otro||||0|0|diana||||otro||ub|2|0|73|180||0
18|cb|chat|Instagram|1789412504|0|2|1796517252603|2|0|abandono|reservas|1|media|enoturismo|resuelto|119345||2100|0||119345|Antes de la bandeja||huesped||ubub|4|58|69|212|1796573224000|0
19|cb|chat|Widget or Iframe|1789569312|0|1|1796517252603|2|0|informado|horarios|0||enoturismo|||||0|||||huesped||bub|4|0|20|195||0
20|cb|chat|Messenger|1789691395|0|1|1796517252603|3|1|informado|otro|0||otro|||||0|||||otro||ub|3|0|36|157||0
21|cb|chat|Widget or Iframe|1789759240|0|1|1796517252603|3|0|fuera_de_tema|otro|0||otro|||||0|||||otro|c|bub|2|0|43|144||0
22|cb|chat|Instagram|1789764136|0|2|1796517252603|2|0|abandono|reservas|1|alta|enoturismo|resuelto|113484||5600|0||113484|Antes de la bandeja||huesped||ubub|4|58|76|180|1796573224000|0
23|cb|chat|Widget or Iframe|1790019867|0|1|1796517252603|3|1|informado|horarios|0||restaurante|||||0|||||huesped|c|bub|3|0|38|146||0
24|cb|chat|Widget or Iframe|1790110040|0|1|1796517252603|4|1|informado|otro|0||otro|||||0|||||otro||bub|2|0|69|134||0
25|cb|chat|Widget or Iframe|1790128408|0|1|1796517252603|3|0|a_humano|otro|1|alta|prensa|pendiente|107413||0|0|diana||||prensa|c|bub|4|58|141|184|1796573224000|0
26|cb|chat|Instagram|1790199868|1|3|1796517252603|3|1|a_humano|otro|1|baja|proveedor||||0|0|diana||||proveedor|t|ububub|3|0|69|148||0
27|cb|chat|Instagram|1790270888|0|1|1796517252603|2|0|a_humano|otro|1|baja|proveedor||||0|0|diana||||proveedor||ub|2|0|70|166||0
28|cb|chat|Instagram|1790384333|0|2|1796517252603|1|0|a_humano|reservas|1|alta|restaurante|resuelto|103148||7850|0||103148|Antes de la bandeja||huesped||ubub|4|58|47|230|1796573224000|0
29|cb|chat|Widget or Iframe|1790541673|0|1|1796517252603|2|0|informado|horarios|0||enoturismo|||||0|||||huesped||bub|4|0|21|189||0
30|cb|chat|Widget or Iframe|1790615051|0|1|1796517252603|2|0|informado|reservas|0||eventos|||||0|||||evento||bub|5|0|91|197||0
31|cb|chat|Instagram|1790637257|3|3|1796517252603|2|1|reservo_liga|precios|0||enoturismo|||||0|||||huesped||ububub|5|0|79|204||0
32|cb|chat|Instagram|1790706767|1|3|1796517252603|3|0|fuera_de_tema|otro|0||otro|||||0|||||otro|c|ububub|1|0|49|156||0
33|cb|chat|Widget or Iframe|1790707349|18|2|1796517252603|3|0|reservo_liga|reservas|1|media|enoturismo|resuelto|97764||2650|0||97764|Antes de la bandeja||huesped|c|bubub|3|58|71|288|1796573224000|0
34|cb|chat|Widget or Iframe|1790878587|0|1|1796517252603|1|0|informado|reservas|0||enoturismo|||||0|||||huesped||bub|5|0|94|276||0
35|cb|chat|Widget or Iframe|1790912463|0|1|1796517252603|3|0|a_humano|reservas|1|alta|enoturismo|resuelto|94346||2800|0||94346|Antes de la bandeja||huesped||bub|4|58|69|349|1796573224000|0
36|cb|chat|Instagram|1790960047|0|1|1796517252603|3|0|a_humano|eventos|1|alta|eventos||||60000|0|diana||||evento||bub|3|0|88|264||0
37|cb|chat|Instagram|1790977776|0|1|1796517252603|3|1|a_humano|reservas|1|media|restaurante|resuelto|93257||0|0||93257|Antes de la bandeja||huesped||ub|2|58|63|175|1796573224000|0
38|cb|chat|Instagram|1791054164|3|6|1796517252603|2|0|a_humano|reservas|1|alta|restaurante|resuelto|91984||3360|0||91984|Antes de la bandeja||huesped|c|ubububububub|5|58|55|184|1796573224000|0
39|cb|chat|Instagram|1791056456|11501|1|1796517252603|3|0|informado|reservas|1|media|enoturismo||||2800|0|diana||||huesped||ub|3|0|41|181||0
40|cb|chat|Widget or Iframe|1791238612|18|2|1796517252603|2|0|informado|vinos|0||vino|||||0|||||huesped||bubub|4|0|82|195||0
41|cb|chat|Widget or Iframe|1791283843|0|2|1796517252603|2|0|fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|bubub|2|0|79|168||0
42|cb|chat|Instagram|1791308899|0|1|1796516352618|3|1|a_humano|reservas|0||otro|||||0|||||huesped||ub|1|0|30|147||0
43|cb|chat|Widget or Iframe|1791392942|0|1|1796516352618|2|0|abandono|reservas|0||otro|||||0|||||huesped||bub|3|0|33|191||0
44|cb|chat|Instagram|1791403124|0|1|1796516352618|3|1|informado|otro|0||proveedor|||||0|||||proveedor||ub|1|0|73|131||0
45|cb|chat|Instagram|1791411940|19|2|1796516352618|2|0|abandono|precios|1|media|enoturismo|resuelto|86021||3900|0||86021|Antes de la bandeja||huesped||bubub|5|58|66|193|1796573224000|0
46|cb|chat|Instagram|1791425776|0|1|1796516352618|3|1|informado|horarios|0||enoturismo|||||0|||||huesped||ub|2|0|39|172||0
47|cb|chat|Instagram|1791484669|1326|7|1796516352618|2|0|informado|reservas|1|alta|enoturismo|resuelto|84809||4200|0||84809|Antes de la bandeja||huesped|c|ubububububbubub|6|58|128|267|1796573224000|0
48|cb|chat|Instagram|1791486267|2|3|1796516352618|3|0|a_humano|reservas|1|alta|enoturismo|resuelto|84782||3400|0||84782|Antes de la bandeja||huesped|c|ububub|2|58|113|227|1796573224000|0
49|cb|chat|Instagram|1791490625|23|3|1796516352618|3|1|informado|otro|1|baja|proveedor||||0|0|diana||||proveedor|c|ububub|1|0|80|203||0
50|cb|chat|Instagram|1791513655|3|3|1796516352618|3|1|a_humano|eventos|1|alta|eventos|resuelto|88759||18000|0|luis||||evento|c|ububub|2|76|85|195|1796839200000|0
51|cb|chat|Messenger|1791599729|0|1|1796516352618|2|0|abandono|reservas|0||enoturismo|||||0|||||huesped||ub|2|0|28|136||0
52|cb|chat|Instagram|1791653664|1|2|1796516352618|3|1|informado|reservas|0||enoturismo|||||0|||||huesped|c|ubub|3|0|62|211||0
53|cb|chat|Instagram|1791736878|161|8|1796516352618|2|1|reservo_liga|reservas|0||enoturismo|||||0||85177|Pulso: el mismo chat siguió|39|huesped|c|ubububububububub|5|0|87|202||0
54|cb|chat|Instagram|1791746408|0|1|1796516352618|3|0|fuera_de_tema|otro|0||otro|||||0|||||otro||ub|1|0|50|159||0
55|cb|chat|Messenger|1791816705|0|2|1796516352618|1|0|informado|ubicacion|1|media|enoturismo||||0|0|diana||||huesped||ubub|4|0|35|197||0
56|cb|chat|Messenger|1791831522|0|1|1796516352618|3|1|reservo_liga|horarios|0||enoturismo|||||0|||||huesped||ub|2|0|39|122||0
57|cb|chat|Widget or Iframe|1791837739|0|1|1796516352618|3|0|informado|vinos|0||vino|||||0|||||huesped||bub|3|0|25|153||0
58|cb|chat|Instagram|1791911715|28|8|1796516352618|2|0|abandono|reservas|1|alta|restaurante|resuelto|77691||2250|0||77691|Antes de la bandeja||huesped|t|ubububububububub|5|58|58|178|1796573224000|0
59|cb|chat|Instagram|1791999296|9|3|1796516352618|3|0|a_humano|otro|1|baja|otro||||0|0|diana||||otro|c|ububub|3|0|65|128||0
60|cb|chat|Instagram|1791999586|0|1|1796516352618|3|0|fuera_de_tema|otro|0||otro|||||0|||||otro||bub|2|0|48|163||0
61|cb|chat|Widget or Iframe|1792084860|16|2|1796516352618|3|0|informado|reservas|0||enoturismo|||||0|||||huesped||bubub|4|0|102|184||0
62|cb|chat|Instagram|1792102703|0|3|1796515452642|2|0|abandono|vinos|1|media|enoturismo||||700|0|diana||||huesped||ububub|5|0|78|225||0
63|cb|chat|Instagram|1792180969|0|1|1796515452642|2|0|informado|reservas|1|media|enoturismo||||1400|0|diana||||huesped||ub|2|0|28|141||0
64|cb|chat|Widget or Iframe|1792257950|0|1|1796515452642|2|0|informado|horarios|0||enoturismo|||||0|||||huesped||bub|4|0|32|202||0
65|cb|chat|Instagram|1792266629|0|1|1796515452642|2|0|fuera_de_tema|otro|0||otro|||||0|||||otro||bub|2|0|45|182||0
66|cb|chat|Widget or Iframe|1792269723|0|1|1796515452642|3|0|a_humano|vinos|0||vino|||||0|||||huesped||bub|2|0|73|175||0
67|cb|chat|Instagram|1792351012|15|4|1796516352618|1|0|abandono|reservas|1|alta|enoturismo|resuelto|70370||7000|0||70370|Antes de la bandeja||huesped|c|ubububub|5|58|72|212|1796573224000|1
68|cb|chat|Messenger|1792516537|1|2|1796516352618|2|0|fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|t|ubub|2|0|42|184||1
69|cb|chat|Widget or Iframe|1792520603|0|2|1796516352618|3|0|a_humano|reservas|0||enoturismo|||||0|||||huesped|c|bubub|4|0|84|183||1
70|cb|chat|Instagram|1792524055|139|8|1796516352618|2|0|a_humano|eventos|1|alta|eventos|resuelto|71919||120000|0|luis||||evento|c|ubububububububub|6|148|41|263|1796839200000|1
71|cb|chat|Widget or Iframe|1792602250|0|1|1796516352618|3|1|informado|vinos|0||vino|||||0|||||huesped||bub|3|0|40|179||1
72|cb|chat|Instagram|1792613497|0|1|1796515452642|3|1|informado|otro|0||otro|||||0|||||huesped||ub|1|0|28|88||0
73|cb|chat|Instagram|1792615278|0|1|1796515452642|3|0|a_humano|vinos|1|alta|vino||||5500|0|diana||||huesped||ub|2|0|64|219||0
74|cb|chat|Instagram|1792648547|0|1|1796515452642|2|0|informado|reservas|0||enoturismo|||||0|||||huesped||ub|3|0|90|168||0
75|cb|chat|Instagram|1792700086|1|3|1796515452642|2|0|abandono|horarios|0||enoturismo|||||0|||||huesped||ububub|5|0|66|203||0
76|cb|chat|Instagram|1792707387|5|4|1796515452642|3|1|a_humano|otro|1|media|restaurante||||0|0|diana||||huesped|c|ubububub|2|0|73|221||0
77|cb|chat|Instagram|1792724248|0|1|1796515452642|2|0|fuera_de_tema|otro|0||otro|||||0|||||otro||bub|2|0|50|169||0
78|cb|chat|Instagram|1792724610|1|3|1796515452642|2|0|a_humano|eventos|1|alta|eventos||||180000|0|diana||||evento||ububub|2|0|17|189||0
79|cb|chat|Instagram|1792736359|576|2|1796515452642|2|0|informado|vinos|1||vino|pendiente|||1500|0|diana||||huesped|c|bubbub|3|0|64|206||0
80|cb|chat|Instagram|1792775224|7|2|1796515452642|2|0|abandono|reservas|1|media|enoturismo||||1400|0|diana||||huesped|c|ubub|3|0|23|168||0
81|cb|chat|Instagram|1792783114|1|2|1796515452642|3|1|informado|vinos|1|media|vino||||5500|0|diana||||huesped||ubub|2|0|87|202||0
82|cb|chat|Widget or Iframe|1792809993|0|1|1796514552774|2|0|abandono|reservas|0||enoturismo|||||0|||||huesped|c|bub|2|0|32|164||0
83|cb|chat|Widget or Iframe|1792812529|0|1|1796514552774|2|0|informado|horarios|0||enoturismo|||||0|||||huesped||bub|4|0|20|155||0
84|cb|chat|Messenger|1792855847|0|2|1796514552774|2|0|informado|horarios|0||enoturismo|||||0|||||huesped||uub|3|0|17|175||0
85|cb|chat|Instagram|1792861278|1|3|1796514552774|1|0|abandono|horarios|1|media|enoturismo||||1400|0|diana||||huesped|t|ububub|4|0|41|228||0
86|cb|chat|Widget or Iframe|1792960549|0|1|1796514552774|2|0|abandono|reservas|0||enoturismo|||||0|||||huesped||bub|2|0|32|169||0
87|cb|chat|Instagram|1792977623|5|4|1796515452642|1|0|fuera_de_tema|otro|0||otro|||||0|||||huesped||bubububu|3|0|50|179||1
88|cb|chat|Widget or Iframe|1793133440|0|1|1796515452642|4|1|a_humano|reservas|0||enoturismo|||||0|||||huesped||bub|1|0|53|152||1
89|cb|chat|Messenger|1793223163|1|2|1796515452642|2|0|a_humano|eventos|1|alta|eventos||||10500|0|diana||||evento||ubub|4|0|59|164||1
90|cb|chat|Widget or Iframe|1793459543|0|1|1796515452642|3|1|informado|otro|0||enoturismo|||||0|||||huesped||bub|2|0|55|197||1
91|cb|chat|Instagram|1793462614|0|1|1796515452642|3|0|informado|reservas|0||enoturismo|||||0|||||huesped||ub|3|0|38|164||1
92|cb|chat|Instagram|1793555738|0|2|1796514552774|2|0|informado|horarios|1|media|enoturismo|resuelto|50291||2250|0||50291|Antes de la bandeja||huesped||ubub|3|58|45|211|1796573224000|0
93|cb|chat|Widget or Iframe|1793650614|0|1|1796514552774|3|1|informado|reservas|0||enoturismo|||||0|||||huesped||bub|3|0|29|132||0
94|cb|chat|Widget or Iframe|1793676816|0|1|1796514552774|3|1|informado|reservas|0||enoturismo|||||0|||||huesped||bub|3|0|67|171||0
95|cb|chat|Instagram|1793750565|0|1|1796514552774|2|0|abandono|reservas|1|media|enoturismo|resuelto|47044||1400|0||47044|Antes de la bandeja||huesped||ub|2|58|43|186|1796573224000|0
96|cb|chat|Widget or Iframe|1793761777|0|2|1796514552774|3|1|informado|restaurante|0||restaurante|||||0|||||huesped|c|bubub|4|0|100|213||0
97|cb|chat|Widget or Iframe|1793768033|0|1|1796514552774|4|1|informado|otro|0||otro|||||0|||||huesped||bub|2|0|27|153||0
98|cb|chat|Messenger|1793823816|0|1|1796514552774|3|1|informado|otro|0||otro|||||0|||||otro||ub|1|0|26|111||0
99|cb|chat|Instagram|1793827798|2|2|1796514552774|3|1|a_humano|otro|1|alta|otro|resuelto|45757||0|0||45757|Antes de la bandeja||huesped|c|ubub|2|58|98|134|1796573224000|0
100|cb|chat|Instagram|1793851702|48753|4|1796514552774|3|0|informado|horarios|1|media|enoturismo||||0|0|diana||||huesped|t|ubububub|4|0|59|176||0
101|cb|chat|Instagram|1793892144|0|1|1796514552774|2|0|a_humano|eventos|1|alta|eventos|pendiente|49117||33000|0|diana||||evento||ub|3|51|83|158||0
102|cb|chat|Instagram|1793896995|28|4|1796514552774|3|1|informado|reservas|0||enoturismo|||||0|||||huesped||ubububub|3|0|83|153||0
103|cb|chat|Instagram|1793908426|7|5|1796514552774|2|0|a_humano|eventos|1|alta|eventos|contactado|48846||517000|0|diana||||evento|c|ubububuub|4|56|90|252||0
104|cb|chat|Widget or Iframe|1793915013|0|1|1796514552774|3|1|informado|horarios|0||enoturismo|||||0|||||huesped||bub|2|0|20|101||0
105|cb|chat|Instagram|1793919681|1046|3|1796513652607|3|1|informado|vinos|0||vino|||||0|||||huesped||ububub|3|0|46|176||0
106|cb|chat|Instagram|1793927152|0|1|1796513652607|3|0|fuera_de_tema|otro|0||proveedor|||||0|||||proveedor||ub|1|0|66|137||0
107|cb|chat|Messenger|1793941615|0|1|1796513652607|3|0|fuera_de_tema|otro|0||otro|||||0|||||otro||ub|1|0|24|110||0
108|gm|correo|Correo bodega|1794012984|0|1|1796573952656|||informado|otro|1|alta|enoturismo||||700|0|michael||||huesped|c|u|0|0|150|80||0
109|gm|correo|Correo bodega|1794066921|0|1|1796530752669|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|117|121||0
110|cb|chat|Messenger|1794096069|4|5|1796513652607|3|1|reservo_liga|reservas|0||enoturismo|||||0|||||huesped|c|ububububub|5|0|47|209||0
111|gm|correo|Correo bodega|1794231805|0|1|1796530752669|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|69|55||0
112|gm|correo|Correo bodega|1794248215|0|1|1796573952656|||informado|otro|1|media|restaurante||||8000|0|diana||||huesped|c|u|0|0|136|57||0
113|cb|chat|Instagram|1794248671|3|4|1796513652607|3|1|a_humano|otro|1|media|prensa||||0|0|diana||||prensa|c|ubububub|2|0|106|220||0
114|cb|chat|Widget or Iframe|1794261019|5|2|1796513652607|3|1|informado|otro|0||otro|||||0|||||huesped||bubub|3|0|86|176||0
115|cb|chat|Instagram|1794277851|872|5|1796513652607|2|0|fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|ububububub|2|0|52|171||0
116|cb|chat|Messenger|1794326135|264|4|1796513652607|2|0|fuera_de_tema|otro|1|baja|proveedor||||0|0|diana||||proveedor|c|ubububub|3|0|40|173||0
117|cb|chat|Instagram|1794347106|442|4|1796513652607|2|0|a_humano|eventos|1|alta|eventos|resuelto|41534||1700|0|luis||||huesped||ubububub|4|100|67|223|1796839200000|0
118|cb|chat|Instagram|1794415619|1987|4|1796513652607|3|0|a_humano|reservas|1|media|enoturismo|ganada|41764||7850|0|diana||||huesped|t|ubububub|4|19|89|166|1796921516356|0
119|cb|chat|Widget or Iframe|1794430610|0|1|1796513652607|3|1|informado|horarios|0||enoturismo|||||0|||||huesped|c|bub|2|0|45|183||0
120|cb|chat|Instagram|1794430905|2|4|1796513652607|3|1|informado|reservas|1|media|enoturismo|resuelto|41507||1700|0|diana||||huesped||ubububub|4|19|80|207|1796921361414|0
121|gm|correo|Correo bodega|1794434515|0|1|1796573952656|||informado|otro|1|baja|prensa||||0|0|diana||||prensa|c|u|0|0|93|123||0
122|cb|chat|Widget or Iframe|1794448934|5|2|1796513652607|3|1|informado|ubicacion|1|baja|enoturismo||||20000|0|joseluis|41207|Diana Gonzalez||otro|c|bubub|3|0|126|193||0
123|gm|correo|Correo bodega|1794504095|621|4|1796530752669|||informado|otro|1|media|otro|contactado|621||0|0|diana|621|Antes de la bandeja||otro|c|ubububu|0|74|153|161||0
124|gm|correo|Correo bodega|1794506477|0|1|1796573952656|||informado|otro|1|alta|vino|descartado|47836||1400|0|joseluis||||huesped|c|u|0|58|149|192|1796573224000|0
125|cb|chat|Widget or Iframe|1794579334|3|3|1796513652607|4|1|informado|reservas|0||enoturismo|||||0|||||huesped||bububub|3|0|99|174||0
126|cb|chat|Instagram|1794580646|173|2|1796513652607|3|1|a_humano|otro|0||proveedor|||||0|||||proveedor|t|ubbub|2|0|99|189||0
127|cb|chat|Messenger|1794583364|0|1|1796513652607|2|0|fuera_de_tema|otro|0||otro|||||0|||||otro||ub|2|0|57|181||0
128|cb|chat|Widget or Iframe|1794592954|0|1|1796513652607|3|0|informado|precios|0||enoturismo|||||0|||||huesped||bub|2|0|40|161||0
129|cb|chat|Instagram|1794594665|0|1|1796513652607|2|0|fuera_de_tema|otro|0||otro|||||0|||||huesped||bub|2|0|60|111||0
130|cb|chat|Instagram|1794620455|1|4|1796513652607|2|0|fuera_de_tema|otro|0||otro|||||0|||||huesped|c|bubububub|3|0|53|218||0
131|cb|chat|Instagram|1794674795|0|1|1796513652607|3|0|informado|reservas|0||enoturismo|||||0|||||huesped||ub|3|0|29|165||0
132|cb|chat|Widget or Iframe|1794703041|0|1|1796513652607|3|1|informado|horarios|0||enoturismo|||||0|||||huesped|c|bub|1|0|21|140||0
133|cb|chat|Widget or Iframe|1794771428|0|1|1796513652607|3|1|informado|restaurante|0||restaurante|||||0|||||huesped||bub|2|0|47|143||0
134|cb|chat|Messenger|1794775896|0|2|1796513652607|3|1|informado|horarios|0||enoturismo|||||0|||||huesped||ubub|3|0|47|184||0
135|cb|chat|Instagram|1794864393|0|1|1796513652607|3|0|reservo_liga|reservas|1|media|enoturismo|resuelto|34287||700|0|diana||||huesped||ub|3|18|72|177|1796921636521|0
136|cb|chat|Instagram|1794942074|0|1|1796513652607|2|0|a_humano|eventos|1|alta|eventos|resuelto|27185||0|0||27185|Antes de la bandeja||evento||ub|4|58|140|290|1796573224000|0
137|cb|chat|Widget or Iframe|1794952154|0|1|1796512752604|3|0|informado|restaurante|0||restaurante|||||0|||||huesped||bub|4|0|79|224||0
138|cb|chat|Widget or Iframe|1794954801|0|1|1796512752604|3|0|a_humano|eventos|0||eventos|||||0|||||evento||bub|3|0|109|225||0
139|cb|chat|Instagram|1794963344|1|4|1796512752604|2|0|a_humano|eventos|1|alta|eventos||||0|0|luis|31403|Pulso: el mismo chat siguió|5|evento|c|ubububub|4|0|109|231||0
140|cb|chat|Widget or Iframe|1794971350|0|1|1796512752604|3|0|informado|reservas|0||enoturismo|||||0|||||huesped||bub|2|0|27|169||0
141|cb|chat|Instagram|1794977777|0|1|1796512752604|2|0|a_humano|reservas|1|media|enoturismo|resuelto|32398||2250|0|diana||||huesped||ub|4|19|106|233|1796921678611|0
142|cb|chat|Instagram|1795017173|3|4|1796512752604|2|0|a_humano|eventos|1|alta|eventos|pendiente|30367||150000|0|diana||||evento||ubuubub|5|94|56|261||0
143|cb|chat|Instagram|1795033425|32|8|1796512752604|2|0|a_humano|eventos|1|alta|eventos|resuelto|30096||22000|0|luis||||evento|c|ubububububububub|5|64|96|219|1796839200000|0
144|cb|chat|Instagram|1795037664|1|2|1796512752604|2|0|a_humano|otro|1|baja|otro|resuelto|31400||0|0|diana||||otro|c|ubub|3|55|86|252|1796921719948|0
145|cb|chat|Widget or Iframe|1795047081|0|1|1796512752604|3|0|informado|reservas|0||enoturismo|||||0|||||huesped||bub|4|0|33|262||0
146|gm|correo|Correo bodega|1795098030|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|61|63||0
147|gm|correo|Correo bodega|1795102683|27519|2|1796753952762|||informado|otro|0||proveedor|||||0|||||proveedor|c|uu|0|0|82|140||0
148|cb|chat|Instagram|1795115217|0|1|1796512752604|3|0|a_humano|otro|1|media|otro|resuelto|30109||4000|0|diana||||otro||ub|2|19|62|216|1796921782702|0
149|cb|chat|Instagram|1795179376|0|1|1796512752604|4|1|informado|vinos|0||vino|||||0|||||huesped||ub|2|0|47|147||0
150|gm|correo|Correo bodega|1795192225|0|1|1796527152773|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|61|54||0
151|gm|correo|Correo bodega|1795195497|0|1|1796527152773|||fuera_de_tema|otro|0||enoturismo|||||0|||||otro|c|u|0|0|62|84||0
152|cb|chat|Widget or Iframe|1795232330|2|2|1796512752604|2|0|a_humano|restaurante|0||restaurante|||||0|||||huesped||bubub|6|0|89|206||0
153|gm|correo|Correo bodega|1795295706|2|2|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|uu|0|0|82|65||0
154|cb|chat|Instagram|1795398566|4188|7|1796512752604|2|0|a_humano|otro|1|media|otro|resuelto|25387||0|0|diana||||huesped||ubububububuub|5|31|59|207|1796921828978|0
155|gm|correo|Correo bodega|1795404380|0|1|1796573952656|||informado|otro|0||otro|||||0|||||otro|c|ub|0|0|98|157||0
156|cb|chat|Instagram|1795450400|45|3|1796512752604|2|0|fuera_de_tema|otro|0||otro|||||0|||||otro|c|ububub|3|0|64|144||0
157|gm|correo|Correo bodega|1795452457|0|1|1796573952656|||informado|otro|0||otro|||||0|||||otro|c|u|0|0|88|117||0
158|gm|correo|Correo bodega|1795516344|0|1|1796573952656|||informado|otro|0||proveedor|||||0|diana||||proveedor|c|ub|0|0|137|106||0
159|gm|correo|Correo bodega|1795623333|0|1|1796573952656|||informado|otro|0||otro|resuelto|15831||0|0||15831|Antes de la bandeja||otro|c|u|0|58|119|77|1796573224000|0
160|cb|chat|Instagram|1795625277|0|1|1796512752604|3|0|a_humano|eventos|1|media|eventos|descartado|27524||6700|0|diana|27524|Eric Maycotte||huesped||ub|2|0|38|179|1797276762650|0
161|gm|correo|Correo bodega|1795642120|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|84|88||0
162|cb|chat|Instagram|1795658179|0|1|1796512752604|2|0|fuera_de_tema|otro|0||otro|||||0|||||otro||bub|2|0|51|155||0
163|cb|chat|Instagram|1795660156|0|2|1796512752604|3|0|a_humano|eventos|1|alta|eventos|contactado|19650||45000|0|diana||||evento|t|uub|3|198|79|179||0
164|cb|chat|Instagram|1795678115|0|1|1796512752604|3|0|informado|precios|0||enoturismo|||||0|||||huesped||ub|3|0|47|147||0
165|cb|chat|Instagram|1795715805|1|3|1796512752604|2|0|a_humano|eventos|1|alta|eventos|contactado|18723||150000|0|diana||||evento|c|ububub|3|153|34|149||0
166|gm|correo|Correo bodega|1795719996|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|116|87||0
167|gm|correo|Correo bodega|1795825268|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|113|100||0
168|cb|chat|Widget or Iframe|1795879725|0|1|1796512752604|3|0|informado|eventos|0||eventos|||||0|||||huesped||bub|3|0|69|183||0
169|gm|correo|Correo bodega|1795915507|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|ub|0|0|60|124||0
170|gm|correo|Correo bodega|1795990046|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|87|131||0
171|gm|correo|Correo bodega|1796040238|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|88|105||0
172|cb|chat|Messenger|1796061221|11|7|1796512752604|3|0|a_humano|otro|1|alta|operador|contactado|2537||7000|0|diana|2537|Antes de la bandeja||operador|c|ububububububub|5|0|116|254||0
173|gm|correo|Correo bodega|1796062528|0|1|1796527152773|||informado|otro|1|alta|eventos|resuelto|8480||150000|0||8480|Antes de la bandeja||evento|c|u|0|70|200|88||0
174|gm|correo|Correo bodega|1796062959|11458|3|1796753952762|||informado|otro|1|alta|eventos|contactado|4392||236000|0|melanie|4392|Antes de la bandeja||evento|c|bbubbubb|0|160|149|229||0
175|gm|correo|Correo bodega|1796130056|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|103|110||0
176|gm|correo|Correo bodega|1796135791|0|1|1796573952656|||informado|otro|1|alta|eventos|resuelto|7458||431000|0|luis|7458|Eric Maycotte||evento|c|ubb|0|26|171|129|1796583320884|0
177|gm|correo|Correo bodega|1796159594|1210|2|1796527152773|||informado|otro|1|baja|proveedor|contactado|1210||0|0|eric|1210|Antes de la bandeja||proveedor|c|ubub|0|89|123|183||0
178|cb|chat|Widget or Iframe|1796181385|0|2|1796512752604|3|1|informado|restaurante|0||restaurante|||||0|||||huesped||bubub|3|0|101|213||0
179|gm|correo|Correo bodega|1796228644|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|78|76||0
180|gm|correo|Correo bodega|1796250849|0|1|1796573952656|||informado|otro|1|alta|operador|contactado|9652||3650|0|diana|5426|Eric Maycotte||operador|c|ubb|0|0|184|129||0
181|cb|chat|Instagram|1796315534|0|2|1796512752604|2|0|fuera_de_tema|otro|0||otro|||||0|||||otro||bubub|3|0|47|149||0
182|gm|correo|Correo bodega|1796316876|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|89|104||0
183|cb|chat|Instagram|1796403915|4|12|1796512752604|2|0|abandono|reservas|1|media|enoturismo|resuelto|2821||9500|0||2821|Antes de la bandeja||huesped|t|ubububububububububububub|6|58|128|231|1796573224000|0
184|gm|correo|Correo bodega|1796408580|0|1|1796527152773|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|69|75||0
185|cb|chat|Instagram|1796410096|12|4|1796512752604|3|1|informado|otro|0||proveedor|||||0|||||proveedor||ubububub|3|0|115|178||0
186|gm|correo|Correo bodega|1796436831|0|1|1796573952656|||informado|otro|0||proveedor|||||0|luis||||proveedor|c|u|0|0|116|97||0
187|cb|chat|API|1796511433|0|1|1796514552774|3|1|informado|horarios|0||enoturismo|||||0|||||huesped||ub|3|0|63|145||0
188|cb|chat|Widget or Iframe|1796511524|2|7|1796514552774|3|1|informado|vinos|0||vino|||||0|||||huesped||bububububububub|5|0|100|200||0
189|cb|chat|Instagram|1796604701|6|5|1796608152779|2|0|informado|otro|1|media|enoturismo|resuelto|5286||0|0|diana||||huesped||ububububub|4|24|67|233|1796921876715|0
190|gm|correo|Correo bodega|1796655423|0|1|1796656752739|||informado|otro|1|alta|operador||||7000|0|diana||||operador|c|u|0|0|177|220||0
191|gm|correo|Correo bodega|1796661295|0|1|1796663952656|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|88|165||0
192|gm|correo|Correo bodega|1796664106|0|1|1796667552548|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|102|117||0
193|gm|correo|Correo bodega|1796664742|0|1|1796667552548|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|107|103||0
194|gm|correo|Correo bodega|1796668362|0|1|1796671152776|||informado|otro|1|alta|operador||||7000|0|diana||||operador|c|u|0|0|130|260||0
195|gm|correo|Correo bodega|1796669047|0|1|1796671152776|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|67|108||0
196|gm|correo|Correo bodega|1796683766|1059|2|1796750352709|||informado|otro|1|media|mayoreo|contactado|914||8000|0|joseluis||||huesped|c|ubu|0|0|53|240||0
197|gm|correo|Correo bodega|1796712806|0|1|1796714352900|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|119|117||0
198|gm|correo|Correo bodega|1796739042|0|1|1796739552869|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|78|124||0
199|cb|chat|Messenger|1796739405|2|4|1796742252630|4|1|reservo_liga|precios|1|baja|enoturismo|resuelto|3042||700|0|diana||||huesped|t|ubububub|2|19|72|196|1796921973429|0
200|cb|chat|Instagram|1796775164|28|2|1796780052854|4|1|informado|horarios|0||enoturismo|||||0||1206|Pulso: el mismo chat siguió|100|huesped||ubub|1|0|51|206||0
201|gm|correo|Correo bodega|1796789946|0|1|1796789952683|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|86|88||0
202|gm|correo|Correo bodega|1796792797|0|1|1796793552647|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|100|92||0
203|gm|correo|Correo bodega|1796842166|0|1|1796843952761|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|92|76||0
204|gm|correo|Correo bodega|1796844409|0|1|1796847552570|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|104|101||0
205|gm|correo|Correo bodega|1796857006|0|1|1796858352770|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|117|108||0
206|gm|correo|Correo bodega|1796857973|0|1|1796858352770|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|49|98||0
207|gm|correo|Correo bodega|1796911787|0|1|1796912353001|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|90|129||0
208|gm|correo|Correo bodega|1796928641|0|2|1796930352920|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|uu|0|0|72|140||0
209|gm|correo|Correo bodega|1796941925|0|1|1796944752999|||informado|otro|1|media|otro||||0|0|diana||||otro|c|u|0|0|112|226||0
210|gm|correo|Correo bodega|1796949098|0|1|1796951952700|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|91|138||0
211|cb|chat|Widget or Iframe|1796998126|0|1|1797001452686|5|1|reservo_liga|reservas|0||enoturismo|||||0|||||huesped||bub|0|0|33|171||0
212|cb|chat|Widget or Iframe|1797002564|0|1|1797005952576|3|0|a_humano|eventos|0||eventos|||||0|||||evento||bub|2|0|25|193||0
213|gm|correo|Correo bodega|1797010764|0|1|1797020352540|||informado|otro|1|media|restaurante|contactado|4426||2200|0|diana|4426|Eric Maycotte||huesped|c|ub|0|0|115|168||0
214|cb|chat|Widget or Iframe|1797013042|0|1|1797015852767|5|1|reservo_liga|reservas|0||enoturismo|||||0|||||huesped||bub|0|0|34|161||0
215|cb|chat|Instagram|1797038963|0|1|1797041952617|3|0|a_humano|otro|1|baja|otro|resuelto|3861||0|0|diana|3861|Eric Maycotte||otro||ub|2|28|90|191|1797270633384|0
216|cb|chat|Instagram|1797041752|0|2|1797044652609|5|1|reservo_liga|horarios|0||enoturismo|||||0|||||huesped||ubub|0|0|55|187||0
217|gm|correo|Correo bodega|1797098239|0|1|1797099552564|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|65|124||0
218|cb|chat|Instagram|1797101780|0|1|1797104952622|3|1|fuera_de_tema|otro|0||otro|||||0|||||otro||bub|1|0|116|241||0
219|gm|correo|Correo bodega|1797125984|3963|4|1797365946017|||informado|otro|0||restaurante|contactado|2479||3900|0|diana|2479|Eric Maycotte||huesped|c|ubuuu|0|0|138|196||0
220|gm|correo|Correo bodega|1797177992|0|1|1797178752611|||informado|otro|1|media|enoturismo|contactado|1280||700|0|diana||||huesped|c|u|0|0|37|67||0
221|cb|chat|Instagram|1797215488|1517|4|1797310145974|4|1|informado|precios|0||vino|resuelto|914||5500|0|diana|914|Eric Maycotte||huesped||ubbububub|2|28|98|223|1797270328470|0
222|cb|chat|Widget or Iframe|1797217964|0|1|1797221052740|3|0|a_humano|eventos|0||eventos|||||0|||||evento||bub|2|0|25|186||0
223|cb|chat|Instagram|1797231170|0|1|1797234552581|4|0|abandono|otro|0||otro|||||0|||||huesped||ub|0|0|47|157||0
224|gm|correo|Correo bodega|1797240335|0|1|1797243552684|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|72|119||0
225|gm|correo|Correo bodega|1797247558|0|1|1797250752615|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|108|85||0
226|gm|correo|Correo bodega|1797252763|0|1|1797254352663|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|119|102||0
227|gm|correo|Correo bodega|1797254717|0|1|1797257952614|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|87|112||0
228|gm|correo|Correo bodega|1797255677|0|1|1797257952614|||fuera_de_tema|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|82|112||0
229|gm|correo|Correo bodega|1797263031|0|1|1797265152689|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|78|171||0
230|gm|correo|Correo bodega|1797280573|0|1|1797283152787|||fuera_de_tema|otro|0||otro|||||0|||||otro|c|u|0|0|64|86||0
231|gm|correo|Correo bodega|1797299692|0|1|1797301145999|||informado|otro|1|media|restaurante||||2150|0|diana||||huesped|c|u|0|0|137|57||0
232|gm|correo|Correo bodega|1797344951|0|1|1797347946152|||informado|otro|1|alta|mayoreo||||24000|0|joseluis||||otro|c|u|0|0|79|102||0
233|cb|chat|Messenger|1797355079|0|2|1797357846037|2|0|a_humano|otro|1|alta|otro||||700|0|diana||||huesped|c|ubub|3|0|80|247||0
234|cb|chat|Widget or Iframe|1797356771|2|3|1797359646025|5|1|reservo_liga|reservas|0||enoturismo|||||0|||||huesped||bububub|0|0|66|149||0
235|cb|chat|Widget or Iframe|1797357019|0|1|1797360546082|5|1|a_humano|reservas|0||restaurante|||||0|||||huesped|c|bub|0|0|39|98||0
236|gm|correo|Correo bodega|1797410854|0|1|1797412745988|||informado|otro|0||proveedor|||||0|||||proveedor|c|u|0|0|101|100||0
`.trim();

// Made-up people (first name, surname); the team keeps its real names, as the app shows them.
const NOMBRES = ['Lucía Herrera', 'Mark Sullivan', 'Daniela Ochoa', 'Paulina Garza', 'Rodrigo Salas', 'Jorge Estrada', 'Mónica Téllez', 'Ramón Castillo', 'Andrea Montaño', 'Hannah Brooks',
  'Carlos Benítez', 'Elena Vargas', 'Mariana Soto', 'Tom Greene', 'Óscar Rivas', 'Sofía Lima', 'Valeria Núñez', 'Emilio Robles', 'Karen Price', 'Gabriel Ortiz', 'Inés Delgado', 'Pablo Ferrer'];
const RELLENO = { pregunta: 'Pregunta de prueba sobre una visita o un evento', resumen: 'Resumen de prueba: la persona pidió información y dejó un dato de contacto.' };
const MSG = { u: 'Mensaje de prueba de la persona.', b: 'Respuesta de prueba de Dos Búhos.' };
export const filas = () => FILAS.split('\n').map((l) => { const c = l.split('|'), n = (i) => (c[i] === '' ? null : Number(c[i]));
  return { k: n(0), pre: c[1], canal: c[2], fuente: c[3], creada: n(4) * 1000, act: n(5) * 60_000, mensajes: n(6), calificada: n(7), puntaje: n(8), resuelta: n(9), resultado: c[10], tema: c[11],
    seguimiento: n(12) || 0, prioridad: c[13], area: c[14], estado: c[15], estadoEn: c[16] === '' ? null : n(16) * 60_000, tipo: c[17], valor: n(18), valorFijo: n(19) || 0, asignado: c[20],
    rutaEn: c[21] === '' ? null : n(21) * 60_000, rutaPor: c[22], unida: n(23), quien: c[24], contacto: c[25], roles: c[26], problemas: n(27), atendida: n(31), intentos: n(32) || 0 }; });
// Chatbase gives Instagram chats ids with an "@" in them (9 in the real data): so do these, to keep that case tested.
const idDe = (f) => (f.pre === 'gm' ? `gm:${(0x19a0000 + f.k).toString(16)}` : f.fuente === 'Instagram' ? `cb:prueba${f.k}@ig` : `cb:prueba${f.k}`);

/** A database of the test's own with the real conversations in it; `ahora` sets when chat and email were last read. */
export function envConv(ahora = Date.parse('2026-12-16T14:30:00Z')) {
  const { d1, db } = propia(), F = filas(), porK = new Map(F.map((f) => [f.k, f]));
  const ins = db.prepare(`INSERT INTO conversaciones (id, canal, fuente, creada, actualizada, mensajes, transcripcion, contacto, firma, calificada, intentos, puntaje, resuelta, resultado, tema, pregunta, resumen,
    problemas, seguimiento, motivo, atendida, nombre, quien, prioridad, area, estado, nota, atiende, estado_en, tipo, valor, valor_base, valor_fijo, asignado, ruta_en, ruta_por, unida_a)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const f of F) { const nombre = f.canal === 'correo' && f.resultado === 'fuera_de_tema' ? '' : NOMBRES[f.k % NOMBRES.length];
    const contacto = f.contacto === 't' ? `+52 415 555 ${String(1000 + f.k).slice(-4)}` : f.contacto === 'c' ? `persona${f.k}@ejemplo.com` : '';
    ins.run(idDe(f), f.canal, f.fuente, f.creada, f.creada + f.act, f.mensajes || f.roles.length, JSON.stringify([...f.roles].map((r) => ({ r, t: MSG[r] || MSG.b }))), contacto, `f${f.k}`,
      f.calificada, f.intentos, f.puntaje, f.resuelta, f.resultado, f.tema, RELLENO.pregunta, RELLENO.resumen, JSON.stringify(Array.from({ length: f.problemas || 0 }, () => ({ tipo: 'no_sabia', cita: 'Cita de prueba', arreglo: 'Arreglo de prueba' }))),
      f.seguimiento, '', f.atendida, nombre, f.quien, f.prioridad, f.area, f.estado, f.estado ? 'Nota de prueba' : '', '', f.estadoEn == null ? null : f.creada + f.estadoEn, f.tipo,
      f.valor, '', f.valorFijo, f.asignado, f.rutaEn == null ? null : f.creada + f.rutaEn, f.rutaPor || '', f.unida ? idDe(porK.get(f.unida)) : '');
    if (f.estado && f.estadoEn != null) db.prepare('INSERT INTO conv_historial (conv, estado, nota, quien, en) VALUES (?,?,?,?,?)').run(idDe(f), f.estado, 'Nota de prueba', 'Prueba Uno', f.creada + f.estadoEn); }
  db.prepare("INSERT OR REPLACE INTO conv_sync (canal, historia, last_run_at, last_ok_at) VALUES ('chat', 1, ?, ?)").run(ahora - 12 * 60_000, ahora - 12 * 60_000);
  db.prepare("INSERT OR REPLACE INTO cuentas_correo (buzon, token, conectada, ultima) VALUES ('bodega.dosbuhos@gmail.com', '', ?, ?)").run(ahora - 30 * 86_400_000, ahora - 8 * 60_000);
  return { DB: d1, db };
}
/** What GET /api/conversaciones?dias= answers for the real conversations at `ahora`, as `yo`. */
export async function conversacionesReales(dias, ahora, yo = { nombre: 'Prueba Uno', rol: 'admin', ventas: true, gerencia: true, admin: true }, env = envConv(ahora)) {
  // the follow-up lists' links, shaped as the Worker sends them (people for managers only; every team; the teams)
  const liga = (k) => `https://reservaciones.example/s/${k}`;
  return { ...(await reporte(env, dias, ahora)), yo, hoy: new Date(ahora - 6 * 3600_000).toISOString().slice(0, 10), equipos: EQUIPOS,
    ligasEq: Object.fromEntries(Object.keys(EQUIPOS).map((k) => [k, liga(`eq-${k}`)])),
    ligasP: yo.gerencia ? Object.fromEntries(Object.keys(EQUIPO).filter((k) => k !== 'eric').map((k) => [k, liga(k)])) : {} };
}
export const detalleReal = (env, id) => detalle(env, id);
