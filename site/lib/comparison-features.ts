import type {Feature,Tool} from './catalog';
import {documentedCapabilities} from './tool-similarity';

type FeatureRow={label:string;features:Map<string,Feature>;curated:boolean};

export function comparisonFeatures(tools:Tool[]):FeatureRow[]{
 const rows=new Map<string,FeatureRow>();
 function add(label:string,toolId:string,feature:Feature,curated:boolean){
  const row=rows.get(label)||{label,features:new Map<string,Feature>(),curated};
  if(!row.features.has(toolId))row.features.set(toolId,feature);
  rows.set(label,row);
 }
 for(const tool of tools){
  const documented=tool.features.filter(feature=>feature.status!=='unknown'&&feature.sourceUrl);
  for(const feature of documented){
   if(feature.comparisonAxis)add(feature.comparisonAxis,tool.id,feature,true);
  }
  const capabilities=documentedCapabilities(tool);
  for(const capability of capabilities)add(capability.label,tool.id,capability.features[0],false);
  if(!capabilities.length&&!documented.some(feature=>feature.comparisonAxis)&&documented[0])add(documented[0].name,tool.id,documented[0],false);
 }
 const ranked=[...rows.values()].sort((a,b)=>b.features.size-a.features.size||Number(b.curated)-Number(a.curated));
 const shared=ranked.filter(row=>row.features.size>1);
 if(tools.length===1)return ranked.slice(0,2);
 const selected=shared.slice(0,2);
 // Keep at least one documented capability for each tool, even across different categories.
 for(const tool of tools){
  if(selected.some(row=>row.features.has(tool.id)))continue;
  const row=ranked.find(row=>row.features.has(tool.id));
  if(row)selected.push(row);
 }
 return selected;
}
