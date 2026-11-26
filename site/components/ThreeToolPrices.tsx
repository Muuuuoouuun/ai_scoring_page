import {type Tool} from '@/lib/catalog';
import {dateLabel} from '@/lib/content';
import {comparableMonthlyPrice,formatUsd,getToolPricing} from '@/lib/tool-pricing';
import './comparison-three-prices.css';

function priceAtAGlance(tool:Tool){
 const plan=getToolPricing(tool.id);
 const monthly=comparableMonthlyPrice(plan),annual=comparableMonthlyPrice(plan,'annual');
 const amount=monthly??annual;
 if(plan&&amount!==null){
  return {rates:[formatUsd(amount)],unit:monthly!==null?'1인·월 결제':'1인·연 결제 월 환산',plan:plan.paid.plan};
 }
 // Catalog metered prices include the billing denominator before their labeled rates.
 const metered=tool.pricing.match(/^((?:API [\d,.]+만? 토큰|오디오 [\d,.]+시간)당) (.+\$[\d.]+.*)$/);
 if(metered)return {rates:metered[2].split(' · '),unit:metered[1],plan:''};
 if(tool.pricing.includes('$'))return {rates:[tool.pricing],unit:'',plan:''};
 let unit='';
 if(tool.pricing.includes('좌석'))unit='좌석·플랜별';
 else if(tool.pricing.includes('사용자 수'))unit='사용자 수별';
 else if(tool.pricing.includes('사용량'))unit='사용량 기준';
 else if(/무료 (?:플랜|버전|이용|시작)/.test(tool.pricing))unit='무료 이용 가능';
 return {rates:['금액 미확인'],unit,plan:plan?.paid.plan||''};
}

function PriceTerms({tool}:{tool:Tool}){
 const pricing=getToolPricing(tool.id);
 if(!pricing){
  const source=tool.sourceUrls.find(url=>/\/pricing(?:[/?#]|$)/.test(url));
  return <>
   {tool.pricing&&!tool.pricing.includes('$')&&<p>{tool.pricing}</p>}
   <p className="three-price-proof"><a href={source||'#comparison-sources-'+tool.id} target={source?'_blank':undefined} rel={source?'noreferrer':undefined}>{source?'공식 요금':'공식 자료'}</a>
    <span>기본 정보 확인 <time dateTime={tool.checkedAt}>{dateLabel(tool.checkedAt)}</time></span></p>
  </>;
 }
 const annual=comparableMonthlyPrice(pricing,'annual');
 const total=pricing.paid.annualTotal!==null?formatUsd(pricing.paid.annualTotal):null;
 return <>
  {annual!==null&&comparableMonthlyPrice(pricing)!==null&&<p>연 결제 시 1인당 월 환산 {formatUsd(annual)}{total&&!pricing.paid.note.includes(total)?' · 연 '+total+' 선결제':''}</p>}
  <p>{pricing.paid.note}</p>
  {pricing.freeNote&&<p>{pricing.freeNote}</p>}
  {pricing.modelAccess&&<p>{pricing.modelAccess.note} <a href={pricing.modelAccess.sourceUrl} target="_blank" rel="noreferrer">이용 조건</a></p>}
  <p className="three-price-proof"><a href={pricing.sourceUrl} target="_blank" rel="noreferrer">공식 요금</a>
   {pricing.additionalSources?.map((url,i)=><a href={url} key={url} target="_blank" rel="noreferrer">추가 근거 {i+1}</a>)}
   <span>요금 확인 <time dateTime={pricing.checkedAt}>{dateLabel(pricing.checkedAt)}</time></span></p>
 </>;
}

export default function ThreeToolPrices({tools}:{tools:Tool[]}){
 const prices=tools.map(priceAtAGlance);
 return <>
  <table className="three-price-grid">
   <caption className="sr-only">선택한 세 도구의 가격과 청구 기준</caption>
   <thead><tr>{tools.map(tool=><th scope="col" key={tool.id}>{tool.name}</th>)}</tr></thead>
   <tbody><tr>{prices.map((price,i)=><td key={tools[i].id}>
    {price.rates.map(rate=><strong key={rate}>{rate}</strong>)}
    {price.unit&&<span>{price.unit}</span>}{price.plan&&<small>{price.plan}</small>}
   </td>)}</tr></tbody>
  </table>
  <details className="three-price-terms"><summary>세 도구 요금 조건·원문 보기</summary>
   {tools.map(tool=><section key={tool.id}><h4>{tool.name}</h4><PriceTerms tool={tool}/></section>)}
   <p>세금과 추가 사용료에 따라 실제 결제액이 달라질 수 있습니다.</p>
  </details>
 </>;
}
