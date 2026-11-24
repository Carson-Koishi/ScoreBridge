import {readFile,writeFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {extractEvents,alignEvents} from './metrics.ts';
globalThis.DOMParser=new JSDOM('').window.DOMParser;
const [oraclePath,xmlPath,outputPath]=process.argv.slice(2);
if(!oraclePath||!xmlPath)throw Error('Usage: node scripts/phase8a/metrics-evaluate.mjs <expected.json> <raw.xml> [report.json]');
const reference=JSON.parse(await readFile(oraclePath,'utf8')).events;
let report;try{const observed=extractEvents(await readFile(xmlPath,'utf8'));const parts=[...new Set(observed.map(e=>e.part))],voices=[...new Set(observed.map(e=>e.voice))];report={reference:oraclePath,observed:xmlPath,experimentXmlReadable:true,parts,voices,metrics:alignEvents(reference,observed),limitations:['This extractor is NOT product safe-import validation.','Alignment is flattened document order; do not interpret polyphonic/multipart results as valid monophonic accuracy.','Part ID relabeling is reported structurally, not scored as musical error.','No score-symbol/key/time/tie accuracy or final jianpu comparison here.']};}catch(e){report={reference:oraclePath,observed:xmlPath,experimentXmlReadable:false,error:String(e),metrics:null};}
const text=JSON.stringify(report,null,2);if(outputPath)await writeFile(outputPath,text);console.log(text);
