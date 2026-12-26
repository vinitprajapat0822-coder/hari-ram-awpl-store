const fs=require("node:fs");const path=require("node:path");
const src=fs.readFileSync(path.join(process.cwd(),"src/data/awpl-products.ts"),"utf8");
const ids=[...src.matchAll(/\bid:\s*"([^"]+)"/g)].map(m=>m[1]);
const mrps=[...src.matchAll(/\bmrp:\s*(\d+)/g)].map(m=>Number(m[1]));
const factor=m=>m<100?1:m<200?0.98:0.97;
const offer=m=>{if(!Number.isSafeInteger(m)||m<=0)return 0;if(m===1)return 1;for(let p=Math.min(Math.floor(m*factor(m)),m-1);p>=1;p-=1)if(p%10===9||p%10===1)return p;return 1;};
if(ids.length!==147||new Set(ids).size!==147)throw Error("Expected 147 unique product IDs; found "+ids.length);
if(mrps.length!==147||mrps.some(m=>!Number.isSafeInteger(m)||m<1))throw Error("Expected 147 positive integer official MRP values; found "+mrps.length);
for(const [m,e] of [[60,59],[125,121],[229,221],[1,1]])if(offer(m)!==e)throw Error("Example failed for MRP "+m);
for(let m=2;m<=50000;m++){const p=offer(m);if(p<1||p>=m||(p%10!==9&&p%10!==1)||p>Math.floor(m*factor(m)))throw Error("Invariant failed at MRP "+m);}
console.log("PASS: "+ids.length+" unique product IDs; "+mrps.length+" official MRP entries; 49,999 price invariants; ₹60→₹59, ₹125→₹121, ₹229→₹221.");
