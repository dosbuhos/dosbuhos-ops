// Parrot's guest count on a dine-in check, with the one mistake that is plain to see taken out. When a table's bill is
// split, Parrot copies the table's guest count onto every part: on 16 Dec 2026 one group split its bill into six checks
// between 3:17 and 3:21 pm, each with one or two dishes and each saying "7 guests", so one table of about 7 counted as
// 42 and the day read 75 people instead of about 40 (Eric asked how that could be). Such parts are one table: its
// people count once, on the first part.
//
// The rule, so a manager can check it: three or more dine-in checks opened within 10 minutes of each other with the same
// guest count, 3 or more, each under $150 a head without IVA. Two parties of the same size sitting down together each
// spend more than that a head, so they still count apart. A single check with a count that looks too high (7 guests for
// one glass and a salad) is left as typed: nothing in the data says how many really sat there.

/** The limits of the rule. */
export const DIVIDIDA = { minimoPersonas: 3, partes: 3, ventanaMs: 10 * 60_000, porPersonaMinor: 15000 };

const D = DIVIDIDA;
/** A check `s` that looks like a part of the same split bill as check `t`. */
const parte = (s, t) => `${s}.local_date = ${t}.local_date AND ${s}.order_type = 'DINE_IN' AND ${s}.status = 'FINISHED' AND ${s}.customers = ${t}.customers
    AND (${s}.total_minor - ${s}.taxes_minor) < ${s}.customers * ${D.porPersonaMinor}`;

/**
 * SQL for the guests of the dine-in check `t` (the table's name or alias in the query): Parrot's count, or 0 for every
 * part of a split bill after the first (parts opened in the same instant go by their id). Cheap: the subqueries only run for checks of 3 or more guests under $150 a head,
 * and look at that one day (pos_orders_date).
 */
export const comensalesSql = (t = 'pos_orders') => `(CASE WHEN ${t}.customers >= ${D.minimoPersonas} AND (${t}.total_minor - ${t}.taxes_minor) < ${t}.customers * ${D.porPersonaMinor}
  AND (SELECT COUNT(*) FROM pos_orders pd WHERE ${parte('pd', t)} AND pd.created_at BETWEEN ${t}.created_at - ${D.ventanaMs} AND ${t}.created_at + ${D.ventanaMs}) >= ${D.partes}
  AND EXISTS (SELECT 1 FROM pos_orders pd WHERE ${parte('pd', t)} AND pd.created_at >= ${t}.created_at - ${D.ventanaMs}
    AND (pd.created_at < ${t}.created_at OR (pd.created_at = ${t}.created_at AND pd.uuid < ${t}.uuid)))
  THEN 0 ELSE COALESCE(${t}.customers, 0) END)`;
