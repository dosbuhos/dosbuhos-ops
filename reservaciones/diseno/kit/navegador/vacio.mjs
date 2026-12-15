// juice and cheerio only run in Node, when the kit writes the references; the browser never calls them.
const no = () => { throw new Error('Solo en Node'); };
export default no; export const load = no;
