const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const jwt=require('jsonwebtoken');
const bcrypt=require('bcryptjs');
const User=require('../models/User');
const Progress=require('../models/Progress');
const {normalizeRosterRow}=require('../utils/studentRoster');
const admin=require('../routes/admin');
const auth=require('../routes/auth');
const profile=require('../routes/profile');

test('roster rows normalize and reject invalid year, role escalation, bad email',()=>{
  const row={name:'Example',email:'EXAMPLE@EXAMPLE.EDU',rollNumber:'23iot01',dept:'iot',academicYear:'3',role:'admin'};
  const valid=normalizeRosterRow(row);
  assert.deepEqual(valid.errors,[]);
  assert.equal(valid.student.email,'example@example.edu');
  assert.equal(valid.student.academicYear,3);
  assert.equal(valid.student.role,undefined);
  assert.ok(normalizeRosterRow({...row,academicYear:5}).errors.length);
  assert.ok(normalizeRosterRow({...row,email:'vucsbsiot@gmail.com'}).errors.length);
});

test('admin import, one-time login, year registration and all-student report',async()=>{
  const secret='synthetic-test-secret';
  process.env.JWT_SECRET=secret;
  const students=[
    {_id:'admin',name:'Admin',email:'admin@example.invalid',role:'admin',passwordHash:await bcrypt.hash('AdminFixture!1',4)},
    {_id:'legacy',name:'Legacy',email:'legacy@example.invalid',role:'student',batch:'IOT',passwordHash:await bcrypt.hash('LegacyFixture!1',4),leetcodeStats:{totalSolved:3,easy:1,medium:2,hard:0},streak:{current:2,lastActiveDay:'2027-01-02'},totalStudySeconds:120,dailyStudy:[{day:'2027-01-02',seconds:120}]}
  ];
  const originals={};
  for(const k of ['findById','findOne','find','create','updateOne']) originals[k]=User[k];
  const originalAggregate=Progress.aggregate;
  function query(value){
    const model=value?{...value,save:async function(){Object.assign(value,this);}}:null;
    return {select(){return this;},collation(){return this;},lean:async()=>value?Object.fromEntries(Object.entries(value).filter(([k])=>!['passwordHash','mustChangePassword'].includes(k))):null,then(resolve,reject){return Promise.resolve(model).then(resolve,reject);}};
  }
  User.findById=id=>query(students.find(s=>s._id===id));
  User.findOne=filter=>query(students.find(s=>(filter.$or||[filter]).some(f=>Object.entries(f).every(([k,v])=>String(s[k]||'').toLowerCase()===String(v).toLowerCase()))));
  User.create=async data=>{const created={...data,_id:'new-'+students.length};students.push(created);return created;};
  User.updateOne=async(filter,update)=>{const found=students.find(s=>Object.entries(filter).every(([k,v])=>s[k]===v));if(found)Object.assign(found,update.$set);return {matchedCount:found?1:0};};
  User.find=filter=>({select(){return this;},lean:async()=>students.filter(s=>s.role===filter.role).map(({passwordHash,mustChangePassword,email,...s})=>s)});
  Progress.aggregate=async()=>[{_id:'legacy',count:2}];
  const app=express();
  app.use(express.json());app.use('/api/admin',admin);app.use('/api/auth',auth);app.use('/api/profile',profile);
  const listener=app.listen(0,'127.0.0.1');
  await new Promise(r=>listener.once('listening',r));
  const base='http://127.0.0.1:'+listener.address().port+'/api';
  const token=id=>jwt.sign({id},secret);
  async function call(path,body,id){
    const r=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(id?{Authorization:'Bearer '+token(id)}:{})},...(body?{body:JSON.stringify(body)}:{})});
    return {status:r.status,headers:r.headers,body:path.includes('.csv')&&r.ok?await r.text():await r.json()};
  }
  try{
    const row={name:'=Example',email:'new@example.invalid',rollNumber:'23CSBS001',dept:'CSBS',academicYear:'4',role:'admin'};
    assert.equal((await call('/admin/students/bulk',{students:[row]},'legacy')).status,403);
    const imported=await call('/admin/students/bulk',{students:[row,row,{...row,email:'bad'}]},'admin');
    assert.equal(imported.status,200);
    assert.equal(imported.body.results[0].status,'created');
    assert.equal(imported.body.results[1].status,'skipped');
    assert.equal(imported.body.results[2].status,'skipped');
    assert.equal(students[2].role,'student');
    const password=imported.body.results[0].password;
    assert.ok(await bcrypt.compare(password,students[2].passwordHash));
    assert.equal((await call('/admin/students/bulk',{students:[row]},'admin')).body.results[0].status,'skipped');
    const login={email:row.email,password,academicYear:4};
    const initial=await call('/auth/login',login);
    assert.equal(initial.status,428);assert.equal(initial.body.token,undefined);
    const change=await call('/auth/login',{...login,newPassword:'NewFixture!123'});
    assert.equal(change.status,200);assert.ok(change.body.token);assert.equal(change.body.user.passwordHash,undefined);
    assert.equal((await call('/auth/login',login)).status,401);
    assert.equal((await call('/auth/login',{...login,password:'NewFixture!123',academicYear:3})).status,400);
    const legacy=await call('/auth/login',{email:'legacy@example.invalid',password:'LegacyFixture!1',academicYear:2});
    assert.equal(legacy.status,200);assert.equal(legacy.body.user.academicYear,2);
    const registration={name:'Self Register',email:'register@example.invalid',password:'RegisterFixture!1',dept:'IOT',academicYear:1};
    assert.equal((await call('/auth/register',{...registration,academicYear:9})).status,400);
    assert.equal((await call('/auth/register',registration)).status,201);
    assert.equal((await call('/profile/leaderboard.csv',null,'legacy')).status,403);
    assert.equal((await call('/profile/leaderboard.csv',null)).status,401);
    const report=await call('/profile/leaderboard.csv',null,'admin');
    assert.equal(report.status,200);assert.match(report.body,/Recorded Study Minutes/);assert.match(report.body,/Legacy/);assert.match(report.body,/'=Example/);assert.match(report.body,/Self Register/);assert.doesNotMatch(report.body,/example\.invalid|passwordHash/);
    const filtered=await call('/profile/leaderboard.csv?dept=IOT&year=2',null,'admin');
    assert.match(filtered.body,/Legacy/);assert.doesNotMatch(filtered.body,/Example|Self Register/);
  }finally{await new Promise(r=>listener.close(r));Object.assign(User,originals);Progress.aggregate=originalAggregate;}
});
