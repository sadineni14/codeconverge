import {useMemo,useState} from 'react';
import {Upload,Download} from 'lucide-react';
import api from '../api';
import {columns,downloadCsv,parseRosterCsv,readRoster,rosterCsv,validateRoster} from '../utils/rosterFiles';

const example={name:'Example Student',email:'example@example.edu',rollNumber:'23CSBS001',dept:'CSBS',academicYear:4,batch:'2023–2027',leetcodeUsername:''};
export default function StudentBulkImport({onComplete}){
  const [csv,setCsv]=useState(''),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[results,setResults]=useState([]),[saved,setSaved]=useState(true);
  const {rows,parseError}=useMemo(()=>{
    if(!csv.trim()) return {rows:[],parseError:''};
    try{return {rows:parseRosterCsv(csv),parseError:''};}catch(e){return {rows:[],parseError:e.message};}
  },[csv]);
  const errors=useMemo(()=>validateRoster(rows),[rows]);
  const good=rows.filter((_,i)=>!errors[i]).length;
  const created=results.filter(r=>r.status==='created');
  const disabled=busy||loading||!saved;
  async function load(e){
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    setError('');setLoading(true);setResults([]);setCsv('');
    try{
      const parsed=await readRoster(file);
      if(parsed.length>500) throw new Error('Maximum 500 students per file. Split larger files.');
      if(!parsed.length)throw new Error('No student rows found.');
      setCsv(rosterCsv(parsed));
    }catch(e){setError(e.message||'Could not read this file.');}finally{setLoading(false);}
  }
  async function commit(){
    if(!good||rows.length>500||!saved)return;
    setBusy(true);setResults([]);setError('');
    const pending=rows.map((student,index)=>({student,index})).filter(r=>!errors[r.index]);
    const out=rows.flatMap((student,index)=>errors[index]?[{student,index,status:'skipped',reason:errors[index]}]:[]);
    try{
      for(let at=0;at<pending.length;at+=25){
        const group=pending.slice(at,at+25);
        const {data}=await api.post('/admin/students/bulk',{students:group.map(r=>r.student)});
        if(!Array.isArray(data.results))throw new Error('Unexpected import response.');
        for(const result of data.results){
          const row=group[result.index];
          if(row)out.push({...row,...result,index:row.index});
        }
        setResults([...out]);
        if(out.some(r=>r.status==='created'))setSaved(false);
      }
    }catch(e){setError(e.response?.data?.error||'Import interrupted. Download created credentials; check the directory before retrying.');}
    finally{setResults([...out]);setBusy(false);onComplete?.();}
  }
  return <section className="p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold flex gap-2 items-center"><Upload size={19}/> Bulk student import</h2><p className="text-xs text-slate-500">Excel (.xlsx), CSV, or text-based PDF · up to 500 students</p></div>
      <button className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm" onClick={()=>downloadCsv('student-import-template.csv',columns,[columns.map(c=>example[c])])}>Download Excel-compatible template</button>
    </div>
    <p className="text-sm text-slate-600 dark:text-slate-400">Use the template headers; one student per row. PDF must contain a selectable, single-line table with these headers. Review every row before importing. Existing accounts are skipped, not overwritten.</p>
    <label className="block text-sm font-semibold">Upload roster<input aria-label="Upload roster" disabled={disabled} type="file" accept=".xlsx,.csv,.pdf" onChange={load} className="block mt-2 w-full text-xs file:mr-3 file:rounded-lg file:bg-indigo-600 file:text-white file:border-0 file:px-3 file:py-2"/></label>
    {loading&&<p role="status">Reading file…</p>}
    <label className="block text-xs font-semibold">Review/edit extracted CSV
      <textarea aria-label="Review roster CSV" rows={5} disabled={disabled} value={csv} onChange={e=>{setCsv(e.target.value);setResults([]);}} placeholder={columns.join(',')} className="mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-700 p-2 font-mono text-xs bg-slate-50 dark:bg-slate-950"/>
    </label>
    {(error||parseError)&&<p role="alert" className="text-rose-500 text-sm">{error||parseError}</p>}
    {rows.length>0&&<>
      <p className="text-sm font-semibold">{rows.length} rows · {good} ready · {rows.length-good} invalid/duplicate{rows.length>500?' · Split into files of at most 500':''}</p>
      <div className="overflow-x-auto max-h-72"><table className="text-xs w-full text-left"><thead><tr>{['Name','Email','Roll','Dept','Year','Validation'].map(c=><th key={c} className="p-2">{c}</th>)}</tr></thead><tbody>{rows.slice(0,500).map((r,i)=><tr key={i} className="border-t border-slate-200 dark:border-slate-800">{[r.name,r.email,r.rollNumber,r.dept,r.academicYear,errors[i]||'Ready'].map((v,j)=><td key={j} className="p-2">{v}</td>)}</tr>)}</tbody></table></div>
      <button disabled={disabled||!good||rows.length>500||results.length>0} onClick={commit} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold text-sm disabled:opacity-50">{busy?'Importing…':'Import '+good+' valid students'}</button>
    </>}
    {results.length>0&&<div role="status" className="space-y-2 text-sm">
      <p>{created.length} created · {results.length-created.length} skipped</p>
      {created.length>0&&<><button disabled={busy} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white disabled:opacity-50" onClick={()=>{downloadCsv('student-temporary-logins-PRIVATE.csv',['Name','Email','Roll Number','B.Tech Year','Temporary Password'],created.map(r=>[r.student.name,r.student.email,r.student.rollNumber,r.student.academicYear,r.password]));setSaved(true);}}><Download size={16}/> Download private login credentials</button><p className="text-amber-600 dark:text-amber-300">Save before leaving this page. Share each student's credentials only with that student. They must change the temporary password on first sign-in.</p></>}
      {results.filter(r=>r.status!=='created').map(r=><p key={r.index}>Row {r.index+2}: {r.student.email} — {r.reason}</p>)}
    </div>}
  </section>;
}
