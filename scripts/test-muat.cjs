/** Muat main.js hasil build dengan Obsidian tiruan. Menangkap impor melingkar yang membuat plugin gagal menyala. */
const Module=require("module"); const kos=()=>{const f=function(){};return new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>"":k==="prototype"?{}:k==="then"?undefined:kos(),apply:()=>kos(),construct:()=>({})})}; class A{constructor(){}} 
const ob=new Proxy({},{get:(_,k)=>k==="__esModule"?false:["Plugin","ItemView","Modal","PluginSettingTab","MarkdownRenderChild","FuzzySuggestModal","SuggestModal","TFile","TFolder","Component","EditorSuggest","AbstractInputSuggest","Setting","Notice"].includes(k)?A:typeof k==="string"?kos():undefined,has:()=>true});
const L=Module._load; Module._load=(r,...a)=>/^(obsidian|electron|@codemirror|@lezer)/.test(r)?(r==="obsidian"?ob:kos()):L(r,...a);
Object.assign(globalThis,{window:globalThis,document:kos(),HTMLElement:A,matchMedia:()=>({matches:false,addEventListener(){}}),localStorage:{getItem:()=>null,setItem(){}}}); 
const m=require(require("path").join(__dirname,"..","main.js")); console.log("main.js termuat:", typeof (m.default ?? m)); process.exit(typeof (m.default ?? m) === "function" ? 0 : 1);
