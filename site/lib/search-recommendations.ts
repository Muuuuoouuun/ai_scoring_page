import {catalog,categories,findTool,type Tool} from './catalog';
import {readCommunityPosts} from './community-posts';
import {events,guides,updates} from './content';
import {eventPhase} from './event-phase';
import {documentedCapabilities} from './tool-similarity';
import {workComparisons} from './work-comparisons';
import {featureOutcome} from './profile-features';

export type FunctionEvidence=Pick<Tool['features'][number],'name'|'description'|'condition'|'sourceUrl'>&{outcome:string};
export type SearchSuggestion={
  type:'tool'|'comparison'|'guide'|'news'|'event'|'community';
  title:string;href:string;detail:string;topics:string[];
  toolId?:string;serviceFeatures?:Record<string,FunctionEvidence>;
  serviceCategory?:string;primaryTopic?:string;date?:string;endDate?:string;phase?:'upcoming'|'live'|'ended';logo?:string;secondLogo?:string;source?:string;
};

const categoryTopics:Record<string,string>={
  writing:'writing',research:'research',development:'coding',image:'image',video:'video',audio:'audio',automation:'automation',
  collaboration:'meeting','project-management':'meeting',
};
const capabilityTopics:Record<string,string>={
  writing:'writing',research:'research',coding:'coding','image-generation':'image','image-editing':'image',
  'video-generation':'video','voice-generation':'audio',transcription:'audio',meetings:'meeting','team-messaging':'meeting',projects:'meeting',whiteboard:'meeting',
  workflow:'automation',database:'automation',
};
const topicTerms:Record<string,RegExp>={
  writing:/글쓰기|문서|보고서|초안|문장|글 작성|슬라이드|카피라이팅/i,
  research:/리서치|자료 조사|자료 검색|웹 검색|조사 계획|출처 확인|근거 확인|논문|자료 요약|research/i,
  coding:/코드|코딩|개발|풀 리퀘스트|리팩터링|클라우드 아키텍처|인프라|\b(?:API|SDK|IDE|PR|DevDay)\b/i,
  image:/이미지|사진|시각 디자인|그래픽|포스터|일러스트|디자인 시안/i,
  video:/영상|비디오|동영상|촬영|클립/i,
  audio:/오디오|음성|더빙|전사|음악|사운드|효과음/i,
  meeting:/회의|미팅|화상 통화|회의록|통화 요약|팀 업무|업무 보드|팀 지식|공동 작업/i,
  automation:/자동화|워크플로|트리거|자동 기록|자동 연동|데이터 분석|데이터와 보안|workflow/i,
};

function topicsForText(text:string,category?:string):string[]{
  const topics=Object.entries(topicTerms).filter(([,pattern])=>pattern.test(text)).map(([topic])=>topic);
  if(category&&categoryTopics[category]) topics.unshift(categoryTopics[category]);
  return [...new Set(topics)];
}

function logoFor(tool:Tool):string{
  return '/api/logos/'+encodeURIComponent(tool.id)+'?v='+encodeURIComponent(tool.logo);
}

const toolItems:SearchSuggestion[]=catalog.map(tool=>{
  const capabilities=documentedCapabilities(tool);
  const topics=capabilities.map(capability=>capabilityTopics[capability.id]);
  const serviceFeatures:Record<string,FunctionEvidence>={};
  if(tool.kind!=='model'){
    for(const capability of capabilities){
      if(!['image-generation','writing','workflow','research'].includes(capability.id))continue;
      const feature=capability.features[0];
      const {name,description,condition,sourceUrl}=feature;
      serviceFeatures[capabilityTopics[capability.id]]={name,description,condition,sourceUrl,outcome:featureOutcome(tool,feature)};
    }
  }
  return {
    type:'tool',toolId:tool.id,title:tool.name,href:'/tools/'+tool.id,detail:tool.summary,logo:logoFor(tool),
    serviceFeatures,serviceCategory:categories[tool.category],
    primaryTopic:categoryTopics[tool.category],
    topics:[...new Set([categoryTopics[tool.category],...topics].filter(Boolean))],
  };
});
const comparisonItems:SearchSuggestion[]=workComparisons.map(pair=>({
  type:'comparison',title:pair.title,href:pair.taskHref,detail:pair.summary,logo:logoFor(pair.tools[0]),secondLogo:logoFor(pair.tools[1]),
  primaryTopic:pair.topic,topics:[...new Set([pair.topic,...topicsForText([pair.task,...pair.keywords].join(' '))])],
}));
const guideItems:SearchSuggestion[]=guides.map(guide=>({
  type:'guide',title:guide.title,href:'/guides/'+guide.id,detail:guide.summary,
  primaryTopic:categoryTopics[guide.category],topics:topicsForText([guide.title,guide.summary,guide.goal].join(' '),guide.category),
}));
const newsItems:SearchSuggestion[]=updates.map(update=>({
  type:'news',title:update.title,href:'/news/'+update.id,detail:update.summary,source:update.tool.name,
  topics:topicsForText(update.title+' '+update.summary,update.tool.category),
  ...(update.publishedAt?{date:update.publishedAt}:{}),
}));

function eventItems(now:number):SearchSuggestion[]{
  const phaseOrder={live:0,upcoming:1,ended:2};
  return events.map(event=>({event,phase:eventPhase(event.startsAt,event.endsAt,now)}))
    .sort((a,b)=>phaseOrder[a.phase]-phaseOrder[b.phase]||(a.phase==='ended'
      ?Date.parse(b.event.endsAt)-Date.parse(a.event.endsAt)
      :Date.parse(a.event.startsAt)-Date.parse(b.event.startsAt)))
    .map(({event,phase})=>({
      type:'event',title:event.title,href:'/news?tab=events#'+event.id,detail:event.location,source:event.organizer,
      topics:topicsForText(event.title+' '+event.summary),date:event.date,endDate:event.endDate,phase,
    }));
}

export async function getSearchRecommendations():Promise<{items:SearchSuggestion[];communityUnavailable:boolean}>{
  let community:SearchSuggestion[]=[];
  let communityUnavailable=false;
  try{
    const posts=await readCommunityPosts({},undefined,{limit:24});
    community=posts.map(post=>{
      const tool=post.tool_id?findTool(post.tool_id):undefined;
      const excerpt=post.body.replace(/https?:\/\/\S+/gi,'').replace(/\s+/g,' ').trim();
      const detail=Array.from(excerpt).slice(0,150).join('');
      return {
        type:'community',title:post.title,href:'/community/'+encodeURIComponent(post.id),
        detail:excerpt.length>detail.length?detail+'…':detail||post.author,source:post.author,
        topics:topicsForText([post.title,post.task,excerpt].join(' '),tool?.category),date:post.created_at,
      };
    });
  }catch{
    communityUnavailable=true;
  }
  return {items:[...guideItems,...comparisonItems,...toolItems,...eventItems(Date.now()),...newsItems,...community],communityUnavailable};
}
