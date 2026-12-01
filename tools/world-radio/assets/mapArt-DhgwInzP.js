import{y as t}from"./index-DZ31e40F.js";const F="#170B26",s="#00C9A7",i={northAmerica:["#FF3D81","#FF6FA0","#FF5592"],southAmerica:["#FF7A1A","#FF9A4A","#FF8A30"],europe:["#FFC93C","#FFD866","#FFBE1F"],africa:["#FF9A4A","#FFB04D","#FF7A1A"],asia:["#FFC93C","#FFB347","#FFD866"],oceania:["#FF6FA0","#FF3D81","#FF8AB3"],india:["#FF7A1A"],polar:["#FFF3DC"]};function o(e){const[r,n]=e.properties.centroid;return e.properties.cc==="IN"?"india":n<-58||e.properties.cc==="GL"?"polar":r<-30?n>12?"northAmerica":"southAmerica":r>110&&n<0?"oceania":r<60&&n>36?"europe":r<52&&n<=36&&!(r>34&&n>12)?"africa":"asia"}function c(e,r){const n=i[o(e)];return n[(Number(e.id)||r)%n.length]}function u(){const e=document.createElement("div");return e.className="globe-pin",e.innerHTML=`
    <span class="globe-pin__ring"></span>
    <span class="globe-pin__body">
      <svg viewBox="0 0 48 64" width="40" height="54" aria-hidden="true">
        <path d="M24 61 C24 61 4 37 4 22 A20 20 0 0 1 44 22 C44 37 24 61 24 61 Z" fill="#FF3D81" stroke="#170B26" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="24" cy="22" r="8" fill="#FFC93C" stroke="#170B26" stroke-width="4"/>
        <path d="M13 16 A12 12 0 0 1 19 10" stroke="#FFF3DC" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      </svg>
    </span>`,e}function l(e,r){r||(t(e.querySelector(".globe-pin__body"),{translateY:[-140,0],scaleY:[1.3,1],duration:900,ease:"outBounce"}),t(e.querySelector(".globe-pin__ring"),{scale:[.2,2.4],opacity:[.9,0],duration:900,delay:450,ease:"outQuad"}))}export{F as I,s as O,l as a,u as p,c as t};
