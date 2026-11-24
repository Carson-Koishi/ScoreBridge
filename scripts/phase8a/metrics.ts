/** Experiment-only evaluator, independent of ScoreBridge Parser/converter. */
export interface Event {pitch:number|null;durationQ:number;measure:string;part:string;voice:string}
export function extractEvents(xml:string):Event[]{
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement.tagName!=='score-partwise')throw Error('Invalid or unsupported MusicXML');
 const result:Event[]=[];
 for(const part of Array.from(doc.querySelectorAll('score-partwise > part'))){let divisions=1;
  for(const measure of Array.from(part.querySelectorAll(':scope > measure'))){const d=measure.querySelector('attributes > divisions');if(d)divisions=Number(d.textContent);if(!(divisions>0))throw Error('Invalid divisions');
   for(const note of Array.from(measure.querySelectorAll(':scope > note'))){if(note.querySelector('chord,grace,unpitched'))throw Error('Evaluator supports monophonic pitched notes/rests only');
    const text=(s:string)=>note.querySelector(s)?.textContent; const durationQ=Number(text('duration'))/divisions;if(!(durationQ>0))throw Error('Invalid duration');
    let pitch:number|null=null;if(!note.querySelector('rest')){const step=text('pitch > step')||'';const octave=Number(text('pitch > octave'));const semitone=({C:0,D:2,E:4,F:5,G:7,A:9,B:11} as Record<string,number>)[step];const alter=Number(text('pitch > alter')||0);if(semitone===undefined||!Number.isFinite(octave+alter))throw Error('Invalid pitch');pitch=12*(octave+1)+semitone+alter;}
    result.push({pitch,durationQ,measure:measure.getAttribute('number')||'',part:part.getAttribute('id')||'',voice:text('voice')||'1'});
   }
  }
 }return result;
}
export function alignEvents(reference:Event[],observed:Event[]){
 const a=reference,b=observed,n=a.length,m=b.length;const cost=Array.from({length:n+1},()=>Array(m+1).fill(0));const ways=Array.from({length:n+1},()=>Array(m+1).fill(1));
 const sub=(x:Event,y:Event)=>(x.pitch===y.pitch?0:1)+(Math.abs(x.durationQ-y.durationQ)<1e-9?0:1);
 for(let i=0;i<=n;i++)cost[i][0]=i*2;for(let j=0;j<=m;j++)cost[0][j]=j*2;
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const v=[cost[i-1][j-1]+sub(a[i-1],b[j-1]),cost[i-1][j]+2,cost[i][j-1]+2];const min=Math.min(...v);cost[i][j]=min;ways[i][j]=Math.min(2,v.reduce((s,x,k)=>s+(x===min?[ways[i-1][j-1],ways[i-1][j],ways[i][j-1]][k]:0),0));}
 let i=n,j=m,missing=0,extra=0,pitchErrors=0,durationErrors=0,restErrors=0,exactMatches=0,measureErrors=0,pitchMatches=0,durationMatches=0,restMatches=0,aligned=0;
 const alignment:{expected:number|null;observed:number|null}[]=[];
 while(i||j){if(i&&j&&cost[i][j]===cost[i-1][j-1]+sub(a[i-1],b[j-1])){const x=a[--i],y=b[--j];alignment.push({expected:i,observed:j});aligned++;const samePitch=x.pitch===y.pitch,sameDuration=Math.abs(x.durationQ-y.durationQ)<1e-9;if(samePitch)pitchMatches++;else if((x.pitch===null)!==(y.pitch===null))restErrors++;else pitchErrors++;if(sameDuration)durationMatches++;else durationErrors++;if(x.pitch===null&&y.pitch===null)restMatches++;if(samePitch&&sameDuration)exactMatches++;if(x.measure!==y.measure)measureErrors++;}else if(i&&cost[i][j]===cost[i-1][j]+2){alignment.push({expected:--i,observed:null});missing++;}else{alignment.push({expected:null,observed:--j});extra++;}}
 return {expected:n,observed:m,aligned,missing,extra,pitchErrors,durationErrors,restErrors,restMatches,measureErrors,exactMatches,precision:m?exactMatches/m:null,recall:n?exactMatches/n:null,pitchMatchRate:n?pitchMatches/n:null,durationMatchRate:n?durationMatches/n:null,ambiguous:ways[n][m]>1,alignment:alignment.reverse(),caveat:'Global edit alignment; repeated notes can be ambiguous. Rates include missing reference events; exact precision/recall require pitch/rest and duration. Does not validate symbols, key/time signatures, ties or final jianpu.'};
}
