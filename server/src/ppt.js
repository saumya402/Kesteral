import pptxgen from 'pptxgenjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { stripCitationMarkers as clean } from './citations.js';

const safe=s=>(s||'presentation').replace(/[^a-z0-9-_]+/gi,'-').replace(/-+/g,'-').slice(0,60);
const themes={
  executive_editorial:{bg:'F8F5ED',text:'202522',muted:'5F6964',accent:'246B62',panel:'E8F0EC'},
  corporate_strategy:{bg:'FFFFFF',text:'12233F',muted:'5B6880',accent:'2B5C91',panel:'EAF0F7'},
  modern_dark:{bg:'1D2422',text:'F5F2EA',muted:'B7C5BF',accent:'66B7A8',panel:'2A3532'},
  midnight_gradient:{bg:'080C18',text:'F8FAFC',muted:'A7B0C4',accent:'818CF8',panel:'18213A'},
  clean_consulting:{bg:'F8FAFC',text:'172033',muted:'667085',accent:'315EAF',panel:'E9EEF7'},
  bold_startup:{bg:'FFF8F1',text:'241526',muted:'765D70',accent:'DB2777',panel:'FCE7F3'}
};

export async function buildPpt(snapshot,id){
  snapshot=cleanPresentationSnapshotForExport(snapshot);
  const ppt=new pptxgen(),wide=snapshot.aspectRatio!=='4:3';
  ppt.layout=wide?'LAYOUT_WIDE':'LAYOUT_4X3';
  Object.assign(ppt,{author:'PitchPilot',subject:'Approved presentation',title:snapshot.title,company:'PitchPilot',lang:'en-US'});
  const base=themes[snapshot.theme]||themes.executive_editorial;
  const t={...base,accent:(snapshot.accentColor||'').replace('#','')||base.accent};
  const font=['Aptos','Arial','Georgia','Trebuchet MS'].includes(snapshot.fontFamily)?snapshot.fontFamily:'Aptos';
  ppt.theme={headFontFace:font,bodyFontFace:font,lang:'en-US'};
  const W=wide?13.333:10,H=7.5;
  ppt.defineSlideMaster({title:'MASTER',background:{color:t.bg},objects:[
    {line:{x:.55,y:H-.42,w:W-1.1,h:0,line:{color:t.muted,transparency:70,width:.6}}},
    {text:{text:'PITCHPILOT  •  APPROVED SNAPSHOT',options:{x:.58,y:H-.34,w:4,h:.18,fontSize:11,color:t.muted,margin:0,charSpacing:1.2}}}
  ],slideNumber:snapshot.showSlideNumbers!==false?{x:W-.7,y:H-.36,color:t.muted,fontSize:11}:undefined});
  for(const data of snapshot.slides){const slide=ppt.addSlide('MASTER');renderSlide(slide,data,t,{W,H,font,chartTypes:ppt.ChartType});if(snapshot.logoDataUrl)try{slide.addImage({data:snapshot.logoDataUrl,x:W-1.5,y:.25,w:.9,h:.45,transparency:0})}catch{}if(data.notes)slide.addNotes(data.notes)}
  const dir=path.resolve('exports');await fs.mkdir(dir,{recursive:true});
  const fileName=`${safe(snapshot.title)}-v${snapshot.version}-${id}.pptx`,out=path.join(dir,fileName);
  await ppt.writeFile({fileName:out});const stat=await fs.stat(out);
  if(stat.size<1000)throw new Error('Generated PowerPoint is empty');
  return{fileName,path:out,size:stat.size,mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation'};
}

export function cleanPresentationSnapshotForExport(snapshot){
  return {...snapshot,title:clean(snapshot?.title),slides:(snapshot?.slides||[]).map(slide=>{
    if(slide.layout==='sources')return {...slide};
    return {...slide,title:clean(slide.title),subhead:clean(slide.subhead),mainMessage:clean(slide.mainMessage),content:(slide.content||[]).map(clean),notes:clean(slide.notes),assumptions:(slide.assumptions||[]).map(clean),imageConcept:clean(slide.imageConcept),chartSpec:slide.chartSpec?{...slide.chartSpec,title:clean(slide.chartSpec.title),label:clean(slide.chartSpec.label),labels:(slide.chartSpec.labels||[]).map(clean)}:slide.chartSpec};
  })};
}

function renderSlide(s,data,t,{W,H,font,chartTypes}){
  const layout=data.layout||'title_bullets',items=(data.content||[]).map(String).slice(0,8);
  if(layout==='title'||layout==='closing')return titleSlide(s,data,items,t,{W,H,font});
  if(layout==='section')return sectionSlide(s,data,items,t,{W,H,font});
  heading(s,data.title,t,{W,font});
  if(data.mainMessage||data.subhead)s.addText(`SUMMARY  ${data.mainMessage||data.subhead}`,{x:.62,y:1.18,w:W-1.24,h:.38,fontFace:font,fontSize:12,bold:true,color:t.accent,margin:0,fit:'shrink'});
  const y=data.mainMessage?1.68:1.42,h=data.mainMessage?4.66:4.92;
  if(['two_column','problem_solution','comparison'].includes(layout))twoColumn(s,items,y,h,t,{W,font},layout);
  else if(layout==='workflow')workflow(s,items,y,t,{W,font});
  else if(['pilot_roadmap','roadmap'].includes(layout))roadmap(s,items,y,t,{W,font});
  else if(['metrics','stats','insight_cards'].includes(layout))metrics(s,items,y,t,{W,font});
  else if(layout==='chart'&&data.chartSpec?.values?.length)nativeChart(s,data.chartSpec,y,h,t,{W,font,chartTypes});
  else if(layout==='sources')sources(s,items,y,t,{W,font});
  else bulletPanel(s,items,.65,y,W-1.3,h,t,font);
  footnotes(s,data,t,{W,H,font});
}

function heading(s,title,t,{W,font}){const size=title.length>110?18:title.length>70?21:25;s.addText(title,{x:.62,y:.35,w:W-2.1,h:.78,fontFace:font,fontSize:size,bold:true,color:t.text,margin:0,fit:'shrink',breakLine:false,valign:'mid'});s.addShape('line',{x:.62,y:1.17,w:.72,h:0,line:{color:t.accent,width:3}})}
function titleSlide(s,data,items,t,{W,H,font}){s.addShape('rect',{x:0,y:0,w:.2,h:H,fill:{color:t.accent},line:{color:t.accent}});s.addText(data.title,{x:.9,y:1.65,w:W-1.8,h:1.35,fontFace:font,fontSize:34,bold:true,color:t.text,margin:0,fit:'shrink',valign:'mid'});s.addText(data.mainMessage||items.join('  •  '),{x:.94,y:3.35,w:W-2,h:1.2,fontFace:font,fontSize:17,color:t.muted,margin:0,fit:'shrink'});footnotes(s,data,t,{W,H,font})}
function sectionSlide(s,data,items,t,{W,H,font}){s.addShape('rect',{x:.7,y:1.25,w:W-1.4,h:4.65,fill:{color:t.panel},line:{color:t.panel}});s.addText(data.title,{x:1.15,y:2.05,w:W-2.3,h:1,fontFace:font,fontSize:31,bold:true,color:t.text,align:'center',margin:0,fit:'shrink'});s.addText(data.mainMessage||items.join('\n'),{x:1.35,y:3.25,w:W-2.7,h:1.25,fontFace:font,fontSize:17,color:t.muted,align:'center',valign:'mid',margin:0,fit:'shrink'});footnotes(s,data,t,{W,H,font})}
function twoColumn(s,items,y,h,t,{W,font},layout){const mid=Math.max(1,Math.ceil(items.length/2)),w=(W-1.65)/2;label(s,layout==='problem_solution'?'CURRENT STATE':'PERSPECTIVE 01',.68,y,w,t,font);label(s,layout==='problem_solution'?'PROPOSED STATE':'PERSPECTIVE 02',.97+w,y,w,t,font);bulletPanel(s,items.slice(0,mid),.68,y+.38,w,h-.38,t,font);bulletPanel(s,items.slice(mid),.97+w,y+.38,w,h-.38,t,font)}
function workflow(s,items,y,t,{W,font}){const shown=items.slice(0,5),w=(W-1.35-(shown.length-1)*.22)/Math.max(shown.length,1);shown.forEach((item,i)=>{const x=.65+i*(w+.22);s.addShape('roundRect',{x,y:y+.75,w,h:2.5,fill:{color:t.panel},line:{color:i===0?t.accent:t.panel,width:1.5}});s.addText(String(i+1).padStart(2,'0'),{x:x+.15,y:y+.98,w:.45,h:.25,fontFace:font,fontSize:10,bold:true,color:t.accent,margin:0});s.addText(item,{x:x+.15,y:y+1.48,w:w-.3,h:1.15,fontFace:font,fontSize:14,bold:true,color:t.text,margin:0,fit:'shrink',valign:'mid'});if(i<shown.length-1)s.addShape('chevron',{x:x+w+.02,y:y+1.73,w:.17,h:.35,fill:{color:t.accent},line:{color:t.accent}})})}
function roadmap(s,items,y,t,{W,font}){s.addShape('line',{x:.9,y:y+2.15,w:W-1.8,h:0,line:{color:t.accent,width:3}});items.slice(0,6).forEach((item,i,a)=>{const x=.9+i*((W-1.8)/Math.max(a.length-1,1));s.addShape('ellipse',{x:x-.12,y:y+2.03,w:.24,h:.24,fill:{color:t.accent},line:{color:t.accent}});s.addText(item,{x:Math.max(.55,x-.75),y:i%2?y+2.5:y+.65,w:1.5,h:.95,fontFace:font,fontSize:11,bold:true,color:t.text,align:'center',valign:'mid',margin:.03,fit:'shrink'})})}
function metrics(s,items,y,t,{W,font}){const shown=items.slice(0,6),cols=shown.length>3?3:shown.length,w=(W-1.65-(cols-1)*.25)/Math.max(cols,1);shown.forEach((item,i)=>{const x=.7+(i%cols)*(w+.25),yy=y+Math.floor(i/cols)*2.05;s.addShape('roundRect',{x,y:yy,w,h:1.7,fill:{color:t.panel},line:{color:t.panel}});const colon=item.indexOf(':'),candidate=colon>0?item.slice(0,colon).trim():'',hasValue=candidate.length>0&&candidate.length<=12,value=hasValue?candidate:item,detail=hasValue?item.slice(colon+1).trim():'';s.addText(value,{x:x+.2,y:yy+.25,w:w-.4,h:hasValue?.48:1.15,fontFace:font,fontSize:hasValue?21:14,bold:true,color:hasValue?t.accent:t.text,margin:0,fit:'shrink',valign:'mid'});if(detail)s.addText(detail,{x:x+.2,y:yy+.88,w:w-.4,h:.48,fontFace:font,fontSize:10,color:t.muted,margin:0,fit:'shrink'})})}
function sources(s,items,y,t,{W,font}){items.slice(0,7).forEach((item,i)=>{const yy=y+i*.62;s.addText(String(i+1).padStart(2,'0'),{x:.72,y:yy,w:.4,h:.24,fontFace:font,fontSize:9,bold:true,color:t.accent,margin:0});s.addText(item,{x:1.2,y:yy,w:W-1.9,h:.42,fontFace:font,fontSize:12,color:t.text,margin:0,fit:'shrink'});s.addShape('line',{x:1.2,y:yy+.48,w:W-1.9,h:0,line:{color:t.muted,transparency:75,width:.5}})})}
function bulletPanel(s,items,x,y,w,h,t,font){s.addShape('roundRect',{x,y,w,h,fill:{color:t.panel},line:{color:t.panel}});const runs=items.map(text=>({text,options:{bullet:{indent:18},breakLine:true}}));s.addText(runs,{x:x+.25,y:y+.3,w:w-.5,h:h-.6,fontFace:font,fontSize:items.length>6?14:17,color:t.text,paraSpaceAfterPt:12,margin:.04,fit:'shrink',valign:'top'})}
function label(s,text,x,y,w,t,font){s.addText(text,{x,y,w,h:.22,fontFace:font,fontSize:8,bold:true,color:t.accent,charSpacing:1.2,margin:0})}
function nativeChart(s,spec,y,h,t,{W,font,chartTypes}){const type=spec.type==='line'?chartTypes.line:spec.type==='donut'?chartTypes.doughnut:chartTypes.bar;s.addChart(type,[{name:spec.title||'Series',labels:spec.labels||[],values:spec.values||[]}],{x:.8,y:y+.15,w:W-1.6,h:h-.65,showLegend:false,showTitle:Boolean(spec.title),title:spec.title||'',showValue:true,catAxisLabelFontFace:font,catAxisLabelFontSize:11,valAxisLabelFontSize:11,chartColors:[t.accent],showCatName:false});s.addText(String(spec.label||'illustrative').toUpperCase(),{x:W-2.1,y:y+h-.4,w:1.4,h:.2,fontFace:font,fontSize:11,bold:true,color:'9A6200',align:'right',margin:0})}
function footnotes(s,data,t,{W,H,font}){if(data.unverified)s.addText('UNVERIFIED',{x:W-2.05,y:.34,w:1.25,h:.28,fontFace:font,fontSize:11,bold:true,color:'9A6200',fill:{color:'FFF5D6'},align:'center',margin:.04});if(data.assumptions?.length)s.addText(`ASSUMPTIONS  ${data.assumptions.join(' • ')}`,{x:.68,y:H-1.04,w:W-1.36,h:.3,fontFace:font,fontSize:11,color:'9A6200',fill:{color:'FFF5D6'},margin:.06,fit:'shrink'});if(data.sources?.length){s.addText(`Sources: ${data.sources.map((_,i)=>`[${i+1}]`).join(' ')}`,{x:.68,y:H-.68,w:W-1.36,h:.22,fontFace:font,fontSize:11,color:t.muted,margin:0});const full=data.sources.map((url,i)=>`[${i+1}] ${url}`).join('\n');if(full)s.addNotes(`Source references:\n${full}`)}else if(data.basis==='ai_generated')s.addText('AI-GENERATED, NOT VERIFIED BY RESEARCH',{x:.68,y:H-.68,w:W-1.36,h:.22,fontFace:font,fontSize:11,bold:true,color:'9A6200',margin:0})}
