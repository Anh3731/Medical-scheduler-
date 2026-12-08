const fs=require('fs'),path=require('path'),express=require('express'),{Pool}=require('pg'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSL==='1'?{rejectUnauthorized:false}:false});
const SECRET=process.env.JWT_SECRET||'doi-khoa-bi-mat-truoc-khi-dua-len-mang';
const q=async(t,p)=>(await pool.query(t,p)).rows;
const app=express();app.use(express.json({limit:'10mb'}));app.use(express.static(path.join(__dirname,'public')));
const wrap=f=>(req,res)=>f(req,res).catch(e=>{console.error(e);const dup=e.code==='23505';res.status(dup?409:500).json({error:dup?'Mã khoa hoặc tên đăng nhập đã tồn tại':'Lỗi máy chủ'})});
const auth=async(req,res,next)=>{try{const t=jwt.verify((req.headers.authorization||'').slice(7),SECRET);
 const[u]=await q('select id,username,role,dept_id,locked from users where id=$1',[t.id]);if(!u||u.locked)throw 0;req.u=u;next()}
 catch{res.status(401).json({error:'Chưa đăng nhập hoặc tài khoản bị khóa'})}};
const admin=(req,res,next)=>req.u.role==='admin'?next():res.status(403).json({error:'Chỉ quản trị viên được thực hiện'});
const audit=(user,code,a)=>q('insert into audit(username,dept_code,action) values($1,$2,$3)',[user,code,a]);
const EMPTY={shifts:[[450,720],[810,1020]],procs:[],staff:[],patients:[],sched:{}};

app.post('/api/login',wrap(async(req,res)=>{const[u]=await q('select * from users where username=$1',[String(req.body.username||'')]);
 if(!u||!(await bcrypt.compare(String(req.body.password||''),u.hash)))return res.status(401).json({error:'Sai tên đăng nhập hoặc mật khẩu'});
 if(u.locked)return res.status(403).json({error:'Tài khoản đã bị khóa'});
 const[d]=u.dept_id?await q('select code from depts where id=$1',[u.dept_id]):[{}];await audit(u.username,d.code||null,'Đăng nhập');
 res.json({token:jwt.sign({id:u.id},SECRET,{expiresIn:'12h'}),username:u.username,role:u.role,deptId:u.dept_id})}));
// Khoa: người dùng khoa chỉ nhận/ghi được khoa của mình (phân quyền ở máy chủ)
app.get('/api/depts',auth,wrap(async(req,res)=>res.json(req.u.role==='admin'?await q('select id,code,name,data from depts order by id'):await q('select id,code,name,data from depts where id=$1',[req.u.dept_id]))));
app.put('/api/depts/:id/data',auth,wrap(async(req,res)=>{const id=+req.params.id;
 if(req.u.role!=='admin'&&req.u.dept_id!==id)return res.status(403).json({error:'Không có quyền với khoa này'});
 const[d]=await q('update depts set data=$1 where id=$2 returning code',[req.body.data,id]);if(!d)return res.status(404).json({error:'Không có khoa'});
 await audit(req.u.username,d.code,String(req.body.action||'Cập nhật dữ liệu').slice(0,300));res.json({ok:1})}));
app.post('/api/depts',auth,admin,wrap(async(req,res)=>{const c=String(req.body.code||'').trim().toUpperCase(),n=String(req.body.name||'').trim();
 if(!c||!n)return res.status(400).json({error:'Thiếu mã hoặc tên khoa'});await q('insert into depts(code,name,data) values($1,$2,$3)',[c,n,EMPTY]);await audit(req.u.username,c,'Tạo khoa');res.json({ok:1})}));
app.patch('/api/depts/:id',auth,admin,wrap(async(req,res)=>{const[d]=await q('update depts set name=$1 where id=$2 returning code',[String(req.body.name||'').trim(),+req.params.id]);await audit(req.u.username,d?.code,'Sửa tên khoa');res.json({ok:1})}));
app.delete('/api/depts/:id',auth,admin,wrap(async(req,res)=>{const[d]=await q('select code from depts where id=$1',[+req.params.id]);
 if(!d||req.body.confirm!==d.code)return res.status(400).json({error:'Mã khoa xác nhận không khớp'});
 await q('delete from depts where id=$1',[+req.params.id]);await audit(req.u.username,d.code,'Xóa khoa và toàn bộ dữ liệu liên quan');res.json({ok:1})}));
// Tài khoản
app.get('/api/users',auth,admin,wrap(async(req,res)=>res.json(await q("select u.id,u.username,u.locked,d.code dept_code from users u join depts d on d.id=u.dept_id where u.role='staff' order by u.id"))));
app.post('/api/users',auth,admin,wrap(async(req,res)=>{const{username,password,deptId}=req.body;
 if(!username||String(password||'').length<8)return res.status(400).json({error:'Tên đăng nhập bắt buộc, mật khẩu tối thiểu 8 ký tự'});
 await q("insert into users(username,hash,role,dept_id) values($1,$2,'staff',$3)",[String(username).trim(),await bcrypt.hash(String(password),10),+deptId]);await audit(req.u.username,null,'Tạo tài khoản '+username);res.json({ok:1})}));
app.patch('/api/users/:id/lock',auth,admin,wrap(async(req,res)=>{const[u]=await q("update users set locked=not locked where id=$1 and role='staff' returning username,locked",[+req.params.id]);await audit(req.u.username,null,(u.locked?'Khóa ':'Mở khóa ')+u.username);res.json({ok:1})}));
app.delete('/api/users/:id',auth,admin,wrap(async(req,res)=>{const[u]=await q("delete from users where id=$1 and role='staff' returning username",[+req.params.id]);await audit(req.u.username,null,'Xóa tài khoản '+u?.username);res.json({ok:1})}));
// Nhật ký, sao lưu
app.get('/api/audit',auth,wrap(async(req,res)=>{const s="select to_char(at at time zone 'Asia/Ho_Chi_Minh','DD/MM/YYYY HH24:MI') t,username u,coalesce(dept_code,'-') d,action a from audit";
 res.json(req.u.role==='admin'?await q(s+' order by id desc limit 200'):await q(s+' where dept_code=(select code from depts where id=$1) order by id desc limit 100',[req.u.dept_id]))}));
app.get('/api/backup',auth,admin,wrap(async(req,res)=>res.json({depts:await q('select code,name,data from depts order by id')})));
app.post('/api/restore',auth,admin,wrap(async(req,res)=>{for(const d of req.body.depts||[])await q('insert into depts(code,name,data) values($1,$2,$3) on conflict(code) do update set name=excluded.name,data=excluded.data',[d.code,d.name,d.data]);
 await audit(req.u.username,null,'Khôi phục từ bản sao lưu');res.json({ok:1})}));

(async()=>{await pool.query(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
 if(!(await q("select 1 from users where role='admin'")).length)await q("insert into users(username,hash,role) values('admin',$1,'admin')",[await bcrypt.hash(process.env.ADMIN_PASSWORD||'admin123',10)]);
 if(!(await q('select 1 from depts')).length)for(const s of require('./seed')){const[d]=await q('insert into depts(code,name,data) values($1,$2,$3) returning id',[s.code,s.name,s.data]);
  await q("insert into users(username,hash,role,dept_id) values($1,$2,'staff',$3)",[s.user[0],await bcrypt.hash(s.user[1],10),d.id])}
 app.listen(process.env.PORT||3000,()=>console.log('Chạy tại cổng '+(process.env.PORT||3000)))})().catch(e=>{console.error(e);process.exit(1)});
