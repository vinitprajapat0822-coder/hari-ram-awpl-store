import { createHash } from "node:crypto";
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { awplProducts } from "../src/data/awpl-products.ts";

type Output = {
  images: string[]; imageSrcSets: string[]; highlights: string[]; ingredients: string[]; directions: string[];
  packSize: string | null; specifications: { label: string; value: string }[];
  sourceUrl: string | null; verifiedAt: string | null;
  status: "VERIFIED" | "PARTIAL" | "UNVERIFIED"; sourceStatus: "VERIFIED" | "PARTIAL" | "UNVERIFIED" | "NR_UNVERIFIED";
};
type Candidate = { url: string; slug: string };
const root = process.cwd();
const outFile = path.join(root,"src/data/product-enrichment.generated.ts");
const publicRoot = path.join(root,"public/products");
const origin = "https://www.asclepiuswellness.com";
const today = new Date().toISOString().slice(0,10);
const flags = new Set(process.argv.slice(2));
const write = flags.has("--write");
const strict = flags.has("--strict");
const stale = flags.has("--if-stale");
const categories = ["wellness","wellroot","agriculture","jeeveda","sniss-cosmetic","sniss-herbal","baby-care","sniss-fragrances","others","food","home-care","apparels","veterinary-","sniss-elite","oral-care"];
const labelHighlights: Record<string,string[]> = {
 "awpl-jeeveda-rice-bran-oil-2l":["Vegetarian (green mark)","Trans Fat Free"]
};
const nrUnverifiedIds = new Set([
 "awpl-cosmetic-diamond-bomb-highlighter-champagne",
 "awpl-elite-lavender-sunscreen-stick",
 "awpl-herbal-hairdoc-oil-200ml"
]);
const nrGalleryFallbacks: Record<string,string[]> = {
 "awpl-elite-lavender-sunscreen-stick": ["_T30011_959155.jpg","_T30022_568625.jpg","_T30033_568625.jpg","_T30044_959155.jpg"].map(name=>"https://awpl-kycdocs.s3.ap-south-1.amazonaws.com/upload1/product/"+name)
};
const overrides: Record<string,string> = {
 "awpl-jeeveda-rice-bran-oil-2l":"/product/supervo/jeeveda-rice-bran-oil-2-ltr/",
 "awpl-cosmetic-diamond-bomb-highlighter-champagne":"/product/sniss-cosmetic/diamond-bomb-highlighter-sparkling-champagne/",
 "awpl-elite-lavender-sunscreen-stick":"/product/sniss-elite/lavender-sunsreen-stickbroad-specturm-spf50-pa/",
 "awpl-herbal-hairdoc-oil-200ml":"/product/sniss-herbal/hairdoc-oil/"
};
const headers = { "user-agent":"HariRamAWPLCatalogueEnrichment/1.0", accept:"text/html,application/json,image/*,*/*;q=0.5" };
const slug = (s:string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const wordSet = (s:string) => new Set(slug(s).split("-").filter(x=>x.length>1&&!/^\d+(ltr|ml|gm|kg|g|l)$/.test(x)));
function similarity(name:string, productSlug:string):number {
 const a=wordSet(name),b=wordSet(productSlug);if(!a.size||!b.size)return 0;
 return Array.from(a).filter(x=>b.has(x)).length/Math.max(a.size,b.size);
}
async function get(url:string,init:RequestInit={}):Promise<Response>{
 return fetch(url,{...init,headers:{...headers,...(init.headers??{})},signal:AbortSignal.timeout(20000)});
}
async function parallel<T,R>(items:T[],limit:number,fn:(item:T)=>Promise<R>):Promise<R[]>{
 const out=new Array<R>(items.length);let cursor=0;
 await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(true){const i=cursor++;if(i>=items.length)return;out[i]=await fn(items[i]);}}));
 return out;
}
function discover(html:string,category:string):Candidate[]{
 const found=new Map<string,Candidate>();
 const re=/(?:href|data-href)\s*=\s*["']([^"'#]+)["']/gi;
 for(const match of Array.from(html.matchAll(re))){try{
  const u=new URL(match[1],origin),parts=u.pathname.split("/").filter(Boolean);
  if(parts.length>=3&&parts[0]==="product"&&parts[1]===category){
   const url=u.origin+u.pathname.replace(/\/+$/,"")+"/";
   found.set(url,{url,slug:parts.at(-1)??""});
  }
 }catch{}}
 return Array.from(found.values());
}
function findPage(record:(typeof awplProducts)[number],pages:Map<string,Candidate[]>):string|null{
 if(overrides[record.id])return new URL(overrides[record.id],origin).toString();
 const matches=(pages.get(record.category)??[]).map(x=>({x,score:similarity(record.name,x.slug)})).sort((a,b)=>b.score-a.score);
 if(!matches.length||matches[0].score<0.5)return null;
 if(matches.length>1&&matches[0].score===matches[1].score){
  const pack=slug(record.packSize??"");
  const exact=matches.find(m=>pack&&m.x.slug.includes(pack));
  if(exact)return exact.x.url;
 }
 return matches[0].x.url;
}
function textOnly(raw:unknown):string{
 return typeof raw==="string"?raw.replace(/<br\s*\/?\s*>/gi,"\n").replace(/<\/(p|li|div)>/gi,"\n").replace(/<[^>]*>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/\s+/g," ").trim():"";
}
function facts(raw:unknown,split=/\n|;|•/):string[]{
 const s=textOnly(raw);return Array.from(new Set(s.split(split).map(x=>x.trim()).filter(x=>x.length>1)));
}
function galleryUrls(data:Record<string,unknown>):string[]{
 const bucket=(typeof data.bucketp==="string"?data.bucketp:"https://awpl-kycdocs.s3.ap-south-1.amazonaws.com").replace(/\/+$/,"");
 return Array.from(new Set(["Image11","Image22","Image33","Image44"].map(k=>typeof data[k]==="string"?String(data[k]).trim():"").filter(x=>x&&!/^image\.jpg$/i.test(x)&&!/^null$/i.test(x)).map(x=>/^https?:\/\//i.test(x)?x:bucket+"/upload1/product/"+encodeURIComponent(x))));
}
async function productData(pdp:string):Promise<Record<string,unknown>|null>{
 const u=new URL(pdp),parts=u.pathname.split("/").filter(Boolean),code=parts.at(-1)??"",categoryDir="/"+parts.slice(0,-1).join("/")+"/";
 const body=JSON.stringify({productcode:code,size:"NA",color:"NA",itemcode:"NA",bysize:"0",bycolor:"0"});
 const endpoints=[new URL("ProductDetails.aspx/getproductdetail",pdp).toString(),new URL(categoryDir+"ProductDetails.aspx/getproductdetail",origin).toString(),new URL("/ProductDetails.aspx/getproductdetail",origin).toString()];
 for(const endpoint of endpoints){try{
  const r=await get(endpoint,{method:"POST",headers:{"content-type":"application/json;charset=utf-8","x-requested-with":"XMLHttpRequest","referer":pdp},body});
  if(!r.ok)continue;const envelope=await r.json() as {d?:unknown};const parsed=typeof envelope.d==="string"?JSON.parse(envelope.d):envelope.d;
  if(parsed&&typeof parsed==="object")return parsed as Record<string,unknown>;
 }catch{}}
 return null;
}
async function saveWebp(url:string,file:string):Promise<{src:string;srcSet:string;count:number}|null>{
 try{
  const r=await get(url);if(!r.ok||!(r.headers.get("content-type")??"").toLowerCase().startsWith("image/"))return null;
  const input=Buffer.from(await r.arrayBuffer());if(input.length<100||input.length>15*1024*1024)return null;
  const meta=await sharp(input,{failOn:"error"}).metadata();if(!meta.width||!meta.height||meta.width<120||meta.height<120)return null;
  const variants:{url:string;width:number}[]=[];
  for(const bound of [240,480,640,960,1440]){
   const output=await sharp(input).rotate().resize({width:bound,height:bound,fit:"inside",withoutEnlargement:true}).webp({quality:84,effort:4}).toBuffer();
   const outputMeta=await sharp(output).metadata();const actualWidth=outputMeta.width??bound;
   if(variants.some(item=>item.width===actualWidth))continue;
   const variantFile=file.replace(/\.webp$/,"-"+actualWidth+".webp");
   await mkdir(path.dirname(variantFile),{recursive:true});await writeFile(variantFile,output);
   const localUrl="/products/"+path.relative(publicRoot,variantFile).split(path.sep).join("/");
   variants.push({url:localUrl,width:actualWidth});
  }
  if(!variants.length)return null;
  const primary=variants[variants.length-1];
  return {src:primary.url,srcSet:variants.map(item=>item.url+" "+item.width+"w").join(", "),count:variants.length};
 }catch{return null;}
}

async function fresh():Promise<boolean>{
 try{
  if(Date.now()-(await stat(outFile)).mtimeMs>6*60*60*1000)return false;
  for(const p of awplProducts)await stat(path.join(publicRoot,slug(p.id)));
  return true;
 }catch{return false;}
}
async function main(){
 if(stale&&await fresh()){console.log("Official catalogue enrichment cache is fresh.");return;}
 if(awplProducts.length!==147||new Set(awplProducts.map(x=>x.id)).size!==147)throw new Error("Expected exactly 147 unique master catalogue SKUs.");
 const sitemap=await get(origin+"/sitemap.xml");if(!sitemap.ok)throw new Error("Official sitemap request failed.");
 const llms=await get(origin+"/llms-full.txt");if(!llms.ok)throw new Error("Official llms-full.txt request failed.");
 const indexText=(await sitemap.text())+"\n"+(await llms.text());
 const indexed=new Map<string,Candidate[]>();
 for(const m of Array.from(indexText.matchAll(/https?:\/\/[^\s"<>]+\/product\/([^\/]+)\/([^\/?#]+)\/?/gi))){
  try{const url=new URL(m[0].replace(/[),.;]+$/,""));const list=indexed.get(m[1])??[];list.push({url:url.origin+url.pathname.replace(/\/+$/,"")+"/",slug:m[2]});indexed.set(m[1],list);}catch{}
 }
 const pageMap=new Map<string,Candidate[]>();
 await parallel(categories,5,async category=>{
  try{const r=await get(origin+"/product/"+category+"/");const pageRows=r.ok?discover(await r.text(),category):[];pageMap.set(category,Array.from(new Map([...pageRows,...(indexed.get(category)??[])].map(x=>[x.url,x])).values()));}catch{pageMap.set(category,indexed.get(category)??[]);}
 });
 const output:Record<string,Output>={};const warnings:string[]=[];let apiCount=0,webpCount=0;
 await parallel(awplProducts,7,async record=>{
  const pdp=findPage(record,pageMap);let data:Record<string,unknown>|null=null;
  if(pdp){try{const page=await get(pdp);if(page.ok)data=await productData(pdp);}catch{}}
  if(data)apiCount++;
  const sources=[...(data?galleryUrls(data):[]),...(nrGalleryFallbacks[record.id]??[]),...(record.image.url&&record.image.status!=="MISSING"&&record.image.status!=="MISMATCH"?[record.image.url]:[])];
  const dir=path.join(publicRoot,slug(record.id)),images:string[]=[],imageSrcSets:string[]=[];
  for(const source of Array.from(new Set(sources)).slice(0,4)){
   const file=path.join(dir,"image-"+String(images.length+1).padStart(2,"0")+".webp");
   const saved=await saveWebp(source,file);if(saved){images.push(saved.src);imageSrcSets.push(saved.srcSet);webpCount+=saved.count;}
  }
  const pack=data&&typeof data.Productqty==="string"?[data.Productqty,typeof data.unit==="string"?data.unit:""].filter(Boolean).join(" ").trim():record.packSize;
  const approvedPack=pack&&slug(pack.replace(/\./g,""))&&similarity(record.packSize??"",pack)>0.45?pack:record.packSize;
  const highlights=Array.from(new Set([...(data?facts(data.benefits):[]),...(labelHighlights[record.id]??[])])),ingredients=data?facts(data.Ingrediants):[],directions=data?facts(data.howtouse):[];
  const apiImages=data?galleryUrls(data).length:0;
  const status:Output["status"]=data&&apiImages>1&&images.length>1?"VERIFIED":images.length?"PARTIAL":"UNVERIFIED";
  output[record.id]={images,imageSrcSets,highlights,ingredients,directions,packSize:approvedPack||null,specifications:approvedPack?[{label:"Pack size",value:approvedPack}]:[],sourceUrl:pdp,verifiedAt:data?today:null,status,sourceStatus:nrUnverifiedIds.has(record.id)?"NR_UNVERIFIED":status};
  if(!images.length)warnings.push(record.id+" has no verified image");
 });
 const missing=awplProducts.filter(x=>!output[x.id]?.images.length).map(x=>x.id);
 const sourceMprHash=createHash("sha256").update(awplProducts.map(x=>x.id+":"+x.mrp).join("\n")).digest("hex");
 const generated='import type { ProductEnrichment } from "@/types/product-enrichment";\n\nexport const productEnrichmentGenerated: Record<string, ProductEnrichment> = '+JSON.stringify(output,null,2)+";\n";
 if(write){
  await writeFile(outFile,generated,"utf8");
  const report=["# Official catalogue enrichment report","","- Captured: "+today,"- Master SKUs: "+awplProducts.length,"- Official PDP API payloads: "+apiCount,"- Optimized and MIME/dimension-verified responsive WebP variants: "+webpCount,"- SKUs with at least one validated image: "+(awplProducts.length-missing.length),"- Master MRP fingerprint (ID + source MRP): "+sourceMprHash,"","The enrichment script never changes the master product source file. DP/SP fields are not read, generated, or emitted.","","## Warnings",...warnings.slice(0,100).map(x=>"- "+x)].join("\n");
  await mkdir(path.dirname(root+"/docs/"),{recursive:true});await writeFile(path.join(root,"docs/catalogue-enrichment-report.md"),report+"\n","utf8");
 }
 console.log("Catalogue enrichment complete: "+awplProducts.length+" SKUs; PDP data "+apiCount+"; verified WebP "+webpCount+"; image gaps "+missing.length+".");
 if(strict&&missing.length)throw new Error("Strict enrichment gate failed: "+missing.length+" master SKUs have no verified image.");
}
void main().catch((error: unknown)=>{console.error("Catalogue enrichment failed: "+(error instanceof Error?error.message:"unknown error"));process.exitCode=1;});
