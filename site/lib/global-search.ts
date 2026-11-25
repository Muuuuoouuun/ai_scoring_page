import type {Tool} from './catalog';

export type SearchTool=Pick<Tool,'id'|'name'|'logo'|'logoNote'>;
export type ContentResult={id:string;type:string;title:string;summary:string;href:string;meta:string;score:number;tools?:SearchTool[];entry?:{href:string;label:string}};
export type ContentSearch={results:ContentResult[];counts:Record<string,number>;total:number;partial:boolean};
