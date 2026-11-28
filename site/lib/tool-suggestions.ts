import {catalog,categories,type Tool} from './catalog';
import {documentedCapabilities} from './tool-similarity';
import {featureOutcome} from './profile-features';
import {suggestionsForTopic,type FunctionEvidence,type SearchSuggestion} from './topic-suggestions';

export const categoryTopics:Record<string,string>={
  writing:'writing',research:'research',development:'coding',image:'image',video:'video',audio:'audio',automation:'automation',
  collaboration:'meeting','project-management':'meeting',
};
const capabilityTopics:Record<string,string>={
  writing:'writing',research:'research',coding:'coding','image-generation':'image','image-editing':'image',
  'video-generation':'video','voice-generation':'audio',transcription:'audio',meetings:'meeting','team-messaging':'meeting',projects:'meeting',whiteboard:'meeting',
  workflow:'automation',database:'automation',
};
export function logoFor(tool:Tool):string{
  return '/api/logos/'+encodeURIComponent(tool.id)+'?v='+encodeURIComponent(tool.logo);
}

export const toolItems:SearchSuggestion[]=catalog.map(tool=>{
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
const shortUseCases: Record<string,string> = {
  '텍스트로 이미지 생성': '글로 그리기',
  '글 작성·수정': '초안 다듬기',
  '트리거·액션 자동화': '앱 간 작업 연결',
  'Research': '여러 자료 조사',
};

export function firstServiceForFunction(topic:string){
  const first=suggestionsForTopic(toolItems,topic,true)[0];
  const feature=first?.serviceFeatures?.[topic];
  if (!first || !feature) return;
  return {name:first.title, useCase:shortUseCases[feature.name] ?? feature.outcome};
}
