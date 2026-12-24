const icons = {
  home: '<path d="m3 10 9-7.5 9 7.5v9q0 2-2 2h-5v-6h-4v6H5q-2 0-2-2Z"/>',
  goal: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  wish: '<path d="M12 21C9 18.4 2 14 2 8.7 2 2.5 9 1.4 12 6.5 15 1.4 22 2.5 22 8.7 22 14 15 18.4 12 21Z"/>',
  stats:
    '<rect x="3" y="12" width="4" height="9" rx="1.5"/><rect x="10" y="3" width="4" height="18" rx="1.5"/><rect x="17" y="8" width="4" height="13" rx="1.5"/>',
  set: '<path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M7 3v4m10-4v4m-9 7h1m3 0h1m3 0h1m-9 3h1m3 0h1"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  tick: '<path d="m5 12 4.5 4.5L19.5 6.5"/>',
  moon: '<path d="M20 14.5A8.8 8.8 0 0 1 9.5 4 8.8 8.8 0 1 0 20 14.5Z"/><path d="M17 3v6m-3-3h6"/>',
  book: '<path d="M12 6Q8 3.1 2 5v14q5-2 10 1 5-3 10-1V5q-6-1.9-10 1v14"/>',
  cup: '<path d="M5 8h14l-1.8 12a1.6 1.6 0 0 1-1.6 1.3H8.4A1.6 1.6 0 0 1 6.8 20L5 8ZM4 8h16M12 8l2-5h4M7 14q3-2 6 0t5-.5"/>',
  pin: '<path d="m15 3 6 6-3 1-4 5v4l-9-9h4l5-4zM9.5 14.5 3 21"/>',
  dots: '<g stroke="none" fill="currentColor"><circle cx="4.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19.5" cy="12" r="1.7"/></g>',
  order: '<path d="M7 20V4L3 8M17 4v16l4-4M3 8l4-4 4 4m2 8 4 4 4-4"/>',
  edit: '<path d="m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4"/>',
  archive:
    '<rect x="2.5" y="4" width="19" height="4.5" rx="1"/><path d="M4 9v10q0 1 1 1h14q1 0 1-1V9m-11 4h6"/>',
  undo: '<path d="M3 11h12a5 5 0 1 1 0 10h-4M9 5l-6 6 6 6"/>',
  time: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  tag: '<path d="M3 4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1.3"/>',
  palette:
    '<path d="M12 21.5a9.5 9.5 0 1 1 0-19 9.5 9 0 0 1 9.5 9c0 4.5-3.5 4.5-6.5 4.5q-3 0-1.8 2.8t-1.2 2.7Z"/><g fill="currentColor" stroke="none"><circle cx="7" cy="12" r="1.4"/><circle cx="9" cy="7.7" r="1.4"/><circle cx="14.3" cy="7.4" r="1.4"/><circle cx="17.4" cy="11" r="1.4"/></g>',
  export: '<path d="M12 15V2L7 7m5-5 5 5M3 13v6q0 2 2 2h14q2 0 2-2v-6"/>',
  import: '<path d="M12 2v13l-5-5m5 5 5-5M3 13v6q0 2 2 2h14q2 0 2-2v-6"/>',
  shield: '<path d="M12 2 3.5 5.5V11q0 7 8.5 11 8.5-4 8.5-11V5.5Z"/><path d="m8 12 3 3 5-6"/>',
  list: '<rect x="4" y="2.5" width="16" height="19" rx="3"/><path d="M8 8h8m-8 4h8m-8 4h4"/>',
  spark: '<path d="M9 4q1.5 8 8 9-6.5 1.2-8 9-1.1-7.8-7-9 5.9-1 7-9ZM18 2v7m-3.5-3.5h7"/>',
  logo: '<circle cx="12" cy="12" r="10.5" fill="#daba7c" stroke="none"/><circle cx="12" cy="12" r="8" stroke="#fff9e8" stroke-width=".7"/><path d="M12 5Q13 11 18 12 13 13 12 19 11 13 6 12 11 11 12 5Z" fill="#544126" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="9.3"/><path d="M12 11v5m0-9v.4"/>',
  flag: '<path d="M5 22V4c5-5 9 5 15 0v10c-6 5-10-5-15 0"/>',
  wallet:
    '<path d="M21 9V7H6q-4 0-2-3l13-2v5M3.5 5.5V18q0 2 2 2H21v-5"/><path d="M21 10h-5a2.5 2.5 0 1 0 0 5h5Z"/>',
  phone: '<rect x="5" y="1.8" width="14" height="20.4" rx="3"/><path d="M10 18h4"/>',
}
export const seaside =
  '<svg class="art" viewBox="0 0 350 150" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">\n <rect width="350" height="150" fill="#f1e7d1"/>\n <circle cx="233" cy="58" r="29" fill="#e7b568"/>\n <path fill="#e2d1ad" d="M0 40Q40 35 85 67L112 79Q150 56 187 74L202 81Q227 70 257 78L309 48 350 37V94H0Z"/>\n <path fill="#a5b1a0" d="M0 56Q39 48 74 69T157 86L190 91H0ZM350 56Q311 58 293 78L243 87H350Z"/>\n <path fill="#93b1ae" d="M0 83H350V150H0Z"/>\n <path fill="#6f9697" d="M0 89Q130 104 229 92T350 90V150H0Z"/>\n <path fill="#dce2d6" d="M0 97Q76 119 172 111T350 113V150H0Z"/>\n <path fill="#93b5b2" d="M0 104Q103 126 190 113T350 117V150H0Z"/>\n <path fill="#fff2d3" d="M0 106Q119 146 201 129T350 121V150H0Z"/>\n <path fill="#debf86" d="M0 112Q106 144 215 132T350 130V150H0Z"/>\n <path fill="#526b5e" d="M0 60 45 78 63 90 115 103 0 108ZM350 58 320 76 290 84 278 90H350"/>\n <path fill="#35514c" d="m0 82 46 15 30 5 10 11 21 4 11 12-118 8Z"/>\n <path stroke="#fff5d9" stroke-width="2" stroke-linecap="round" d="M216 86h37m-31 4h23m-27 5h19m-5 5h15m-34 4h17m10 5h11m-29 6h20m-29 4h18m-20 6h14"/>\n <g fill="none" stroke="#5c6150" stroke-width="1.5" stroke-linecap="round"><path d="M140 33q6-2 10 4 4-6 11-6m9-8q4-1 7 3 2-4 7-5m5 22q3-1 5 2 1-3 5-4"/></g>\n <path fill="#fffaf0" d="M147 65v31h-21Zm3 10v21h11z"/><path fill="#503c28" d="M125 98h39l-6 5h-27Z"/>\n </svg>'

Object.assign(icons, {
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  up: '<path d="m5 15 7-7 7 7"/>',
  trash: '<path d="M3 6h18M8 6l1-3h6l1 3M5 6l1 15h12l1-15m-9 4v7m4-7v7"/>',
  pause:
    '<rect x="5" y="4" width="5" height="16" rx="2"/><rect x="14" y="4" width="5" height="16" rx="2"/>',
  play: '<path d="M6 4v16l13-8Z"/>',
  photo:
    '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-4 3 2 4-5 5 5"/>',
  walk: '<circle cx="14" cy="4" r="1.6"/><path d="m5 13 3-5 5-1 3 5 4 1m-7-5-3 6 5 3 1 4m-6-7-2 5-4 2"/>',
  leaf: '<path d="M5 19C-1 8 12 7 20 3c1 10-3 19-15 16Zm-2 3 12-11"/>',
})
export function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" fill="none">${icons[name] || icons.spark}</svg>`
}
export function goalIcon(g) {
  const n = g.name
  return /睡|床|作息/.test(n)
    ? 'moon'
    : /学|读|书|课|考|专注/.test(n)
      ? 'book'
      : /饮|茶|咖啡|水|酒/.test(n)
        ? 'cup'
        : /锻炼|跑|健|步|走|运动/.test(n)
          ? 'walk'
          : /写|画|练/.test(n)
            ? 'edit'
            : /蔬|食|花|菜|自然/.test(n)
              ? 'leaf'
              : 'spark'
}
// Original vector illustration for the first visit and wishes without a picture.
export function coast() {
  return `<svg class="coast" aria-hidden="true" viewBox="0 0 480 216" fill="none" preserveAspectRatio="xMidYMid slice">
 <rect width="480" height="216" fill="#f5ebd6"/>
 <circle cx="301" cy="91" r="74" fill="#f5deb0"/><circle cx="301" cy="91" r="54" fill="#edc57f"/>
 <g stroke="#fdf2d2" stroke-width="1.6"><circle cx="301" cy="91" r="46"/></g>
 <path fill="#fff3ce" d="M301 49q3 31 25 33-23 3-25 35-3-32-26-35 23-3 26-33Z"/>
 <path d="M0 50Q65 38 139 103Q176 88 222 114Q249 103 276 111L381 96Q429 65 480 76V150H0Z" fill="#e2d3ac"/>
 <path d="M0 68Q84 66 125 104L183 122H0ZM480 57L425 91 380 98 337 122H480" fill="#adb6a1"/>
 <path d="M0 116H480V216H0Z" fill="#98b3ae"/><path d="M0 126Q71 123 164 131T339 130T480 127V157H0Z" fill="#779994"/>
 <path d="M0 155Q80 165 181 153T480 150V216H0Z" fill="#b8cac0"/>
 <path d="M0 173Q66 154 170 173T341 165T480 161V216H0Z" fill="#83a7a4"/>
 <path d="M0 171Q142 201 297 182T480 171V216H0Z" fill="#fff1cb"/>
 <path d="M0 175Q148 210 300 187T480 178V216H0Z" fill="#e1c18a"/>
 <path d="M0 77 72 92 119 114 172 120 154 126 0 134ZM480 64 440 82 417 105 368 116 346 126 480 126Z" fill="#60796a"/>
 <path d="M0 103 57 119 85 129 109 148 132 156 0 168ZM480 92 442 107 419 121 388 134 480 140Z" fill="#38544c"/>
 <path d="M0 135 54 152 74 173 140 189 203 216H0Z" fill="#2f4845"/>
 <g stroke="#ffefc5" stroke-width="2.5" stroke-linecap="round"><path d="M269 120h62m-52 5h36m-38 6h22m11 1h18m-40 7h28m-37 6h20m10 3h12m-40 7h31m-22 8h12m-29 5h21m7 7h13"/></g>
 <g stroke="#535e50" stroke-width="2" stroke-linecap="round"><path d="M121 51q9-2 15 6 7-10 16-9m-2-13q6-1 10 4 3-5 9-6m5 32q5-1 8 4 3-6 9-6"/></g>
 <path d="M220 80V146H180Z" fill="#fffdf4"/><path d="M225 97V146H249Z" fill="#f9e8c6"/><path d="M176 149H254L242 158H190Z" fill="#4a473a"/>
 <path d="M188 165h48m-35 5h24" stroke="#d7e1d7" stroke-width="2" stroke-linecap="round"/></svg>`
}
