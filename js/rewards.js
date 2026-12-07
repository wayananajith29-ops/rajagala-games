import {rank} from './progression.js';
import {dateKey} from './ui.js';

export const certificateRequirement = 5;
export function downloadCertificate(profile) {
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=1018;
  const g=canvas.getContext('2d');
  const bg=g.createLinearGradient(0,0,1440,1018);bg.addColorStop(0,'#412a1b');bg.addColorStop(1,'#1c120d');
  g.fillStyle=bg;g.fillRect(0,0,1440,1018);
  g.strokeStyle='#d2ac70';
  for(const [inset,width] of [[33,4],[49,1],[64,2]]){g.lineWidth=width;g.strokeRect(inset,inset,1440-inset*2,1018-inset*2);}
  for(const x of [85,1355])for(const y of [85,933]){
    g.save();g.translate(x,y);g.rotate(Math.PI/4);g.strokeRect(-11,-11,22,22);g.restore();
  }
  g.textAlign='center';
  const write=(text,y,font,color='#f1dfbe')=>{g.font=font;g.fillStyle=color;g.fillText(text,720,y,1250);};
  write('RAJAGALA PLAY',178,'bold 28px Georgia','#e4b976');
  write('Heritage Gaming Arcade',222,'23px Georgia');
  write('Rajagala Heritage Explorer',368,'bold 66px Georgia','#f8deb1');
  write('Awarded to',442,'25px Arial');
  write(profile.name,544,'bold 67px Georgia','#efc585');
  g.beginPath();g.moveTo(340,577);g.lineTo(1100,577);g.stroke();
  write(Object.keys(profile.wins).length+' games completed  ·  '+profile.xp+' XP',652,'31px Arial');
  write(rank(profile).name+'  ·  '+dateKey(),714,'28px Georgia','#e9c697');
  write('Digital game achievement for exploring Rajagala heritage',850,'25px Arial');
  write('For entertainment and education. No official qualification is awarded.',889,'21px Arial','#d8b995');
  canvas.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;link.download='Rajagala_Heritage_Explorer.png';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  },'image/png');
}
let qrScript;
export async function makeQR(url, canvas) {
  if (!window.qrcode) {
    qrScript ??= new Promise((resolve,reject)=>{
      const script=document.createElement('script'); script.src='./assets/vendor/qrcode.js';
      script.onload=resolve;script.onerror=()=>{qrScript=null;script.remove();reject(new Error('QR encoder unavailable.'));};
      document.head.append(script);
    });
    await qrScript;
  }
  const qr=window.qrcode(0,'M');qr.addData(url);qr.make();
  const n=qr.getModuleCount(),scale=Math.floor(300/(n+8));
  canvas.width=canvas.height=(n+8)*scale;
  const g=canvas.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#21160f';
  for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(qr.isDark(row,col))g.fillRect((col+4)*scale,(row+4)*scale,scale,scale);
}
