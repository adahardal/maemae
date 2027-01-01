/* The look of every rarity on top of the standard look. Made with the workshop (atolye.html → Kopyala): paste the settings of one
   rarity under its name. Everything that is left out keeps the standard look. Example:
     mythic: {colors:{frame:['#ff4a66', '#d3183a', '#a00e2a']}, power:{metal:1}, mats:{frame:{id:'dragon', a:'#5c0716', b:'#ff6a7f', size:1, power:1, relief:1, holo:.4, shine:.5}}}
   Also possible: flakes:['#…', …] (colours of the glitter), and in a material: turn (degrees), tilt, light, metal, mix ('multiply', 'screen', 'overlay').
   Ornaments: marks:[…] (emoji, shapes, texts placed on the card; the fields are described in card3d-paint.js).
   After a change: raise ?v= (see card3d.js), so phones fetch it. */
export const LOOKS = {
};

/* The special series that come out of the kits (KITS in index.html; colours of the printed parts are there, in KITS.….card).
   They have no rarity: every card of a series looks the same. base: the rarity whose way of drawing is used.
   fx: effects on or off (see effectsOf), ray / rimLight / tones / line / glow: colours of light, inner lines and the name */
export const SERIES_LOOKS = {
  pearl: {base:'mythic', colors:{side:'#f1e8f6', frame:['#ffffff', '#f7eef6', '#ece6f5'], name:['#a58bd0', '#6d55a0']}, parts:{body:[1, .16, .35], art:[1, .2, .3], name:[.6, .2, .5]},
    power:{metal:.14, reflect:.12, holoArt:.13, holoFrame:.16, rim:1.7}, fx:{rays:0, foil:0, pearl:1}, mats:{frame:{id:'abalone', a:'#ffffff', b:'#fff4fa', size:2, power:.2, holo:1, shine:.65}, art:{id:'opal', a:'#ffffff', b:'#faf4ff', size:2.4, power:.2, holo:1, shine:.6}},
    line:'#cdb9dc', glow:'rgba(255,255,255,.95)', rimLight:[1, .72, .92], tones:['#ffffff', '#ffe3f3', '#e4f1ff']},
  gold: {base:'legendary', gold:1, colors:{side:'#e8b23c', frame:['#ffe28a', '#eeb02c', '#c07a12'], name:['#fff6d2', '#f0b52e'], edge:'#fff1b8'}, power:{metal:1, rim:2.1}, fx:{pearl:0},
    mats:{frame:{id:'mercury', a:'#a4620c', b:'#ffe79a', size:1.3, power:.7, holo:.6, shine:.55}, art:{id:'kintsugi', a:'#fff4d6', b:'#e2a52a', size:1.1, power:.9, holo:.4}}, line:'#5a3400', glow:'rgba(255,190,50,.9)', tones:['#fff3b0', '#ffd34d']},
  nebula: {base:'mythic', colors:{side:'#4a2aa8', frame:['#5a2fb8', '#2f1a80', '#140a45'], name:['#ffffff', '#9ff3ff'], edge:'#8ff0ff'}, power:{metal:.5, holoFrame:.4, holoArt:.5, rim:2.2}, fx:{rays:0, foil:0},
    mats:{frame:{id:'galaxy', a:'#1b0d5a', b:'#8a4dff', size:1.2, power:.9, holo:.7}, art:{id:'galaxy', a:'#0d0636', b:'#d04dff', size:1.9, power:1, holo:.6}}, line:'#1d0b52', glow:'rgba(120,220,255,.9)', rimLight:[.35, .5, 1], tones:['#8ff7ee', '#e0b0ff']},
  blossom: {base:'mythic', colors:{side:'#ffa6cc', frame:['#ffd3e6', '#ff93c4', '#e06bd0'], name:['#ff5fa6', '#b3246f'], edge:'#ffe3f0'}, parts:{body:[.8, .18, .6]}, power:{metal:.35, holoFrame:.42, holoArt:.35, rim:1.9}, fx:{rays:1, foil:0, pearl:1},
    mats:{frame:{id:'sakura', a:'#ff8fc2', b:'#ffe3f0', size:1.25, power:.8, relief:1.06, holo:1, shine:.55, tilt:.3, metal:-.71}, edge:{id:'jelly', a:'#ffc6dd', b:'#ffffff', size:1, power:1, relief:1, holo:.3, shine:.5},
      back:{id:'hearts', a:'#ffffff', b:'#fff0f6', size:4, power:.76, relief:1, holo:.3, shine:.5}, badge:{id:'rhodonite', a:'#a8edea', b:'#fed6e3', size:1, power:1, relief:1, holo:1, shine:1, mix:'overlay', metal:1}},
    marks:[{k:'shape', v:'cherry', x:12.6, y:124.5, s:11.5, a:'#ff5d92', b:'#ffc1d8', fin:'metal', op:1}],
    ray:[1, .55, .75], line:'#a12b6c', glow:'rgba(255,255,255,.9)', rimLight:[1, .35, .7], tones:['#ff9fd0', '#ffffff']},
  frost: {base:'mythic', colors:{side:'#a9d8f8', frame:['#e9fbff', '#8fd0f7', '#4c86dc'], name:['#ffffff', '#c4ecff'], edge:'#ffffff', plate:['#143a8c', '#2c63c4'], badge:['#1d4fb0', '#4fb4f2']}, parts:{body:[.9, .14, .6]}, power:{metal:.4, holoFrame:.45, holoArt:.45, rim:2}, fx:{rays:0, foil:0, snow:46},
    mats:{frame:{id:'ice', a:'#a9defc', b:'#ffffff', size:1.69, power:.22, holo:.7, turn:-139}, art:{id:'diamond', a:'#3f8be0', b:'#e8f8ff', size:1.7, power:.07, relief:3, holo:.7, shine:1},
      plate:{id:'jade', a:'#2cc3c0', b:'#4a2f1c', size:1, power:.43, relief:3, holo:1, shine:.5, metal:1, tilt:3, light:1.06}, badge:{id:'flake', a:'#27323d', b:'#35b6ff', size:1.13, power:1, relief:1, holo:1, shine:1, turn:20, metal:1, tilt:.37, light:2},
      edge:{id:'satin', a:'#78a9c4', b:'#d9fbff', size:1, power:1, relief:1, holo:.3, shine:0, metal:1}, back:{id:'topo', a:'#f7f5f2', b:'#5b6070', size:4, power:1, relief:1, holo:.3, shine:.5}},
    line:'#1c3f92', glow:'rgba(140,220,255,.95)', rimLight:[.3, .7, 1], tones:['#ffffff', '#bfeaff']}
};
