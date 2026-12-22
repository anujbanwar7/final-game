import express from 'express';
import {fileURLToPath} from 'node:url';
import {checkPuzzle} from './dist/puzzles.js';
const app=express();
app.use(express.json({limit:'16kb'}));
app.get('/api/health',(_req,res)=>res.json({ok:true,server:'express'}));
app.post('/api/check',(req,res)=>{
 const {level,code}=req.body??{};
 if(!Number.isInteger(level)||level<0||level>4||typeof code!=='string') return res.status(400).json({ok:false,message:'Invalid request.'});
 res.json(checkPuzzle(level,code));
});
app.use(express.static(fileURLToPath(new URL('./dist',import.meta.url))));
app.listen(Number(process.env.PORT)||3000,()=>console.log('Snooze Monster running at http://localhost:'+(process.env.PORT||3000)));
