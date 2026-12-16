// The real reviews, as the pages need them and without what would tell who wrote them (ventas-reales.mjs does the same
// for sales). Read from the app's database on 16 Dec 2026 with one query (business facts only): each review's date,
// stars, the lengths of its text, reply and draft, the language, the tone, the themes with their tone, the staff named
// (the team's own first names, as Claude read them), the origin only where the review says it, the occasion, the group,
// the priority, the handling (the team member or "Google") and when. No author and no text: authors are made up and
// every text is filler of the same length. 244 reviews in Spanish had lost their text to the bug fixed on 16 Dec (they
// keep their themes); they are given filler text, as the fixed sync gives them their own back.
// resenasReales(rango, ahora) answers as GET /api/resenas would: the rows go into Node's SQLite with the app's own
// migrations and through the Worker's own reporte().
import { reporte } from '../../src/resenas.js';
import { propia } from '../../test/d1.js';

// fecha(s)|exacta|estrellas|texto|respuesta|respuesta-fecha(min)|idioma|tono|temas|personal|origen|pais|ocasion|grupo|prioridad|borrador|estado|por|en(min)|nota|autor(0 ninguno, 1 Visitante N, 2 nombre)|largo autor|largo info
const FILAS = `1797184899|1|5|0|0|||pos|||||||baja|0||||0|2|9|0
1796919388|1|5|0|9|412||pos||||||||9|respondida|Eric Maycotte|412|0|2|15|0
1796870571|1|5|0|16|1226||pos||||||||16|respondida|Eric Maycotte|1226|0|2|11|0
1796565299|1|5|0|58|6314||pos||||||||58|respondida|Eric Maycotte|6314|0|2|12|0
1796336306|1|5|0|147|2879|es|pos|servicio:pos,comida:pos,vino:pos,lugar:pos|Jessica:pos|||despedida|||0|respondida|Google|2919|0|2|23|0
1796018216|1|5|0|108|8181|es|pos|lugar:pos|||||||0|respondida|Google|8220|0|2|13|0
1795931591|1|4|0|75|9625||pos||||||||0|respondida|Google|9664|0|2|13|0
1795908695|1|5|0|103|10007|es|pos|servicio:pos,comida:pos,ambiente:pos|Andrea:pos||||||0|respondida|Google|10046|0|2|16|0
1795908692|1|5|0|49|10007||pos||||||||0|respondida|Google|10046|0|2|14|0
1795759360|1|5|0|86|12496|es|pos|visita:pos|||||||0|respondida|Google|12535|0|2|25|0
1795726505|1|5|143|124|13043|en|pos|comida:pos,vino:pos|Michael:pos||||||0|respondida|Google|13082|0|2|11|0
1795467076|1|5|0|60|17367||pos||||||||0|respondida|Google|17406|0|2|14|0
1795375729|1|5|0|195|18890|es|mix|lugar:pos,precio:neg,instalaciones:neg|||||||0|respondida|Google|18929|0|2|30|0
1795371467|1|5|0|65|18961|es|pos|comida:pos,vino:pos|||||||0|respondida|Google|19000|0|2|10|0
1795122953|1|5|134|98|23103|en|pos|visita:pos,servicio:pos,comida:pos,ambiente:pos|Deana:pos,Marcos:pos||||||0|respondida|Google|23141|0|2|9|0
1795122408|1|5|0|63|23112|es|pos|servicio:pos|Fernando:pos,Diana:pos||||||0|respondida|Google|23151|0|2|14|0
1795060597|1|5|58|120|24142|en|pos|comida:pos,servicio:pos|||||||0|respondida|Google|24181|0|2|21|0
1794780295|1|4|0|150|28814|es|mix|espera:neg|||||||0|respondida|Google|28852|0|2|10|0
1794696221|1|5|0|83|30215|es|pos|servicio:pos,visita:pos|Diana:pos,Fer:pos||||||0|respondida|Google|30254|0|2|24|0
1794274289|1|3|0|598|1137|es|mix|lugar:pos,vino:pos,visita:neg|||||||0|respondida|Google|7226|0|2|17|0
1794274213|1|5|0|495|1136|es|mix|lugar:pos,servicio:pos,organizacion:neg|||||||0|respondida|Google|7227|0|2|10|0
1794021862|1|5|0|31|120|es|pos|lugar:pos|||||||0|respondida|Google|1353|0|2|12|0
1793665551|1|5|160|83|47393|en|pos|servicio:pos,comida:pos,vino:pos,lugar:pos|||||||0|respondida|Google|47431|0|2|27|0
1793571068|1|1|0|977|1197|es|neg|lugar:pos,comida:pos,vino:neg,servicio:neg|||||||0|respondida|Google|5410|0|2|8|0
1793388699|1|5|526|303|4244|en|pos|vino:pos,lugar:pos,organizacion:pos,comida:pos||||paseo|||0|respondida|Google|8450|0|2|12|0
1793022331|1|5|0|206|10352|es|pos|ambiente:pos,comida:pos|||||||0|respondida|Google|14556|0|2|20|0
1792595648|1|5|0|116|17464||pos||||||||0|respondida|Google|21667|0|2|13|0
1791905512|1|5|0|125|28967||pos||||||||0|respondida|Google|33169|0|2|15|0
1791812596|1|4|0|364|30592|es|mix|lugar:pos,comida:pos,servicio:pos,precio:neg|||||||0|respondida|Google|34718|0|2|11|0
1790648649|1|2|0|1008|1016|es|mix|lugar:pos,ambiente:pos,comida:neg,precio:neg|||||||0|respondida|Google|10341|0|2|13|0
1790636740|1|5|0|189|50112|es|pos|vino:pos,servicio:pos,comida:pos|||||||0|respondida|Google|54316|0|2|15|0
1790576560|1|5|0|273|51115|es|pos|visita:pos,vino:pos,ambiente:pos|||||||0|respondida|Google|55319|0|2|17|0
1790570826|1|5|0|108|51212||pos||||||||0|respondida|Google|55414|0|2|13|0
1790202657|1|5|0|120|57348||pos||||||||0|respondida|Google|61550|0|2|5|0
1790200986|1|5|0|125|57376||pos||||||||0|respondida|Google|61578|0|2|21|0
1789867623|1|5|82|213|62931|en|pos|visita:pos,servicio:pos|||||||0|respondida|Google|67134|0|2|9|0
1788751484|1|5|752|286|81533|en|pos|lugar:pos,ambiente:pos,comida:pos,vino:pos,servicio:pos|Michael:pos||||||0|respondida|Google|85737|0|2|13|0
1788559444|1|5|0|221|84735|es|pos|vino:pos,servicio:pos,comida:pos|||||||0|respondida|Google|88937|0|2|16|0
1788462902|1|5|84|192|86345|en|pos|comida:pos,vino:pos,servicio:pos,lugar:pos|||||||0|respondida|Google|90546|0|2|11|0
1788293128|1|2|0|700|1238|es|neg|lugar:pos,servicio:neg,espera:neg,comida:neg,organizacion:neg|||||||0|respondida|Google|5824|0|2|16|0
1788127115|1|5|0|161|91942|pt|pos|ambiente:pos,vino:pos,lugar:pos|||||||0|respondida|Google|96143|0|2|15|0
1788121142|1|5|0|254|92041|es|pos|visita:pos,servicio:pos,ambiente:pos|Diana:pos,Fernando:pos||||||0|respondida|Google|96242|0|2|9|0
1788119201|1|5|0|163|92074|es|pos|vino:pos,ambiente:pos,servicio:pos|||||||0|respondida|Google|96275|0|2|27|0
1787528830|1|5|0|140|101914||pos||||||||0|respondida|Google|106114|0|2|11|0
1787513638|1|5|0|163|102167|es|pos|lugar:pos,vino:pos|||||||0|respondida|Google|106367|0|2|11|0
1787441200|1|5|0|225|103374|es|pos|lugar:pos,comida:pos,vino:pos,servicio:pos|Fernando:pos||||||0|respondida|Google|107575|0|2|16|0
1787441193|1|5|0|301|103450|es|pos|lugar:pos,comida:pos,vino:pos,servicio:pos|Fernando:pos||||||0|respondida|Google|107575|0|2|14|0
1787437699|1|4|0|491|103508|es|mix|lugar:pos,visita:pos,ambiente:pos,vino:pos,servicio:neg,espera:neg|Diana:pos,Marcos:neg,Fernando:pos||||||0|respondida|Google|107633|0|2|14|0
1787362015|1|5|0|364|104770|es|pos|lugar:pos,vino:pos,visita:neg|||||||0|respondida|Google|108894|0|2|12|0
1787188155|1|5|0|211|107592|es|pos|servicio:pos,comida:pos,lugar:pos|||||||0|respondida|Google|111792|0|2|29|0
1787149296|1|5|0|179|108240|es|pos|lugar:pos,comida:pos,ambiente:pos|||||||0|respondida|Google|112440|0|2|25|0
1787148971|1|5|0|102|108246||pos||||||||0|respondida|Google|112445|0|2|5|0
1787067647|1|4|0|710|1334|es|pos|lugar:pos|||||||0|respondida|Google|26249|0|2|10|0
1786999474|1|5|0|227|110738|es|pos|lugar:pos,eventos:pos|||||||0|respondida|Google|114937|0|2|12|0
1786929852|1|3|0|522|1200|es|mix|comida:neg,precio:neg,lugar:pos,instalaciones:neg|||||||0|respondida|Google|28545|0|2|13|0
1786913596|1|5|326|260|112169|en|pos|comida:pos,vino:pos,servicio:pos||La Paz|||||0|respondida|Google|116368|0|2|17|0
1786909202|1|5|0|260|112243|es|pos|visita:pos|Luis:pos||||||0|respondida|Google|116441|0|2|13|0
1786842807|1|5|1349|508|113423|en|pos|ambiente:pos,instalaciones:pos,comida:pos,vino:pos,visita:pos,servicio:pos,lugar:pos|||||ninos||0|respondida|Google|117548|0|2|14|0
1786840518|1|4|0|97|113388||pos||||||||0|respondida|Google|117586|0|2|22|0
1786836773|1|5|146|146|75|en|pos|lugar:pos,ambiente:pos,comida:pos,vino:pos,servicio:pos|Andrea:pos||||||0|respondida|Google|30096|0|2|10|0
1786836210|1|5|0|192|113459|es|pos|comida:pos,servicio:pos,lugar:pos|Andrea:pos||||||0|respondida|Google|117658|0|2|21|0
1786297036|1|5|0|127|122446||pos||||||||0|respondida|Google|126644|0|2|20|0
1786248449|1|1|0|1185|1255|es|neg|precio:neg,visita:neg,servicio:neg,comida:neg,vino:neg|||||||0|respondida|Google|39902|0|2|16|0
1786233641|1|5|0|192|123502|es|pos|lugar:pos,vino:pos,comida:pos|||||||0|respondida|Google|127701|0|2|14|0
1786223680|1|5|0|172|123669|es|pos||Fernando:pos||||||0|respondida|Google|127867|0|2|16|0
1786222999|1|1|0|2397|3975|es|neg|vino:neg,comida:neg,visita:neg,servicio:neg,organizacion:neg,precio:neg|||||||0|respondida|Google|40326|0|2|18|0
1785969462|1|5|0|115|127906||pos||||||||0|respondida|Google|132104|0|2|9|0
1785962283|1|5|0|159|128026|es|pos||||||||0|respondida|Google|132223|0|2|20|0
1785871199|1|4|0|172|129544|es|pos|lugar:pos,servicio:pos|||||||0|respondida|Google|133741|0|2|17|0
1785812185|1|3|0|742|5181|es|mix|comida:pos,espera:neg,servicio:neg,organizacion:neg,instalaciones:neg|||||||0|respondida|Google|47173|0|2|15|0
1785696675|1|4|0|118|132453||pos||||||||0|respondida|Google|136650|0|2|14|0
1785682722|1|5|53|168|132686|en|pos|comida:pos,vino:pos,servicio:pos|||||||0|respondida|Google|136883|0|2|6|0
1785270624|1|5|0|200|139554|es|pos|lugar:pos,servicio:pos,vino:pos|Diana:pos,Marcos:pos||||||0|respondida|Google|143751|0|2|13|0
1784837427|1|5|907|358|146774|en|pos|lugar:pos,comida:pos,servicio:pos,visita:pos,vino:pos,eventos:pos|Marcos:pos,Ángel Daniel:pos|||aniversario|familia||0|respondida|Google|150971|0|2|8|0
1784576606|1|3|0|283|151194||mix||||||||0|respondida|Google|155318|0|2|14|0
1784498968|1|4|0|181|152416|es|pos|ambiente:pos,vino:pos|||||||0|respondida|Google|156612|0|2|19|0
1784347734|1|5|244|226|154936|en|pos|lugar:pos,servicio:pos,ambiente:pos|Fernando:pos||||||0|respondida|Google|159132|0|2|12|0
1784315562|1|5|0|307|155473|es|pos|visita:pos,lugar:pos,ambiente:pos,servicio:pos,comida:pos,vino:pos|Ángel Daniel:pos||||pareja||0|respondida|Google|159669|0|2|9|0
1783995775|1|5|510|288|160802|en|pos|comida:pos,lugar:pos,servicio:pos,visita:pos,vino:pos|||||solo||0|respondida|Google|164998|0|2|14|0
1783654459|1|5|0|128|166491||pos||||||||0|respondida|Google|170687|0|2|12|0
1782683291|1|5|0|164|182678|es|pos|vino:pos,servicio:pos,lugar:pos|||||||0|respondida|Google|186873|0|2|22|0
1782681942|1|5|0|250|182700|es|pos|vino:pos,visita:pos,servicio:pos,comida:pos|Ángel Daniel:pos||||||0|respondida|Google|186896|0|2|18|0
1782680130|1|5|0|210|182731|es|pos|vino:pos,lugar:pos,servicio:pos,visita:pos|Ángel Daniel:pos||||||0|respondida|Google|186926|0|2|14|0
1782666971|1|5|113|178|182950|en|pos|lugar:pos,comida:pos|||||||0|respondida|Google|187145|0|2|13|0
1782606786|1|5|0|157|183953|es|pos|comida:pos|||||||0|respondida|Google|188148|0|2|17|0
1782606758|1|5|0|181|183954|es|pos|servicio:pos,comida:pos,lugar:pos,ambiente:pos|||||||0|respondida|Google|188149|0|2|26|0
1782600684|1|5|0|153|184055|es|pos|comida:pos,ambiente:pos|||||||0|respondida|Google|188250|0|2|15|0
1782600440|1|5|0|161|184059|es|pos|comida:pos|||||||0|respondida|Google|188254|0|2|15|0
1782600371|1|5|0|127|184061||pos||||||||0|respondida|Google|188255|0|2|11|0
1782600345|1|5|0|135|184062|es|pos|comida:pos,lugar:pos|||||||0|respondida|Google|188256|0|2|14|0
1782600316|1|5|0|166|184062|es|pos|lugar:pos,comida:pos|||||||0|respondida|Google|188256|0|2|11|0
1782600081|1|5|0|179|184066|es|pos|lugar:pos,comida:pos,vino:pos,servicio:pos|||||||0|respondida|Google|188260|0|2|27|0
1782599897|1|5|0|181|184070|es|pos|lugar:pos,comida:pos,vino:pos|||||familia||0|respondida|Google|188263|0|2|14|0
1782591056|1|5|0|192|184217|es|pos|lugar:pos,comida:pos,vino:pos|||||||0|respondida|Google|188410|0|2|20|0
1782590558|1|5|0|275|184226|es|pos|comida:pos,vino:pos,ambiente:pos,servicio:pos|||||||0|respondida|Google|188419|0|2|26|0
1782431390|1|5|0|146|186878|es|pos|servicio:pos|Fernando:pos||||||0|respondida|Google|191071|0|2|15|0
1782228412|1|5|0|136|190261|es|pos|lugar:pos,servicio:pos|||||||0|respondida|Google|194454|0|2|33|0
1781980977|1|5|263|258|194386|en|pos|lugar:pos,visita:pos,vino:pos|Diana:pos||||||0|respondida|Google|198578|0|2|11|0
1781978320|1|5|0|317|194430|es|pos|lugar:pos,ambiente:pos,vino:pos,comida:pos,servicio:pos|Fernando:pos|Querétaro|México|paseo|amigos||0|respondida|Google|198623|0|2|17|0
1781916816|1|5|0|254|195455|es|pos|servicio:pos,comida:pos,vino:pos|Fernando:pos,Brenda:pos||||||0|respondida|Google|199648|0|2|11|0
1781914831|1|5|0|179|195488|es|pos|servicio:pos,comida:pos|Fernando:pos||||||0|respondida|Google|199681|0|2|15|0
1781735923|1|5|0|266|198471|es|pos|lugar:pos,visita:pos,servicio:pos|Ángel Daniel:pos,Fernando:pos|||cumpleanos|||0|respondida|Google|202663|0|2|26|0
1781390907|1|5|0|180|204221|es|pos|comida:pos,vino:pos,lugar:pos,servicio:pos|||||||0|respondida|Google|208413|0|2|15|0
1781386725|1|5|0|174|204291|es|pos|servicio:pos,comida:pos|||||||0|respondida|Google|208483|0|2|13|0
1781276932|1|5|0|165|206121|es|pos|visita:pos|||||||0|respondida|Google|210312|0|2|12|0
1780885951|1|4|0|146|212637||pos||||||||0|respondida|Google|216829|0|2|7|0
1780875564|1|5|0|114|212811||pos||||||||0|respondida|Google|217002|0|2|18|0
1780875248|1|5|0|116|212816||pos||||||||0|respondida|Google|217007|0|2|13|0
1780875105|1|5|0|106|212818||pos||||||||0|respondida|Google|217010|0|2|18|0
1780874968|1|5|0|196|212821|es|pos|lugar:pos,eventos:pos,comida:pos||||celebracion|||0|respondida|Google|217012|0|2|14|0
1780863765|1|5|92|176|213008|en|pos|servicio:pos|||||||0|respondida|Google|217199|0|2|15|0
1780792060|1|5|0|241|214203|es|pos|servicio:pos,comida:pos,vino:pos,visita:pos|Fernando:pos||||amigos||0|respondida|Google|218394|0|2|16|0
1780791560|1|5|0|118|214212|es|pos||||||||0|respondida|Google|218402|0|2|12|0
1780785151|1|5|64|184|214319|en|pos|comida:pos,vino:pos,servicio:pos|||||||0|respondida|Google|218509|0|2|15|0
1780780034|1|5|0|179|214404|es|pos|servicio:pos,vino:pos,comida:pos|||||||0|respondida|Google|218594|0|2|15|0
1780779754|1|5|0|176|214409|es|pos|comida:pos,servicio:pos|||||||0|respondida|Google|218599|0|2|18|0
1780472391|1|5|0|113|219532||pos||||||||0|respondida|Google|223721|0|2|14|0
1780271462|1|5|0|182|222881|es|pos|vino:pos,comida:pos,servicio:pos,lugar:pos|Fernando:pos||||||0|respondida|Google|227070|0|2|11|0
1780262774|1|5|0|175|223026|es|pos|precio:pos,visita:pos|||||||0|respondida|Google|227215|0|2|18|0
1780261498|1|5|0|260|223112|es|pos|servicio:pos,comida:neg|Andrea:pos||||||0|respondida|Google|227236|0|2|14|0
1780096959|1|5|0|187|225790|es|pos|servicio:pos,lugar:pos,vino:pos,comida:pos|||||||0|respondida|Google|229979|0|2|25|0
1780096941|1|5|0|209|225790|es|pos|comida:pos,lugar:pos,servicio:pos|Fernando:pos||||||0|respondida|Google|229979|0|2|10|0
1780096906|1|5|0|160|225791|es|pos|servicio:pos,comida:pos,lugar:pos|||||||0|respondida|Google|229980|0|2|14|0
1780096894|1|5|0|194|225793|es|pos|comida:pos,lugar:pos,ambiente:pos|||||||0|respondida|Google|229980|0|2|3|0
1780096880|1|4|131|301|225856|en|pos|comida:pos,precio:neg,vino:pos,servicio:pos|||||||0|respondida|Google|229980|0|2|20|0
1780096845|1|5|0|158|225794|es|pos|servicio:pos,comida:pos|||||||0|respondida|Google|229981|0|2|25|0
1779579024|1|5|0|205|234424|es|pos|comida:pos,ambiente:pos|||||||0|respondida|Google|238611|0|2|24|0
1779234207|1|5|349|215|240171|en|pos|lugar:pos,visita:pos,comida:pos,servicio:pos|Ángel Daniel:pos||||pareja||0|respondida|Google|244358|0|2|15|0
1779059893|1|5|0|112|243077||pos||||||||0|respondida|Google|247263|0|2|14|0
1778592507|1|5|0|108|250867||pos||||||||0|respondida|Google|255053|0|2|12|0
1778558220|1|1|0|610|10755|es|neg|ambiente:neg,servicio:neg,lugar:pos,vino:pos|||||||0|respondida|Google|36744|0|2|10|0
1778539365|1|5|197|270|251753|en|pos|ambiente:pos,vino:pos,comida:pos,servicio:pos||||celebracion|||0|respondida|Google|255939|0|2|14|0
1778256521|1|5|0|107|256467||pos||||||||0|respondida|Google|260653|0|2|20|0
1778180276|1|5|207|237|257738|en|pos|ambiente:pos,vino:pos,organizacion:pos|||||||0|respondida|Google|261923|0|2|2|0
1778130216|1|5|0|165|258573|es|pos|ambiente:pos|||||||0|respondida|Google|262758|0|2|11|0
1778129719|1|5|0|192|258581|es|pos|visita:pos,vino:pos|||||||0|respondida|Google|262766|0|2|15|0
1777833169|1|5|0|186|263524|es|pos|lugar:pos,ambiente:pos,vino:pos|||||||0|respondida|Google|267709|0|2|14|0
1777760309|1|5|272|260|264738|en|pos|lugar:pos,comida:pos,vino:pos|||||||0|respondida|Google|268923|0|2|19|0
1777671195|1|5|0|230|266224|es|pos|visita:pos,servicio:pos,comida:pos,vino:pos|Andrea:pos,Diana:pos||||||0|respondida|Google|270408|0|2|13|0
1777663852|1|5|0|169|266346|es|pos|vino:pos|||||||0|respondida|Google|270530|0|2|15|0
1777663802|1|5|0|151|266347|es|pos||||||amigos||0|respondida|Google|270531|0|2|23|0
1777663756|1|5|0|158|266348|es|pos||||||familia||0|respondida|Google|270532|0|2|12|0
1777580161|1|5|859|331|267742|en|pos|espera:pos,visita:pos,lugar:pos,comida:pos,ambiente:pos,servicio:pos,instalaciones:pos|||||pareja||0|respondida|Google|271925|0|2|12|0
1777487372|1|4|0|802|317|es|mix|servicio:neg,comida:pos,vino:pos,visita:pos,instalaciones:neg,espera:neg,organizacion:neg|Diana:pos|Colombia|Colombia|cumpleanos|pareja||0|respondida|Google|10816|0|2|28|0
1777333687|1|5|0|82|2879|es|pos|vino:pos,visita:pos|||||||0|respondida|Google|13377|0|2|13|0
1776904447|1|5|615|447|10033|en|pos|ambiente:pos,comida:pos,servicio:pos,vino:pos|||||||0|respondida|Google|20531|0|2|3|0
1776835928|1|5|0|524|11176|es|pos|ambiente:pos,vino:pos,visita:pos,servicio:pos,comida:pos,lugar:pos|||||||0|respondida|Google|21673|0|2|18|0
1776788572|1|5|0|408|11966|es|pos|visita:pos,comida:pos,vino:pos|||||||0|respondida|Google|22462|0|2|13|0
1776784868|1|5|0|203|280997|es|pos|lugar:pos,comida:pos,vino:pos|||||||0|respondida|Google|285180|0|2|15|0
1776781959|1|5|0|258|281045|es|pos|comida:pos,servicio:pos,vino:pos,lugar:pos|||||||0|respondida|Google|285229|0|2|15|0
1776750841|1|5|0|186|281564|es|pos|lugar:pos,vino:pos,servicio:pos|||||||0|respondida|Google|285747|0|2|8|0
1776735756|1|4|0|108|281816||pos||||||||0|respondida|Google|285999|0|2|13|0
1776638007|1|1|0|292|283504||neg||||||||0|respondida|Google|287628|0|2|17|0
1776636799|1|1|0|366|283525|es|neg|precio:neg,comida:neg,organizacion:neg|||||familia||0|respondida|Google|287648|0|2|13|0
1776293196|1|5|298|228|289192|en|pos|lugar:pos,comida:pos,vino:pos,servicio:pos,ambiente:pos|Michael:pos|||paseo|||0|respondida|Google|293375|0|2|13|0
1776278484|1|2|479|908|1232|en|neg|precio:neg,visita:neg,vino:neg,comida:neg,instalaciones:neg,organizacion:neg|||||pareja||0|respondida|Google|30964|0|2|11|0
1775831078|1|5|0|127|296894|es|pos||||||||0|respondida|Google|301077|0|2|25|0
1775671932|1|4|0|305|299606|es|mix|lugar:pos,espera:neg,vino:neg|||||||0|respondida|Google|303729|0|2|25|0
1775665481|1|5|0|110|299654||pos||||||||0|respondida|Google|303837|0|2|7|0
1775597880|1|5|0|155|300781|es|pos|lugar:pos,servicio:pos|||||||0|respondida|Google|304963|0|2|14|0
1775482436|1|5|393|260|302705|en|pos|lugar:pos,visita:pos,vino:pos,comida:pos|||||||0|respondida|Google|306887|0|2|15|0
1775435658|1|5|422|273|303485|en|pos|comida:pos,vino:pos,servicio:pos,ambiente:pos,lugar:pos|||||||0|respondida|Google|307667|0|2|11|0
1775260776|1|5|0|138|306400|es|pos|lugar:pos,vino:pos,comida:pos|||||||0|respondida|Google|310582|0|2|7|0
1775168968|1|4|0|104|307930||pos||||||||0|respondida|Google|312112|0|2|15|0
1774750219|1|3|203|274|1118|en|mix|lugar:pos,organizacion:neg,comida:neg,espera:neg|||||||0|respondida|Google|12659|0|2|12|0
1774748045|1|4|0|272|1157|es|pos|lugar:pos,comida:pos,ambiente:pos,servicio:pos|||||||0|respondida|Google|12695|0|2|13|0
1774306556|1|1|0|432|901|es|neg|lugar:neg,comida:pos,servicio:pos,organizacion:neg|||||||0|respondida|Google|20053|0|2|9|0
1772755755|1|5|374|313|348209|en|pos|visita:pos,vino:pos,comida:pos,lugar:pos,precio:pos||San Miguel de Allende|México||||0|respondida|Google|352332|0|2|5|0
1772324131|1|5|520|271|355345|en|pos|eventos:pos,servicio:pos,lugar:pos,ambiente:pos,comida:pos,vino:pos|Luis:pos|San Miguel de Allende|México|celebracion|grupo||0|respondida|Google|359526|0|2|14|0
1771437377|1|5|0|322|370124|es|pos|ambiente:pos,vino:pos,servicio:pos,visita:pos|Ángel Daniel:pos|||celebracion|pareja||0|respondida|Google|374305|0|2|24|0
1770654836|1|1|0|1703|175|es|neg|servicio:neg,comida:neg,vino:neg,lugar:pos,organizacion:neg|||||grupo||0|respondida|Google|37139|0|2|26|0
1770055627|1|5|206|214|393154|en|pos|visita:pos,vino:pos,lugar:pos|||||||0|respondida|Google|397334|0|2|13|0
1769386995|1|5|0|264|404297|es|pos|servicio:pos,comida:pos,lugar:pos|||||||0|respondida|Google|408478|0|2|25|0
1767814194|1|5|0|110|430511|es|pos||||||||0|respondida|Google|434691|0|2|20|0
1767294234|1|5|320|300|439235|en|pos|visita:pos,vino:pos,lugar:pos,organizacion:neg|||||||0|respondida|Google|443357|0|2|14|0
1767043621|1|2|0|1467|1996|es|neg|servicio:neg,espera:neg,visita:neg,organizacion:neg,vino:neg,comida:neg,lugar:pos|mesero (sin nombre):pos||||||0|respondida|Google|9774|0|2|13|0
1767027522|1|5|397|84|2265|en|pos|servicio:pos,comida:pos,vino:pos,lugar:pos,organizacion:pos|||||||0|respondida|Google|10043|0|2|11|0
1766956439|1|5|0|266|444807|es|pos|servicio:pos,organizacion:pos,vino:pos,ambiente:pos|||||||0|respondida|Google|448987|0|2|31|0
1766939801|1|1|0|819|3734|es|neg|servicio:neg,precio:neg,lugar:neg|||||||0|respondida|Google|11505|0|2|37|0
1766347226|1|5|145|214|454961|en|pos|vino:pos,lugar:pos|||||||0|respondida|Google|459141|0|2|15|0
1764898421|1|5|0|226|479108|es|pos|comida:pos,vino:pos,lugar:pos,ambiente:pos|||||||0|respondida|Google|483288|0|2|30|0
1762488350|1|4|0|332|519333|es|mix|lugar:pos,comida:pos,servicio:pos,vino:neg|||||||0|respondida|Google|523455|0|2|14|0
1761671610|1|5|532|282|532888|en|pos|ambiente:pos,comida:pos,servicio:pos,vino:pos|||||||0|respondida|Google|537068|0|2|12|0
1759937663|1|4|0|317|561845|es|mix|lugar:pos,ambiente:pos,precio:pos,comida:pos,servicio:pos,vino:neg|||||||0|respondida|Google|565967|0|2|12|0
1759607302|1|5|403|221|567294|en|pos|lugar:pos,comida:pos,vino:pos|||||||0|respondida|Google|571473|0|2|48|0
1759081337|1|1|150|1275|2987|en|neg|organizacion:neg|||||ninos||0|respondida|Google|98415|0|2|12|0
1758651325|1|5|176|234|583227|en|pos|visita:pos,comida:pos,servicio:pos,lugar:pos|||||||0|respondida|Google|587406|0|2|14|0
1757377791|1|4|0|115|604452||pos||||||||0|respondida|Google|608631|0|2|14|0
1756530851|1|5|0|328|618625|es|pos|ambiente:pos,vino:pos,comida:pos,servicio:pos,lugar:pos,organizacion:pos|||||||0|respondida|Google|622747|0|2|7|0
1755533179|1|5|126|239|635196|en|pos|eventos:pos,servicio:pos,lugar:pos||||despedida|amigos||0|respondida|Google|639375|0|2|3|0
1755301274|1|5|0|236|639061|es|pos|vino:pos,ambiente:pos,precio:pos,instalaciones:pos|||||||0|respondida|Google|643240|0|2|12|0
1755294343|1|5|1260|320|639177|en|pos|visita:pos,comida:pos,vino:pos,lugar:pos|||||||0|respondida|Google|643356|0|2|18|0
1754163529|1|5|0|120|658024||pos||||||||0|respondida|Google|662203|0|2|12|0
1754025612|1|5|0|266|660380|es|pos|precio:pos,vino:pos,servicio:pos,espera:neg|||||||0|respondida|Google|664501|0|2|14|0
1753565393|1|5|68|41|383|en|pos|comida:pos,vino:pos,ambiente:pos,servicio:pos|||||||0|respondida|Google|190347|0|2|9|0
1752964673|1|5|254|236|678005|en|pos|servicio:pos,comida:pos,vino:pos|||||||0|respondida|Google|682183|0|2|12|0
1752957676|1|5|0|115|678122||pos||||||||0|respondida|Google|682300|0|2|16|0
1752452969|1|5|0|148|686534|es|pos|servicio:pos,vino:pos|||||||0|respondida|Google|690712|0|2|8|0
1751586331|1|5|0|123|700978||pos||||||||0|respondida|Google|705156|0|2|28|0
1749936685|1|5|309|251|728472|en|pos|lugar:pos,vino:pos,visita:pos|Diana:pos||||||0|respondida|Google|732650|0|2|3|0
1749006742|1|5|0|118|743972||pos||||||||0|respondida|Google|748149|0|2|12|0
1748746316|1|5|0|111|748312||pos||||||||0|respondida|Google|752489|0|2|32|0
1748205639|1|5|0|169|757323|es|pos|servicio:pos,instalaciones:pos,visita:pos||||paseo|||0|respondida|Google|761501|0|2|14|0
1746331809|1|5|0|184|788554|es|pos|comida:pos,vino:pos,visita:pos|Diana:pos||||||0|respondida|Google|792731|0|2|14|0
1745209669|1|1|0|324|2056||neg||||||||0|respondida|Google|329609|0|2|13|0
1745184284|1|5|1700|493|862663|en|pos|visita:pos,vino:pos,comida:pos,lugar:pos,servicio:pos,organizacion:neg||||paseo|pareja||0|respondida|Eric Maycotte|862663|0|2|9|0
1745114728|1|4|0|113|808839||pos||||||||0|respondida|Google|813016|0|2|14|0
1744469787|1|5|179|215|819588|en|pos|servicio:pos,vino:pos|Ángel Daniel:pos||||||0|respondida|Google|823765|0|2|5|0
1744350894|1|1|0|258|821625||neg||||||||0|respondida|Google|825746|0|2|16|0
1744028768|1|5|0|266|826939|es|pos|ambiente:pos,visita:pos,lugar:pos,vino:pos|||||||0|respondida|Google|831115|0|2|23|0
1743897016|1|5|392|75|889|en|pos|visita:pos,vino:pos,lugar:pos,comida:pos||||paseo|||0|respondida|Google|351487|0|2|11|0
1743559557|1|5|885|352|834759|en|pos|comida:pos,vino:pos,visita:pos|Eric:pos|California|Estados Unidos|paseo|||0|respondida|Google|838935|0|2|18|0
1743437116|1|5|368|233|836800|en|pos|visita:pos,comida:pos,lugar:pos,vino:pos||||paseo|||0|respondida|Google|840976|0|2|13|0
1742773476|1|5|371|232|847861|en|pos|comida:pos,vino:pos||||paseo|||0|respondida|Google|852037|0|2|15|0
1741996118|1|5|384|304|860817|en|pos|comida:pos,vino:pos,lugar:pos,visita:pos||||cumpleanos|amigos||0|respondida|Google|864993|0|2|11|0
1741222180|1|5|311|259|873716|en|pos|ambiente:pos,comida:pos,vino:pos,servicio:pos,lugar:pos|Eric:pos||||||0|respondida|Google|877892|0|2|14|0
1740015482|1|5|0|238|893828|es|pos|lugar:pos,servicio:pos,visita:pos,vino:pos|||||||0|respondida|Google|898003|0|2|31|0
1739768622|1|4|0|433|897996|es|mix|instalaciones:neg,lugar:pos,organizacion:neg,vino:neg,precio:neg|Ángel Daniel:pos||||||0|respondida|Google|902118|0|2|19|0
1737907199|1|5|472|64|1337|en|pos|ambiente:pos,servicio:pos,visita:pos,comida:pos,organizacion:pos|||||||0|respondida|Google|451317|0|2|5|0
1736984604|1|5|182|267|32|en|pos|comida:pos,vino:pos,ambiente:pos,visita:pos|||||||0|respondida|Google|466694|0|2|10|0
1736656511|1|4|0|195|949811|es|pos|vino:pos,lugar:pos,ambiente:pos|||||||0|respondida|Google|953986|0|2|14|0
1736023697|1|1|0|1191|1137|es|neg|servicio:neg,organizacion:neg,comida:neg,ambiente:neg|||||||0|respondida|Google|482709|0|2|10|0
1735048851|1|3|0|243|34|es|mix|lugar:pos,comida:pos,precio:neg,organizacion:neg|||||||0|respondida|Google|498956|0|2|5|0
1732631898|1|4|0|174|1016891|es|pos|ambiente:pos,vino:pos|||||familia||0|respondida|Google|1021063|0|2|17|0
1732224159|1|5|715|353|1023738|en|pos|visita:pos,vino:pos,comida:pos,lugar:pos,instalaciones:neg,organizacion:neg|||||||0|respondida|Google|1027859|0|2|14|0
1731782279|1|5|0|29|1737|es|pos|servicio:pos,visita:pos|Diana:pos,Cristopher:pos||||||0|respondida|Google|27799|0|2|18|0
1731409895|1|5|333|213|1037258|en|pos|visita:pos,comida:pos,servicio:pos,lugar:pos|||||||0|respondida|Google|1041430|0|2|12|0
1731366549|1|5|0|45|41|es|pos|visita:pos,vino:pos,comida:pos|||||||0|respondida|Google|34728|0|2|25|0
1730583541|1|4|0|371|1051082|es|mix|lugar:pos,servicio:pos,instalaciones:pos,visita:neg,precio:neg,comida:pos,organizacion:pos|||||||0|respondida|Google|1055202|0|2|8|0
1729215964|1|5|287|206|1073823|en|pos|servicio:pos,visita:pos,vino:pos,comida:pos|||||||0|respondida|Google|1077995|0|2|14|0
1729120135|1|5|475|74|1083|en|pos|servicio:pos,visita:pos,comida:pos,vino:pos,lugar:pos,ambiente:pos|Ángel Daniel:pos||||||0|respondida|Google|72168|0|2|17|0
1729040378|1|5|0|29|39|es|pos|vino:pos,visita:pos,comida:pos,lugar:pos,organizacion:neg|Diana:pos||||||0|respondida|Google|73498|0|2|15|0
1728852623|1|1|0|616|165|es|neg|organizacion:neg,eventos:neg,instalaciones:neg,servicio:neg,lugar:pos|||||||0|respondida|Google|76627|0|2|12|0
1728679074|1|1|437|656|3063|en|neg|servicio:neg,organizacion:neg|||||ninos||0|respondida|Google|79519|0|2|12|0
1727781107|1|5|0|29|271|es|mix|ambiente:pos,vino:neg,comida:pos|||||||0|respondida|Google|94486|0|2|20|0
1727601565|1|5|0|120|1100730||pos||||||||0|respondida|Google|1104902|0|2|13|0
1727310975|1|4|562|179|976|en|mix|comida:pos,vino:neg,organizacion:neg,espera:neg,lugar:pos|||||||0|respondida|Google|102321|0|2|18|0
1727083725|1|5|0|206|1164340|es|pos|lugar:pos|||||||206|respondida|Eric Maycotte|1164340|0|2|25|0
1727026574|1|5|0|163|1110314|es|pos|comida:pos,ambiente:pos|||||||0|respondida|Google|1114485|0|2|22|0
1727026339|1|4|0|279|1110369|es|mix|comida:pos,servicio:neg|||||||0|respondida|Google|1114489|0|2|11|0
1726856708|1|5|0|124|1113145||pos||||||||0|respondida|Google|1117316|0|2|17|0
1726780679|1|5|53|61|5348|en|pos|visita:pos,lugar:pos|Diana:pos||||||0|respondida|Google|111159|0|2|28|0
1725563455|1|4|900|506|54|en|mix|organizacion:neg,servicio:pos,vino:pos,lugar:pos,comida:neg|||||pareja||0|respondida|Google|131446|0|2|15|0
1723510768|1|5|0|64|2544|es|pos|eventos:pos,precio:pos,vino:pos,lugar:pos,servicio:pos,comida:pos,visita:pos|||||familia||0|respondida|Google|165658|0|2|13|0
1722806033|1|5|466|256|1180656|en|pos|visita:pos,comida:pos,precio:pos,vino:pos|Ángel Daniel:pos||||||0|respondida|Google|1184827|0|2|15|0
1722805846|1|5|288|223|1180660|en|pos|lugar:pos,servicio:pos,comida:pos,vino:pos|||||||0|respondida|Google|1184831|0|2|10|0
1722471473|1|5|766|327|1186233|en|pos|servicio:pos,visita:pos,lugar:pos,comida:pos,organizacion:pos|Diana:pos||||pareja||0|respondida|Google|1190403|0|2|10|0
1721335385|1|4|0|1696|1140|es|mix|visita:pos,vino:pos,servicio:neg,organizacion:neg|||||||0|respondida|Google|201914|0|2|15|0
1720906398|1|5|0|150|1212318|es|pos|lugar:pos,vino:pos,visita:pos|Diana:pos||||||0|respondida|Google|1216488|0|2|19|0
1720213630|1|5|0|183|1223864|es|pos|ambiente:pos,vino:pos,lugar:pos|||||familia||0|respondida|Google|1228034|0|2|17|0
1717377055|1|5|38|151|1271140|en|pos|lugar:pos,vino:pos|||||||0|respondida|Google|1275310|0|2|13|0
1716913990|1|4|0|322|1278908|es|pos|lugar:pos,ambiente:pos,vino:pos,comida:pos,servicio:pos,visita:neg|||||||0|respondida|Google|1283028|0|2|4|0
1716772976|1|5|0|221|1281208|es|pos|visita:pos,vino:pos,servicio:pos|||||||0|respondida|Google|1285378|0|2|16|0
1714696033|1|5|0|138|1315824|es|pos|lugar:pos,visita:pos|||||||0|respondida|Google|1319994|0|2|12|0
1714345649|1|5|0|122|1321664|es|pos|lugar:pos|||||||0|respondida|Google|1325834|0|2|23|0
1712876500|1|5|420|138|51|en|pos|ambiente:pos,lugar:pos,servicio:pos,comida:pos,vino:pos|||||grupo||0|respondida|Google|342896|0|2|9|0
1712591212|1|5|0|182|1350905|es|pos|comida:pos,servicio:pos,lugar:pos||||celebracion|familia||0|respondida|Google|1355074|0|2|10|0
1711831420|1|5|0|180|1363580|es|pos|vino:pos,servicio:pos,precio:pos,visita:pos,lugar:pos|||||||0|respondida|Google|1367738|0|2|32|0
1711656602|1|5|2933|349|1284|en|pos|lugar:pos,ambiente:pos,vino:pos,comida:pos,servicio:pos||||paseo|amigos||0|respondida|Google|363227|0|2|16|0
1711418421|1|4|0|119|1370452||pos||||||||0|respondida|Google|1374621|0|2|13|0
1711151689|1|5|246|216|1374898|en|pos|visita:pos,vino:pos|||||pareja||0|respondida|Google|1379067|0|2|11|0
1710973601|1|5|1295|265|1359|en|pos|servicio:pos,comida:pos,instalaciones:pos,lugar:pos|||||||0|respondida|Google|374611|0|2|11|0
1710727947|1|3|0|504|2434|es|neg|espera:neg|||||||0|respondida|Google|378705|0|2|13|0
1710564938|1|5|0|318|1384726|es|pos|lugar:neg,vino:pos,servicio:pos,precio:pos,comida:pos|||||||0|respondida|Google|1388846|0|2|24|0
1709593732|1|5|564|257|1400864|en|pos|lugar:pos,servicio:pos,visita:pos,comida:pos,vino:pos,organizacion:pos|Eric:pos||||pareja||0|respondida|Google|1405032|0|2|15|0
1709256951|1|5|0|99|4190|es|pos|lugar:pos,visita:pos,comida:pos,precio:pos,servicio:pos,espera:neg|||||||0|respondida|Google|403221|0|2|12|0
1708920777|1|3|0|522|9795|es|mix|lugar:pos,vino:neg,visita:neg,precio:neg,comida:pos|||||||0|respondida|Google|408824|0|2|11|0
1708645532|1|5|229|40|14382|en|pos|vino:pos,comida:pos,ambiente:pos|||||||0|respondida|Google|413412|0|2|14|0
1708557828|1|5|0|42|15844|es|pos|lugar:pos,comida:pos,servicio:pos|||||||0|respondida|Google|414874|0|2|26|0
1707090382|1|5|245|85|40302|en|pos|vino:pos,comida:pos,lugar:pos,ambiente:pos,servicio:pos|||||||0|respondida|Google|439331|0|2|6|0
1707081565|1|5|0|15|40449|es|pos|comida:pos,servicio:pos|||||||0|respondida|Google|439478|0|2|15|0
1706644797|1|3|698|417|1450062|en|mix|vino:pos,lugar:pos,visita:neg,precio:neg|||||||0|respondida|Google|1454181|0|2|8|0
1706230766|1|5|274|64|61|en|pos|visita:pos,comida:pos,vino:pos,lugar:pos,ambiente:pos|Angel:pos||||ninos||0|respondida|Google|453658|0|2|15|0
1705872858|1|5|140|164|305|en|pos|lugar:pos,vino:pos,servicio:pos,comida:pos|||||||0|respondida|Google|459623|0|2|3|0
1705696826|1|5|0|128|1465813||pos||||||||0|respondida|Google|1469981|0|2|12|0
1705209213|1|4|0|207|1473941|es|pos|lugar:pos,comida:pos,vino:pos,precio:pos,servicio:pos|Fernando:pos,Sonia:pos|||paseo|||0|respondida|Google|1478108|0|2|7|0
1704578754|1|4|0|183|1484448|es|pos|vino:pos,comida:pos,lugar:pos|||||||0|respondida|Google|1488615|0|2|4|0
1704501955|1|1|0|1351|1377|es|neg|visita:neg,vino:neg,servicio:neg,precio:neg|||||grupo||0|respondida|Google|482471|0|2|12|0
1704496400|1|2|0|917|1011|es|neg|precio:neg,vino:neg,lugar:pos|||||||0|respondida|Google|482564|0|2|13|0
1704319446|1|5|0|130|1488770|es|pos|ambiente:pos,lugar:pos|||||||0|respondida|Google|1492937|0|2|14|0
1704050985|1|5|0|150|1493245|es|pos|ambiente:pos,lugar:pos|||||pareja||0|respondida|Google|1497412|0|2|10|0
1703727858|1|5|0|109|1498630||pos||||||||0|respondida|Google|1502797|0|2|18|0
1703371768|1|5|0|129|1504565||pos||||||||0|respondida|Google|1508732|0|2|11|0
1702854175|1|4|0|1984|1020|es|mix|lugar:pos,comida:pos,vino:pos,precio:neg|||||||0|respondida|Google|509934|0|2|19|0
1701630373|1|5|0|126|1533589||pos||||||||0|respondida|Google|1537755|0|2|10|0
1701036218|1|5|0|91|1543491||pos||||||||0|respondida|Google|1547658|0|2|5|0
1701001311|1|5|1029|104|789|en|pos|visita:pos,vino:pos,comida:pos,lugar:pos,organizacion:pos,servicio:pos||||paseo|pareja||0|respondida|Google|15215|0|2|12|0
1700074586|1|5|0|158|1559519|es|pos|comida:pos,servicio:pos|Ángel Daniel:pos||||||0|respondida|Google|1563685|0|2|25|0
1699139685|1|5|0|103|1575101||pos||||||||0|respondida|Google|1579267|0|2|13|0
1699135397|1|5|0|170|1575172|es|pos|lugar:pos,precio:pos|||||||0|respondida|Google|1579338|0|2|11|0
1698591827|1|5|0|91|1584232||pos||||||||0|respondida|Google|1588398|0|2|32|0
1698539347|1|5|0|148|1585107|es|pos|lugar:pos,vino:pos|||||||0|respondida|Google|1589272|0|2|20|0
1698132115|1|5|0|55|128625|es|pos|lugar:pos,vino:pos,comida:pos,servicio:pos,visita:pos|||||||0|respondida|Google|588635|0|2|8|0
1697932482|1|4|0|158|1595221|es|pos|lugar:pos,visita:pos,comida:pos,vino:pos|||||||0|respondida|Google|1599387|0|2|17|0
1697922214|1|5|0|192|1595393|es|pos|visita:pos,vino:pos,lugar:pos|||||||0|respondida|Google|1599558|0|2|12|0
1696174872|1|3|1367|1082|11846|en|mix|lugar:pos,comida:pos,precio:neg,organizacion:neg,servicio:neg,vino:neg,visita:pos|||||familia||0|respondida|Google|95656|0|2|26|0
1694894441|1|5|0|109|1645856||pos||||||||0|respondida|Google|1650021|0|2|12|0
1694646917|1|5|0|149|1649981|es|pos|comida:pos|||||||0|respondida|Google|1654146|0|2|15|0
1694295855|1|5|0|172|1655833|es|pos|servicio:pos,lugar:pos|||||||0|respondida|Google|1659997|0|2|14|0
1693676919|1|5|0|108|1666148||pos||||||||0|respondida|Google|1670313|0|2|15|0
1692488535|1|5|0|104|1685955||pos||||||||0|respondida|Google|1690119|0|2|23|0
1691418926|1|5|0|210|1703782|es|pos|vino:pos,instalaciones:pos,servicio:pos,visita:pos,comida:pos|||||||0|respondida|Google|1707946|0|2|12|0
1690493318|1|5|319|266|1719209|en|pos|lugar:pos,comida:pos,servicio:pos,vino:pos,ambiente:pos|||||pareja||0|respondida|Google|1723373|0|2|14|0
1690057591|1|5|0|181|1726471|es|pos|visita:pos,vino:pos,lugar:pos|||||||0|respondida|Google|1730635|0|2|23|0
1689192560|1|5|0|107|1740888||pos||||||||0|respondida|Google|1745052|0|2|16|0
1688936054|1|5|101|171|1745163|en|pos|lugar:pos,servicio:pos,vino:pos|||||||0|respondida|Google|1749327|0|2|14|0
1688155822|1|5|73|176|1758167|en|pos|servicio:pos,visita:pos,vino:pos|Ángel Daniel:pos||||||0|respondida|Google|1762331|0|2|13|0
1686782185|1|5|0|105|1781067||pos||||||||0|respondida|Google|1785225|0|2|17|0
1684446741|1|5|69|164|1819992|en|pos|lugar:pos,comida:pos|||||||0|respondida|Google|1824149|0|2|11|0
1684445780|1|5|186|204|1820002|en|pos|visita:pos,comida:pos,servicio:pos,ambiente:pos,vino:pos|||||||0|respondida|Google|1824165|0|2|13|0
1683300388|1|5|809|281|1839092|en|pos|visita:pos,comida:pos,lugar:pos,vino:pos,servicio:pos|Diana:pos,Michelle:pos||||||0|respondida|Google|1843255|0|2|15|0
1682964226|1|1|0|1461|99|es|neg|visita:neg,vino:neg,comida:neg|||||||0|respondida|Google|315834|0|2|10|0
1682331704|1|5|0|91|347|es|pos|vino:pos,lugar:pos,servicio:pos|||||||0|respondida|Google|326376|0|2|11|0
1681413984|1|4|0|93|1870536||pos||||||||0|respondida|Google|1874695|0|2|15|0
1680960391|1|1|0|1075|1427|es|neg|organizacion:neg,servicio:neg,comida:neg,ambiente:neg|||||pareja||0|respondida|Google|349231|0|2|6|0
1680910622|1|4|0|262|1878965|es|pos|lugar:pos,visita:neg|||||||0|respondida|Google|1883084|0|2|11|0
1680479845|1|5|0|99|1886101||pos||||||||0|respondida|Google|1890264|0|2|13|0
1680123650|1|5|233|111|117|en|pos|lugar:pos,comida:pos,servicio:pos,vino:pos|||||||0|respondida|Google|363176|0|2|13|0
1679613394|1|3|0|720|128|es|mix|comida:neg,precio:pos,organizacion:neg|||||pareja||0|respondida|Google|371681|0|2|11|0
1679158025|1|5|0|259|1908132|es|pos|comida:pos,lugar:pos,servicio:pos|||||||0|respondida|Google|1912294|0|2|18|0
1677193697|1|5|347|248|1940871|en|pos|comida:pos,vino:pos,servicio:pos|||||||0|respondida|Google|1945033|0|2|13|0
1677193210|1|5|0|94|1940910||pos||||||||0|respondida|Google|1945041|0|2|16|0
1677190020|1|5|1184|234|1940939|en|pos|visita:pos,lugar:pos,vino:pos,comida:pos,servicio:pos|Angel:pos||||pareja||0|respondida|Google|1945094|0|2|9|0
1677189716|1|5|1193|217|1940944|en|pos|vino:pos,servicio:pos,visita:pos,comida:pos,lugar:pos,organizacion:neg|Angel:pos|California|Estados Unidos||||0|respondida|Google|1945099|0|2|12|0
1674874625|1|5|0|124|1979529|es|pos|vino:pos,servicio:pos|||||||0|respondida|Google|1983684|0|2|15|0
1674482340|1|5|0|94|1986068||pos||||||||0|respondida|Google|1990222|0|2|7|0
1674232553|1|5|365|114|1269|en|pos|visita:pos,servicio:pos,vino:pos|||||||0|respondida|Google|461361|0|2|14|0
1674084689|1|1|2873|3990|2841|en|neg|precio:neg,vino:neg,visita:neg,servicio:neg|||||||0|respondida|Google|463826|0|2|11|0
1671329846|1|5|0|87|2038610||pos||||||||0|respondida|Google|2042764|0|2|14|0
1671148114|1|5|123|201|750|en|pos|lugar:pos,visita:pos|Ángel Daniel:pos||||||0|respondida|Google|512769|0|2|4|0
1670807604|1|5|280|74|886|en|pos|comida:pos,vino:pos,servicio:pos,lugar:pos|||||||0|respondida|Google|518444|0|2|13|0
1669563831|1|5|283|187|2068043|en|pos|comida:pos,servicio:pos,lugar:pos|||||amigos||0|respondida|Google|2072197|0|2|10|0
1669233885|1|5|0|91|2073543||pos||||||||0|respondida|Google|2077697|0|2|23|0
1668896305|1|5|290|204|2079169|en|pos|vino:pos,lugar:pos,visita:pos,servicio:pos|Diana:pos||||||0|respondida|Google|2083323|0|2|15|0
1668809665|1|5|0|216|2080613|es|pos|vino:pos,comida:pos,lugar:pos,ambiente:pos||San Miguel de Allende|México||||0|respondida|Google|2084767|0|2|15|0
1668020022|1|5|0|87|2093775||pos||||||||0|respondida|Google|2097928|0|2|19|0
1667825950|1|5|0|145|2097009|es|pos|lugar:pos|||||||0|respondida|Google|2101162|0|2|15|0
1667787841|1|5|0|128|2097645|es|pos|lugar:pos,comida:pos|||||||0|respondida|Google|2101797|0|2|14|0
1667787605|1|5|0|161|2097649|es|pos|lugar:pos,servicio:pos,instalaciones:pos|||||familia||0|respondida|Google|2101801|0|2|18|0
1667763438|1|5|0|189|2098050|es|pos|ambiente:pos,servicio:pos,visita:pos,vino:pos,lugar:pos|||||||0|respondida|Google|2102204|0|2|19|0
1667759300|1|5|0|151|2098121|es|pos|lugar:pos,eventos:pos|||||familia||0|respondida|Google|2102273|0|2|12|0
1667754094|1|5|980|254|2098208|en|pos|vino:pos,servicio:pos,eventos:pos|||||grupo||0|respondida|Google|2102360|0|2|9|0
1667753522|1|5|201|175|2098218|en|pos|lugar:pos,servicio:pos,vino:pos,comida:pos|||||||0|respondida|Google|2102369|0|2|13|0
1667747967|1|5|0|153|2098311|es|pos|vino:pos,eventos:pos|||||||0|respondida|Google|2102462|0|2|9|0
1667747198|1|5|0|129|2098324|es|pos|lugar:pos,servicio:pos|||||||0|respondida|Google|2102475|0|2|17|0
1667745830|1|5|0|229|2098346|es|pos|servicio:pos,vino:pos,ambiente:pos,comida:pos,visita:pos|Eric:pos||||||0|respondida|Google|2102497|0|2|16|0
1667745527|1|5|0|162|2098352|es|pos|vino:pos,lugar:pos,visita:pos,eventos:pos|||||||0|respondida|Google|2102503|0|2|13|0
1667745034|1|5|0|242|2098360|es|pos|vino:pos,servicio:pos,comida:pos,lugar:pos,eventos:pos|||||||0|respondida|Google|2102511|0|2|10|0
1667743584|1|5|281|210|2098384|en|pos|lugar:pos,vino:pos,comida:pos,ambiente:pos|||||amigos||0|respondida|Google|2102535|0|2|9|0
1667508805|1|1|562|1215|3888|en|neg|lugar:pos,visita:pos,vino:neg,comida:pos,servicio:neg|||||||0|respondida|Google|47824|0|2|5|0
1667424669|1|2|973|1045|1166|en|neg|lugar:pos,visita:neg,vino:neg,comida:neg,precio:neg,servicio:neg|||||||0|respondida|Google|49226|0|2|9|0
1667175873|1|5|218|198|2107846|en|pos|comida:pos,vino:pos,servicio:pos,visita:pos|Angel:pos||||||0|respondida|Google|2111997|0|2|15|0
1663789610|1|5|0|144|2164284|es|pos|servicio:pos,visita:pos|||||||0|respondida|Google|2168434|0|2|24|0
1661973267|1|4|0|91|2194557||pos||||||||0|respondida|Google|2198707|0|2|22|0
1660616418|1|5|251|187|2217171|en|pos|lugar:pos,servicio:pos,comida:pos,vino:pos,visita:pos|||||pareja||0|respondida|Google|2221321|0|2|2|0
1660064160|1|5|125|77|41|en|pos|vino:pos,comida:pos,servicio:pos|||||||0|respondida|Google|171901|0|2|16|0
1659027798|1|5|125|131|2243648|en|pos|lugar:pos,eventos:pos,comida:pos|||||||0|respondida|Google|2247798|0|2|31|0
1658229260|1|5|0|333|2256988|es|pos|lugar:pos,comida:neg,servicio:pos,ambiente:pos,visita:pos|||||||0|respondida|Google|2261107|0|2|10|0
1658114316|1|5|66|123|2258873|en|pos|vino:pos,lugar:pos|||||||0|respondida|Google|2263023|0|2|6|0
1657148456|1|5|0|158|2274971|es|pos|visita:pos,lugar:pos,servicio:pos,comida:pos|||||||0|respondida|Google|2279120|0|2|21|0
1656710559|1|5|0|42|11||pos||||||||0|respondida|Google|227795|0|2|11|0
1656175187|1|5|0|125|8935|es|pos|lugar:pos,visita:pos,vino:pos|||||||0|respondida|Google|236718|0|2|17|0
1653861050|1|5|88|49|47505|en|pos|vino:pos,comida:pos|||||||0|respondida|Google|275286|0|2|13|0
1653779767|1|5|0|82|48860|es|pos|vino:pos,comida:pos,visita:pos|||||||0|respondida|Google|276641|0|2|14|0
1653170023|1|5|0|189|2341279|es|pos|servicio:pos,comida:pos,vino:pos,ambiente:pos|||||||0|respondida|Google|2345428|0|2|3|0
1651390505|1|5|0|90|2370938||pos||||||||0|respondida|Google|2375086|0|2|16|0
1650042432|1|5|0|142|1747|es|pos|visita:pos,lugar:pos,precio:pos,servicio:pos|||||||0|respondida|Google|338930|0|2|14|0
1649958310|1|5|0|95|2394808||pos||||||||0|respondida|Google|2398956|0|2|12|0
1649005603|1|3|0|271|1339||mix||||||||0|respondida|Google|356211|0|2|15|0
1647828962|1|5|0|87|2430297||pos||||||||0|respondida|Google|2434445|0|2|13|0
1647809235|1|5|0|146|2430626|es|pos|servicio:pos|||||||0|respondida|Google|2434774|0|2|15|0
1646541311|1|5|0|97|2451758||pos||||||||0|respondida|Google|2455906|0|2|19|0
1646535825|1|5|163|184|2451850|en|pos|lugar:pos,servicio:pos,comida:pos,vino:pos|||||||0|respondida|Google|2455998|0|2|5|0
1645912975|1|5|0|103|2462231|es|pos|eventos:pos|||||||0|respondida|Google|2466378|0|2|14|0
1645736990|1|5|487|99|70|en|pos|comida:pos,vino:pos,servicio:pos,lugar:pos,ambiente:pos|||||pareja||0|respondida|Google|410687|0|2|12|0
1645323559|1|4|0|88|2472055||pos||||||||0|respondida|Google|2476202|0|2|13|0
1645313207|1|5|0|92|2472228||pos||||||||0|respondida|Google|2476375|0|2|13|0
1644353330|1|1|0|629|2718|es|neg|organizacion:neg,comida:neg,servicio:neg,eventos:neg|||||||0|respondida|Google|433748|0|2|4|0
1644073381|1|5|370|150|73|en|pos|lugar:pos,comida:pos,vino:pos,servicio:pos,organizacion:pos|||||||0|respondida|Google|438414|0|2|17|0
1642290463|1|5|0|201|2522607|es|pos|vino:pos,comida:pos,ambiente:pos,servicio:pos|||||||0|respondida|Google|2526754|0|2|14|0
1641001691|1|4|0|109|2544087|es|pos|servicio:pos,vino:pos|||||||0|respondida|Google|2548233|0|2|12|0
1640919243|1|5|0|134|2545461|es|pos|comida:pos,vino:pos|||||||0|respondida|Google|2549607|0|2|12|0
1640906922|1|4|0|91|2545666||pos||||||||0|respondida|Google|2549813|0|2|31|0
1640905048|1|4|0|291|2545725|es|mix|lugar:pos,vino:pos,servicio:pos,comida:neg|||||||0|respondida|Google|2549844|0|2|21|0
1640561017|1|4|0|175|2551432|es|pos|visita:pos,instalaciones:neg|||||||0|respondida|Google|2555578|0|2|10|0
1638664270|1|5|0|90|2583045||pos||||||||0|respondida|Google|2587190|0|2|29|0
1637367561|1|5|0|35|11371|es|pos|visita:pos,comida:pos,vino:pos|||||||0|respondida|Google|24578|0|2|14|0
1634338564|1|5|321|96|61856|en|pos|lugar:pos,servicio:pos,ambiente:pos,vino:pos|||||||0|respondida|Google|75061|0|2|13|0
1633745220|1|5|0|90|2665029||pos||||||||0|respondida|Google|2669174|0|2|12|0
1633129462|1|5|0|17|82008|es|pos|lugar:pos,comida:pos|||||||0|respondida|Google|95213|0|2|14|0
1631575296|1|5|0|85|2463|es|pos|servicio:pos,comida:pos,vino:pos|||||||0|respondida|Google|121116|0|2|14|0
1631405483|1|5|683|108|110744|en|pos|organizacion:pos,ambiente:pos,lugar:pos,visita:pos,comida:pos,servicio:pos|Regina:pos||||||0|respondida|Google|123946|0|2|12|0
1630278063|1|2|508|898|986|en|neg|servicio:neg,organizacion:neg,comida:neg||Querétaro|México||amigos||0|respondida|Google|142736|0|2|15|0
1630261610|1|5|0|9|169|es|pos|lugar:pos|||||||0|respondida|Google|143010|0|2|23|0
1629768212|1|5|0|56|2328|es|pos|vino:pos,comida:pos,precio:pos,servicio:pos,lugar:pos|||||||0|respondida|Google|151234|0|2|16|0
1629198423|1|5|0|95|1761|es|pos|lugar:pos|||||||0|respondida|Google|160730|0|2|25|0
1629139681|1|5|0|100|2741788||pos||||||||0|respondida|Google|2745933|0|2|14|0
1628466704|1|5|0|93|2753005||pos||||||||0|respondida|Google|2757150|0|2|14|0
1628460790|1|3|0|244|2753130||mix||||||||0|respondida|Google|2757248|0|2|24|0
1627962548|1|5|0|92|2761407||pos||||||||0|respondida|Google|2765552|0|2|29|0
1627679578|1|5|0|121|1251|es|pos|vino:pos,lugar:pos,precio:neg|||||||0|respondida|Google|186044|0|2|8|0
1627515113|1|5|0|136|1353|es|pos|lugar:pos,visita:pos,servicio:pos,comida:pos,instalaciones:pos|||||||0|respondida|Google|188785|0|2|21|0
1627270035|1|5|0|67|179669|es|pos|visita:pos,vino:pos,servicio:pos|||||||0|respondida|Google|192870|0|2|17|0
1627173293|1|5|0|155|911|es|pos|ambiente:pos,vino:pos,visita:pos,precio:neg|Lucero:pos||||||0|respondida|Google|194482|0|2|20|0
1626920163|1|5|0|177|948|es|pos|lugar:pos,visita:pos,vino:pos,ambiente:pos|Diana:pos|||paseo|||0|respondida|Google|198701|0|2|13|0
1624740945|1|5|29|56|27|en|pos|visita:pos,vino:pos|||||||0|respondida|Google|235022|0|2|12|0
1624247066|1|5|0|145|738|es|pos|lugar:pos,visita:pos,comida:pos|||||||0|respondida|Google|243253|0|2|22|0
1624138843|1|2|0|316|2825163||neg||||||||0|respondida|Google|2829281|0|2|18|0
1624066694|1|5|377|253|1178|en|pos|vino:pos,servicio:pos,ambiente:pos,comida:pos,lugar:pos|||||||0|respondida|Google|246259|0|2|10|0
1624047482|1|2|572|442|1189|en|neg|servicio:pos,lugar:neg,vino:neg,comida:neg,visita:neg||Estados Unidos (compara con viñedos "in the states")|||||0|respondida|Google|246579|0|2|7|0
1624043486|1|4|0|94|2826725||pos||||||||0|respondida|Google|2830870|0|2|5|0
1623614597|1|3|0|245|2833901||mix||||||||0|respondida|Google|2838018|0|2|14|0
1623613238|1|5|79|207|1106|en|pos|visita:pos,servicio:pos,comida:pos|||||||0|respondida|Google|253817|0|2|14|0
1623543241|1|5|0|80|2835063||pos||||||||0|respondida|Google|2839207|0|2|15|0
1622350129|1|4|0|90|2854948||pos||||||||0|respondida|Google|2859093|0|2|36|0
1622308923|1|5|0|88|2855635||pos||||||||0|respondida|Google|2859779|0|2|31|0
1622151951|1|4|0|86|2858252||pos||||||||0|respondida|Google|2862395|0|2|11|0
1621826408|1|5|296|98|778|en|pos|servicio:pos,lugar:pos,vino:pos,ambiente:pos|||||||0|respondida|Google|283597|0|2|15|0
1618791432|1|3|0|244|2914287||mix||||||||0|respondida|Google|2918404|0|2|12|0
1618692944|1|5|0|87|2915902||pos||||||||0|respondida|Google|2920046|0|2|14|0
1617492074|1|5|0|97|2935918||pos||||||||0|respondida|Google|2940060|0|2|19|0
1617484278|1|4|0|46|20168|es|pos|lugar:pos,comida:pos,vino:pos|||||||0|respondida|Google|355966|0|2|10|0
1617399299|1|5|0|83|2937465||pos||||||||0|respondida|Google|2941606|0|2|5|0
1617323789|1|4|0|94|2938723||pos||||||||0|respondida|Google|2942865|0|2|14|0
1617322299|1|5|0|83|2938748||pos||||||||0|respondida|Google|2942890|0|2|22|0
1617218637|1|5|0|52|44|es|pos|servicio:pos|||||||0|respondida|Google|360393|0|2|24|0
1616343410|1|5|0|105|55|es|pos||||||||0|respondida|Google|374980|0|2|21|0
1616100596|1|5|105|75|11|en|pos|ambiente:pos,comida:pos||San Miguel de Allende|México||||0|respondida|Google|379027|0|2|9|0
1615766710|1|5|0|134|971|es|pos||||||||0|respondida|Google|384592|0|2|10|0
1615682103|1|5|0|354|912|es|pos|lugar:pos,comida:pos,servicio:pos,visita:pos,vino:pos,ambiente:pos|Andrea:pos,Pam:pos,Diana:pos,Ulises:pos,Edgar:pos,Luis:pos||||||0|respondida|Google|386002|0|2|23|0
1615132618|1|5|0|334|14|es|pos|vino:pos,visita:pos,lugar:pos||||paseo|||0|respondida|Google|395160|0|2|29|0
1614470627|1|2|0|366|3940|es|neg||||||||0|respondida|Google|406194|0|2|24|0
1614210298|1|5|0|155|8268|es|pos|servicio:pos,vino:pos,comida:pos,eventos:pos|||||||0|respondida|Google|410532|0|2|17|0
1613883889|1|5|0|155|1023|es|pos|servicio:pos,instalaciones:pos,vino:pos,comida:pos|||||||0|respondida|Google|415973|0|2|23|0
1613858341|1|5|0|84|2996481||pos||||||||0|respondida|Google|3000622|0|2|14|0
1613410120|1|2|0|309|1305|es|neg||||||||0|respondida|Google|423869|0|2|13|0
1613405315|1|5|0|188|2757|es|pos|lugar:pos,servicio:pos,vino:pos,precio:neg|||||||0|respondida|Google|423949|0|2|22|0
1613344095|1|5|0|83|3005052||pos||||||||0|respondida|Google|3009193|0|2|11|0
1613342284|1|5|0|97|3005083||pos||||||||0|respondida|Google|3009223|0|2|14|0
1613327070|1|3|0|336|40|es|neg|ambiente:neg|||||||0|respondida|Google|425253|0|2|14|0
1612047835|1|5|0|87|3026657||pos||||||||0|respondida|Google|3030797|0|2|14|0
1612041131|1|5|0|94|3026769||pos||||||||0|respondida|Google|3030909|0|2|12|0
1610147605|1|5|0|40|47431|es|pos|vino:pos|||||||0|respondida|Google|478244|0|2|10|0
1610076524|1|5|0|81|58420|es|pos|servicio:pos|||||||0|respondida|Google|479429|0|2|35|0
1609249670|1|4|0|94|3073293||pos||||||||0|respondida|Google|3077433|0|2|16|0
1609115331|1|5|0|94|3075533||pos||||||||0|respondida|Google|3079672|0|2|13|0
1609101576|1|5|53|67|11|en|pos|lugar:pos,visita:pos,vino:pos|||||||0|respondida|Google|495678|0|2|17|0
1608686276|1|5|0|86|3082684||pos||||||||0|respondida|Google|3086823|0|2|15|0
1608429795|1|5|0|32|2611||pos||||||||0|respondida|Google|506874|0|2|15|0
1608424844|1|5|180|165|2694|en|pos|lugar:pos,servicio:pos,vino:pos|||||||0|respondida|Google|506957|0|2|3|0
1607910633|1|5|151|134|11266|en|pos|lugar:pos,servicio:pos,vino:pos,comida:pos|||||||0|respondida|Google|515527|0|2|15|0
1607480633|1|4|0|87|3102778||pos||||||||0|respondida|Google|3106917|0|2|10|0
1607204036|1|5|0|83|96500|es|pos|servicio:pos,vino:pos|||||||0|respondida|Google|527303|0|2|18|0
1606691281|1|5|0|122|105043|es|pos|lugar:pos,ambiente:pos,visita:pos,servicio:pos,comida:pos|||||||0|respondida|Google|535849|0|2|14|0
1605405137|1|4|0|365|3137392|es|mix|visita:neg,vino:neg,servicio:pos,espera:neg,lugar:neg|||||||0|respondida|Google|3141509|0|2|14|0
1604635305|1|1|0|327|717||neg||||||||0|respondida|Google|44516|0|2|19|0
1604466403|1|4|0|90|3153015||pos||||||||0|respondida|Google|3157155|0|2|25|0
1604425911|1|5|106|38|142801|en|pos|vino:pos,ambiente:pos|||||||0|respondida|Google|573605|0|2|15|0
1604365666|1|5|471|79|982|en|pos|lugar:pos,visita:pos,comida:pos,vino:pos|||||||0|respondida|Google|49010|0|2|11|0
1604282658|1|5|1283|74|703|en|pos|lugar:pos,comida:pos,vino:pos,servicio:pos,visita:pos,ambiente:pos||San Miguel de Allende|México||||0|respondida|Google|50393|0|2|14|0
1602980030|1|2|195|761|2731|en|neg|lugar:pos,vino:neg,servicio:neg,comida:neg|||||||0|respondida|Google|72103|0|2|14|0
1601856704|1|2|0|467|1007|es|neg||||||||0|respondida|Google|90826|0|2|18|0
1601767583|1|5|0|99|3197996||pos||||||||0|respondida|Google|3202135|0|2|9|0
1601240034|1|5|0|125|205695|es|pos|lugar:pos,servicio:pos,comida:pos,vino:pos||||paseo|||0|respondida|Google|626703|0|2|17|0
1601149630|1|5|0|48|174|es|pos|visita:pos,vino:pos,precio:pos|||||||0|respondida|Google|102610|0|2|16|0
1600649118|1|5|0|83|3216637||pos||||||||0|respondida|Google|3220776|0|2|11|0
1600281054|1|5|0|227|3222772|es|pos|visita:pos,lugar:pos,vino:pos,comida:pos,servicio:pos|||||solo||0|respondida|Google|3226910|0|2|14|0
1599950586|1|5|0|68|138|es|pos|visita:pos,vino:pos,comida:pos|||||||0|respondida|Google|122594|0|2|10|0
1598835833|1|4|0|61|18718|es|pos|lugar:pos|||||||0|respondida|Google|141173|0|2|14|0
1598569616|1|5|0|90|3251296||pos||||||||0|respondida|Google|3255434|0|2|29|0
1598239513|1|5|0|130|3256798|es|pos|lugar:pos,comida:pos,vino:pos,servicio:pos|||||||0|respondida|Google|3260936|0|2|13|0
1598209216|1|4|0|88|3257303||pos||||||||0|respondida|Google|3261441|0|2|14|0
1597963715|1|5|0|83|3261395||pos||||||||0|respondida|Google|3265533|0|2|11|0
1594577652|1|5|0|122|3317830|es|pos|visita:pos,servicio:pos|||||||0|respondida|Google|3321967|0|2|9|0
1583950951|1|5|0|128|3494941|es|pos|visita:pos|||||||0|respondida|Google|3499079|0|2|23|0
1583119555|1|5|1802|411|3508819|en|pos|servicio:pos,visita:pos,vino:pos,comida:pos,lugar:pos,ambiente:pos,organizacion:neg|Luis:pos||||pareja||0|respondida|Google|3512935|0|2|13|0
1579716818|1|5|908|237|3565511|en|pos|vino:pos,ambiente:pos,lugar:pos,servicio:pos,comida:pos|||||||0|respondida|Google|3569648|0|2|19|0
1577648936|1|5|0|90|3599976||pos||||||||0|respondida|Google|3604112|0|2|22|0
1577571379|1|5|0|96|3601269|es|pos|lugar:pos|||||||0|respondida|Google|3605405|0|2|14|0
1576851976|1|5|471|221|3613259|en|pos|servicio:pos,visita:pos,vino:pos,comida:pos,lugar:pos|||||||0|respondida|Google|3617395|0|2|16|0
1573770978|1|5|386|205|3664609|en|pos|vino:pos,servicio:pos,lugar:pos,instalaciones:pos|||||||0|respondida|Google|3668745|0|2|24|0
1573650787|1|4|0|87|3666612||pos||||||||0|respondida|Google|3670748|0|2|15|0
1570280250|1|5|198|112|71|en|pos|ambiente:pos,servicio:pos,vino:pos|||||||0|respondida|Google|91500|0|2|16|0
1569904020|1|5|163|257|6343|en|pos|lugar:pos,visita:pos|||||||0|respondida|Google|97770|0|2|11|0
1569370607|1|5|112|150|15234|en|pos|lugar:pos,servicio:pos|||||||0|respondida|Google|106661|0|2|13|0
1561238597|1|4|0|100|3873482||pos||||||||0|respondida|Google|3877618|0|2|17|0
1560306216|1|5|0|93|3889022||pos||||||||0|respondida|Google|3893158|0|2|11|0
1558377746|1|5|0|257|198450|es|pos|visita:pos,vino:pos|||||||0|respondida|Google|289875|0|2|23|0
1556131814|1|5|0|82|3958596||pos||||||||0|respondida|Google|3962731|0|2|15|0
1555784947|1|5|0|126|241664|es|pos|lugar:pos|||||||0|respondida|Google|333088|0|2|15|0
1553544721|1|5|0|89|4001714||pos||||||||0|respondida|Google|4005849|0|2|15|0
1550872329|1|5|231|271|323544|en|pos|lugar:pos,vino:pos,servicio:pos,eventos:pos|||||||0|respondida|Google|414965|0|2|26|0
1550718050|1|5|219|39|326115|en|pos|lugar:pos,vino:pos,visita:pos,eventos:pos,instalaciones:pos|||||||0|respondida|Google|417536|0|2|3|0
1546805429|1|5|0|85|4114036||pos||||||||0|respondida|Google|4118171|0|2|13|0
1546727807|1|4|0|342|32|es|pos|lugar:pos|||||||0|respondida|Google|484041|0|2|20|0
1546044391|1|5|0|93|4126720||pos||||||||0|respondida|Google|4130855|0|2|19|0
1545605843|1|5|0|136|411320|es|pos|lugar:pos|||||||0|respondida|Google|502740|0|2|14|0
1544735794|1|5|0|95|5388|es|pos|visita:pos|||||||0|respondida|Google|517241|0|2|28|0
1543694176|1|5|0|154|4165891|es|pos|visita:pos,vino:pos,lugar:pos|||||||0|respondida|Google|4170025|0|2|17|0
1541978631|1|5|0|85|4194483||pos||||||||0|respondida|Google|4198617|0|2|17|0
1537395587|1|5|0|92|4270868||pos||||||||0|respondida|Google|4275002|0|2|8|0
1536348722|1|5|0|141|4288316|es|pos|servicio:pos|||||||0|respondida|Google|4292449|0|2|13|0
1531451773|1|4|0|93|4369932||pos||||||||0|respondida|Google|4374065|0|2|16|0
1529601902|1|5|0|504|605|es|pos|lugar:pos,vino:pos,servicio:pos|||||||0|respondida|Google|243872|0|2|4|0
1524441473|1|5|337|116|1570|en|pos|visita:pos,vino:pos,servicio:pos|Julieta:pos||||||0|respondida|Google|329879|0|2|14|0
1522687891|1|5|0|355|1218|es|pos|vino:pos,visita:pos|||||||0|respondida|Google|359106|0|2|13|0
1522529375|1|2|0|352|4518656|es|neg|visita:neg,vino:pos,ambiente:pos,precio:neg|||||||0|respondida|Google|4522772|0|2|9|0
1522526191|1|3|0|251|2629|es|mix|visita:neg,vino:pos|||||||0|respondida|Google|361801|0|2|16|0
1517261337|1|5|0|124|4606439|es|pos||||||||0|respondida|Google|4610572|0|2|14|0
1516742830|1|5|0|282|276|es|pos|visita:pos,servicio:pos|Julieta:pos,Eduviges:pos||||||0|respondida|Google|458190|0|2|16|0
1516138914|1|5|0|65|39|es|pos|visita:pos,comida:pos,vino:pos|||||||0|respondida|Google|468255|0|2|12|0
1513640700|1|5|171|201|1054|en|pos|servicio:pos,comida:pos,lugar:pos,precio:pos||||luna_de_miel|pareja||0|respondida|Google|509892|0|2|12|0
1512773908|1|5|0|79|1595|es|pos|lugar:pos,visita:pos,precio:pos|||||||0|respondida|Google|524339|0|2|30|0
1512769904|1|5|0|83|1663||pos||||||||0|respondida|Google|524406|0|2|16|0
1512622006|1|5|234|125|1455616|en|pos|servicio:pos,lugar:pos,vino:pos,visita:pos|||||||0|respondida|Google|1578071|0|2|18|0
1501634287|1|5|0|164|4866890|es|pos|ambiente:pos,visita:pos,vino:pos,lugar:pos|||||||0|respondida|Google|4871023|0|2|5|0
1495155710|1|5|0|203|4974854|es|pos|lugar:pos,vino:pos,visita:pos,organizacion:pos|Eduviges:pos||||||0|respondida|Google|4978999|0|2|10|0`.split('\n');
export const ROSTER = [['Jessica', 'Líder de piso', ['jess', 'jessica chavarria', 'jessi', 'yesica', 'jesica']], ['Marcos', 'Mesero', ['marco']], ['Marina', 'Bar', []], ['Sonia', 'Piso, fines de semana', []],
  ['Andrea', 'Piso, fines de semana', []], ['Eira', 'Piso, fines de semana', ['eyra', 'ayra']], ['Sarahí', 'Piso, fines de semana', ['sarahi', 'sarai', 'saray']], ['Ángel Daniel', 'Sommelier', ['angel', 'ángel', 'angel daniel', 'daniel']],
  ['Fernando', 'Mesero', ['fer']], ['Lalo', 'Chef', ['eduardo']], ['Michael', 'Director de A&B', ['michael dunlop', 'mike']], ['Melanie', 'Eventos', ['mel']], ['Luis', 'Eventos', ['luis alberto', 'luis quezada']],
  ['Diana', 'Guía de visitas', ['deana', 'dianna', 'diana la guia']], ['Diane', 'Dueña y enóloga', ['diane maycotte', 'diana maycotte']]];
// the guests of each month at the point of sale, as the Worker reads them (h: the old system's history; p: Parrot)
const MESES_G = [['h', '2026-01', 834, 69897872], ['h', '2026-02', 752, 69671968], ['h', '2026-03', 922, 76202139], ['h', '2026-04', 996, 90356970], ['h', '2026-05', 935, 82389295], ['h', '2026-06', 622, 47742166],
  ['h', '2026-07', 872, 67282632], ['h', '2026-08', 458, 30010711], ['p', '2026-08', 279, 52309580], ['p', '2026-09', 402, 101077292], ['p', '2026-10', 376, 97305308], ['p', '2026-11', 1052, 98016074], ['p', '2026-12', 421, 43487302]];
export const LEIDO = Date.parse('2026-12-16T14:04:06Z'), CONECTADA = 1796558993057;
const NOMBRES = ['Invitada Uno', 'Invitado Dos', 'Invitada Tres', 'Invitado Cuatro', 'Invitada Cinco', 'Invitado Seis', 'Invitada Siete', 'Invitado Ocho', 'Invitada Nueve', 'Invitado Diez'];
const RELLENO = 'Texto de prueba de una reseña, escrito para revisar cómo se ve la página con un comentario de este largo. ';
const relleno = (n, i) => { if (!n) return ''; let t = ''; while (t.length < n) t += RELLENO; return (t.slice(0, Math.max(1, n - 1)).trim() || 'T') + '.'; };
const GROWTH = { prepare: (sql) => { const st = { bind: () => st,
  all: async () => ({ results: MESES_G.filter(([t]) => (/pos_daily_history/.test(sql) ? t === 'h' : t === 'p')).map(([, m, g, v]) => ({ m, g, v })) }),
  first: async () => ({ d: '2026-08-11' }) }; return st; } };

/** The real reviews in a database of their own, with the guests of each month: { DB, GROWTH } as the Worker's env. */
export function envReal({ quitar = 0 } = {}) {
  const { db, d1 } = propia();
  for (const [n, r, al] of ROSTER) db.prepare('INSERT OR REPLACE INTO personal (nombre, rol, alias, activo) VALUES (?,?,?,1)').run(n, r, JSON.stringify(al));
  db.prepare("INSERT INTO resenas_fuentes (fuente, promedio, total, liga, ultima, error) VALUES ('google', 4.5999999046325684, 517, '', ?, '')").run(LEIDO);
  const ins = db.prepare(`INSERT INTO resenas (id, fuente, autor, autor_info, estrellas, texto, fecha, fecha_exacta, respuesta, respuesta_fecha, extras, muestra, vista, actualizada, firma, analizada, idioma, sentimiento, resumen, temas, personal, origen, pais, ocasion, grupo, borrador, prioridad, estado, estado_por, estado_en, nota, intentos)
    VALUES (?,'google',?,?,?,?,?,?,?,?,'{}',0,?,?,'',?,?,?,'',?,?,?,?,?,?,?,?,?,?,?,?,0)`);
  FILAS.slice(quitar).forEach((f, i) => {
    const [fs, ex, e, lt, lr, rf, idioma, tono, temas, pers, origen, pais, oc, gr, prio, lb, estado, por, en, ln, au] = f.split('|'), fecha = Number(fs) * 1000;
    const tm = temas ? temas.split(',').map((x) => { const [tema, t] = x.split(':'); return { tema, tono: t, cita: relleno(48, i) }; }) : [];
    const ps = pers ? pers.split(',').map((x) => { const k = x.lastIndexOf(':'); return { nombre: x.slice(0, k), tono: x.slice(k + 1), cita: relleno(40, i) }; }) : [];
    const largo = Number(lt) || (tm.length || idioma ? 150 : 0);
    const autor = au === '0' ? '' : au === '1' ? `Visitante ${i + 1}` : `${NOMBRES[i % 10]} ${String.fromCharCode(65 + (i % 26))}.`;
    ins.run(`g:real${i}`, autor, '', Number(e), relleno(largo, i), fecha, Number(ex), relleno(Number(lr), i), rf === '' ? null : fecha + Number(rf) * 60_000, LEIDO, LEIDO, LEIDO,
      idioma, { pos: 'positivo', mix: 'mixto', neg: 'negativo' }[tono] || 'positivo', JSON.stringify(tm), JSON.stringify(ps), origen, pais, oc, gr, relleno(Number(lb), i), prio, estado, por, en === '' ? null : fecha + Number(en) * 60_000, relleno(Number(ln), i));
  });
  return { DB: d1, GROWTH, db };
}
/** GET /api/resenas?r=<rango> as the Worker answers it, at the moment `ahora`. */
export const resenasDe = async (env, rango = '90', ahora = LEIDO + 25 * 60_000) => ({ ...(await reporte(env, rango, ahora)), google: { conectada: CONECTADA, ultima: LEIDO, error: '' } });
export const resenasReales = async (rango = '90', ahora = LEIDO + 25 * 60_000, opts = {}) => resenasDe(envReal(opts), rango, ahora);
