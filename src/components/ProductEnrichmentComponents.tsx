"use client";
/* eslint-disable @next/next/no-img-element -- Native WebP srcSet avoids runtime image APIs in the static export. */
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/products";
import { products } from "@/data/products";
import { formatPrice } from "@/lib/utils";
import { useLanguage } from "@/i18n/useLanguage";
const BASE_PATH="/hari-ram-awpl-store";
const imageUrl=(src:string)=>src.startsWith("/products/")?BASE_PATH+src:src;
function imageSrcSet(product:Product,index:number):string|undefined{
 const value=product.imageSrcSets?.[index];
 if(!value)return undefined;
 return value.split(",").map(candidate=>{
  const [src,width]=candidate.trim().split(/\s+/);
  return src&&width?imageUrl(src)+" "+width:"";
 }).filter(Boolean).join(", ");
}
export function ProductGallery({product}:{product:Product}){
 const {lang}=useLanguage();const hi=lang==="hi";
 const images=product.images.length?product.images:product.image?[product.image]:[];
 const viewport=useRef<HTMLDivElement>(null);const [active,setActive]=useState(0);const [zoom,setZoom]=useState(false);
 useEffect(()=>{if(!zoom)return;const key=(event:KeyboardEvent)=>{if(event.key==="Escape")setZoom(false);if(event.key==="ArrowRight")setActive(x=>Math.min(x+1,images.length-1));if(event.key==="ArrowLeft")setActive(x=>Math.max(x-1,0));};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);},[zoom,images.length]);
 const select=(index:number)=>{const n=Math.max(0,Math.min(index,images.length-1));setActive(n);viewport.current?.scrollTo({left:n*(viewport.current.clientWidth||1),behavior:"smooth"});};
 if(!images.length)return <div data-testid="pdp-gallery-empty" className="grid aspect-square place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-sm text-white/45">{hi?"आधिकारिक उत्पाद गैलरी अभी उपलब्ध नहीं है।":"Official product gallery not available yet."}</div>;
 return <section data-testid="pdp-gallery" aria-label={hi?"उत्पाद तस्वीर गैलरी":"Product image gallery"} className="w-full"><div ref={viewport} data-testid="pdp-gallery-viewport" data-active-index={active} className="pdp-gallery__viewport" onScroll={e=>{const n=Math.round(e.currentTarget.scrollLeft/(e.currentTarget.clientWidth||1));setActive(x=>x===n?x:n);}}>{images.map((src,i)=><button key={src} type="button" data-testid={i===0?"pdp-gallery-main":undefined} aria-label={hi?`उत्पाद तस्वीर ${i+1} खोलें`:`Open product image ${i+1} of ${images.length}`} onClick={()=>{setActive(i);setZoom(true);}} className="pdp-gallery__slide"><img src={imageUrl(src)} srcSet={imageSrcSet(product,i)} sizes="(max-width:768px) 92vw,560px" alt={product.name+(hi?` की तस्वीर ${i+1}`:` product image ${i+1}`)} loading={i===0?"eager":"lazy"} decoding="async" className="pdp-gallery__image"/></button>)}</div>{images.length>1&&<div className="pdp-gallery__thumbs" role="group" aria-label={hi?"उत्पाद तस्वीर चुनें":"Select product photo"}>{images.map((src,i)=><button key={src} type="button" data-testid={`pdp-gallery-thumb-${i}`} aria-label={hi?`तस्वीर ${i+1} दिखाएँ`:`Show product image ${i+1}`} aria-pressed={active===i} onClick={()=>select(i)} className="pdp-gallery__thumb"><img src={imageUrl(src)} srcSet={imageSrcSet(product,i)} sizes="76px" alt="" loading="lazy" decoding="async" className="pdp-gallery__thumb-image"/></button>)}</div>}<p className="mt-2 text-center text-[10px] text-white/45">{hi?`${images.length} आधिकारिक उत्पाद तस्वीरें · स्वाइप करें या थंबनेल चुनें`:`${images.length} official product images · Swipe or select a thumbnail`}</p>{zoom&&<div data-testid="pdp-gallery-lightbox" role="dialog" aria-modal="true" aria-label={hi?"उत्पाद तस्वीर ज़ूम":"Product image zoom"} className="pdp-gallery__lightbox" data-gesture-ignore onClick={()=>setZoom(false)}><button type="button" className="pdp-gallery__lightbox-close" aria-label={hi?"ज़ूम बंद करें":"Close image zoom"} onClick={()=>setZoom(false)}>×</button><div className="pdp-gallery__lightbox-image" onClick={e=>e.stopPropagation()}><img src={imageUrl(images[active])} srcSet={imageSrcSet(product,active)} sizes="100vw" alt={product.name+(hi?" की बड़ी तस्वीर":" enlarged")} decoding="async" className="pdp-gallery__image pdp-gallery__image--lightbox"/></div><p className="text-xs text-white/80">{active+1} / {images.length}</p></div>}</section>;
}
function packLabel(value: string, fallback: string): string {
 const match=value.match(/(\d+(?:\.\d+)?)\s*(LTR|L|ML|GM|G|KG|NUMBER)/i);
 if(!match)return value||fallback;
 const unit=match[2].toUpperCase();
 const numeric=Number(match[1]);
 return (Number.isFinite(numeric)?String(numeric):match[1])+" "+(unit==="L"?"LTR":unit);
}
export function ProductVariantPills({product}:{product:Product}){
 const {lang}=useLanguage();const hi=lang==="hi";
 const peers=product.variantGroup?products.filter(x=>x.variantGroup===product.variantGroup):[];
 if(peers.length<2)return null;
 return <div data-testid="pdp-variant-switcher" className="mt-4 rounded-2xl border border-white/[0.09] bg-white/[0.025] p-3">
  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/55">{hi?"उपलब्ध पैक आकार":"Available pack sizes"}</p>
  <div className="flex flex-wrap gap-2">
   {peers.map(x=><Link key={x.id} data-testid={"pdp-variant-"+x.id} href={"/product/"+encodeURIComponent(x.id)+"/"} aria-current={x.id===product.id?"page":undefined} aria-label={packLabel(x.qty||"",x.name)} className={"rounded-xl border px-3 py-2 text-xs font-bold "+(x.id===product.id?"border-teal-100/45 bg-teal-100/15 text-teal-50":"border-white/15 bg-white/[0.035] text-white/75")}>{packLabel(x.qty||"",x.name)}</Link>)}
  </div>
 </div>;
}
type Tab="highlights"|"specifications"|"ingredients"|"directions"|"3d";
const LazyProduct3DShowcase=dynamic(()=>import("@/components/Product3DShowcase"),{
 ssr:false,
 loading:()=> <p className="rounded-2xl border border-[#C69B3C]/20 bg-[#0D4C3C]/30 p-4 text-xs text-white/65" role="status">Loading optional 3D viewer…</p>,
});

export function ProductEnrichmentTabs({product}:{product:Product}){
 const {lang}=useLanguage();const hi=lang==="hi";const [active,setActive]=useState<Tab>("highlights");
 const tabs:{id:Tab;label:string}[]=[
  {id:"highlights",label:hi?"मुख्य विशेषताएँ":"Key highlights"},
  {id:"specifications",label:hi?"विशेष विवरण":"Specifications"},
  {id:"ingredients",label:hi?"मुख्य सामग्री":"Key ingredients"},
  {id:"directions",label:hi?"दिशा-निर्देश / उपयोग":"Directions / usage"},
  {id:"3d",label:hi?"3D दृश्य":"3D View"},
 ];
 const imageSrc=product.images[0]?imageUrl(product.images[0]):product.image??"";
 return <section data-testid="pdp-enrichment-tabs" className="mt-6 rounded-[25px] border border-[#C69B3C]/20 bg-[#0D4C3C]/15 p-4 sm:p-6">
  <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label={hi?"उत्पाद की जानकारी":"Product information"}>
   {tabs.map(x=><button key={x.id} type="button" role="tab" id={"pdp-tab-"+x.id} data-testid={"pdp-tab-"+x.id} aria-controls="pdp-enrichment-tab-panel" aria-selected={active===x.id} onClick={()=>setActive(x.id)} className={"min-h-10 rounded-xl border px-3 py-2 text-[11px] font-bold "+(active===x.id?"border-[#C69B3C]/55 bg-[#C69B3C]/15 text-[#FAF8F5]":"border-white/10 bg-white/[0.02] text-white/60")}>{x.label}</button>)}
  </div>
  <div role="tabpanel" id="pdp-enrichment-tab-panel" aria-labelledby={"pdp-tab-"+active} data-testid="pdp-tab-panel" className="min-h-16">
   {active==="3d"?<div data-testid="pdp-3d-tab" className="rounded-2xl border border-[#C69B3C]/20 bg-[#0D4C3C]/20 p-3 sm:p-4">
     <p className="mb-3 text-xs leading-5 text-white/65">{hi?"वैकल्पिक 3D व्यू केवल चुनने पर लोड होता है। मूल उत्पाद तस्वीर अपरिवर्तित रहती है।":"Optional 3D view loads only when opened. Original product photography remains untouched."}</p>
     <LazyProduct3DShowcase productName={hi&&product.nameHi?product.nameHi:product.name} packSize={product.qty||(hi?"पैक आकार दर्ज नहीं":"Pack size not recorded")} imageSrc={imageSrc} lang={lang}/>
    </div>:active==="specifications"&&product.specifications.length>0?<dl className="divide-y divide-white/[0.08]">{product.specifications.map(x=><div key={x.label} className="flex flex-wrap justify-between gap-3 py-2 text-xs"><dt className="text-white/50">{x.label}</dt><dd className="font-semibold text-white/90">{x.value}</dd></div>)}</dl>:active==="highlights"&&product.highlights.length>0?<ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-white/75">{product.highlights.map((x,i)=><li key={i}>{x}</li>)}</ul>:active==="ingredients"&&(product.ingredients?.length??0)>0?<ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-white/75">{product.ingredients?.map((x,i)=><li key={i}>{x}</li>)}</ul>:active==="directions"&&product.directions.length>0?<ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-white/75">{product.directions.map((x,i)=><li key={i}>{x}</li>)}</ol>:<p className="text-sm leading-6 text-white/50">{hi?"इस अनुभाग के लिए अतिरिक्त आधिकारिक जानकारी उपलब्ध नहीं है।":"No additional official details are available for this section yet."}</p>}
  </div>
  <p className="mt-4 text-[10px] text-white/35">{hi?"अनुपलब्ध उत्पाद जानकारी का अनुमान नहीं लगाया गया है।":"Unavailable product facts are left blank instead of inferred."}</p>
 </section>;
}
export function RelatedProductsCarousel({product}:{product:Product}){const {lang}=useLanguage();const peers=products.filter(x=>x.id!==product.id&&x.category===product.category).slice(0,8);if(!peers.length)return null;return <section data-testid="pdp-related-products" className="mt-6"><h2 className="mb-3 text-lg font-black text-white">{lang==="hi"?"संबंधित उत्पाद":"Related products"}</h2><div className="flex gap-3 overflow-x-auto pb-3">{peers.map(x=><Link key={x.id} href={"/product/"+encodeURIComponent(x.id)+"/"} className="w-36 flex-none rounded-2xl border border-white/10 bg-white/[0.035] p-3">{x.images[0]&&<Image src={imageUrl(x.images[0])} alt="" width={112} height={112} unoptimized className="mx-auto h-24 w-24 object-contain"/>}<p className="mt-2 line-clamp-2 min-h-9 text-[11px] font-bold text-white">{lang==="hi"?x.nameHi:x.name}</p><strong className="mt-1 block text-xs text-teal-100">{formatPrice(x.offerPrice,lang)}</strong></Link>)}</div></section>}
