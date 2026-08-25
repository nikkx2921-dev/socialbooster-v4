const express=require("express");
const session=require("express-session");
const bcrypt=require("bcryptjs");
const fs=require("fs"),path=require("path");
const app=express(),PORT=process.env.PORT||3000;
const DATA=path.join(__dirname,"data.json");
const ADMIN_EMAIL=process.env.ADMIN_EMAIL||"admin@socialbooster.local";
const ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||"ChangeMe123!";
if(!fs.existsSync(DATA))fs.writeFileSync(DATA,JSON.stringify({users:[],payments:[],wallets:[],orders:[],services:[
{id:"content-basic",name:"Social Content Starter",price:499,desc:"Content ideas, captions and hashtag suggestions"},
{id:"content-pro",name:"Social Content Pro",price:999,desc:"Content plan, captions and publishing calendar"},
{id:"analytics",name:"Social Analytics Report",price:299,desc:"Performance report and actionable recommendations"},
{id:"strategy",name:"Social Media Strategy",price:1499,desc:"Profile audit, audience strategy and 30-day plan"},
{id:"scheduling",name:"Content Scheduling Setup",price:799,desc:"Set up official API-based publishing workflows"}
]},null,2));
const read=()=>JSON.parse(fs.readFileSync(DATA,"utf8")),save=x=>fs.writeFileSync(DATA,JSON.stringify(x,null,2));
const me=req=>read().users.find(u=>u.id===req.session.userId);
const safe=u=>({id:u.id,name:u.name,email:u.email,createdAt:u.createdAt});
const wallet=(d,id)=>d.wallets.find(w=>w.userId===id)||{userId:id,balance:0};
app.use(express.json());app.use(express.static(path.join(__dirname,"public")));
app.use(session({secret:process.env.SESSION_SECRET||"CHANGE_THIS_SESSION_SECRET",resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:"lax",secure:false,maxAge:604800000}}));

app.get("/api/services",(req,res)=>res.json({services:read().services}));
app.post("/api/register",async(req,res)=>{
 let {name,email,password}=req.body||{},d=read();email=String(email||"").trim().toLowerCase();
 if(String(name||"").trim().length<2||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||String(password||"").length<8)return res.status(400).json({error:"Enter a valid name, email and 8+ character password."});
 if(d.users.some(u=>u.email===email))return res.status(400).json({error:"Email already registered."});
 let u={id:Date.now().toString(),name:String(name).trim(),email,passwordHash:await bcrypt.hash(password,12),createdAt:new Date().toISOString()};
 d.users.push(u);d.wallets.push({userId:u.id,balance:0});save(d);req.session.userId=u.id;res.json({user:safe(u),balance:0});
});
app.post("/api/login",async(req,res)=>{
 let d=read(),u=d.users.find(x=>x.email===String(req.body?.email||"").trim().toLowerCase());
 if(!u||!(await bcrypt.compare(String(req.body?.password||""),u.passwordHash)))return res.status(401).json({error:"Invalid email or password."});
 req.session.userId=u.id;res.json({user:safe(u),balance:wallet(d,u.id).balance});
});
app.post("/api/logout",(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get("/api/me",(req,res)=>{let u=me(req);if(!u)return res.status(401).json({error:"Not signed in"});let d=read();res.json({user:safe(u),balance:wallet(d,u.id).balance})});

app.get("/api/payments",(req,res)=>{let u=me(req);if(!u)return res.status(401).json({error:"Sign in first"});res.json({payments:read().payments.filter(p=>p.userId===u.id)})});
app.post("/api/payments", (req,res)=>{
 let u=me(req);if(!u)return res.status(401).json({error:"Sign in first"});
 let amount=Number(req.body?.amount),utr=String(req.body?.utr||"").trim(),d=read();
 if(!Number.isFinite(amount)||amount<10||amount>100000)return res.status(400).json({error:"Amount must be between ₹10 and ₹100000."});
 if(!/^[A-Za-z0-9-]{6,40}$/.test(utr))return res.status(400).json({error:"Enter a valid UTR/reference number."});
 if(d.payments.some(p=>p.utr.toLowerCase()===utr.toLowerCase()))return res.status(400).json({error:"This UTR has already been submitted."});
 let p={id:"PAY-"+Date.now(),userId:u.id,amount,utr,status:"Pending",createdAt:new Date().toISOString()};
 d.payments.push(p);save(d);res.json({payment:p});
});

app.get("/api/orders",(req,res)=>{let u=me(req);if(!u)return res.status(401).json({error:"Sign in first"});res.json({orders:read().orders.filter(o=>o.userId===u.id)})});
app.post("/api/orders",(req,res)=>{
 let u=me(req);if(!u)return res.status(401).json({error:"Sign in first"});
 let d=read(),s=d.services.find(x=>x.id===req.body?.serviceId),target=String(req.body?.target||"").trim(),w=wallet(d,u.id);
 if(!s||!target)return res.status(400).json({error:"Select a service and enter a target URL."});
 if(w.balance<s.price)return res.status(400).json({error:"Insufficient wallet balance."});
 w.balance-=s.price;
 let o={id:"SB-"+Date.now(),userId:u.id,serviceId:s.id,service:s.name,amount:s.price,target,status:"Processing",createdAt:new Date().toISOString()};
 d.orders.push(o);d.wallets=d.wallets.filter(x=>x.userId!==u.id);d.wallets.push(w);save(d);res.json({order:o,balance:w.balance});
});

function admin(req){return req.session.admin===true}
app.post("/api/admin/login",(req,res)=>{
 const email=String(req.body?.email||"").trim().toLowerCase(),pass=String(req.body?.password||"");
 if(email!==ADMIN_EMAIL.toLowerCase()||pass!==ADMIN_PASSWORD)return res.status(401).json({error:"Invalid admin credentials."});
 req.session.admin=true;res.json({ok:true});
});
app.post("/api/admin/logout",(req,res)=>{req.session.admin=false;res.json({ok:true})});
app.get("/api/admin/me",(req,res)=>res.json({admin:admin(req)}));
app.get("/api/admin/payments",(req,res)=>{
 if(!admin(req))return res.status(403).json({error:"Admin only"});
 let d=read();res.json({payments:d.payments.map(p=>({...p,user:d.users.find(u=>u.id===p.userId)?.email||"unknown"}))});
});
app.post("/api/admin/payments/:id/approve",(req,res)=>{
 if(!admin(req))return res.status(403).json({error:"Admin only"});
 let d=read(),p=d.payments.find(x=>x.id===req.params.id);if(!p)return res.status(404).json({error:"Payment not found"});
 if(p.status!=="Pending")return res.status(400).json({error:"Payment is already processed."});
 let w=wallet(d,p.userId);w.balance+=p.amount;p.status="Approved";p.reviewedAt=new Date().toISOString();d.wallets=d.wallets.filter(x=>x.userId!==p.userId);d.wallets.push(w);d.payments=d.payments;save(d);res.json({ok:true});
});
app.post("/api/admin/payments/:id/reject",(req,res)=>{
 if(!admin(req))return res.status(403).json({error:"Admin only"});
 let d=read(),p=d.payments.find(x=>x.id===req.params.id);if(!p)return res.status(404).json({error:"Payment not found"});
 if(p.status!=="Pending")return res.status(400).json({error:"Payment is already processed."});
 p.status="Rejected";p.reviewedAt=new Date().toISOString();save(d);res.json({ok:true});
});
app.get("/api/admin/stats",(req,res)=>{
 if(!admin(req))return res.status(403).json({error:"Admin only"});
 let d=read();res.json({users:d.users.length,pending:d.payments.filter(p=>p.status==="Pending").length,orders:d.orders.length,approvedValue:d.payments.filter(p=>p.status==="Approved").reduce((a,p)=>a+p.amount,0)});
});
app.listen(PORT,()=>console.log(`SocialBooster V4 running at http://localhost:${PORT}`));