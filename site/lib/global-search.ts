import type {Tool} from './catalog';

export const searchTypeLabels:Record<string,string>={all:'전체',comparison:'도구 비교',tool:'도구',guide:'가이드',news:'소식·업데이트',event:'행사',community:'커뮤니티'};
export type SearchTool=Pick<Tool,'id'|'name'|'logo'|'logoNote'>;
export type ContentResult={id:string;type:string;title:string;summary:string;href:string;meta:string;score:number;tools?:SearchTool[];entry?:{href:string;label:string}};
export type ContentSearch={results:ContentResult[];counts:Record<string,number>;total:number;partial:boolean};
export type SearchSnapshot={data:ContentSearch;error?:never}|{data?:never;error:string};
