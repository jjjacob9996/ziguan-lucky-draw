(()=>{
const lantern=`<svg viewBox="0 0 170 302" class="lantern" aria-hidden="true">
<defs><radialGradient id="l" cx=".39" cy=".28" r=".72"><stop stop-color="#ff8543"/><stop offset=".48" stop-color="#fa2812"/><stop offset="1" stop-color="#940015"/></radialGradient>
<linearGradient id="g"><stop stop-color="#a44209"/><stop offset=".28" stop-color="#ffe28a"/><stop offset=".58" stop-color="#fff5ab"/><stop offset="1" stop-color="#d67e19"/></linearGradient></defs>
<path d="M85 0V56M85 192V266" stroke="url(#g)" stroke-width="3"/><circle cx="85" cy="38" r="6" fill="url(#g)"/>
<rect x="56" y="47" width="58" height="18" rx="5" fill="url(#g)"/><rect x="56" y="183" width="58" height="18" rx="5" fill="url(#g)"/>
<ellipse cx="85" cy="124" rx="81" ry="67" fill="url(#l)" stroke="#ffba54" stroke-width="1.8"/>
<g stroke="#ffcd71" fill="none" stroke-width="1.3">${[14,41,64].map(r=>'<ellipse cx="85" cy="124" rx="'+r+'" ry="67"/>').join('')}</g>
<path d="M76 235L72 294L79 287L84 300L89 288L98 294L94 235Z" fill="url(#g)"/><circle cx="85" cy="224" r="10" fill="url(#l)" stroke="#ffca62"/><rect x="76" y="231" width="18" height="10" rx="3" fill="url(#g)"/></svg>`;
let seed=53;const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
const burst=(x,y,r)=>'<g transform="translate('+x+' '+y+')">'+Array.from({length:38},(_,i)=>`<path transform="rotate(${i*360/38})" d="M0 ${r*.16}v${r*(.43+rand()*.29)}m0 8v${rand()*8}" stroke="currentColor" stroke-linecap="round" stroke-width="${rand()*1.8+.7}"/>`).join('')+'</g>';
let sky=`<svg class="sky" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1500 900">${burst(364,353,127)+burst(1176,282,104)+burst(1280,531,69)+burst(210,571,52)}</svg>`;
let side=`<svg class="cloud" viewBox="0 0 610 380" preserveAspectRatio="none">
<defs><linearGradient id="c" x2="0" y2="1"><stop stop-color="#f94522"/><stop offset="1" stop-color="#980016"/></linearGradient><linearGradient id="b" x2=".25" y2="1"><stop stop-color="#ffc264"/><stop offset="1" stop-color="#a7280d"/></linearGradient>
<pattern id="p" width="58" height="29" patternUnits="userSpaceOnUse">${[6,12,18,24,29].map(r=>`<circle cx="29" cy="30" r="${r}" stroke="#ffbd5a" opacity=".48" fill="none"/>`).join('')}</pattern></defs>
<g stroke="#ffbe61" stroke-width="2">
<path d="M-5 31 Q92 50 91 129 Q194 111 221 219 Q288 210 342 278 Q423 255 504 375L-6 395" fill="url(#b)" opacity=".76"/>
<path d="M-5 69C138 70 35 224 207 244 S344 337 452 322 Q529 317 618 394H-5" fill="url(#c)"/>
<path d="M-5 100C120 101 17 226 178 262 S334 365 457 342 Q533 330 589 394H-5" fill="url(#p)"/>
<path d="M-5 160Q50 180 43 248C119 236 138 314 205 318Q296 324 322 395H-5" fill="#a00018"/>
<path d="M-5 206Q27 220 16 257Q28 271 56 266Q92 261 105 304Q121 333 201 346T281 397M-5 222Q14 235 5 263Q19 282 52 279Q82 274 96 310Q109 343 198 359T265 397" fill="none"/>
</g>
<path d="M-6 324Q59 324 45 288Q40 274 28 282Q18 296 37 299Q29 305 18 297Q5 279 31 270Q72 267 64 315Q119 292 155 358L216 380H-6" fill="url(#b)"/></svg>`;
let dust=Array.from({length:106},(_,i)=>`<i class="spark" style="left:${rand()*100}%;top:${rand()*100}%;width:${i%6?rand()*3+1:rand()*11+6}px;animation-delay:-${rand()*5}s"></i>`).join('');
document.getElementById('art').innerHTML=sky+dust+['left','right'].map((dir,i)=>`<div class="flank ${dir}">${i?lantern.replaceAll('id="g"','id="g2"').replaceAll('id="l"','id="l2"').replaceAll('#g)','#g2)').replaceAll('#l)','#l2)'):lantern}${i?side.replace(/id="([cbp])"/g,'id="$12"').replace(/#([cbp])\)/g,'#$12)'):side}</div>`).join('');
})();
