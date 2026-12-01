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

const firstServiceByFunction:Record<string,string>={
  image:'midjourney',writing:'claude',automation:'zapier',research:'perplexity',
};

export function suggestionsForTopic(items:SearchSuggestion[],topic:string,serviceFunction:boolean){
  return items.filter(item=>matchesSearchTopic(item,topic,serviceFunction))
    .sort((a,b)=>{
      const primaryOrder=Number(b.primaryTopic===topic)-Number(a.primaryTopic===topic);
      if(primaryOrder || !serviceFunction)return primaryOrder;
      if(a.primaryTopic===topic){
        const first=firstServiceByFunction[topic];
        return Number(b.toolId===first)-Number(a.toolId===first);
      }
      return a.title.localeCompare(b.title,'ko');
    });
}
