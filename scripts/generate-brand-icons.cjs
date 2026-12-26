"use strict";
const fs=require("node:fs");
const path=require("node:path");
const zlib=require("node:zlib");
const COLORS={dark:[11,15,20,255],outer:[83,222,207,255],inner:[20,38,49,255],left:[193,255,246,255],right:[100,231,214,255]};
function fillPolygon(data,w,h,points,color){
 const p=points.map(([x,y])=>[x*w,y*h]);
 const minY=Math.max(0,Math.floor(Math.min(...p.map(v=>v[1]))));
 const maxY=Math.min(h-1,Math.ceil(Math.max(...p.map(v=>v[1]))));
 for(let y=minY;y<=maxY;y++){
  const scan=y+.5, xs=[];
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if((a[1]>scan)!==(b[1]>scan))xs.push(a[0]+((scan-a[1])*(b[0]-a[0]))/(b[1]-a[1]));}
  xs.sort((a,b)=>a-b);
  for(let i=0;i+1<xs.length;i+=2)for(let x=Math.max(0,Math.floor(xs[i]));x<=Math.min(w-1,Math.ceil(xs[i+1]));x++){const o=(y*w+x)*4;data[o]=color[0];data[o+1]=color[1];data[o+2]=color[2];data[o+3]=color[3];}
 }
}
function crcTable(){const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}return t;}
const CRC=crcTable();
function crc32(buf){let c=0xffffffff;for(const b of buf)c=CRC[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type,"ascii"),len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([len,name,data,sum]);}
function encodePng(w,h,rgba){const stride=w*4,raw=Buffer.alloc((stride+1)*h);for(let y=0;y<h;y++){const row=y*(stride+1);raw[row]=0;rgba.copy(raw,row+1,y*stride,(y+1)*stride);}const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",zlib.deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]);}
function makePng(size,{background=true,adaptive=false}={}){
 const ss=3,w=size*ss,h=size*ss,data=Buffer.alloc(w*h*4);
 if(background)for(let o=0;o<data.length;o+=4){data[o]=COLORS.dark[0];data[o+1]=COLORS.dark[1];data[o+2]=COLORS.dark[2];data[o+3]=255;}
 const transform=pts=>pts.map(([x,y])=>adaptive?[.5+(x-.5)*.72,.5+(y-.5)*.72]:[x,y]);
 const poly=(pts,c)=>fillPolygon(data,w,h,transform(pts),c);
 poly([[.5,.08],[.86,.29],[.86,.71],[.5,.92],[.14,.71],[.14,.29]],COLORS.outer);
 poly([[.5,.15],[.8,.325],[.8,.675],[.5,.85],[.2,.675],[.2,.325]],COLORS.inner);
 poly([[.28,.24],[.43,.33],[.43,.67],[.28,.76]],COLORS.left);
 poly([[.72,.24],[.57,.33],[.57,.67],[.72,.76]],COLORS.right);
 poly([[.39,.40],[.5,.46],[.61,.40],[.61,.50],[.5,.56],[.39,.50]],COLORS.left);
 poly([[.39,.60],[.5,.54],[.61,.60],[.61,.50],[.5,.44],[.39,.50]],COLORS.right);
 const out=Buffer.alloc(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let a=0,r=0,g=0,b=0;
  for(let sy=0;sy<ss;sy++)for(let sx=0;sx<ss;sx++){const i=(((y*ss+sy)*w)+(x*ss+sx))*4,sa=data[i+3];a+=sa;r+=data[i]*sa/255;g+=data[i+1]*sa/255;b+=data[i+2]*sa/255;}
  const o=(y*size+x)*4;out[o+3]=Math.round(a/(ss*ss));if(a){out[o]=Math.round(r*255/a);out[o+1]=Math.round(g*255/a);out[o+2]=Math.round(b*255/a);}
 }
 return encodePng(size,size,out);
}
function write(file,size,opts){fs.mkdirSync(path.dirname(file),{recursive:true});const png=makePng(size,opts);fs.writeFileSync(file,png);if(!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw new Error("Invalid PNG "+file);}
function generatePublicIcons(root=path.join(__dirname,"..")){const pub=path.join(root,"public");for(const [n,z] of [["favicon-16x16.png",16],["favicon-32x32.png",32],["apple-touch-icon.png",180],["icon-192x192.png",192],["icon-512x512.png",512]])write(path.join(pub,n),z,{background:true});}
function generateAndroidIcons(androidMain){const res=path.join(androidMain,"res");for(const [d,legacy,fore] of [["ldpi",36,81],["mdpi",48,108],["hdpi",72,162],["xhdpi",96,216],["xxhdpi",144,324],["xxxhdpi",192,432]]){const dir=path.join(res,"mipmap-"+d);write(path.join(dir,"ic_launcher.png"),legacy,{background:true});write(path.join(dir,"ic_launcher_round.png"),legacy,{background:true});write(path.join(dir,"ic_launcher_foreground.png"),fore,{background:false,adaptive:true});}
 const any=path.join(res,"mipmap-anydpi-v26");fs.mkdirSync(any,{recursive:true});
  const xml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">',
    '  <background android:drawable="@color/ic_launcher_background" />',
    '  <foreground android:drawable="@mipmap/ic_launcher_foreground" />',
    '</adaptive-icon>',
    '',
  ].join(String.fromCharCode(10));
 fs.writeFileSync(path.join(any,"ic_launcher.xml"),xml);fs.writeFileSync(path.join(any,"ic_launcher_round.xml"),xml);
  const val=path.join(res,"values");fs.mkdirSync(val,{recursive:true});
  fs.writeFileSync(path.join(val,"ic_launcher_background.xml"), [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<resources><color name="ic_launcher_background">#0B0F14</color></resources>',
    '',
  ].join(String.fromCharCode(10)));
}
if(require.main===module)generatePublicIcons();
module.exports={generatePublicIcons,generateAndroidIcons};
