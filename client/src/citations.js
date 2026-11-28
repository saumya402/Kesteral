const show=typeof import.meta!=='undefined'&&import.meta.env?.VITE_SHOW_CITATION_MARKERS==='true';
const markerRun=/[ \t]*(?:\[\d+(?:\s*(?:,|[-–])\s*\d+)*\][ \t]*)+/g;
function cleanSegment(text){return text.split('\n').map(line=>line.replace(markerRun,(match,offset,whole)=>{const startsLine=whole.slice(0,offset).trim()==='',after=whole.slice(offset+match.length),before=whole.slice(0,offset).trimEnd();if(startsLine||after[0]==='(')return match;return/[A-Za-z0-9]$/.test(before)&&/^\s*[A-Za-z0-9]/.test(after)?' ':''}).replace(/[ \t]+([.,;:!?])/g,'$1').replace(/[ \t]{2,}/g,' ').trimEnd()).join('\n')}
export function stripCitationMarkers(value){if(value==null||show)return value;const text=String(value);if(!text)return text;const parts=text.split(/(```[\s\S]*?```)/g);for(let i=0;i<parts.length;i+=2)parts[i]=cleanSegment(parts[i]);return parts.join('').trim()}
export const citationMarkersVisible=show;
