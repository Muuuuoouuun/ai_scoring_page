import type {Tool} from './catalog';

export type FunctionEvidence=Pick<Tool['features'][number],'name'|'description'|'condition'|'sourceUrl'>&{outcome:string;example?:{summary:string;sourceUrl:string}};
export type SearchSuggestion={
  type:'tool'|'comparison'|'guide'|'news'|'event'|'community';
  title:string;href:string;detail:string;topics:string[];
  toolId?:string;serviceFeatures?:Record<string,FunctionEvidence>;
  schedulePrecision?:'day'|'time';timeZoneLabel?:string;
  serviceCategory?:string;primaryTopic?:string;date?:string;endDate?:string;phase?:'upcoming'|'live'|'ended';logo?:string;secondLogo?:string;source?:string;
};

export function matchesSearchTopic(item:SearchSuggestion,topic:string,serviceFunction:boolean){
  return serviceFunction?Boolean(item.serviceFeatures?.[topic]):item.topics.includes(topic);
}

export function suggestionsForTopic(items:SearchSuggestion[],topic:string,serviceFunction:boolean){
  return items.filter(item=>matchesSearchTopic(item,topic,serviceFunction))
    .sort((a,b)=>{
      const primaryOrder=Number(b.primaryTopic===topic)-Number(a.primaryTopic===topic);
      if(primaryOrder || !serviceFunction || a.primaryTopic===topic)return primaryOrder;
      return a.title.localeCompare(b.title,'ko');
    });
}
