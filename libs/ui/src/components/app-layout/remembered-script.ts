import { unsafeInlineScript } from "@rivetjs/kit";
import type { HeadScript } from "@rivetjs/kit";

import { COOKIES, REMEMBERED } from "./cookies.ts";

/**
 * What runs in the head, written for browsers as it is. A layout is changed as soon as its tag has been read, which is before the first
 * picture; the script stops watching when the document is complete. Anything but `true`, `false` or a number is not ours and is left out.
 */
const CODE = `(()=>{
const get=n=>(document.cookie.match("(?:^|; )"+n+"=(true|false|[0-9.]+)(?:;|$)")||[])[1];
const put=()=>{for(const e of document.querySelectorAll(".app-layout:not([${REMEMBERED}])")){
e.setAttribute("${REMEMBERED}","");
for(const [name,cookie] of [["data-open","${COOKIES.menu}"],["data-aside","${COOKIES.aside}"]]){const is=get(cookie);if(is)e.toggleAttribute(name,is=="true")}
for(const [name,cookie] of [["menu","${COOKIES.menuWidth}"],["aside","${COOKIES.asideWidth}"]]){const is=+get(cookie);if(is)e.style.setProperty("--shell-"+name+"-width",is+"px")}
}};
const watch=new MutationObserver(put);
watch.observe(document,{childList:true,subtree:true});
addEventListener("DOMContentLoaded",()=>{put();watch.disconnect()});
})()`.replaceAll("\n", "");

/**
 * Script for the head of a page that is built once for everybody, where no server can read the cookies: it opens the panels as the last
 * visit left them, before the first picture. `export const head = { scripts: [rememberedLayoutScript()] }`. A server that renders each
 * request can use `rememberedLayout(cookies)` instead. Not for a layout whose `open` or `asideOpen` the app keeps itself.
 */
export const rememberedLayoutScript = (): HeadScript => ({
  inline: unsafeInlineScript(CODE),
  strategy: "blocking",
  id: "rivet-app-layout",
});
