const P=(name,dur,free=0,cap=0)=>({name,dur,free,cap});let n=1;const S=(name,title,procs)=>({id:n++,name,title,procs});
const ph=[['THANH','X.Bóp 15p'],['NHUNG','K.Giãn 15p'],['XUÂN','X.Bóp 15p'],['THIỆN','Nến 20p'],['ĐÔNG','Đ.Xung 15p'],['ĐẠT','Đ.Phân 15p'],['HỒNG L','V.Sóng 15p'],['BS ĐĂNG','S.Âm 15p'],['M.Hồng','D.Cụ 20p'],['M. PHƯƠNG','H.Ngoài 15p']].map(([a,p])=>S(a,'',[p]));
ph.push(S('HẢI','',['Thủy châm 10p','Đ.Châm 5p']));
const yp=[P('Điện châm',25,5),P('Thủy châm',25,10),P('Xoa bóp bấm huyệt',20),P('Giác hơi',15),P('Chườm ngải',20,2),P('Xông hơi thuốc',15,0,10),P('Cấy chỉ',30)];
const all=yp.map(x=>x.name),dd=['Thủy châm','Xoa bóp bấm huyệt','Giác hơi','Chườm ngải','Xông hơi thuốc'];
const bs='Bùi Thị Vinh,Hoàng Thanh Lương,Lê Thị Thanh Huyền,Nguyễn Đức Vinh,Đoàn Thị Thu Hằng,Hoàng Thị Tâm,Phùng Đức Hai Thành,Hoàng Thị Kiều Linh,Đỗ Thị Thanh,Nguyễn Thị Hoàng Yến,Nguyễn Thị Hoàng Dung,Nguyễn Thị Minh Phương,Kiều Thị Huyền Trang,Nguyễn Thị Thu Phương'.split(',');
const dn='Lê Thị Thu Ngần,Nguyễn Thị Hoài,Nguyễn Như Ý,Đặng Thị Tho,Lê Thị Huyền,Dương Thị Tuyên,Nguyễn Thị Thuỷ,Nguyễn Thị Thanh Vân,Nguyễn Thị Hương,Dư Thị Hồng Ngân,Trần Thị Liên'.split(',');
const ys=[...bs.map(a=>S(a,'Bác sĩ',all)),...dn.map(a=>S(a,'Điều dưỡng',dd)),S('Lê Thị Thanh Tâm','Điều dưỡng',['Xoa bóp bấm huyệt'])];
const base={patients:[],sched:{}};
module.exports=[
{code:'PHCN',name:'Khoa Phục hồi chức năng',user:['phcn','phcn123'],data:{...base,shifts:[[450,750],[810,1110]],staff:ph,procs:[P('X.Bóp 15p',15),P('K.Giãn 15p',15),P('Nến 20p',20),P('Đ.Xung 15p',15),P('Đ.Phân 15p',15),P('V.Sóng 15p',15),P('S.Âm 15p',15),P('D.Cụ 20p',20),P('H.Ngoài 15p',15),P('Thủy châm 10p',10),P('Đ.Châm 5p',5)]}},
{code:'YHCT',name:'Khoa Y học cổ truyền',user:['yhct','yhct123'],data:{...base,shifts:[[450,720],[810,1020]],staff:ys,procs:yp}}];
