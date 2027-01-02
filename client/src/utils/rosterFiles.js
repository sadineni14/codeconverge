import Papa from 'papaparse';

export const columns = ['name','email','rollNumber','dept','academicYear','batch','leetcodeUsername'];
const aliases = {
  name:['name','studentname','fullname'], email:['email','emailid','mailid','studentemail','emailaddress'],
  rollNumber:['rollnumber','rollno','roll','registrationnumber','registrationno','regno','studentid'],
  dept:['dept','department','branch','programme','program'], academicYear:['academicyear','year','btechyear','studyyear','yearofstudy'],
  batch:['batch','cohort'], leetcodeUsername:['leetcodeusername','leetcode','leetcodeid','leetcodehandle'],
};
const key = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g,'');
const field = value => columns.find(c=>aliases[c].includes(key(value)));
const required = columns.slice(0,5);
const text = v => String(v ?? '').trim();
function fromGrid(data) {
  const index = data.findIndex(row=>required.every(c=>row.some(v=>field(v)===c)));
  if(index<0) throw new Error('Header must include Name, Email, Roll Number, Dept and B.Tech Year. Download our template.');
  const mapped=data[index].map(field);
  return data.slice(index+1).filter(row=>row.some(v=>text(v))).filter(row=>!required.every(c=>row.some(v=>field(v)===c))).map(row=>{
    const obj=Object.fromEntries(columns.map(c=>[c,'']));
    mapped.forEach((c,i)=>{if(c) obj[c]=text(row[i]);});
    return obj;
  });
}
export function parseRosterCsv(csv) {
  const {data,errors}=Papa.parse(csv,{skipEmptyLines:'greedy'});
  if(errors.some(e=>e.type==='Quotes')) throw new Error('Invalid quoted CSV row.');
  return fromGrid(data);
}
export function rosterCsv(rows) {
  return Papa.unparse({fields:columns,data:rows.map(r=>columns.map(c=>r[c]??''))});
}
export function downloadCsv(filename, fields, rows) {
  const csv=Papa.unparse({fields,data:rows},{escapeFormulae:true});
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}

async function pdfRows(file) {
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const {default: worker}=await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc=worker;
  const task=pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,enableXfa:false});
  const doc=await task.promise;
  let boundaries=null, names=null; const rows=[];
  try {
    if(doc.numPages>60) throw new Error('Use a PDF with at most 60 pages.');
    for(let n=1;n<=doc.numPages;n++){
      const page=await doc.getPage(n);
      const {items}=await page.getTextContent();
      const lines=[];
      for(const i of items){
        if(!i.str?.trim()) continue;
        const [,,,,x,y]=i.transform;
        let line=lines.find(l=>Math.abs(l.y-y)<3);
        if(!line){line={y,cells:[]};lines.push(line);}
        line.cells.push({x,w:i.width,t:i.str.trim()});
      }
      for(const line of lines.sort((a,b)=>b.y-a.y)){
        const chunks=[];
        for(const cell of line.cells.sort((a,b)=>a.x-b.x)){
          const prev=chunks.at(-1);
          if(prev && cell.x-(prev.x+prev.w)<5){
            prev.t+=' '+cell.t;prev.w=cell.x+cell.w-prev.x;
          }else chunks.push({...cell});
        }
        const labels=chunks.map(c=>field(c.t));
        if(required.every(c=>labels.includes(c))){
          const header=chunks.filter((c,i)=>labels[i]); names=header.map(c=>field(c.t)); boundaries=header.map(c=>c.x);
          continue;
        }
        if(!boundaries) continue;
        const row=Object.fromEntries(columns.map(c=>[c,'']));
        for(const c of chunks){
          let col=boundaries.findLastIndex(x=>c.x>=x-4);
          if(col<0) continue;
          const name=names[col]; row[name]=[row[name],c.t].filter(Boolean).join(' ');
        }
        // Only one-line rows with an email are trusted for extraction.
        if(row.email.includes('@') || (row.name && (row.rollNumber || row.dept))) rows.push(row);
        else if(chunks.some(c=>c.t.includes('@'))) throw new Error('PDF email column could not be aligned. Use Excel/CSV instead.');
      }
      page.cleanup();
    }
    if(!rows.length) throw new Error('No student table found. Use a text-selectable PDF with template headers and one row per student (not a scan).');
    return rows;
  } finally { await task.destroy(); }
}
export async function readRoster(file) {
  if(!file || file.size>5*1024*1024) throw new Error('Choose a file up to 5 MB.');
  const name=file.name.toLowerCase();
  if(name.endsWith('.csv')) return parseRosterCsv(await file.text());
  if(name.endsWith('.xlsx')){
    const {readSheet}=await import('read-excel-file/browser');
    return fromGrid(await readSheet(file,1));
  }
  if(name.endsWith('.pdf')) return pdfRows(file);
  throw new Error('Choose .xlsx, .csv or text-based .pdf. Save old .xls files as .xlsx.');
}

export function validateRoster(rows){
  const emails=new Set(),rolls=new Set();
  return rows.map(row=>{
    const problems=[],email=text(row.email).toLowerCase(),roll=text(row.rollNumber).toUpperCase();
    if(!text(row.name)) problems.push('Name missing');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push('Invalid email');
    if(!/^[A-Z0-9][A-Z0-9._/-]*$/.test(roll)) problems.push('Invalid roll no');
    if(!['CSBS','IOT'].includes(text(row.dept).toUpperCase())) problems.push('Invalid department');
    if(!/^[1-4]$/.test(text(row.academicYear))) problems.push('Invalid year');
    if(emails.has(email)||rolls.has(roll)) problems.push('Duplicate in file');
    if(email) emails.add(email); if(roll) rolls.add(roll);
    return problems.join('; ');
  });
}
