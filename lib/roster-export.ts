import {strToU8, zipSync} from 'fflate';

export type RosterEntry = {gamer_tag: string; team: string};
const headings = ['Gamer tag', 'Equipo'];

export function rosterCsv(entries: RosterEntry[]) {
  function quote(value: string) {
    const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  return '\uFEFF' + [headings, ...entries.map(row => [row.gamer_tag, row.team])]
    .map(row => row.map(quote).join(',')).join('\r\n');
}

export function rosterWorkbook(entries: RosterEntry[]) {
  function escape(value: string) {
    return Array.from(value).filter(c => c === '\t' || c === '\n' || c === '\r' || (c >= ' ' && c !== '\uFFFE' && c !== '\uFFFF'))
      .join('').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  }
  const rows = [headings, ...entries.map(row => [row.gamer_tag, row.team])];
  const sheet = rows.map((row,i) => '<row r="'+(i+1)+'">'+row.map((value,j)=>
    '<c r="'+(j===0?'A':'B')+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+escape(value)+'</t></is></c>'
  ).join('')+'</row>').join('');
  const ns = 'http://schemas.openxmlformats.org';
  const rel = ns+'/officeDocument/2006/relationships';
  const book = ns+'/spreadsheetml/2006/main';
  const relationships = (type:string,target:string) =>
    '<Relationships xmlns="'+ns+'/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>';
  return zipSync({
    '[Content_Types].xml': strToU8('<Types xmlns="'+ns+'/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
    '_rels/.rels': strToU8(relationships('officeDocument','xl/workbook.xml')),
    'xl/workbook.xml': strToU8('<workbook xmlns="'+book+'" xmlns:r="'+rel+'"><sheets><sheet name="Participantes" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels': strToU8(relationships('worksheet','worksheets/sheet1.xml')),
    'xl/worksheets/sheet1.xml': strToU8('<worksheet xmlns="'+book+'"><sheetData>'+sheet+'</sheetData></worksheet>'),
  });
}
