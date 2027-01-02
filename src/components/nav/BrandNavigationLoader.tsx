"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/i18n/useLanguage";
import { PubgBrandLoader } from "@/components/PubgBrandLoader";
export default function BrandNavigationLoader() {
  const pathname=usePathname();
  const {t}=useLanguage();
  const [active,setActive]=useState(false);
  const previousPath=useRef(pathname);
  const fallbackTimer=useRef<number|null>(null);
  useLayoutEffect(()=>{
    const clearFallback=()=>{if(fallbackTimer.current!==null){window.clearTimeout(fallbackTimer.current);fallbackTimer.current=null;}};
    const onClick=(event:MouseEvent)=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const anchor=event.target instanceof Element ? event.target.closest("a[href]") as HTMLAnchorElement|null : null;
      if(!anchor||anchor.hasAttribute("download")||anchor.target==="_blank"||anchor.dataset.loaderSkip==="true")return;
      let url:URL;try{url=new URL(anchor.href,window.location.href);}catch{return;}
      if(url.origin!==window.location.origin)return;
      const current=window.location.pathname.replace(/\/+$/,"")||"/";
      const destination=url.pathname.replace(/\/+$/,"")||"/";
      if(current===destination)return;
      clearFallback();setActive(true);
      fallbackTimer.current=window.setTimeout(()=>{setActive(false);fallbackTimer.current=null;},2400);
    };
    document.addEventListener("click",onClick,true);
    return ()=>{document.removeEventListener("click",onClick,true);clearFallback();};
  },[]);
  useEffect(()=>{
    if(previousPath.current===pathname)return;
    previousPath.current=pathname;setActive(false);
    if(fallbackTimer.current!==null){window.clearTimeout(fallbackTimer.current);fallbackTimer.current=null;}
  },[pathname]);
  return <PubgBrandLoader active={active} label={t("brandLoading")} minDurationMs={650}/>;
}
